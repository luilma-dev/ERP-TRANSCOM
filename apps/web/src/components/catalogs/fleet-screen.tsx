'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import {
  ArrowCounterClockwiseIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpDownIcon,
  CaretUpIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  PrinterIcon,
  TrashIcon,
  TruckIcon,
  XIcon,
} from '@phosphor-icons/react';
import { FleetVehicleDialog } from '@/components/catalogs/fleet-vehicle-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  MobileToast,
  type MobileToastData,
} from '@/components/ui/mobile-toast';
import {
  clearFictitiousFleetDemo,
  DEFAULT_FLEET_JSON,
  DEMO_FLEET_ID_PREFIX,
  FLEET_VEHICLE_TYPE_LABELS,
  formatPlateDisplay,
  loadFictitiousFleetDemo,
  parseFleetRaw,
  readFleetRaw,
  subscribeFleet,
  updateStoredFleet,
  type FleetVehicle,
  type FleetVehicleDraft,
} from '@/lib/fleet-registry';
import { cn } from '@/lib/utils';

type SortKey = 'plate' | 'type' | 'client' | 'driver' | 'helper' | 'mileageKm';
type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 10;
const kmFormatter = new Intl.NumberFormat('pt-BR');

const columns: {
  key: SortKey;
  label: string;
  align?: 'right';
  className?: string;
}[] = [
  { key: 'plate', label: 'Placa', className: 'w-28' },
  { key: 'type', label: 'Tipo', className: 'w-28' },
  { key: 'client', label: 'Cliente' },
  { key: 'driver', label: 'Motorista' },
  { key: 'helper', label: 'Ajudante' },
  { key: 'mileageKm', label: 'Km rodado', align: 'right', className: 'w-32' },
];

function normalizeSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function FleetScreen() {
  const raw = useSyncExternalStore(
    subscribeFleet,
    readFleetRaw,
    () => DEFAULT_FLEET_JSON,
  );
  const vehicles = useMemo(() => parseFleetRaw(raw), [raw]);

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: 'plate',
    dir: 'asc',
  });
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<FleetVehicle | null>(null);
  const [toast, setToast] = useState<MobileToastData | null>(null);

  function showToast(
    message: string,
    tone: 'success' | 'info' = 'success',
    action?: MobileToastData['action'],
  ) {
    setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message, tone, action }));
  }

  const existingPlates = useMemo(
    () => new Set(vehicles.map((v) => v.plate)),
    [vehicles],
  );
  const hasDemo = vehicles.some((v) => v.id.startsWith(DEMO_FLEET_ID_PREFIX));

  const filtered = useMemo(() => {
    const tokens = normalizeSearch(query.trim()).split(/\s+/).filter(Boolean);
    const rows = vehicles.filter((v) => {
      if (tokens.length === 0) return true;
      const haystack = normalizeSearch(
        [
          v.plate,
          formatPlateDisplay(v.plate),
          FLEET_VEHICLE_TYPE_LABELS[v.type],
          v.client,
          v.driver,
          v.helper,
          String(v.mileageKm),
        ].join(' '),
      );
      return tokens.every((token) => haystack.includes(token));
    });
    return rows.toSorted((a, b) => {
      const cmp =
        sort.key === 'mileageKm'
          ? a.mileageKm - b.mileageKm
          : sort.key === 'type'
            ? FLEET_VEHICLE_TYPE_LABELS[a.type].localeCompare(
                FLEET_VEHICLE_TYPE_LABELS[b.type],
                'pt-BR',
              )
            : a[sort.key].localeCompare(b[sort.key], 'pt-BR');
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [vehicles, query, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  function toggleSort(key: SortKey) {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' },
    );
    setPage(1);
  }

  function handleSave(draft: FleetVehicleDraft) {
    if (draft.id) {
      const id = draft.id;
      updateStoredFleet((prev) =>
        prev.map((v) => (v.id === id ? { ...v, ...draft, id } : v)),
      );
      showToast(`Veículo ${formatPlateDisplay(draft.plate)} atualizado.`);
    } else {
      updateStoredFleet((prev) => [
        {
          ...draft,
          id: `fleet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        },
        ...prev,
      ]);
      showToast(`Veículo ${formatPlateDisplay(draft.plate)} cadastrado.`);
    }
  }

  function handleDelete(vehicle: FleetVehicle) {
    const index = vehicles.findIndex((v) => v.id === vehicle.id);
    updateStoredFleet((prev) => prev.filter((v) => v.id !== vehicle.id));
    showToast(
      `Veículo ${formatPlateDisplay(vehicle.plate)} excluído.`,
      'info',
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
          updateStoredFleet((prev) => {
            if (prev.some((v) => v.id === vehicle.id)) return prev;
            const next = [...prev];
            next.splice(Math.max(0, index), 0, vehicle);
            return next;
          });
          showToast(`Veículo ${formatPlateDisplay(vehicle.plate)} restaurado.`);
        },
      },
    );
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Veículos
        </h1>
      </div>

      <MobileToast toast={toast} onDismiss={() => setToast(null)} />

      <Card className="gap-0 overflow-hidden py-0 print:ring-0">
        {/* CommandBar */}
        <div className="flex flex-col gap-3 border-b border-border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <PlusIcon size={15} weight="bold" aria-hidden="true" />
              Novo veículo
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
              disabled={filtered.length === 0}
            >
              <PrinterIcon size={15} weight="regular" aria-hidden="true" />
              Imprimir
            </Button>
          </div>

          <div className="relative w-full sm:w-72">
            <MagnifyingGlassIcon
              weight="regular"
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.currentTarget.value);
                setPage(1);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && query) {
                  event.preventDefault();
                  setQuery('');
                }
              }}
              placeholder="Filtro rápido"
              aria-label="Filtrar veículos por placa, cliente, motorista ou ajudante"
              className={cn(
                'glass-search-input h-9 pl-9 text-xs',
                query && 'pr-8',
              )}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpar filtro"
                className="luma-check-pop absolute top-1/2 right-2.5 grid size-5 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color] duration-150 hover:bg-muted hover:text-foreground"
              >
                <XIcon size={11} weight="bold" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {vehicles.length === 0 ? (
          <div className="luma-fade-enter flex flex-col items-center gap-3 px-5 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <TruckIcon size={24} weight="duotone" aria-hidden="true" />
            </span>
            <div className="grid gap-1">
              <p className="font-heading text-[15px] font-semibold text-foreground">
                Nenhum veículo cadastrado
              </p>
              <p className="text-xs text-muted-foreground">
                Cadastre a frota com placa, tipo, cliente e equipe responsável.
              </p>
            </div>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setDialogOpen(true);
                }}
              >
                <PlusIcon size={14} weight="bold" aria-hidden="true" />
                Novo veículo
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  loadFictitiousFleetDemo();
                  showToast('Frota fictícia carregada para demonstração.');
                }}
              >
                Carregar exemplo fictício
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="fluent-no-scrollbar overflow-x-auto">
              <table className="w-full min-w-215 border-collapse text-[13px]">
                <thead>
                  <tr className="surface-band border-b border-border">
                    {columns.map((col) => {
                      const active = sort.key === col.key;
                      const SortIcon = !active
                        ? CaretUpDownIcon
                        : sort.dir === 'asc'
                          ? CaretUpIcon
                          : CaretDownIcon;
                      return (
                        <th
                          key={col.key}
                          scope="col"
                          aria-sort={
                            active
                              ? sort.dir === 'asc'
                                ? 'ascending'
                                : 'descending'
                              : 'none'
                          }
                          className={cn(
                            'px-3 py-0 first:pl-5',
                            col.align === 'right' ? 'text-right' : 'text-left',
                            col.className,
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleSort(col.key)}
                            className={cn(
                              'group/sort inline-flex h-10 cursor-pointer items-center gap-1.5 text-xs whitespace-nowrap transition-colors duration-150',
                              col.align === 'right' && 'flex-row-reverse',
                              active
                                ? 'font-semibold text-foreground'
                                : 'font-medium text-muted-foreground hover:text-foreground',
                            )}
                          >
                            <span>{col.label}</span>
                            <SortIcon
                              size={12}
                              weight="bold"
                              aria-hidden="true"
                              className={cn(
                                'shrink-0 transition-opacity duration-150 print:hidden',
                                active
                                  ? 'text-primary'
                                  : 'opacity-40 group-hover/sort:opacity-80',
                              )}
                            />
                          </button>
                        </th>
                      );
                    })}
                    <th
                      scope="col"
                      className="w-24 px-3 pr-5 text-right text-xs font-medium text-muted-foreground print:hidden"
                    >
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody
                  key={`${currentPage}-${sort.key}-${sort.dir}-${query}`}
                  className="divide-y divide-border/70"
                >
                  {pageRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length + 1}
                        className="px-5 py-12 text-center text-xs text-muted-foreground"
                      >
                        Nenhum veículo encontrado para “{query}”.
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((v, index) => (
                      <tr
                        key={v.id}
                        style={{
                          animationDelay: `${Math.min(index, 8) * 18}ms`,
                        }}
                        className="luma-fade-enter group/row transition-colors duration-150 hover:bg-muted/40"
                      >
                        <td className="py-3 pr-3 pl-5 align-middle">
                          <span className="font-semibold text-foreground tabular-nums">
                            {formatPlateDisplay(v.plate)}
                          </span>
                        </td>
                        <td className="px-3 py-3 align-middle">
                          <span className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-[11px] font-semibold text-foreground/80">
                            {FLEET_VEHICLE_TYPE_LABELS[v.type]}
                          </span>
                        </td>
                        <td className="px-3 py-3 align-middle text-foreground">
                          {v.client}
                        </td>
                        <td className="px-3 py-3 align-middle text-foreground">
                          {v.driver}
                        </td>
                        <td className="px-3 py-3 align-middle text-muted-foreground">
                          {v.helper || '—'}
                        </td>
                        <td className="px-3 py-3 text-right align-middle font-medium text-foreground tabular-nums">
                          {kmFormatter.format(v.mileageKm)}{' '}
                          <span className="text-xs font-normal text-muted-foreground">
                            km
                          </span>
                        </td>
                        <td className="py-3 pr-5 pl-3 align-middle print:hidden">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(v);
                                setDialogOpen(true);
                              }}
                              aria-label={`Editar ${formatPlateDisplay(v.plate)}`}
                              title="Editar"
                              className="grid size-8 cursor-pointer place-items-center rounded-4xl text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-primary/10 hover:text-primary active:scale-90"
                            >
                              <PencilSimpleIcon
                                size={15}
                                weight="regular"
                                aria-hidden="true"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(v)}
                              aria-label={`Excluir ${formatPlateDisplay(v.plate)}`}
                              title="Excluir"
                              className="grid size-8 cursor-pointer place-items-center rounded-4xl text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-destructive/10 hover:text-destructive active:scale-90"
                            >
                              <TrashIcon
                                size={15}
                                weight="regular"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Rodapé com contagem e paginação */}
            <div className="flex flex-col gap-3 border-t border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
              <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
                <span>
                  {filtered.length === 0
                    ? '0 registros'
                    : `${startIndex + 1}–${startIndex + pageRows.length} de ${filtered.length} ${filtered.length === 1 ? 'registro' : 'registros'}`}
                </span>
                {hasDemo && (
                  <button
                    type="button"
                    onClick={() => {
                      clearFictitiousFleetDemo();
                      setPage(1);
                      showToast('Exemplo fictício removido.', 'info');
                    }}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-4xl px-2.5 font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                  >
                    <XIcon size={11} weight="bold" aria-hidden="true" />
                    Limpar exemplo
                  </button>
                )}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Paginação"
                  className="inline-flex items-stretch self-start overflow-hidden rounded-4xl border border-border bg-input/30 sm:self-auto"
                >
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    aria-label="Página anterior"
                    className="grid h-8 w-9 cursor-pointer place-items-center text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <CaretLeftIcon size={13} weight="bold" aria-hidden="true" />
                  </button>
                  <span
                    aria-hidden="true"
                    className="w-px self-stretch bg-border"
                  />
                  <div className="flex items-center gap-0.5 px-1">
                    {pageNumbers.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPage(n)}
                        aria-current={n === currentPage ? 'page' : undefined}
                        className={cn(
                          'h-6.5 min-w-6.5 cursor-pointer rounded-full px-2 text-xs font-semibold tabular-nums transition-[background-color,color] duration-150',
                          n === currentPage
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <span
                    aria-hidden="true"
                    className="w-px self-stretch bg-border"
                  />
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    aria-label="Próxima página"
                    className="grid h-8 w-9 cursor-pointer place-items-center text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    <CaretRightIcon
                      size={13}
                      weight="bold"
                      aria-hidden="true"
                    />
                  </button>
                </nav>
              )}
            </div>
          </>
        )}
      </Card>

      <FleetVehicleDialog
        open={dialogOpen}
        vehicle={editing}
        existingPlates={existingPlates}
        onOpenChange={(next) => {
          setDialogOpen(next);
          if (!next) setEditing(null);
        }}
        onSave={handleSave}
      />
    </div>
  );
}
