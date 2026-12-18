'use client';

import { useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import {
  CalendarBlankIcon,
  CheckCircleIcon,
  CheckIcon,
  FileCsvIcon,
  TruckIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { formatDateBr } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import {
  parseLicensingSpreadsheet,
  resolveVehicleSchedule,
  type LicensingCalendar,
  type ParsedLicensingImport,
  type VehicleYearSchedule,
} from '@/lib/vehicle-licensing';

async function readCsvText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  if (utf8.includes('\uFFFD')) {
    return new TextDecoder('windows-1252').decode(buffer);
  }
  return utf8;
}

/**
 * Modal de importação de planilhas CSV de IPVA e licenciamento.
 * Aceita a tabela anual de calendário, a lista de placas ou ambos juntos.
 */
export function LicensingImportDialog({
  open,
  activeCalendar,
  existingPlates,
  onOpenChange,
  onImport,
}: {
  open: boolean;
  activeCalendar: LicensingCalendar;
  existingPlates: Set<string>;
  onOpenChange: (nextOpen: boolean) => void;
  onImport: (payload: {
    calendar: LicensingCalendar | null;
    vehicles: {
      plate: string;
      schedule: VehicleYearSchedule | null;
      year: number | null;
    }[];
  }) => void;
}) {
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState<ParsedLicensingImport | null>(null);
  const [importCalendar, setImportCalendar] = useState(true);
  const [selectedPlates, setSelectedPlates] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  function resetState() {
    setFileName('');
    setParsed(null);
    setImportCalendar(true);
    setSelectedPlates(new Set());
    setIsDragging(false);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) resetState();
    onOpenChange(nextOpen);
  }

  function openPicker() {
    if (!fileInputRef.current) return;
    fileInputRef.current.value = '';
    fileInputRef.current.click();
  }

  async function processFile(file: File) {
    setError('');
    if (file.name.toLowerCase().endsWith('.xlsx')) {
      setError(
        'Salve ou exporte a aba no formato CSV (.csv) antes de selecionar o arquivo.',
      );
      return;
    }

    const text = await readCsvText(file);
    const result = parseLicensingSpreadsheet(text);
    if (!result.calendar && result.vehicles.length === 0) {
      setError(
        'Não encontramos tabela de calendário IPVA nem placas válidas neste CSV.',
      );
      return;
    }

    setFileName(file.name);
    setParsed(result);
    setImportCalendar(Boolean(result.calendar));
    setSelectedPlates(new Set(result.vehicles.map((v) => v.plate)));
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    try {
      await processFile(file);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function togglePlate(plate: string) {
    setSelectedPlates((prev) => {
      const next = new Set(prev);
      if (next.has(plate)) next.delete(plate);
      else next.add(plate);
      return next;
    });
  }

  function toggleAllPlates() {
    if (!parsed) return;
    if (selectedPlates.size === parsed.vehicles.length) {
      setSelectedPlates(new Set());
    } else {
      setSelectedPlates(new Set(parsed.vehicles.map((v) => v.plate)));
    }
  }

  const effectiveCalendar =
    importCalendar && parsed?.calendar ? parsed.calendar : activeCalendar;

  const chosenVehicles =
    parsed?.vehicles.filter((v) => selectedPlates.has(v.plate)) ?? [];
  const canConfirm =
    Boolean(parsed) &&
    ((importCalendar && Boolean(parsed?.calendar)) ||
      chosenVehicles.length > 0);

  function handleConfirm() {
    if (!parsed || !canConfirm) return;
    onImport({
      calendar: importCalendar ? parsed.calendar : null,
      vehicles: chosenVehicles,
    });
    handleOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="luma-dialog-backdrop fixed inset-0 z-50 bg-foreground/15 backdrop-blur-sm" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Popup
            className={cn(
              'luma-dialog-popup glass-surface flex max-h-[88vh] w-full flex-col overflow-hidden rounded-xl outline-none',
              parsed ? 'max-w-4xl' : 'max-w-lg',
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv,text/plain"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-6 py-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-foreground">
                  <UploadSimpleIcon
                    size={16}
                    weight="regular"
                    aria-hidden="true"
                  />
                </div>
                <Dialog.Title className="text-base font-semibold tracking-tight text-foreground">
                  Importar calendário e placas
                </Dialog.Title>
                {fileName && (
                  <span className="inline-flex max-w-64 items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
                    <FileCsvIcon
                      size={14}
                      weight="duotone"
                      aria-hidden="true"
                      className="shrink-0 text-primary"
                    />
                    <span className="truncate">{fileName}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {parsed && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={openPicker}
                  >
                    <UploadSimpleIcon
                      size={14}
                      weight="regular"
                      aria-hidden="true"
                    />
                    Trocar CSV
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => handleOpenChange(false)}
                  aria-label="Fechar"
                  className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
                >
                  <XIcon size={16} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!isDragging) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setIsDragging(false);
                const dropped = event.dataTransfer.files?.[0];
                if (dropped) void processFile(dropped);
              }}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              {!parsed && (
                <div className="grid gap-3 p-6">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={openPicker}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openPicker();
                      }
                    }}
                    className={cn(
                      'luma-panel-enter flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl px-5 py-8 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                      isDragging
                        ? 'bg-primary/10 text-foreground'
                        : 'bg-muted/45 text-muted-foreground hover:bg-muted/65',
                    )}
                  >
                    <div className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                      <FileCsvIcon
                        size={22}
                        weight="duotone"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-foreground">
                        Arraste a planilha CSV de IPVA aqui ou escolha o arquivo
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Lê o calendário por final de placa, a lista de placas da
                        frota, ou os dois no mesmo arquivo.
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={(event) => {
                        event.stopPropagation();
                        openPicker();
                      }}
                    >
                      <UploadSimpleIcon
                        size={14}
                        weight="regular"
                        aria-hidden="true"
                      />
                      Selecionar CSV
                    </Button>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="luma-panel-enter flex items-center gap-2 rounded-2xl bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive"
                    >
                      <WarningCircleIcon
                        size={15}
                        weight="duotone"
                        aria-hidden="true"
                        className="shrink-0"
                      />
                      <span>{error}</span>
                    </div>
                  )}
                </div>
              )}

              {parsed && (
                <div className="luma-panel-enter flex min-h-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-2.5 px-6 py-3">
                    {parsed.calendar && (
                      <button
                        type="button"
                        onClick={() => setImportCalendar((prev) => !prev)}
                        className={cn(
                          'inline-flex h-8 cursor-pointer items-center gap-2 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97]',
                          importCalendar
                            ? 'bg-primary/10 text-primary'
                            : 'bg-muted text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <CalendarBlankIcon
                          size={14}
                          weight="duotone"
                          aria-hidden="true"
                        />
                        <span>
                          {parsed.calendar.label} (
                          {parsed.calendar.rules.length} faixas)
                        </span>
                        {importCalendar && (
                          <CheckCircleIcon
                            size={14}
                            weight="duotone"
                            aria-hidden="true"
                            className="luma-check-pop"
                          />
                        )}
                      </button>
                    )}

                    {parsed.vehicles.length > 0 && (
                      <span className="inline-flex h-8 items-center gap-2 rounded-full bg-muted px-3.5 text-xs font-medium text-foreground tabular-nums">
                        <TruckIcon
                          size={14}
                          weight="duotone"
                          aria-hidden="true"
                          className="text-muted-foreground"
                        />
                        {selectedPlates.size} de {parsed.vehicles.length} placas
                        selecionadas
                      </span>
                    )}
                  </div>

                  {parsed.vehicles.length > 0 ? (
                    <div className="min-h-0 flex-1 overflow-auto border-t border-border/60">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead className="luma-table-head sticky top-0 z-10 text-muted-foreground">
                          <tr className="border-b border-border/60">
                            <th className="w-px py-2.5 pr-2 pl-6 text-center">
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={
                                  selectedPlates.size === parsed.vehicles.length
                                }
                                aria-label="Selecionar todas as placas"
                                onClick={toggleAllPlates}
                                className={cn(
                                  'mx-auto grid size-4.5 cursor-pointer place-items-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-90',
                                  selectedPlates.size === parsed.vehicles.length
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted hover:bg-foreground/15',
                                )}
                              >
                                <CheckIcon
                                  size={10}
                                  weight="bold"
                                  aria-hidden="true"
                                  className={cn(
                                    'transition-opacity',
                                    selectedPlates.size ===
                                      parsed.vehicles.length
                                      ? 'luma-check-pop opacity-100'
                                      : 'opacity-0',
                                  )}
                                />
                              </button>
                            </th>
                            <th className="px-3 py-2.5 font-medium">Placa</th>
                            <th className="px-3 py-2.5 font-medium">
                              Cota Única
                            </th>
                            <th className="px-3 py-2.5 font-medium">1ª Cota</th>
                            <th className="px-3 py-2.5 font-medium">2ª Cota</th>
                            <th className="px-3 py-2.5 font-medium">3ª Cota</th>
                            <th className="px-3 py-2.5 font-medium">
                              Licenciamento
                            </th>
                            <th className="py-2.5 pr-6 pl-3 font-medium">
                              Situação
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/55 tabular-nums">
                          {parsed.vehicles.map((item, index) => {
                            const checked = selectedPlates.has(item.plate);
                            const alreadyExists = existingPlates.has(
                              item.plate,
                            );
                            const schedule = resolveVehicleSchedule(
                              item.plate,
                              effectiveCalendar,
                              item.schedule ?? undefined,
                            );
                            return (
                              <tr
                                key={item.plate}
                                style={{
                                  animationDelay: `${Math.min(index, 8) * 20}ms`,
                                }}
                                className={cn(
                                  'luma-row-enter transition-[background-color,opacity] duration-150 hover:bg-muted/30',
                                  !checked && 'opacity-50',
                                )}
                              >
                                <td className="w-px py-2.5 pr-2 pl-6 text-center">
                                  <button
                                    type="button"
                                    role="checkbox"
                                    aria-checked={checked}
                                    aria-label={`Selecionar placa ${item.plate}`}
                                    onClick={() => togglePlate(item.plate)}
                                    className={cn(
                                      'mx-auto grid size-4.5 cursor-pointer place-items-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-90',
                                      checked
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-muted hover:bg-foreground/15',
                                    )}
                                  >
                                    <CheckIcon
                                      size={10}
                                      weight="bold"
                                      aria-hidden="true"
                                      className={cn(
                                        'transition-opacity',
                                        checked
                                          ? 'luma-check-pop opacity-100'
                                          : 'opacity-0',
                                      )}
                                    />
                                  </button>
                                </td>
                                <td className="px-3 py-2.5 text-[13px] font-medium tracking-[0.02em] text-foreground">
                                  {item.plate}
                                </td>
                                <td className="px-3 py-2.5 text-muted-foreground">
                                  {schedule
                                    ? formatDateBr(schedule.singleQuotaDate)
                                    : '—'}
                                </td>
                                <td className="px-3 py-2.5 text-muted-foreground">
                                  {schedule
                                    ? formatDateBr(schedule.quota1Date)
                                    : '—'}
                                </td>
                                <td className="px-3 py-2.5 text-muted-foreground">
                                  {schedule
                                    ? formatDateBr(schedule.quota2Date)
                                    : '—'}
                                </td>
                                <td className="px-3 py-2.5 text-muted-foreground">
                                  {schedule
                                    ? formatDateBr(schedule.quota3Date)
                                    : '—'}
                                </td>
                                <td className="px-3 py-2.5 font-semibold text-foreground">
                                  {schedule
                                    ? formatDateBr(schedule.licensingDate)
                                    : '—'}
                                </td>
                                <td className="py-2.5 pr-6 pl-3">
                                  <span
                                    className={cn(
                                      'inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-medium',
                                      alreadyExists
                                        ? 'status-pill-neutral'
                                        : 'status-pill-paid',
                                    )}
                                  >
                                    {alreadyExists ? 'Atualizar' : 'Nova placa'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="border-t border-border/60 px-6 py-8 text-center text-sm text-muted-foreground">
                      Apenas o calendário anual foi encontrado neste arquivo.
                      Clique em importar para salvar as faixas de vencimento.
                    </div>
                  )}
                </div>
              )}
            </div>

            {parsed && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-6 py-3.5">
                <span className="text-xs text-muted-foreground">
                  Placas já cadastradas são atualizadas sem duplicar registros.
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenChange(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    disabled={!canConfirm}
                    onClick={handleConfirm}
                  >
                    {chosenVehicles.length > 0
                      ? `Importar ${chosenVehicles.length} ${chosenVehicles.length === 1 ? 'placa' : 'placas'}`
                      : 'Salvar calendário'}
                  </Button>
                </div>
              </div>
            )}
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
