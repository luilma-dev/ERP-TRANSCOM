'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowUpRightIcon,
  CalendarBlankIcon,
  CheckCircleIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
  TruckIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react';
import { LicensingImportDialog } from '@/components/finance/licensing-import-dialog';
import { LicensingLaunchExpenseDialog } from '@/components/finance/licensing-launch-expense-dialog';
import { LicensingVehicleDialog } from '@/components/finance/licensing-vehicle-dialog';
import { useAppShell } from '@/components/shell/app-shell';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  CustomSelect,
  type CustomSelectOption,
} from '@/components/ui/custom-select';
import { Input } from '@/components/ui/input';
import {
  MobileToast,
  type MobileToastData,
} from '@/components/ui/mobile-toast';
import {
  DEFAULT_EXPENSES_JSON,
  parseExpensesRaw,
  readExpensesRaw,
  subscribeExpenses,
} from '@/lib/finance-expenses-store';
import { apiRequest, errorMessage } from '@/lib/identity';
import { canSeeGroup, formatDateBr, navigationGroups } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import {
  clearFictitiousLicensingDemo,
  DEFAULT_IPVA_2026_CALENDAR,
  DEFAULT_LICENSING_STATE_JSON,
  DEMO_VEHICLE_ID_PREFIX,
  evaluateLicensingAlert,
  findCalendarRuleForPlate,
  formatBandRange,
  formatCountdownLabel,
  formatShortDayMonth,
  getLicensingExpensePrefix,
  getStageSortPriority,
  getTodayIso,
  loadFictitiousLicensingDemo,
  parseLicensingRaw,
  readLicensingRaw,
  resolveVehicleSchedule,
  subscribeLicensing,
  updateStoredLicensing,
  type LicensingAlertStage,
  type LicensingCalendar,
  type LicensingTrackingStatus,
  type TrackedVehicle,
  type VehicleYearSchedule,
} from '@/lib/vehicle-licensing';

type LicensingViewTab = 'window' | 'all' | 'settled' | 'calendar';

const trackingStatusOptions: CustomSelectOption<LicensingTrackingStatus>[] = [
  { value: 'ABERTO', label: 'Em aberto' },
  { value: 'PARCELADO', label: 'Parcelado 3x' },
  { value: 'QUITADO', label: 'Quitado' },
];

const leadDaysOptions: CustomSelectOption<string>[] = [
  { value: '15', label: '15 dias antes' },
  { value: '30', label: '30 dias antes' },
  { value: '45', label: '45 dias antes' },
  { value: '60', label: '60 dias antes' },
];

function getStagePillClass(stage: LicensingAlertStage): string {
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

function getTrackingChipClass(status: LicensingTrackingStatus): string {
  switch (status) {
    case 'QUITADO':
      return 'status-pill-paid';
    case 'PARCELADO':
      return 'status-pill-info';
    case 'ABERTO':
    default:
      return 'status-pill-neutral';
  }
}

export function LicensingScreen() {
  const { account } = useAppShell();
  const financeGroup = navigationGroups.find((g) => g.id === 'financeiro')!;
  const clientAllowed = canSeeGroup(financeGroup, account);

  const [serverError, setServerError] = useState('');
  const rawState = useSyncExternalStore(
    subscribeLicensing,
    readLicensingRaw,
    () => DEFAULT_LICENSING_STATE_JSON,
  );
  const state = useMemo(() => parseLicensingRaw(rawState), [rawState]);

  const rawExpenses = useSyncExternalStore(
    subscribeExpenses,
    readExpensesRaw,
    () => DEFAULT_EXPENSES_JSON,
  );
  const storedExpenses = useMemo(
    () => parseExpensesRaw(rawExpenses),
    [rawExpenses],
  );

  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [activeTab, setActiveTab] = useState<LicensingViewTab>('all');
  const [query, setQuery] = useState('');
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<TrackedVehicle | null>(
    null,
  );
  const [launchTarget, setLaunchTarget] = useState<{
    vehicle: TrackedVehicle;
    schedule: VehicleYearSchedule;
  } | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [toast, setToast] = useState<MobileToastData | null>(null);

  const todayIso = getTodayIso();

  function showToast(message: string, tone: 'success' | 'info' = 'success') {
    setToast((prev) => ({
      id: (prev?.id ?? 0) + 1,
      message,
      tone,
    }));
  }

  useEffect(() => {
    let disposed = false;
    void apiRequest<{ allowed: boolean }>(
      '/api/v1/workspace/modules/financeiro',
    )
      .then(() => {
        if (!disposed) setServerError('');
      })
      .catch((err) => {
        if (!disposed) setServerError(errorMessage(err));
      });
    return () => {
      disposed = true;
    };
  }, []);

  const activeCalendar = useMemo(
    () =>
      state.calendars.find((c) => c.year === selectedYear) ??
      state.calendars[0] ??
      DEFAULT_IPVA_2026_CALENDAR,
    [state.calendars, selectedYear],
  );

  const yearOptions = useMemo<CustomSelectOption<string>[]>(
    () =>
      [...state.calendars]
        .sort((a, b) => b.year - a.year)
        .map((cal) => ({
          value: String(cal.year),
          label: `IPVA ${cal.year}`,
        })),
    [state.calendars],
  );

  const existingPlateSet = useMemo(
    () => new Set(state.vehicles.map((v) => v.plate)),
    [state.vehicles],
  );
  const hasDemoVehicles = state.vehicles.some((v) =>
    v.id.startsWith(DEMO_VEHICLE_ID_PREFIX),
  );

  const evaluatedVehicles = useMemo(() => {
    return state.vehicles
      .map((vehicle) => {
        const yearTracking = vehicle.trackingByYear[activeCalendar.year];
        const trackingStatus: LicensingTrackingStatus =
          yearTracking?.status ?? 'ABERTO';
        const schedule = resolveVehicleSchedule(
          vehicle.plate,
          activeCalendar,
          yearTracking?.customSchedule,
        );
        const evaluation = schedule
          ? evaluateLicensingAlert(
              schedule,
              trackingStatus,
              todayIso,
              state.leadDays,
            )
          : null;

        return {
          vehicle,
          trackingStatus,
          schedule,
          evaluation,
        };
      })
      .sort((a, b) => {
        const stageA = a.evaluation
          ? getStageSortPriority(a.evaluation.stage)
          : 5;
        const stageB = b.evaluation
          ? getStageSortPriority(b.evaluation.stage)
          : 5;
        if (stageA !== stageB) return stageA - stageB;

        const dateA = a.evaluation?.nextMilestoneDate ?? '9999-12-31';
        const dateB = b.evaluation?.nextMilestoneDate ?? '9999-12-31';
        if (dateA !== dateB) return dateA.localeCompare(dateB);

        return a.vehicle.plate.localeCompare(b.vehicle.plate);
      });
  }, [state.vehicles, activeCalendar, todayIso, state.leadDays]);

  const actionableVehicles = useMemo(
    () => evaluatedVehicles.filter((item) => item.evaluation?.isActionable),
    [evaluatedVehicles],
  );
  const settledVehicles = useMemo(
    () => evaluatedVehicles.filter((item) => item.trackingStatus === 'QUITADO'),
    [evaluatedVehicles],
  );

  const filteredVehicles = useMemo(() => {
    const base =
      activeTab === 'window'
        ? actionableVehicles
        : activeTab === 'settled'
          ? settledVehicles
          : evaluatedVehicles;

    const cleanQuery = query.trim().toUpperCase();
    if (!cleanQuery) return base;
    return base.filter(
      (item) =>
        item.vehicle.plate.includes(cleanQuery) ||
        item.vehicle.label.toUpperCase().includes(cleanQuery),
    );
  }, [
    activeTab,
    actionableVehicles,
    settledVehicles,
    evaluatedVehicles,
    query,
  ]);

  const vehiclesPerBand = useMemo(() => {
    const counts = new Map<string, string[]>();
    for (const vehicle of state.vehicles) {
      const rule = findCalendarRuleForPlate(vehicle.plate, activeCalendar);
      if (!rule) continue;
      const key = `${rule.finalDigit}-${rule.bandMin}-${rule.bandMax}`;
      const list = counts.get(key) ?? [];
      list.push(vehicle.plate);
      counts.set(key, list);
    }
    return counts;
  }, [state.vehicles, activeCalendar]);

  function handleSaveVehicle(plate: string, label: string) {
    if (editingVehicle) {
      updateStoredLicensing((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === editingVehicle.id ? { ...v, label } : v,
        ),
      }));
      showToast(`Veículo ${plate} atualizado.`);
      return;
    }

    const newVehicle: TrackedVehicle = {
      id: `veh-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      plate,
      label,
      trackingByYear: {},
    };
    updateStoredLicensing((prev) => ({
      ...prev,
      vehicles: [...prev.vehicles, newVehicle],
    }));
    showToast(`Placa ${plate} adicionada ao acompanhamento.`);
  }

  function handleStatusChange(
    vehicleId: string,
    nextStatus: LicensingTrackingStatus,
  ) {
    updateStoredLicensing((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => {
        if (v.id !== vehicleId) return v;
        const currentYearEntry = v.trackingByYear[activeCalendar.year];
        return {
          ...v,
          trackingByYear: {
            ...v.trackingByYear,
            [activeCalendar.year]: {
              ...currentYearEntry,
              status: nextStatus,
            },
          },
        };
      }),
    }));
  }

  function handleRemoveVehicle(vehicle: TrackedVehicle) {
    updateStoredLicensing((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((v) => v.id !== vehicle.id),
    }));
    setConfirmRemoveId(null);
    showToast(`Placa ${vehicle.plate} removida.`, 'info');
  }

  function handleImportSpreadsheet(payload: {
    calendar: LicensingCalendar | null;
    vehicles: {
      plate: string;
      schedule: VehicleYearSchedule | null;
      year: number | null;
    }[];
  }) {
    let addedCount = 0;
    let updatedCount = 0;

    updateStoredLicensing((prev) => {
      let nextCalendars = prev.calendars;
      if (payload.calendar) {
        const exists = prev.calendars.some(
          (c) => c.year === payload.calendar!.year,
        );
        nextCalendars = exists
          ? prev.calendars.map((c) =>
              c.year === payload.calendar!.year ? payload.calendar! : c,
            )
          : [...prev.calendars, payload.calendar];
      }

      const byPlate = new Map(prev.vehicles.map((v) => [v.plate, v]));
      for (const incoming of payload.vehicles) {
        const targetYear =
          incoming.year ?? payload.calendar?.year ?? activeCalendar.year;
        const existing = byPlate.get(incoming.plate);
        if (existing) {
          updatedCount += 1;
          const prevYearTracking = existing.trackingByYear[targetYear];
          byPlate.set(incoming.plate, {
            ...existing,
            trackingByYear: incoming.schedule
              ? {
                  ...existing.trackingByYear,
                  [targetYear]: {
                    status: prevYearTracking?.status ?? 'ABERTO',
                    customSchedule: incoming.schedule,
                  },
                }
              : existing.trackingByYear,
          });
        } else {
          addedCount += 1;
          byPlate.set(incoming.plate, {
            id: `veh-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            plate: incoming.plate,
            label: '',
            trackingByYear: incoming.schedule
              ? {
                  [targetYear]: {
                    status: 'ABERTO',
                    customSchedule: incoming.schedule,
                  },
                }
              : {},
          });
        }
      }

      return {
        ...prev,
        calendars: nextCalendars,
        vehicles: Array.from(byPlate.values()),
      };
    });

    if (payload.calendar) {
      setSelectedYear(payload.calendar.year);
    }

    if (addedCount > 0 && updatedCount > 0) {
      showToast(
        `${addedCount} placa(s) importada(s) e ${updatedCount} atualizada(s).`,
      );
    } else if (addedCount > 0) {
      showToast(
        `${addedCount} ${addedCount === 1 ? 'placa importada' : 'placas importadas'} para o acompanhamento.`,
      );
    } else if (updatedCount > 0) {
      showToast(`${updatedCount} placa(s) atualizada(s).`);
    } else if (payload.calendar) {
      showToast(`${payload.calendar.label} salvo com sucesso.`);
    }
  }

  if (!clientAllowed || serverError) {
    return (
      <Card className="luma-panel-enter mx-auto max-w-xl">
        <CardHeader>
          <div className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">
            <LockKeyIcon size={14} weight="duotone" aria-hidden="true" />
            Acesso restrito
          </div>
          <CardTitle className="text-xl">Licenciamento</CardTitle>
          <CardDescription>
            {serverError ||
              'Seu perfil atual não tem permissão para visualizar o módulo Financeiro.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground">
          Solicite liberação ao administrador do sistema se precisar acessar o
          calendário de licenciamento da frota.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Licenciamento
        </h1>
      </div>

      <MobileToast toast={toast} onDismiss={() => setToast(null)} />

      <Card className="gap-0 overflow-hidden rounded-2xl py-0 shadow-xs">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5">
          <div
            role="tablist"
            aria-label="Visualização do licenciamento"
            className="inline-flex max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-full bg-muted p-1 whitespace-nowrap"
          >
            {(
              [
                {
                  id: 'all',
                  label: 'Veículos',
                  count: evaluatedVehicles.length,
                  Icon: TruckIcon,
                  activeIconClass: 'text-primary',
                },
                {
                  id: 'window',
                  label: 'Em janela',
                  count: actionableVehicles.length,
                  Icon: WarningCircleIcon,
                  activeIconClass: 'text-amber-600',
                },
                {
                  id: 'settled',
                  label: 'Quitados',
                  count: settledVehicles.length,
                  Icon: CheckCircleIcon,
                  activeIconClass: 'text-emerald-600',
                },
                {
                  id: 'calendar',
                  label: 'Calendário',
                  count: activeCalendar.rules.length,
                  Icon: CalendarBlankIcon,
                  activeIconClass: 'text-primary',
                },
              ] as const
            ).map(({ id, label, count, Icon, activeIconClass }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(id)}
                  className={cn(
                    'inline-flex h-7.5 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] tracking-[-0.005em] whitespace-nowrap transition-all duration-150',
                    active
                      ? 'bg-card font-semibold text-foreground shadow-xs'
                      : 'font-medium text-foreground/65 hover:text-foreground',
                  )}
                >
                  <Icon
                    size={14}
                    weight={active ? 'fill' : 'regular'}
                    aria-hidden="true"
                    className={cn(
                      'transition-transform duration-150',
                      active
                        ? cn('scale-105', activeIconClass)
                        : 'text-muted-foreground/80',
                    )}
                  />
                  <span>{label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums transition-colors duration-150',
                      active
                        ? 'bg-muted text-foreground'
                        : 'bg-background/70 text-muted-foreground',
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {activeTab !== 'calendar' && state.vehicles.length > 0 && (
              <div className="luma-panel-enter relative w-44">
                <MagnifyingGlassIcon
                  size={14}
                  weight="bold"
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                  placeholder="Buscar placa..."
                  aria-label="Buscar placa ou veículo"
                  className="h-9 rounded-full bg-muted/65 pr-8 pl-8 text-xs shadow-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpar busca"
                    className="luma-panel-enter absolute top-1/2 right-2.5 grid size-5 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-background hover:text-foreground active:scale-90"
                  >
                    <XIcon size={11} weight="bold" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <CustomSelect
              id="licensing-year-select"
              label="Ano do calendário IPVA"
              variant="pill"
              hoverOpen
              portalToBody
              value={String(activeCalendar.year)}
              options={yearOptions}
              onChange={(nextYear) =>
                setSelectedYear(Number.parseInt(nextYear, 10))
              }
              triggerClassName="h-9 rounded-full bg-muted px-3.5 shadow-none hover:bg-muted/80"
            />

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setImportOpen(true)}
            >
              <UploadSimpleIcon size={14} weight="bold" aria-hidden="true" />
              Importar CSV
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingVehicle(null);
                setVehicleDialogOpen(true);
              }}
            >
              <PlusIcon size={14} weight="bold" aria-hidden="true" />
              Nova placa
            </Button>
          </div>
        </CardHeader>

        {activeTab === 'calendar' ? (
          <div key="calendar" className="luma-panel-enter overflow-x-auto">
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
                {activeCalendar.rules.map((rule, index) => {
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
        ) : state.vehicles.length === 0 ? (
          <div
            key="empty-fleet"
            className="luma-panel-enter flex flex-col items-center justify-center gap-3 border-t border-border/60 px-6 py-14 text-center"
          >
            <div className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
              <TruckIcon size={24} weight="duotone" aria-hidden="true" />
            </div>
            <div className="max-w-md space-y-1">
              <p className="text-sm font-semibold text-foreground">
                Nenhum veículo cadastrado no licenciamento
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Importe a planilha CSV do calendário IPVA com as placas da frota
                ou adicione uma placa manualmente para acompanhar as datas de
                Cota Única, parcelamento em 3x e licenciamento.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setImportOpen(true)}
              >
                <UploadSimpleIcon size={14} weight="bold" aria-hidden="true" />
                Importar planilha CSV
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setEditingVehicle(null);
                  setVehicleDialogOpen(true);
                }}
              >
                <PlusIcon size={14} weight="bold" aria-hidden="true" />
                Adicionar primeira placa
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  loadFictitiousLicensingDemo(activeCalendar.year);
                  showToast(
                    '5 veículos fictícios carregados para demonstração.',
                  );
                }}
              >
                Carregar exemplo fictício
              </Button>
            </div>
          </div>
        ) : (
          <div key={activeTab} className="luma-panel-enter overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border/80 bg-muted/35 text-[13px] font-medium text-muted-foreground">
                  <th className="w-px py-2.5 pr-3 pl-5 font-medium whitespace-nowrap">
                    Placa
                  </th>
                  <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                    Situação
                  </th>
                  <th className="px-3 py-2.5 font-medium whitespace-nowrap">
                    Próximo marco
                  </th>
                  <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                    Cota Única
                  </th>
                  <th className="px-3 py-2.5 font-medium whitespace-nowrap">
                    Parcelamento (3x)
                  </th>
                  <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                    Licenciamento
                  </th>
                  <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                    Acompanhamento
                  </th>
                  <th className="w-px py-2.5 pr-5 pl-3 font-medium whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/55">
                {filteredVehicles.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="luma-panel-enter px-5 py-10 text-center text-sm text-muted-foreground"
                    >
                      Nenhum veículo encontrado neste filtro.
                    </td>
                  </tr>
                ) : (
                  filteredVehicles.map(
                    (
                      { vehicle, trackingStatus, schedule, evaluation },
                      index,
                    ) => {
                      const quotas = schedule
                        ? [
                            { label: '1ª', date: schedule.quota1Date },
                            { label: '2ª', date: schedule.quota2Date },
                            { label: '3ª', date: schedule.quota3Date },
                          ]
                        : [];

                      return (
                        <tr
                          key={vehicle.id}
                          style={{
                            animationDelay: `${Math.min(index, 8) * 24}ms`,
                          }}
                          className="luma-row-enter transition-colors duration-150 hover:bg-muted/30"
                        >
                          <td className="py-3 pr-3 pl-5 align-middle whitespace-nowrap">
                            <span
                              title={vehicle.label || undefined}
                              className="font-semibold tracking-[0.02em] text-foreground tabular-nums"
                            >
                              {vehicle.plate}
                            </span>
                          </td>

                          <td className="px-3 py-3 align-middle whitespace-nowrap">
                            {evaluation ? (
                              <span
                                className={cn(
                                  'inline-flex h-7 items-center rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors duration-200',
                                  getStagePillClass(evaluation.stage),
                                )}
                              >
                                {evaluation.stageLabel}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                Sem regra
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-3 align-middle whitespace-nowrap tabular-nums">
                            {evaluation ? (
                              <div className="flex flex-col gap-0.5">
                                <span className="font-medium text-foreground">
                                  {formatDateBr(evaluation.nextMilestoneDate)}
                                  {evaluation.stage !== 'QUITADO' && (
                                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                      (
                                      {formatCountdownLabel(
                                        evaluation.daysUntilMilestone,
                                      )}
                                      )
                                    </span>
                                  )}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {evaluation.nextMilestoneLabel}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground/45">
                                —
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-3 align-middle whitespace-nowrap text-foreground/85 tabular-nums">
                            {schedule
                              ? formatDateBr(schedule.singleQuotaDate)
                              : '—'}
                          </td>

                          <td className="px-3 py-3 align-middle whitespace-nowrap">
                            {quotas.length > 0 ? (
                              <div className="flex items-center gap-1.5 tabular-nums">
                                {quotas.map((q) => {
                                  const isPast =
                                    trackingStatus !== 'QUITADO' &&
                                    q.date < todayIso;
                                  const isNext =
                                    trackingStatus !== 'QUITADO' &&
                                    evaluation?.nextMilestoneDate === q.date;
                                  return (
                                    <span
                                      key={q.label}
                                      title={`${q.label} Cota: ${formatDateBr(q.date)}`}
                                      className={cn(
                                        'inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-medium',
                                        isNext
                                          ? 'bg-primary/10 text-primary'
                                          : isPast
                                            ? 'bg-muted/60 text-muted-foreground/60 line-through'
                                            : 'bg-muted text-muted-foreground',
                                      )}
                                    >
                                      <span>{q.label}</span>
                                      <span>{formatShortDayMonth(q.date)}</span>
                                    </span>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground/45">
                                —
                              </span>
                            )}
                          </td>

                          <td className="px-3 py-3 align-middle font-semibold whitespace-nowrap text-foreground tabular-nums">
                            {schedule
                              ? formatDateBr(schedule.licensingDate)
                              : '—'}
                          </td>

                          <td className="px-3 py-3 align-middle whitespace-nowrap">
                            <CustomSelect
                              label={`Acompanhamento de ${vehicle.plate}`}
                              variant="chip"
                              hoverOpen={false}
                              portalToBody
                              value={trackingStatus}
                              options={trackingStatusOptions}
                              onChange={(nextStatus) =>
                                handleStatusChange(vehicle.id, nextStatus)
                              }
                              triggerClassName={cn(
                                'h-7 rounded-full px-3 text-xs font-medium hover:brightness-95',
                                getTrackingChipClass(trackingStatus),
                              )}
                            />
                          </td>

                          <td className="py-3 pr-5 pl-3 align-middle whitespace-nowrap">
                            {confirmRemoveId === vehicle.id ? (
                              <div className="luma-panel-enter flex items-center gap-1">
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="destructive"
                                  onClick={() => handleRemoveVehicle(vehicle)}
                                >
                                  Remover
                                </Button>
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="ghost"
                                  onClick={() => setConfirmRemoveId(null)}
                                >
                                  Não
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                {(() => {
                                  const originPrefix =
                                    getLicensingExpensePrefix(
                                      activeCalendar.year,
                                      vehicle.plate,
                                    );
                                  const launchedInExpenses =
                                    storedExpenses.some((exp) =>
                                      exp.id.startsWith(originPrefix),
                                    );

                                  if (launchedInExpenses) {
                                    return (
                                      <Link
                                        href="/financeiro/despesas"
                                        title="Ver lançamento em Despesas"
                                        className="group inline-flex h-7 items-center gap-1 rounded-full bg-muted px-2.5 text-xs font-medium text-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted/80 active:scale-[0.97]"
                                      >
                                        <span>Em Despesas</span>
                                        <ArrowUpRightIcon
                                          size={12}
                                          weight="bold"
                                          aria-hidden="true"
                                          className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                        />
                                      </Link>
                                    );
                                  }

                                  if (
                                    schedule &&
                                    trackingStatus !== 'QUITADO'
                                  ) {
                                    return (
                                      <button
                                        type="button"
                                        title={`Lançar IPVA ${activeCalendar.year} em Despesas`}
                                        onClick={() =>
                                          setLaunchTarget({ vehicle, schedule })
                                        }
                                        className="group inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-primary/10 px-2.5 text-xs font-medium text-primary transition-[background-color,color,transform] duration-150 hover:bg-primary/15 active:scale-[0.97]"
                                      >
                                        <span>Lançar</span>
                                        <ArrowUpRightIcon
                                          size={12}
                                          weight="bold"
                                          aria-hidden="true"
                                          className="transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                        />
                                      </button>
                                    );
                                  }

                                  return null;
                                })()}
                                <button
                                  type="button"
                                  aria-label={`Editar ${vehicle.plate}`}
                                  title="Editar identificação"
                                  onClick={() => {
                                    setEditingVehicle(vehicle);
                                    setVehicleDialogOpen(true);
                                  }}
                                  className="grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-90"
                                >
                                  <PencilSimpleIcon
                                    size={14}
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Remover ${vehicle.plate}`}
                                  title="Remover placa"
                                  onClick={() => setConfirmRemoveId(vehicle.id)}
                                  className="grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-destructive/10 hover:text-destructive active:scale-90"
                                >
                                  <TrashIcon size={14} aria-hidden="true" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    },
                  )
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-5 py-2.5 text-xs text-muted-foreground tabular-nums">
          <span>
            {activeTab === 'calendar'
              ? `${activeCalendar.rules.length} faixas no calendário IPVA ${activeCalendar.year}`
              : `Mostrando ${filteredVehicles.length} de ${state.vehicles.length} ${state.vehicles.length === 1 ? 'veículo' : 'veículos'}`}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {hasDemoVehicles && (
              <button
                type="button"
                onClick={() => {
                  clearFictitiousLicensingDemo();
                  showToast('Veículos fictícios de exemplo removidos.', 'info');
                }}
                className="luma-panel-enter inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-muted px-3 text-xs font-medium text-muted-foreground transition-[color,background-color,transform] duration-150 hover:text-foreground active:scale-[0.97]"
              >
                <XIcon size={12} weight="bold" aria-hidden="true" />
                Limpar exemplo
              </button>
            )}
            {state.vehicles.length > 0 && (
              <CustomSelect
                id="licensing-lead-days"
                label="Antecedência do aviso antes da 1ª Cota"
                variant="pill"
                hoverOpen
                portalToBody
                prefixLabel="Avisar:"
                value={String(state.leadDays)}
                options={leadDaysOptions}
                onChange={(val) =>
                  updateStoredLicensing((prev) => ({
                    ...prev,
                    leadDays: Number.parseInt(val, 10) || 30,
                  }))
                }
                triggerClassName="h-8 rounded-full bg-muted px-3 shadow-none hover:bg-muted/80"
              />
            )}
          </div>
        </div>
      </Card>

      <LicensingVehicleDialog
        open={vehicleDialogOpen}
        vehicle={editingVehicle}
        calendar={activeCalendar}
        existingPlates={existingPlateSet}
        onOpenChange={setVehicleDialogOpen}
        onSave={handleSaveVehicle}
      />

      <LicensingImportDialog
        open={importOpen}
        activeCalendar={activeCalendar}
        existingPlates={existingPlateSet}
        onOpenChange={setImportOpen}
        onImport={handleImportSpreadsheet}
      />

      <LicensingLaunchExpenseDialog
        open={Boolean(launchTarget)}
        vehicle={launchTarget?.vehicle ?? null}
        year={activeCalendar.year}
        schedule={launchTarget?.schedule ?? null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setLaunchTarget(null);
        }}
        onLaunched={({ mode, count }) => {
          if (!launchTarget) return;
          if (mode === 'PARCELADO_3X') {
            handleStatusChange(launchTarget.vehicle.id, 'PARCELADO');
          }
          showToast(
            `${count} ${count === 1 ? 'despesa lançada' : 'despesas lançadas'} em Despesas para ${launchTarget.vehicle.plate}.`,
          );
        }}
      />
    </div>
  );
}
