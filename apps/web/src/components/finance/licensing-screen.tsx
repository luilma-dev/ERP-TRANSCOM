'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  CalendarBlankIcon,
  CheckCircleIcon,
  ClockIcon,
  GearSixIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react';
import { LicensingCalendarView } from '@/components/finance/licensing-calendar-view';
import { LicensingImportDialog } from '@/components/finance/licensing-import-dialog';
import { LicensingLaunchExpenseDialog } from '@/components/finance/licensing-launch-expense-dialog';
import { LicensingVehicleDetail } from '@/components/finance/licensing-vehicle-card';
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
import { canSeeGroup, navigationGroups } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import {
  clearFictitiousLicensingDemo,
  DEFAULT_IPVA_2026_CALENDAR,
  DEFAULT_LICENSING_STATE_JSON,
  DEMO_VEHICLE_ID_PREFIX,
  evaluateLicensingAlert,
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
  type LicensingCalendar,
  type LicensingTrackingStatus,
  type TrackedVehicle,
  type VehicleYearSchedule,
} from '@/lib/vehicle-licensing';

type FleetScopeTab = 'all' | 'overdue' | 'attention' | 'settled';

const leadDaysOptions: CustomSelectOption<string>[] = [
  { value: '15', label: '15 dias antes' },
  { value: '30', label: '30 dias antes' },
  { value: '45', label: '45 dias antes' },
  { value: '60', label: '60 dias antes' },
];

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
  const [scopeTab, setScopeTab] = useState<FleetScopeTab>('all');
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(
    null,
  );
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [toast, setToast] = useState<MobileToastData | null>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    function handleOutside(event: MouseEvent) {
      if (
        settingsRef.current &&
        !settingsRef.current.contains(event.target as Node)
      ) {
        setSettingsOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setSettingsOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [settingsOpen]);

  const todayIso = getTodayIso();

  function showToast(
    message: string,
    tone: 'success' | 'info' = 'success',
    action?: MobileToastData['action'],
  ) {
    setToast((prev) => ({
      id: (prev?.id ?? 0) + 1,
      message,
      tone,
      action,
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
          label: `Ano ${cal.year}`,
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

  const overdueVehicles = useMemo(
    () =>
      evaluatedVehicles.filter((item) => item.evaluation?.stage === 'VENCIDO'),
    [evaluatedVehicles],
  );

  const openWindowVehicles = useMemo(
    () =>
      evaluatedVehicles.filter(
        (item) =>
          item.evaluation?.stage === 'JANELA_ABERTA' ||
          item.evaluation?.stage === 'EM_ANDAMENTO',
      ),
    [evaluatedVehicles],
  );

  const settledVehicles = useMemo(
    () =>
      evaluatedVehicles.filter((item) => item.evaluation?.stage === 'QUITADO'),
    [evaluatedVehicles],
  );

  const effectiveScope: FleetScopeTab =
    scopeTab === 'attention' && openWindowVehicles.length === 0
      ? 'all'
      : scopeTab === 'overdue' && overdueVehicles.length === 0
        ? 'all'
        : scopeTab === 'settled' && settledVehicles.length === 0
          ? 'all'
          : scopeTab;

  const filteredVehicles = useMemo(() => {
    const base =
      effectiveScope === 'overdue'
        ? overdueVehicles
        : effectiveScope === 'attention'
          ? openWindowVehicles
          : effectiveScope === 'settled'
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
    effectiveScope,
    overdueVehicles,
    openWindowVehicles,
    settledVehicles,
    evaluatedVehicles,
    query,
  ]);

  const activeItem = useMemo(() => {
    if (filteredVehicles.length === 0) return null;
    if (selectedVehicleId) {
      const match = filteredVehicles.find(
        (item) => item.vehicle.id === selectedVehicleId,
      );
      if (match) return match;
    }
    return filteredVehicles[0];
  }, [filteredVehicles, selectedVehicleId]);

  function handleSaveVehicle(plate: string) {
    if (editingVehicle) {
      updateStoredLicensing((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === editingVehicle.id ? { ...v, plate } : v,
        ),
      }));
      setSelectedVehicleId(editingVehicle.id);
      showToast(`Placa ${plate} atualizada.`);
      return;
    }

    const id = `veh-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newVehicle: TrackedVehicle = {
      id,
      plate,
      label: '',
      trackingByYear: {},
    };
    updateStoredLicensing((prev) => ({
      ...prev,
      vehicles: [...prev.vehicles, newVehicle],
    }));
    setSelectedVehicleId(id);
    showToast(`Placa ${plate} adicionada ao acompanhamento.`);
  }

  function applyVehicleStatus(
    vehicleId: string,
    status: LicensingTrackingStatus,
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
              status,
            },
          },
        };
      }),
    }));
  }

  function handleStatusChange(
    vehicleId: string,
    nextStatus: LicensingTrackingStatus,
  ) {
    const targetVehicle = state.vehicles.find((v) => v.id === vehicleId);
    if (!targetVehicle) return;
    const previousStatus: LicensingTrackingStatus =
      targetVehicle.trackingByYear[activeCalendar.year]?.status ?? 'EM_ABERTO';
    if (previousStatus === nextStatus) return;

    applyVehicleStatus(vehicleId, nextStatus);

    const statusLabel =
      nextStatus === 'QUITADO'
        ? 'Quitado'
        : nextStatus === 'PARCELADO'
          ? 'Parcelado 3x'
          : 'Em aberto';

    showToast(
      `${targetVehicle.plate}: situação alterada para ${statusLabel}.`,
      'success',
      {
        label: 'Desfazer',
        icon: (
          <ArrowCounterClockwiseIcon
            size={13}
            weight="bold"
            aria-hidden="true"
          />
        ),
        onClick: () => {
          applyVehicleStatus(vehicleId, previousStatus);
          showToast(`${targetVehicle.plate}: alteração desfeita.`, 'info');
        },
      },
    );
  }

  function handleRemoveVehicle(vehicle: TrackedVehicle) {
    updateStoredLicensing((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((v) => v.id !== vehicle.id),
    }));
    setConfirmRemoveId(null);
    if (selectedVehicleId === vehicle.id) {
      setSelectedVehicleId(null);
    }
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

  const activeItemLaunched = activeItem
    ? storedExpenses.some((exp) =>
        exp.id.startsWith(
          getLicensingExpensePrefix(
            activeCalendar.year,
            activeItem.vehicle.plate,
          ),
        ),
      )
    : false;

  return (
    <div className="luma-page-enter grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Licenciamento
        </h1>
      </div>

      <MobileToast toast={toast} onDismiss={() => setToast(null)} />

      {/* Painel unificado shadcn base-maia: CommandBar + Abas + Master-Detail */}
      <Card className="gap-0 overflow-visible py-0">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={() => {
                setEditingVehicle(null);
                setVehicleDialogOpen(true);
              }}
            >
              <PlusIcon size={15} weight="bold" aria-hidden="true" />
              Nova placa
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setImportOpen(true)}
            >
              <UploadSimpleIcon weight="regular" size={15} aria-hidden="true" />
              Importar CSV
            </Button>

            <Button
              type="button"
              variant={showCalendar ? 'secondary' : 'outline'}
              onClick={() => setShowCalendar((prev) => !prev)}
            >
              {showCalendar ? (
                <span
                  key="back"
                  className="luma-fade-enter inline-flex items-center gap-1.5"
                >
                  <ArrowLeftIcon
                    weight="regular"
                    size={15}
                    aria-hidden="true"
                    className="transition-transform duration-150 group-hover/button:-translate-x-0.5"
                  />
                  Voltar à frota
                </span>
              ) : (
                <span
                  key="calendar"
                  className="luma-fade-enter inline-flex items-center gap-1.5"
                >
                  <CalendarBlankIcon
                    weight="regular"
                    size={15}
                    aria-hidden="true"
                  />
                  Calendário IPVA
                </span>
              )}
            </Button>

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
            />

            <div ref={settingsRef} className="relative flex items-center">
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Configurações de alerta"
                title="Configurações de alerta"
                aria-expanded={settingsOpen}
                onClick={() => setSettingsOpen((prev) => !prev)}
                className="text-muted-foreground hover:text-foreground"
              >
                <GearSixIcon size={16} weight="regular" aria-hidden="true" />
              </Button>

              {settingsOpen && (
                <div className="luma-popover-enter luma-popover-shadow absolute top-11 left-0 z-30 w-72 origin-top-left overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground">
                  <div className="surface-band flex items-center gap-2.5 border-b border-border px-4 py-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <GearSixIcon
                        size={14}
                        weight="duotone"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-heading text-xs font-semibold text-foreground">
                      Configurações do módulo
                    </span>
                  </div>
                  <div className="grid gap-2 p-4">
                    <label
                      htmlFor="licensing-lead-days"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Avisar com antecedência
                    </label>
                    <CustomSelect
                      id="licensing-lead-days"
                      label="Antecedência do aviso antes da 1ª Cota"
                      portalToBody
                      value={String(state.leadDays)}
                      options={leadDaysOptions}
                      onChange={(val) => {
                        updateStoredLicensing((prev) => ({
                          ...prev,
                          leadDays: Number.parseInt(val, 10) || 30,
                        }));
                        setSettingsOpen(false);
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {!showCalendar && (
            <div className="luma-fade-enter relative w-full sm:w-64">
              <MagnifyingGlassIcon
                weight="regular"
                size={14}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && query) {
                    event.preventDefault();
                    setQuery('');
                  }
                }}
                placeholder="Buscar placa"
                aria-label="Buscar placa ou veículo"
                className={cn(
                  'glass-search-input h-9 pl-9 text-xs',
                  query && 'pr-8',
                )}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar busca"
                  className="luma-panel-enter absolute top-1/2 right-2.5 grid size-5 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-90"
                >
                  <XIcon size={11} weight="bold" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
        {showCalendar ? (
          <div
            key="calendar-wrap"
            className="luma-panel-enter overflow-hidden rounded-b-2xl"
          >
            <LicensingCalendarView
              calendar={activeCalendar}
              items={evaluatedVehicles}
              todayIso={todayIso}
              onSelectVehicle={(vehicleId) => {
                setScopeTab('all');
                setQuery('');
                setSelectedVehicleId(vehicleId);
                setShowCalendar(false);
              }}
            />
          </div>
        ) : state.vehicles.length === 0 ? (
          <div className="luma-panel-enter flex flex-col items-center gap-3 px-5 py-14 text-center text-sm text-muted-foreground">
            <span>Nenhum veículo cadastrado nesta sessão.</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                loadFictitiousLicensingDemo(activeCalendar.year);
                showToast('5 veículos fictícios carregados para demonstração.');
              }}
            >
              Carregar exemplo fictício
            </Button>
          </div>
        ) : (
          <div key="fleet" className="luma-panel-enter">
            {/* Faixa de abas shadcn base-maia */}
            <div
              role="tablist"
              aria-label="Filtrar frota por situação"
              className="surface-band flex flex-wrap items-center gap-1.5 border-b border-border px-4 py-2"
            >
              {(
                [
                  {
                    id: 'all' as const,
                    label: 'Todos',
                    count: evaluatedVehicles.length,
                    disabled: false,
                  },
                  {
                    id: 'overdue' as const,
                    label: 'Vencidos',
                    count: overdueVehicles.length,
                    disabled: overdueVehicles.length === 0,
                  },
                  {
                    id: 'attention' as const,
                    label: 'Em aberto',
                    count: openWindowVehicles.length,
                    disabled: openWindowVehicles.length === 0,
                  },
                  {
                    id: 'settled' as const,
                    label: 'Quitados',
                    count: settledVehicles.length,
                    disabled: settledVehicles.length === 0,
                  },
                ] as const
              ).map((tab) => {
                const active = effectiveScope === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    disabled={tab.disabled}
                    onClick={() => setScopeTab(tab.id)}
                    className={cn(
                      'inline-flex h-8.5 items-center gap-2 rounded-4xl px-3.5 text-[13px] transition-[background-color,color,box-shadow,transform] duration-150',
                      tab.disabled
                        ? 'cursor-default opacity-45'
                        : 'cursor-pointer active:scale-[0.98]',
                      active
                        ? 'bg-card font-semibold text-foreground shadow-xs'
                        : 'font-medium text-muted-foreground hover:bg-card/60 hover:text-foreground',
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold tabular-nums transition-colors',
                        active
                          ? tab.id === 'overdue'
                            ? 'bg-destructive text-white'
                            : tab.id === 'settled'
                              ? 'bg-[#1E9E5A] text-white'
                              : 'bg-primary text-primary-foreground'
                          : tab.id === 'overdue' && tab.count > 0
                            ? 'bg-destructive/14 text-destructive'
                            : tab.id === 'settled' && tab.count > 0
                              ? 'bg-[#1E9E5A]/14 text-[#1E9E5A]'
                              : tab.id === 'attention' && tab.count > 0
                                ? 'bg-primary/12 text-primary'
                                : 'bg-foreground/8 text-muted-foreground',
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Master-Detail contínuo dentro do mesmo Card */}
            <div className="grid overflow-hidden rounded-b-2xl lg:grid-cols-[310px_minmax(0,1fr)] lg:divide-x lg:divide-border">
              <div className="flex flex-col bg-card">
                {filteredVehicles.length === 0 ? (
                  <div className="px-5 py-10 text-center text-xs text-muted-foreground">
                    Nenhum veículo encontrado para “{query}”.
                  </div>
                ) : (
                  <ul
                    key={effectiveScope}
                    className="luma-fade-enter fluent-no-scrollbar max-h-135 divide-y divide-border/70 overflow-y-auto"
                  >
                    {filteredVehicles.map(({ vehicle, evaluation }) => {
                      const isSelected = activeItem?.vehicle.id === vehicle.id;
                      const isOverdue = evaluation?.stage === 'VENCIDO';
                      const isSettled = evaluation?.stage === 'QUITADO';
                      const isOpenWindow =
                        evaluation?.stage === 'JANELA_ABERTA';
                      const isInProgress = evaluation?.stage === 'EM_ANDAMENTO';

                      const shortSubtitle = isSettled
                        ? 'Quitado'
                        : isInProgress
                          ? 'Parcelado em andamento'
                          : isOpenWindow
                            ? 'Janela aberta'
                            : isOverdue
                              ? 'Licenciamento vencido'
                              : 'No prazo';

                      const StatusIcon = isSettled
                        ? CheckCircleIcon
                        : isInProgress
                          ? ArrowsClockwiseIcon
                          : isOpenWindow
                            ? ClockIcon
                            : isOverdue
                              ? WarningCircleIcon
                              : CalendarBlankIcon;

                      return (
                        <li key={vehicle.id} className="luma-fade-enter">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedVehicleId(vehicle.id);
                              setConfirmRemoveId(null);
                            }}
                            aria-current={isSelected ? 'true' : undefined}
                            title={`${vehicle.plate} · ${shortSubtitle}`}
                            className={cn(
                              'relative flex h-11 w-full cursor-pointer items-center justify-between gap-3 px-4 text-left transition-colors duration-150',
                              isSelected
                                ? isOverdue
                                  ? 'fluent-row-selected-danger'
                                  : isSettled
                                    ? 'fluent-row-selected-paid'
                                    : 'fluent-row-selected'
                                : 'bg-card hover:bg-muted/50',
                            )}
                          >
                            {isSelected && (
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'absolute top-1/2 left-0 h-5 w-0.75 -translate-y-1/2 rounded-full',
                                  isOverdue
                                    ? 'bg-destructive'
                                    : isSettled
                                      ? 'bg-[#1E9E5A]'
                                      : 'bg-primary',
                                )}
                              />
                            )}
                            <span
                              className={cn(
                                'min-w-0 truncate text-sm leading-tight',
                                isSelected
                                  ? 'font-semibold text-foreground'
                                  : 'font-medium text-foreground',
                              )}
                            >
                              {vehicle.plate}
                            </span>

                            <span className="flex shrink-0 items-center gap-2.5 text-muted-foreground">
                              <StatusIcon
                                size={15}
                                weight="regular"
                                aria-label={shortSubtitle}
                                className={cn(
                                  isSelected &&
                                    (isOverdue
                                      ? 'text-destructive'
                                      : isSettled
                                        ? 'text-[#1E9E5A]'
                                        : 'text-primary'),
                                )}
                              />
                              <span className="text-xs font-medium tabular-nums">
                                {evaluation
                                  ? formatShortDayMonth(
                                      evaluation.nextMilestoneDate,
                                    )
                                  : '—'}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {hasDemoVehicles && (
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-border bg-muted/35 px-4 py-2.5 text-[11px] text-muted-foreground">
                    <span>Exemplo fictício ativo</span>
                    <button
                      type="button"
                      onClick={() => {
                        clearFictitiousLicensingDemo();
                        setSelectedVehicleId(null);
                        showToast(
                          'Veículos fictícios de exemplo removidos.',
                          'info',
                        );
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <XIcon size={11} weight="bold" aria-hidden="true" />
                      Limpar
                    </button>
                  </div>
                )}
              </div>

              <div className="min-w-0 bg-card">
                {activeItem ? (
                  <LicensingVehicleDetail
                    vehicle={activeItem.vehicle}
                    trackingStatus={activeItem.trackingStatus}
                    schedule={activeItem.schedule}
                    evaluation={activeItem.evaluation}
                    calendar={activeCalendar}
                    todayIso={todayIso}
                    launchedInExpenses={activeItemLaunched}
                    confirmingRemove={confirmRemoveId === activeItem.vehicle.id}
                    onStatusChange={(nextStatus) =>
                      handleStatusChange(activeItem.vehicle.id, nextStatus)
                    }
                    onLaunch={() => {
                      if (activeItem.schedule) {
                        setLaunchTarget({
                          vehicle: activeItem.vehicle,
                          schedule: activeItem.schedule,
                        });
                      }
                    }}
                    onEdit={() => {
                      setEditingVehicle(activeItem.vehicle);
                      setVehicleDialogOpen(true);
                    }}
                    onRequestRemove={() =>
                      setConfirmRemoveId(activeItem.vehicle.id)
                    }
                    onConfirmRemove={() =>
                      handleRemoveVehicle(activeItem.vehicle)
                    }
                    onCancelRemove={() => setConfirmRemoveId(null)}
                  />
                ) : (
                  <div className="px-6 py-14 text-center text-sm text-muted-foreground">
                    Selecione um veículo na lista ao lado para acompanhar os
                    prazos.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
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
