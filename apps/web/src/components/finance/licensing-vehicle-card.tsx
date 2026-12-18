'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRightIcon,
  CalendarBlankIcon,
  CaretDownIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  DotsThreeVerticalIcon,
  PencilSimpleIcon,
  ReceiptIcon,
  TrashIcon,
  TruckIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import {
  CustomSelect,
  type CustomSelectOption,
} from '@/components/ui/custom-select';
import { formatDateBr } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import {
  findCalendarRuleForPlate,
  formatBandRange,
  type LicensingCalendar,
  type LicensingEvaluation,
  type LicensingTrackingStatus,
  type TrackedVehicle,
  type VehicleYearSchedule,
} from '@/lib/vehicle-licensing';

export const trackingStatusOptions: CustomSelectOption<LicensingTrackingStatus>[] =
  [
    { value: 'ABERTO', label: 'Em aberto' },
    { value: 'PARCELADO', label: 'Parcelado 3x' },
    { value: 'QUITADO', label: 'Quitado' },
  ];

const MONTH_SHORT_PT = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
] as const;

function parseDayMonthShort(isoDate: string): { day: string; month: string } {
  const [, monthRaw, dayRaw] = isoDate.split('-');
  const monthIdx = Number.parseInt(monthRaw ?? '1', 10) - 1;
  return {
    day: (dayRaw ?? '--').padStart(2, '0'),
    month: MONTH_SHORT_PT[monthIdx] ?? '---',
  };
}

const longDateWithYearFmt = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const longDayMonthFmt = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

function parseIsoUtc(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  return new Date(
    Date.UTC(
      Number.parseInt(match[1], 10),
      Number.parseInt(match[2], 10) - 1,
      Number.parseInt(match[3], 10),
    ),
  );
}

export function formatLongDatePtBr(iso: string, includeYear = true): string {
  const date = parseIsoUtc(iso);
  if (!date) return iso;
  return includeYear
    ? longDateWithYearFmt.format(date)
    : longDayMonthFmt.format(date);
}

export function formatNaturalMilestoneTitle(
  evaluation: LicensingEvaluation | null,
  isSettled: boolean,
): string {
  if (!evaluation) return 'Sem calendário definido';
  if (isSettled) return 'Licenciamento anual';
  const label = evaluation.nextMilestoneLabel;
  if (label === 'Licenciamento vencido' || label === 'Licenciamento') {
    return 'Licenciamento anual';
  }
  if (label === '1ª Cota / Cota Única') return '1ª parcela ou Cota única';
  if (label === '1ª Cota') return '1ª parcela do IPVA';
  if (label === '2ª Cota') return '2ª parcela do IPVA';
  if (label === '3ª Cota') return '3ª parcela do IPVA';
  return label;
}

function formatHeroCountdown(
  evaluation: LicensingEvaluation | null,
  isSettled: boolean,
  year: number,
): string {
  if (!evaluation) return `Sem prazo em ${year}`;
  if (isSettled) return `Quitado em ${year}`;
  const days = evaluation.daysUntilMilestone;
  if (days < 0) {
    const abs = Math.abs(days);
    return abs === 1 ? 'Vencido há 1 dia' : `Vencido há ${abs} dias`;
  }
  if (days === 0) return 'Vence hoje';
  if (days === 1) return 'Vence em 1 dia';
  return `Vence em ${days} dias`;
}

function resolveActiveStepId(
  evaluation: LicensingEvaluation | null,
  schedule: VehicleYearSchedule | null,
  isSettled: boolean,
): string | null {
  if (!evaluation || !schedule) return null;
  if (isSettled || evaluation.stage === 'VENCIDO') return 'lic';
  if (evaluation.stage === 'JANELA_ABERTA' || evaluation.stage === 'FUTURO') {
    return 'q1';
  }
  if (evaluation.nextMilestoneLabel.startsWith('1ª')) return 'q1';
  if (evaluation.nextMilestoneLabel.startsWith('2ª')) return 'q2';
  if (evaluation.nextMilestoneLabel.startsWith('3ª')) return 'q3';
  return 'lic';
}

function getLaunchCtaLabel(evaluation: LicensingEvaluation | null): string {
  if (!evaluation) return 'Lançar licenciamento';
  const label = evaluation.nextMilestoneLabel;
  if (label.startsWith('2ª')) return 'Lançar 2ª parcela';
  if (label.startsWith('3ª')) return 'Lançar 3ª parcela';
  if (label.startsWith('1ª')) return 'Lançar IPVA / 1ª parcela';
  return 'Lançar licenciamento';
}

export function LicensingVehicleDetail({
  vehicle,
  trackingStatus,
  schedule,
  evaluation,
  calendar,
  todayIso,
  launchedInExpenses,
  confirmingRemove,
  onStatusChange,
  onLaunch,
  onEdit,
  onRequestRemove,
  onConfirmRemove,
  onCancelRemove,
}: {
  vehicle: TrackedVehicle;
  trackingStatus: LicensingTrackingStatus;
  schedule: VehicleYearSchedule | null;
  evaluation: LicensingEvaluation | null;
  calendar: LicensingCalendar;
  todayIso: string;
  launchedInExpenses: boolean;
  confirmingRemove: boolean;
  onStatusChange: (nextStatus: LicensingTrackingStatus) => void;
  onLaunch: () => void;
  onEdit: () => void;
  onRequestRemove: () => void;
  onConfirmRemove: () => void;
  onCancelRemove: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const matchedRule = findCalendarRuleForPlate(vehicle.plate, calendar);
  const isSettled = trackingStatus === 'QUITADO';
  const activeStepId = resolveActiveStepId(evaluation, schedule, isSettled);
  const isOverdue = !isSettled && evaluation?.stage === 'VENCIDO';

  const milestones = schedule
    ? [
        {
          id: 'single',
          title: 'Cota única à vista',
          date: schedule.singleQuotaDate,
        },
        {
          id: 'q1',
          title: '1ª parcela do IPVA',
          date: schedule.quota1Date,
        },
        {
          id: 'q2',
          title: '2ª parcela do IPVA',
          date: schedule.quota2Date,
        },
        {
          id: 'q3',
          title: '3ª parcela do IPVA',
          date: schedule.quota3Date,
        },
        {
          id: 'lic',
          title: 'Licenciamento anual',
          date: schedule.licensingDate,
        },
      ]
    : [];

  const pastMilestones = milestones.filter(
    (step) => !isSettled && step.id !== activeStepId && step.date < todayIso,
  );
  const currentMilestones = milestones.filter(
    (step) => isSettled || step.id === activeStepId || step.date >= todayIso,
  );

  function renderMilestoneRow(
    step: (typeof milestones)[number],
    isPast: boolean,
    index: number,
    animateRow = true,
  ) {
    const isActive = step.id === activeStepId;
    const { day, month } = parseDayMonthShort(step.date);

    return (
      <li
        key={step.id}
        style={
          animateRow
            ? { animationDelay: `${Math.min(index, 6) * 22}ms` }
            : undefined
        }
        className={cn(
          'flex items-center justify-between gap-4 px-6 py-3 text-sm tabular-nums transition-colors duration-150 hover:bg-muted/40',
          animateRow && 'luma-row-enter',
        )}
      >
        <div className="flex items-center gap-3.5">
          <div
            aria-hidden="true"
            className={cn(
              'flex size-9 shrink-0 flex-col items-center justify-center rounded-xl tabular-nums',
              isSettled
                ? 'bg-[#1E9E5A]/12 text-[#1E9E5A]'
                : isActive && isOverdue
                  ? 'bg-destructive/10 text-destructive'
                  : isActive
                    ? 'bg-primary/10 text-primary'
                    : isPast
                      ? 'bg-muted text-muted-foreground'
                      : 'bg-muted/80 text-foreground/80',
            )}
          >
            <span className="text-[13px] leading-none font-bold">{day}</span>
            <span className="mt-0.5 text-[9px] leading-none font-semibold tracking-wider uppercase opacity-80">
              {month}
            </span>
          </div>

          <div className="grid gap-0.5">
            <span
              className={cn(
                'text-sm leading-snug',
                isActive && !isSettled
                  ? 'font-semibold text-foreground'
                  : isPast
                    ? 'font-medium text-muted-foreground'
                    : 'font-medium text-foreground',
              )}
            >
              {step.title}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatLongDatePtBr(step.date, true)}
            </span>
          </div>
        </div>

        {isActive && !isSettled ? (
          <span
            className={cn(
              'inline-flex h-7 shrink-0 items-center rounded-full px-3 text-xs font-semibold',
              isOverdue ? 'status-pill-danger' : 'status-pill-info',
            )}
          >
            {isOverdue ? 'Vencido' : 'Próximo'}
          </span>
        ) : isSettled && step.id === 'lic' ? (
          <span className="status-pill-paid inline-flex h-7 shrink-0 items-center rounded-full px-3 text-xs font-semibold">
            Quitado
          </span>
        ) : isPast ? (
          <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-muted px-2.5 text-[11px] font-medium text-muted-foreground">
            Encerrado
          </span>
        ) : null}
      </li>
    );
  }

  return (
    <div key={vehicle.id} className="luma-panel-enter flex flex-col">
      {/* Cabeçalho e faixa de propriedades integrados ao card único */}
      <div className="border-b border-border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 p-6">
          <div className="grid gap-1.5">
            <h2 className="licensing-plate-title font-heading text-2xl leading-none font-bold tracking-tight">
              {vehicle.plate}
            </h2>
            <p
              className={cn(
                'text-sm leading-snug font-medium',
                isOverdue
                  ? 'text-destructive'
                  : isSettled
                    ? 'text-[#1E9E5A]'
                    : 'text-muted-foreground',
              )}
            >
              {formatHeroCountdown(evaluation, isSettled, calendar.year)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {launchedInExpenses ? (
              <Link
                href="/financeiro/despesas"
                className="inline-flex h-10 items-center gap-1.5 rounded-4xl border border-border bg-input/30 px-4 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-input/50"
              >
                <span>Ver em Despesas</span>
                <ArrowUpRightIcon
                  size={16}
                  weight="regular"
                  aria-hidden="true"
                />
              </Link>
            ) : schedule && !isSettled ? (
              <Button type="button" size="lg" onClick={onLaunch}>
                {getLaunchCtaLabel(evaluation)}
              </Button>
            ) : (
              <span className="status-pill-paid inline-flex h-10 items-center gap-1.5 rounded-4xl px-4 text-sm font-medium">
                <CheckIcon size={15} weight="bold" aria-hidden="true" />
                Sem pendências
              </span>
            )}

            {confirmingRemove ? (
              <div className="luma-panel-enter flex items-center gap-2">
                <Button
                  type="button"
                  size="lg"
                  variant="destructive"
                  onClick={onConfirmRemove}
                >
                  Confirmar remoção
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={onCancelRemove}
                >
                  Cancelar
                </Button>
              </div>
            ) : (
              <div ref={menuRef} className="relative">
                <Button
                  type="button"
                  size="icon-lg"
                  variant="outline"
                  aria-label={`Mais ações para ${vehicle.plate}`}
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <DotsThreeVerticalIcon
                    size={18}
                    weight="bold"
                    aria-hidden="true"
                  />
                </Button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="luma-popover-enter luma-popover-shadow absolute top-12 right-0 z-30 w-48 origin-top-right divide-y divide-border/70 overflow-hidden rounded-2xl bg-popover text-popover-foreground ring-1 ring-foreground/10"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onEdit();
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-foreground transition-colors duration-150 hover:bg-muted/70"
                    >
                      <span className="grid size-5.5 shrink-0 place-items-center rounded-md bg-muted text-foreground/80">
                        <PencilSimpleIcon
                          size={13}
                          weight="duotone"
                          aria-hidden="true"
                        />
                      </span>
                      <span>Editar placa</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onRequestRemove();
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-destructive transition-colors duration-150 hover:bg-destructive/10"
                    >
                      <span className="grid size-5.5 shrink-0 place-items-center rounded-md bg-destructive/10 text-destructive">
                        <TrashIcon
                          size={13}
                          weight="duotone"
                          aria-hidden="true"
                        />
                      </span>
                      <span>Excluir placa</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Faixa de propriedades com ícones, respiro e hierarquia base-maia */}
        <div className="border-t border-border bg-card">
          <div className="grid grid-cols-1 divide-y divide-border/80 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="flex flex-col justify-between gap-2.5 px-6 py-4.5">
              <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span
                  className={cn(
                    'grid size-6 shrink-0 place-items-center rounded-lg',
                    isOverdue
                      ? 'bg-destructive/10 text-destructive'
                      : isSettled
                        ? 'bg-[#1E9E5A]/12 text-[#1E9E5A]'
                        : 'bg-primary/10 text-primary',
                  )}
                >
                  {isOverdue ? (
                    <WarningCircleIcon
                      size={14}
                      weight="duotone"
                      aria-hidden="true"
                    />
                  ) : isSettled ? (
                    <CheckCircleIcon
                      size={14}
                      weight="duotone"
                      aria-hidden="true"
                    />
                  ) : (
                    <ClockIcon size={14} weight="duotone" aria-hidden="true" />
                  )}
                </span>
                <span className="truncate">Pendência atual</span>
              </span>
              <span className="truncate text-[15px] leading-snug font-semibold tracking-tight text-foreground">
                {formatNaturalMilestoneTitle(evaluation, isSettled)}
              </span>
            </div>

            <div className="flex flex-col justify-between gap-2.5 px-6 py-4.5">
              <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-muted text-foreground/75">
                  <CalendarBlankIcon
                    size={14}
                    weight="duotone"
                    aria-hidden="true"
                  />
                </span>
                <span className="truncate">Data de vencimento</span>
              </span>
              <span className="text-[15px] leading-snug font-semibold tracking-tight text-foreground tabular-nums">
                {evaluation ? formatDateBr(evaluation.nextMilestoneDate) : '—'}
              </span>
            </div>

            <div className="flex flex-col justify-between gap-2.5 px-6 py-4.5">
              <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-muted text-foreground/75">
                  <TruckIcon size={14} weight="duotone" aria-hidden="true" />
                </span>
                <span className="truncate">Regra do calendário</span>
              </span>
              <span className="truncate text-[15px] leading-snug font-semibold tracking-tight text-foreground tabular-nums">
                {matchedRule
                  ? `Final ${matchedRule.finalDigit}, faixa ${formatBandRange(matchedRule.bandMin, matchedRule.bandMax)}`
                  : calendar.label}
              </span>
            </div>

            <div className="flex flex-col justify-between gap-2 px-6 py-4">
              <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-muted text-foreground/75">
                  <ReceiptIcon size={14} weight="duotone" aria-hidden="true" />
                </span>
                <span className="truncate">Situação do pagamento</span>
              </span>
              <div>
                <CustomSelect
                  label={`Situação do pagamento de ${vehicle.plate}`}
                  variant="chip"
                  hoverOpen={false}
                  portalToBody
                  value={trackingStatus}
                  options={trackingStatusOptions}
                  onChange={onStatusChange}
                  triggerClassName={cn(
                    'h-8 gap-2 rounded-full pr-2.5 pl-3 text-xs font-semibold',
                    trackingStatus === 'QUITADO'
                      ? 'status-pill-paid'
                      : trackingStatus === 'PARCELADO'
                        ? 'status-pill-info'
                        : 'status-pill-open',
                  )}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cronograma integrado como seção contínua */}
      <div className="bg-card">
        <div className="surface-band flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-6.5 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <CalendarBlankIcon
                size={14}
                weight="duotone"
                aria-hidden="true"
              />
            </span>
            <h3 className="truncate font-heading text-[13px] font-semibold tracking-tight text-foreground">
              Cronograma de vencimentos
            </h3>
            {milestones.length > 0 && (
              <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary/12 px-1.5 text-[11px] leading-none font-semibold text-primary tabular-nums">
                {milestones.length}
              </span>
            )}
          </div>

          {pastMilestones.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPast((prev) => !prev)}
              aria-expanded={showPast}
              className="inline-flex h-7.5 cursor-pointer items-center gap-2 rounded-4xl border border-border bg-card pr-2.5 pl-3 text-xs font-medium text-foreground transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-1.5">
                <span
                  key={showPast ? 'hide' : 'show'}
                  className="luma-fade-enter"
                >
                  {showPast ? 'Ocultar anteriores' : 'Ver anteriores'}
                </span>
                {!showPast && (
                  <span
                    className={cn(
                      'luma-check-pop inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary/12 text-[10px] leading-none font-semibold text-primary tabular-nums',
                      pastMilestones.length >= 10 && 'px-1',
                    )}
                  >
                    {pastMilestones.length}
                  </span>
                )}
              </span>
              <span
                aria-hidden="true"
                className="w-px self-stretch bg-border"
              />
              <CaretDownIcon
                size={11}
                weight="bold"
                aria-hidden="true"
                className={cn(
                  'shrink-0 text-muted-foreground transition-transform duration-200',
                  showPast && 'rotate-180',
                )}
              />
            </button>
          )}
        </div>

        {milestones.length === 0 ? (
          <p className="px-6 py-8 text-xs text-muted-foreground">
            Nenhuma data cadastrada para este veículo no calendário{' '}
            {calendar.year}.
          </p>
        ) : (
          <div>
            <ol className="divide-y divide-border/60">
              {currentMilestones.map((step, index) =>
                renderMilestoneRow(step, false, index),
              )}
            </ol>

            {pastMilestones.length > 0 && (
              <div
                aria-hidden={!showPast}
                className={cn(
                  'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
                  showPast
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'pointer-events-none grid-rows-[0fr] opacity-0',
                )}
              >
                <div className="min-h-0 overflow-hidden border-t border-border/60">
                  <ol className="divide-y divide-border/60 bg-muted/25">
                    {pastMilestones.map((step, index) =>
                      renderMilestoneRow(step, true, index, false),
                    )}
                  </ol>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
