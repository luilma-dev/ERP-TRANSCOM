'use client';

import { useMemo, useState } from 'react';
import {
  ArrowUpRightIcon,
  CalendarBlankIcon,
  TableIcon,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import {
  StatusChip,
  type StatusChipVariant,
} from '@/components/ui/status-chip';
import { formatDateBr } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import {
  formatBandRange,
  type LicensingCalendar,
  type LicensingEvaluation,
  type LicensingTrackingStatus,
  type TrackedVehicle,
  type VehicleYearSchedule,
} from '@/lib/vehicle-licensing';

export interface CalendarEvaluatedVehicleItem {
  vehicle: TrackedVehicle;
  trackingStatus: LicensingTrackingStatus;
  schedule: VehicleYearSchedule | null;
  evaluation: LicensingEvaluation | null;
}

type CalendarSubMode = 'month' | 'table';
type DeadlineKindFilter = 'all' | 'ipva' | 'licensing';

interface CalendarDeadlineEvent {
  id: string;
  vehicleId: string;
  plate: string;
  date: string;
  kind: 'ipva' | 'licensing';
  shortLabel: string;
  fullTitle: string;
  statusLabel: string;
  chipVariant: StatusChipVariant;
  tone: 'overdue' | 'upcoming' | 'settled';
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
const FINAL_DIGIT_CHOICES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] as const;

const MONTH_SHORT_LABELS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

const MONTH_FULL_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

const deadlineKindOptions: { value: DeadlineKindFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'ipva', label: 'IPVA' },
  { value: 'licensing', label: 'Licenciamento' },
];

const dayMonthFmt = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

const weekdayLongFmt = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  timeZone: 'UTC',
});

function parseIsoUtc(iso: string): Date {
  const [y, m, d] = iso.split('-').map((n) => Number.parseInt(n, 10));
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

function toIsoUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function LicensingCalendarView({
  calendar,
  items,
  todayIso,
  onSelectVehicle,
}: {
  calendar: LicensingCalendar;
  items: CalendarEvaluatedVehicleItem[];
  todayIso: string;
  onSelectVehicle: (vehicleId: string) => void;
}) {
  const todayDate = useMemo(() => parseIsoUtc(todayIso), [todayIso]);

  const [subMode, setSubMode] = useState<CalendarSubMode>('month');
  const [kindFilter, setKindFilter] = useState<DeadlineKindFilter>('all');
  const [digitFilter, setDigitFilter] = useState<number | null>(null);

  const [selectedMonth, setSelectedMonth] = useState<number>(() =>
    todayDate.getUTCFullYear() === calendar.year ? todayDate.getUTCMonth() : 11,
  );

  const allEvents = useMemo<CalendarDeadlineEvent[]>(() => {
    const events: CalendarDeadlineEvent[] = [];

    for (const { vehicle, trackingStatus: status, schedule } of items) {
      if (!schedule) continue;

      const isSettled = status === 'QUITADO';

      const statusLabel =
        status === 'QUITADO'
          ? 'Quitado'
          : status === 'PARCELADO'
            ? 'Parcelado'
            : 'Em aberto';

      const chipVariant: StatusChipVariant = isSettled
        ? 'paid'
        : status === 'PARCELADO'
          ? 'info'
          : 'neutral';

      const resolveTone = (iso: string): CalendarDeadlineEvent['tone'] => {
        if (isSettled) return 'settled';
        return iso < todayIso ? 'overdue' : 'upcoming';
      };

      const addEvent = (
        date: string,
        kind: 'ipva' | 'licensing',
        shortLabel: string,
        fullTitle: string,
      ) => {
        const tone = resolveTone(date);
        events.push({
          id: `${vehicle.id}-${kind}-${date}-${shortLabel}`,
          vehicleId: vehicle.id,
          plate: vehicle.plate,
          date,
          kind,
          shortLabel:
            tone === 'overdue' && kind === 'licensing'
              ? 'Licenciamento vencido'
              : tone === 'overdue'
                ? `${shortLabel} vencido`
                : shortLabel,
          fullTitle,
          statusLabel: tone === 'overdue' ? 'Vencido' : statusLabel,
          chipVariant: tone === 'overdue' ? 'danger' : chipVariant,
          tone,
        });
      };

      if (status === 'ABERTO') {
        addEvent(
          schedule.singleQuotaDate,
          'ipva',
          'IPVA',
          'Cota única ou 1ª parcela do IPVA',
        );
      } else {
        addEvent(
          schedule.quota1Date,
          'ipva',
          '1ª parcela',
          '1ª parcela do IPVA',
        );
      }

      addEvent(schedule.quota2Date, 'ipva', '2ª parcela', '2ª parcela do IPVA');

      if (schedule.quota3Date !== schedule.licensingDate) {
        addEvent(
          schedule.quota3Date,
          'ipva',
          '3ª parcela',
          '3ª parcela do IPVA',
        );
      }

      addEvent(
        schedule.licensingDate,
        'licensing',
        'Licenciamento',
        'Licenciamento anual',
      );
    }

    return events.sort((a, b) => a.date.localeCompare(b.date));
  }, [items, todayIso]);

  const visibleEvents = useMemo(
    () =>
      kindFilter === 'all'
        ? allEvents
        : allEvents.filter((item) => item.kind === kindFilter),
    [allEvents, kindFilter],
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarDeadlineEvent[]>();
    for (const item of visibleEvents) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [visibleEvents]);

  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => {
    const prefix = `${calendar.year}-${String((todayDate.getUTCFullYear() === calendar.year ? todayDate.getUTCMonth() : 11) + 1).padStart(2, '0')}`;
    const firstUpcoming = allEvents.find(
      (ev) => ev.date.startsWith(prefix) && ev.date >= todayIso,
    );
    return firstUpcoming?.date ?? todayIso;
  });

  const monthSummary = useMemo(() => {
    const summaryByMonth = new Map<
      number,
      { tone: 'overdue' | 'upcoming' | 'settled'; count: number }
    >();
    for (const ev of visibleEvents) {
      const prefix = `${calendar.year}-`;
      if (!ev.date.startsWith(prefix)) continue;
      const monthIdx = Number.parseInt(ev.date.slice(5, 7), 10) - 1;
      if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) continue;
      const current = summaryByMonth.get(monthIdx);
      const nextCount = (current?.count ?? 0) + 1;
      const nextTone =
        ev.tone === 'overdue' || current?.tone === 'overdue'
          ? 'overdue'
          : ev.tone === 'upcoming' || current?.tone === 'upcoming'
            ? 'upcoming'
            : 'settled';
      summaryByMonth.set(monthIdx, { tone: nextTone, count: nextCount });
    }
    return summaryByMonth;
  }, [visibleEvents, calendar.year]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(calendar.year, selectedMonth, 1));
    const startOffset = firstOfMonth.getUTCDay();
    const gridStart = new Date(
      Date.UTC(calendar.year, selectedMonth, 1 - startOffset),
    );
    const daysInMonth = new Date(
      Date.UTC(calendar.year, selectedMonth + 1, 0),
    ).getUTCDate();
    const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

    return Array.from({ length: totalCells }, (_, idx) => {
      const date = new Date(
        Date.UTC(
          gridStart.getUTCFullYear(),
          gridStart.getUTCMonth(),
          gridStart.getUTCDate() + idx,
        ),
      );
      return {
        iso: toIsoUtc(date),
        dayNumber: date.getUTCDate(),
        inCurrentMonth:
          date.getUTCFullYear() === calendar.year &&
          date.getUTCMonth() === selectedMonth,
      };
    });
  }, [calendar.year, selectedMonth]);

  const selectedDateObj = useMemo(
    () => parseIsoUtc(selectedDateIso),
    [selectedDateIso],
  );
  const selectedDayTitle = dayMonthFmt.format(selectedDateObj);
  const selectedWeekday = capitalize(weekdayLongFmt.format(selectedDateObj));
  const selectedDayEvents = eventsByDate.get(selectedDateIso) ?? [];

  const vehiclesPerBand = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const { vehicle } of items) {
      const lastTwo = Number.parseInt(vehicle.plate.slice(-2), 10);
      if (Number.isNaN(lastTwo)) continue;
      const rule = calendar.rules.find(
        (r) => lastTwo >= r.bandMin && lastTwo <= r.bandMax,
      );
      if (!rule) continue;
      const key = `${rule.finalDigit}-${rule.bandMin}-${rule.bandMax}`;
      const list = map.get(key) ?? [];
      list.push(vehicle.plate);
      map.set(key, list);
    }
    return map;
  }, [items, calendar.rules]);

  const filteredTableRules = useMemo(
    () =>
      digitFilter === null
        ? calendar.rules
        : calendar.rules.filter((rule) => rule.finalDigit === digitFilter),
    [calendar.rules, digitFilter],
  );

  return (
    <div>
      {/* CommandBar branca no padrão do Licenciamento */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-5 py-2.5">
        {subMode === 'month' ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium text-muted-foreground">
              Tipo de prazo
            </span>
            <div
              role="group"
              aria-label="Tipo de prazo"
              className="flex flex-wrap items-center gap-1"
            >
              {deadlineKindOptions.map((opt) => {
                const selected = kindFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setKindFilter(opt.value)}
                    className={cn(
                      'h-7 cursor-pointer rounded-full px-3 text-xs whitespace-nowrap transition-[background-color,color,transform] duration-150 active:scale-[0.97]',
                      selected
                        ? 'bg-primary font-semibold text-primary-foreground'
                        : 'bg-muted/70 font-medium text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div
            aria-label="Filtrar por final da placa"
            className="flex flex-wrap items-center gap-1"
          >
            <button
              type="button"
              onClick={() => setDigitFilter(null)}
              className={cn(
                'h-7 cursor-pointer rounded-full px-2.5 text-xs font-medium transition-colors',
                digitFilter === null
                  ? 'bg-primary font-semibold text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground',
              )}
            >
              Todos
            </button>
            {FINAL_DIGIT_CHOICES.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() =>
                  setDigitFilter((prev) => (prev === digit ? null : digit))
                }
                className={cn(
                  'grid size-7 cursor-pointer place-items-center rounded-full text-xs font-medium tabular-nums transition-colors',
                  digitFilter === digit
                    ? 'bg-primary font-semibold text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground',
                )}
              >
                {digit}
              </button>
            ))}
          </div>
        )}

        <Button
          type="button"
          size="sm"
          variant={subMode === 'table' ? 'secondary' : 'outline'}
          onClick={() =>
            setSubMode((prev) => (prev === 'month' ? 'table' : 'month'))
          }
        >
          <TableIcon weight="regular" size={15} aria-hidden="true" />
          {subMode === 'month'
            ? 'Tabela por final de placa'
            : 'Calendário mensal'}
        </Button>
      </div>

      {/* Faixa de abas shadcn base-maia */}
      {subMode === 'month' && (
        <div
          role="tablist"
          aria-label={`Meses de ${calendar.year}`}
          className="surface-band fluent-no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-border px-4 py-2"
        >
          {MONTH_SHORT_LABELS.map((shortLabel, index) => {
            const active = selectedMonth === index;
            const summary = monthSummary.get(index);
            const isOverdueMonth = summary?.tone === 'overdue';
            const isSettledMonth = summary?.tone === 'settled';
            return (
              <button
                key={shortLabel}
                type="button"
                role="tab"
                aria-selected={active}
                title={
                  summary
                    ? `${MONTH_FULL_NAMES[index]} de ${calendar.year} · ${summary.count} ${summary.count === 1 ? 'prazo' : 'prazos'}`
                    : `${MONTH_FULL_NAMES[index]} de ${calendar.year}`
                }
                onClick={() => setSelectedMonth(index)}
                className={cn(
                  'inline-flex h-8.5 shrink-0 cursor-pointer items-center gap-2 rounded-4xl px-3.5 text-[13px] whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.98]',
                  active
                    ? 'bg-card font-semibold text-foreground shadow-xs'
                    : 'font-medium text-muted-foreground hover:bg-card/60 hover:text-foreground',
                )}
              >
                <span>{shortLabel}</span>
                {summary && (
                  <span
                    className={cn(
                      'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold tabular-nums',
                      isOverdueMonth
                        ? active
                          ? 'bg-destructive text-white'
                          : 'bg-destructive/12 text-destructive'
                        : isSettledMonth
                          ? active
                            ? 'bg-[#1E9E5A] text-white'
                            : 'bg-[#1E9E5A]/12 text-[#1E9E5A]'
                          : active
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-primary/12 text-primary',
                    )}
                  >
                    {summary.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {subMode === 'month' ? (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] lg:divide-x lg:divide-border">
          {/* Grade mensal Fluent 2 */}
          <div className="overflow-x-auto bg-card">
            <div className="min-w-150 border-b border-border lg:border-b-0">
              <div className="grid grid-cols-7 border-b border-border bg-muted/40">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div
                key={selectedMonth}
                className="grid grid-cols-7 gap-px bg-border"
              >
                {calendarCells.map((cell) => {
                  const dayEvents = eventsByDate.get(cell.iso) ?? [];
                  const isToday = cell.iso === todayIso;
                  const isSelected = cell.iso === selectedDateIso;
                  const dayHasOverdue = dayEvents.some(
                    (ev) => ev.tone === 'overdue',
                  );
                  const dayHasUpcoming = dayEvents.some(
                    (ev) => ev.tone === 'upcoming',
                  );
                  const dayHasSettled = dayEvents.some(
                    (ev) => ev.tone === 'settled',
                  );

                  const selectedSurfaceClass = dayHasOverdue
                    ? 'fluent-row-selected-danger'
                    : !dayHasUpcoming && dayHasSettled
                      ? 'fluent-row-selected-paid'
                      : 'fluent-row-selected';
                  const selectedAccentClass = dayHasOverdue
                    ? 'bg-destructive'
                    : !dayHasUpcoming && dayHasSettled
                      ? 'bg-[#1E9E5A]'
                      : 'bg-primary';
                  const selectedTextClass = dayHasOverdue
                    ? 'text-destructive'
                    : !dayHasUpcoming && dayHasSettled
                      ? 'text-[#1E9E5A]'
                      : 'text-primary';

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedDateIso(cell.iso)}
                      className={cn(
                        'relative flex min-h-24 cursor-pointer flex-col items-stretch gap-1.5 p-2.5 text-left transition-colors duration-150 focus-visible:outline-none',
                        isSelected
                          ? selectedSurfaceClass
                          : cell.inCurrentMonth
                            ? 'bg-card hover:bg-muted/45'
                            : 'bg-muted/35 hover:bg-muted/50',
                      )}
                    >
                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'luma-tab-indicator absolute inset-x-0 top-0 h-0.5',
                            selectedAccentClass,
                          )}
                        />
                      )}

                      {isToday ? (
                        <span className="inline-flex h-6.5 w-fit items-center gap-1.5 rounded-full bg-primary px-2.5 text-xs leading-none font-semibold text-primary-foreground tabular-nums">
                          <span>{cell.dayNumber}</span>
                          <span
                            aria-hidden="true"
                            className="w-px self-stretch bg-white/35"
                          />
                          <span className="text-[11px] font-medium">Hoje</span>
                        </span>
                      ) : (
                        <span
                          className={cn(
                            'inline-flex size-7 items-center justify-center rounded-full text-xs leading-none tabular-nums',
                            isSelected
                              ? cn('font-semibold', selectedTextClass)
                              : cell.inCurrentMonth
                                ? 'font-medium text-foreground'
                                : 'font-normal text-muted-foreground/55',
                          )}
                        >
                          {cell.dayNumber}
                        </span>
                      )}

                      {dayEvents.length > 0 && (
                        <div className="flex flex-col gap-1">
                          {dayEvents.slice(0, 2).map((ev) => {
                            const barClass =
                              ev.tone === 'overdue'
                                ? 'bg-destructive'
                                : ev.tone === 'settled'
                                  ? 'bg-[#1E9E5A]'
                                  : 'bg-primary';
                            const blockClass =
                              ev.tone === 'overdue'
                                ? 'status-pill-danger'
                                : ev.tone === 'settled'
                                  ? 'status-pill-paid'
                                  : 'status-pill-info';
                            const shortKind =
                              ev.kind === 'licensing'
                                ? 'Licenciamento'
                                : 'IPVA';
                            return (
                              <div
                                key={ev.id}
                                title={`${ev.plate} · ${ev.fullTitle} (${ev.statusLabel})`}
                                className={cn(
                                  'relative grid gap-0.5 rounded-md py-1.5 pr-2 pl-3 text-[11px] leading-tight tabular-nums',
                                  blockClass,
                                )}
                              >
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'absolute top-1.5 bottom-1.5 left-1 w-0.75 rounded-full',
                                    barClass,
                                  )}
                                />
                                <span className="truncate font-semibold text-foreground">
                                  {ev.plate}
                                </span>
                                <span className="truncate text-[10px] font-medium">
                                  {shortKind}
                                </span>
                              </div>
                            );
                          })}
                          {dayEvents.length > 2 && (
                            <span className="px-1 text-[10px] font-medium text-muted-foreground">
                              +{dayEvents.length - 2} mais
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Painel lateral do dia selecionado */}
          <div className="flex flex-col bg-card">
            {(() => {
              const overdueCount = selectedDayEvents.filter(
                (ev) => ev.tone === 'overdue',
              ).length;
              const upcomingCount = selectedDayEvents.filter(
                (ev) => ev.tone === 'upcoming',
              ).length;
              const settledCount = selectedDayEvents.filter(
                (ev) => ev.tone === 'settled',
              ).length;

              const daySummaryText =
                selectedDayEvents.length === 0
                  ? 'Nenhum vencimento nesta data'
                  : overdueCount > 0
                    ? `${overdueCount} ${overdueCount === 1 ? 'vencido nesta data' : 'vencidos nesta data'}`
                    : upcomingCount > 0
                      ? `${upcomingCount} ${upcomingCount === 1 ? 'vencimento previsto' : 'vencimentos previstos'}`
                      : `${settledCount} ${settledCount === 1 ? 'quitado nesta data' : 'quitados nesta data'}`;

              const daySummaryClass =
                overdueCount > 0
                  ? 'text-destructive'
                  : upcomingCount > 0
                    ? 'text-primary'
                    : settledCount > 0
                      ? 'text-[#1E9E5A]'
                      : 'text-muted-foreground';

              return (
                <>
                  <div className="border-b border-border bg-card p-5">
                    <div className="grid gap-1.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <span>{selectedWeekday}</span>
                        {selectedDateIso === todayIso && (
                          <span className="rounded-full bg-primary/12 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-primary">
                            Hoje
                          </span>
                        )}
                      </span>

                      <h3 className="font-heading text-2xl leading-none font-semibold tracking-tight text-foreground">
                        {selectedDayTitle}
                      </h3>

                      <p
                        className={cn(
                          'text-xs leading-snug font-medium',
                          daySummaryClass,
                        )}
                      >
                        {daySummaryText}
                      </p>
                    </div>
                  </div>

                  <div className="surface-band flex items-center justify-between gap-3 border-b border-border px-5 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid size-6.5 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                        <CalendarBlankIcon
                          size={14}
                          weight="duotone"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="font-heading truncate text-[13px] font-semibold tracking-tight text-foreground">
                        Vencimentos do dia
                      </span>
                    </div>

                    <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary/12 px-1.5 text-[11px] leading-none font-semibold text-primary tabular-nums">
                      {selectedDayEvents.length}
                    </span>
                  </div>

                  {selectedDayEvents.length === 0 ? (
                    <div className="p-5">
                      <p className="text-xs text-muted-foreground">
                        Nenhum vencimento previsto para esta data.
                      </p>
                    </div>
                  ) : (
                    <div
                      key={selectedDateIso}
                      className="*:border-b *:border-border/80"
                    >
                      {selectedDayEvents.map((ev, index) => {
                        const accentBarClass =
                          ev.tone === 'overdue'
                            ? 'bg-[#D92D20]'
                            : ev.tone === 'settled'
                              ? 'bg-[#1E9E5A]'
                              : 'bg-primary';
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => onSelectVehicle(ev.vehicleId)}
                            style={{
                              animationDelay: `${Math.min(index, 6) * 24}ms`,
                            }}
                            className="luma-row-enter group relative flex w-full cursor-pointer items-stretch bg-card text-left transition-colors duration-150 hover:bg-muted/35"
                          >
                            <span
                              aria-hidden="true"
                              className={cn(
                                'absolute top-3.5 bottom-3.5 left-0 w-0.75 rounded-full',
                                accentBarClass,
                              )}
                            />
                            <div className="flex min-w-0 flex-1 flex-col gap-1.5 px-5 py-4.5">
                              <div className="flex items-center justify-between gap-3">
                                <span className="text-base leading-none font-bold tracking-tight text-foreground tabular-nums">
                                  {ev.plate}
                                </span>
                                <StatusChip
                                  variant={ev.chipVariant}
                                  label={ev.statusLabel}
                                  className="h-6 px-2 text-[11px]"
                                />
                              </div>
                              <span className="truncate text-[13px] leading-snug text-muted-foreground">
                                {ev.fullTitle}
                              </span>
                            </div>
                            <span className="grid w-12 shrink-0 place-items-center border-l border-border/80 bg-muted/20 text-muted-foreground transition-colors duration-150 group-hover:border-primary group-hover:bg-primary group-hover:text-white">
                              <ArrowUpRightIcon
                                weight="regular"
                                size={15}
                                aria-hidden="true"
                              />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      ) : (
        <div className="luma-panel-enter overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border/80 bg-muted/35 text-[13px] font-medium text-muted-foreground">
                <th className="w-px py-2.5 pr-3 pl-5 font-medium whitespace-nowrap">
                  Final
                </th>
                <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                  Faixa da placa
                </th>
                <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                  Cota Única
                </th>
                <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                  1ª Cota
                </th>
                <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                  2ª Cota
                </th>
                <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                  3ª Cota
                </th>
                <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                  Licenciamento
                </th>
                <th className="py-2.5 pr-5 pl-3 font-medium whitespace-nowrap">
                  Veículos na faixa
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/55 tabular-nums">
              {filteredTableRules.map((rule, index) => {
                const key = `${rule.finalDigit}-${rule.bandMin}-${rule.bandMax}`;
                const matchedPlates = vehiclesPerBand.get(key) ?? [];
                return (
                  <tr
                    key={key}
                    style={{
                      animationDelay: `${Math.min(index, 9) * 20}ms`,
                    }}
                    className="luma-row-enter transition-colors hover:bg-muted/30"
                  >
                    <td className="py-2.5 pr-3 pl-5 font-semibold text-foreground">
                      {rule.finalDigit}
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">
                      {formatBandRange(rule.bandMin, rule.bandMax)}
                    </td>
                    <td className="px-3 py-2.5 text-foreground/85">
                      {formatDateBr(rule.singleQuotaDate)}
                    </td>
                    <td className="px-3 py-2.5 text-foreground/85">
                      {formatDateBr(rule.quota1Date)}
                    </td>
                    <td className="px-3 py-2.5 text-foreground/85">
                      {formatDateBr(rule.quota2Date)}
                    </td>
                    <td className="px-3 py-2.5 text-foreground/85">
                      {formatDateBr(rule.quota3Date)}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-foreground">
                      {formatDateBr(rule.licensingDate)}
                    </td>
                    <td className="py-2.5 pr-5 pl-3">
                      {matchedPlates.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {matchedPlates.map((plate) => (
                            <span
                              key={plate}
                              className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-xs font-medium text-foreground"
                            >
                              {plate}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground/45">
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
