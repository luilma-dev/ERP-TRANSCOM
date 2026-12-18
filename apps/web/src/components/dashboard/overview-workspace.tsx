'use client';

import { useMemo, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowUpRightIcon } from '@phosphor-icons/react';
import { useAppShell } from '@/components/shell/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { canSeeGroup, formatDateBr, navigationGroups } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import {
  DEFAULT_IPVA_2026_CALENDAR,
  DEFAULT_LICENSING_STATE_JSON,
  evaluateLicensingAlert,
  formatCountdownLabel,
  getStageSortPriority,
  getTodayIso,
  loadFictitiousLicensingDemo,
  parseLicensingRaw,
  readLicensingRaw,
  resolveVehicleSchedule,
  subscribeLicensing,
  type LicensingAlertStage,
} from '@/lib/vehicle-licensing';

function getDashboardStageClass(stage: LicensingAlertStage): string {
  switch (stage) {
    case 'VENCIDO':
      return 'status-pill-danger';
    case 'JANELA_ABERTA':
      return 'status-pill-open';
    case 'EM_ANDAMENTO':
      return 'status-pill-info';
    case 'QUITADO':
      return 'status-pill-paid';
    case 'FUTURO':
    default:
      return 'status-pill-neutral';
  }
}

export function OverviewWorkspace() {
  const { account } = useAppShell();
  const financeGroup = navigationGroups.find((g) => g.id === 'financeiro')!;
  const canSeeFinance = canSeeGroup(financeGroup, account);

  const rawLicensing = useSyncExternalStore(
    subscribeLicensing,
    readLicensingRaw,
    () => DEFAULT_LICENSING_STATE_JSON,
  );
  const licensing = useMemo(
    () => parseLicensingRaw(rawLicensing),
    [rawLicensing],
  );

  const todayIso = getTodayIso();
  const currentYear = Number.parseInt(todayIso.slice(0, 4), 10);

  const activeCalendar = useMemo(
    () =>
      licensing.calendars.find((c) => c.year === currentYear) ??
      licensing.calendars[0] ??
      DEFAULT_IPVA_2026_CALENDAR,
    [licensing.calendars, currentYear],
  );

  const evaluatedVehicles = useMemo(() => {
    if (!canSeeFinance || licensing.vehicles.length === 0) return [];

    return licensing.vehicles.map((vehicle) => {
      const yearTracking = vehicle.trackingByYear[activeCalendar.year];
      const status = yearTracking?.status ?? 'ABERTO';
      const schedule = resolveVehicleSchedule(
        vehicle.plate,
        activeCalendar,
        yearTracking?.customSchedule,
      );
      const evaluation = schedule
        ? evaluateLicensingAlert(schedule, status, todayIso, licensing.leadDays)
        : null;
      return { vehicle, status, schedule, evaluation };
    });
  }, [
    canSeeFinance,
    licensing.vehicles,
    licensing.leadDays,
    activeCalendar,
    todayIso,
  ]);

  const actionableItems = useMemo(
    () =>
      evaluatedVehicles
        .filter((item) => item.evaluation?.isActionable)
        .sort((a, b) => {
          const stageDiff =
            getStageSortPriority(a.evaluation!.stage) -
            getStageSortPriority(b.evaluation!.stage);
          if (stageDiff !== 0) return stageDiff;
          return a.evaluation!.nextMilestoneDate.localeCompare(
            b.evaluation!.nextMilestoneDate,
          );
        }),
    [evaluatedVehicles],
  );

  const settledCount = evaluatedVehicles.filter(
    (item) => item.status === 'QUITADO',
  ).length;
  const nextUpcoming = useMemo(
    () =>
      evaluatedVehicles
        .filter((item) => item.evaluation?.stage === 'FUTURO')
        .sort((a, b) =>
          a.evaluation!.nextMilestoneDate.localeCompare(
            b.evaluation!.nextMilestoneDate,
          ),
        )[0] ?? null,
    [evaluatedVehicles],
  );

  const overdueCount = actionableItems.filter(
    (item) => item.evaluation?.stage === 'VENCIDO',
  ).length;
  const openWindowCount = actionableItems.filter(
    (item) => item.evaluation?.stage === 'JANELA_ABERTA',
  ).length;
  const inProgressCount = actionableItems.filter(
    (item) => item.evaluation?.stage === 'EM_ANDAMENTO',
  ).length;

  const summaryLine = [
    overdueCount > 0
      ? `${overdueCount} ${overdueCount === 1 ? 'vencido' : 'vencidos'}`
      : null,
    openWindowCount > 0 ? `${openWindowCount} com prazo aberto` : null,
    inProgressCount > 0 ? `${inProgressCount} em andamento` : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Acompanhamento rápido de vencimentos e licenciamento da frota.
          </p>
        </div>
      </div>

      {canSeeFinance && (
        <Card className="luma-panel-enter gap-0 overflow-hidden rounded-xl py-0">
          <div className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-5 py-3.5">
            <div className="space-y-0.5">
              <CardTitle className="text-sm font-semibold text-foreground">
                Licenciamento da frota ({activeCalendar.year})
              </CardTitle>
              {summaryLine && (
                <p className="text-xs text-muted-foreground tabular-nums">
                  {summaryLine}
                </p>
              )}
            </div>

            <Link
              href="/financeiro/licenciamento"
              className="group inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium text-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted active:scale-[0.98]"
            >
              <span>Abrir Licenciamento</span>
              <ArrowUpRightIcon
                size={13}
                weight="regular"
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </div>

          {licensing.vehicles.length === 0 ? (
            <CardContent
              key="empty"
              className="luma-panel-enter flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-muted-foreground"
            >
              <span>
                Nenhum veículo cadastrado no licenciamento ainda. Importe o CSV
                ou carregue exemplos fictícios para testar o fluxo completo.
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => loadFictitiousLicensingDemo(activeCalendar.year)}
              >
                Carregar exemplo fictício
              </Button>
            </CardContent>
          ) : actionableItems.length === 0 ? (
            <CardContent
              key="clear"
              className="luma-panel-enter flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs text-muted-foreground tabular-nums"
            >
              <span>
                {licensing.vehicles.length}{' '}
                {licensing.vehicles.length === 1
                  ? 'veículo sem pendências na janela atual'
                  : 'veículos sem pendências na janela atual'}
                {settledCount > 0 ? ` (${settledCount} quitados)` : ''}
              </span>
              {nextUpcoming?.evaluation && (
                <span>
                  Próxima abertura:{' '}
                  <strong className="font-semibold text-foreground">
                    {nextUpcoming.vehicle.plate}
                  </strong>{' '}
                  em {formatDateBr(nextUpcoming.evaluation.nextMilestoneDate)}
                </span>
              )}
            </CardContent>
          ) : (
            <CardContent key="list" className="luma-panel-enter p-3">
              <div className="grid gap-1.5">
                {actionableItems
                  .slice(0, 5)
                  .map(({ vehicle, evaluation }, index) => (
                    <div
                      key={vehicle.id}
                      style={{
                        animationDelay: `${Math.min(index, 5) * 32}ms`,
                      }}
                      className="luma-row-enter flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm tabular-nums transition-[background-color] duration-150 hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-semibold tracking-[0.02em] text-foreground">
                          {vehicle.plate}
                        </span>
                        <span
                          className={cn(
                            'inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium',
                            getDashboardStageClass(evaluation!.stage),
                          )}
                        >
                          {evaluation!.stageLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                        <span>{evaluation!.nextMilestoneLabel}:</span>
                        <strong className="font-semibold text-foreground">
                          {formatDateBr(evaluation!.nextMilestoneDate)}
                        </strong>
                        <span>
                          (
                          {formatCountdownLabel(evaluation!.daysUntilMilestone)}
                          )
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
              {actionableItems.length > 5 && (
                <div className="border-t border-border/60 px-5 py-2.5 text-right text-xs text-muted-foreground">
                  +{actionableItems.length - 5}{' '}
                  {actionableItems.length - 5 === 1 ? 'veículo' : 'veículos'} em
                  Licenciamento
                </div>
              )}
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}
