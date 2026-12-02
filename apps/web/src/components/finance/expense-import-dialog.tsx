'use client';

import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Dialog } from '@base-ui/react/dialog';
import {
  ArrowsClockwiseIcon,
  ArrowsLeftRightIcon,
  BarcodeIcon,
  CalendarBlankIcon,
  CheckCircleIcon,
  CheckIcon,
  CreditCardIcon,
  EyeSlashIcon,
  FileCsvIcon,
  ListBulletsIcon,
  MoneyIcon,
  QrCodeIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react';
import {
  institutions,
  InstitutionIcon,
  type PaymentInstitutionKey,
} from '@/components/finance/payment-method-badge';
import {
  institutionKeys,
  paymentMethodOptions,
  type ExpenseDraft,
} from '@/components/finance/expense-form-dialog';
import { Button } from '@/components/ui/button';
import {
  CustomSelect,
  type CustomSelectOption,
} from '@/components/ui/custom-select';
import { StatusChip } from '@/components/ui/status-chip';
import {
  parseExpenseSpreadsheet,
  type ParsedImportRow,
  type ParsedQuinzenaBlock,
} from '@/lib/expense-spreadsheet-import';
import { formatCurrencyCents, formatDateBr } from '@/lib/navigation';
import { cn } from '@/lib/utils';

type PreviewFilter = 'ready' | 'alerts' | 'ignored' | 'all';

function getPaymentMethodIcon(method: string) {
  const iconClass = 'shrink-0 text-muted-foreground';
  switch (method) {
    case 'Boleto':
      return (
        <BarcodeIcon
          size={14}
          weight="duotone"
          className={iconClass}
          aria-hidden="true"
        />
      );
    case 'Pix':
      return (
        <QrCodeIcon
          size={14}
          weight="duotone"
          className="shrink-0 text-primary"
          aria-hidden="true"
        />
      );
    case 'Transferência bancária':
      return (
        <ArrowsLeftRightIcon
          size={14}
          weight="duotone"
          className={iconClass}
          aria-hidden="true"
        />
      );
    case 'Débito automático':
      return (
        <ArrowsClockwiseIcon
          size={14}
          weight="duotone"
          className={iconClass}
          aria-hidden="true"
        />
      );
    case 'Cartão de crédito':
    case 'Cartão de débito':
      return (
        <CreditCardIcon
          size={14}
          weight="duotone"
          className={iconClass}
          aria-hidden="true"
        />
      );
    case 'Dinheiro em espécie':
      return (
        <MoneyIcon
          size={14}
          weight="duotone"
          className={iconClass}
          aria-hidden="true"
        />
      );
    default:
      return null;
  }
}

const institutionSelectOptions: CustomSelectOption<PaymentInstitutionKey>[] =
  institutionKeys.map((key) => ({
    value: key,
    label: institutions[key].label,
    icon: <InstitutionIcon institution={key} size="sm" />,
  }));

const paymentMethodSelectOptions: CustomSelectOption<string>[] =
  paymentMethodOptions.map((method) => ({
    value: method,
    label: method,
    icon: getPaymentMethodIcon(method),
  }));

async function readSpreadsheetFileText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  if (utf8.includes('\uFFFD')) {
    return new TextDecoder('windows-1252').decode(buffer);
  }
  return utf8;
}

export function ExpenseImportDialog({
  open,
  existingExpenses,
  onOpenChange,
  onImport,
}: {
  open: boolean;
  existingExpenses: Pick<
    ExpenseDraft,
    'dueDate' | 'amountCents' | 'description' | 'installment'
  >[];
  onOpenChange: (open: boolean) => void;
  onImport: (drafts: ExpenseDraft[], periodLabel: string) => void;
}) {
  const [popupEl, setPopupEl] = useState<HTMLDivElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [blocks, setBlocks] = useState<ParsedQuinzenaBlock[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState('');
  const [filterMode, setFilterMode] = useState<PreviewFilter>('ready');
  const [defaultMethod, setDefaultMethod] = useState('Boleto');
  const [duplicatePrompt, setDuplicatePrompt] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<
    Partial<Record<PreviewFilter, HTMLButtonElement | null>>
  >({});
  const tabIndicatorRef = useRef<HTMLSpanElement>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const deferredFilter = useDeferredValue(filterMode);

  const selectedBlock = useMemo(
    () =>
      blocks.find((b) => b.blockId === selectedBlockId) ?? blocks[0] ?? null,
    [blocks, selectedBlockId],
  );

  function clearSpreadsheet() {
    setFileName('');
    setBlocks([]);
    setSelectedBlockId('');
    setFilterMode('ready');
    setDuplicatePrompt(false);
    setIsDragging(false);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      clearSpreadsheet();
    }
    onOpenChange(nextOpen);
  }

  function openFilePicker() {
    if (!fileInputRef.current) return;
    fileInputRef.current.value = '';
    fileInputRef.current.click();
  }

  function loadSpreadsheetContent(text: string, sourceLabel: string) {
    setError('');
    const yearMatch = /\b(20\d{2})\b/.exec(sourceLabel);
    const yearHint = yearMatch ? Number.parseInt(yearMatch[1], 10) : undefined;
    const parsed = parseExpenseSpreadsheet(text, existingExpenses, yearHint);
    if (parsed.length === 0) {
      setFileName('');
      setBlocks([]);
      setSelectedBlockId('');
      setDuplicatePrompt(false);
      setError(
        'Não encontramos linhas de contas a pagar nesse arquivo. Confira se está no formato CSV separado por vírgula, ponto e vírgula ou tabulação.',
      );
      return;
    }
    setFileName(sourceLabel);
    setBlocks(parsed);
    const firstWithValid =
      parsed.find((b) => b.rows.some((r) => r.include)) ?? parsed[0];
    setSelectedBlockId(firstWithValid.blockId);
    setFilterMode('ready');
    const hasDuplicates = firstWithValid.rows.some(
      (r) => !r.skipReason && r.amountCents > 0 && r.isDuplicateWarning,
    );
    setDuplicatePrompt(hasDuplicates);
  }

  async function importSpreadsheetFile(file: File) {
    if (file.name.toLowerCase().endsWith('.xlsx')) {
      setError(
        'Exporte ou salve a aba desejada no formato CSV (.csv) no Excel ou Google Planilhas antes de selecionar o arquivo.',
      );
      return;
    }

    const text = await readSpreadsheetFileText(file);
    loadSpreadsheetContent(text, file.name);
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    try {
      await importSpreadsheetFile(file);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function updateRow(
    rowKey: string,
    updater: (row: ParsedImportRow) => ParsedImportRow,
  ) {
    if (!selectedBlock) return;
    setBlocks((prev) =>
      prev.map((block) =>
        block.blockId !== selectedBlock.blockId
          ? block
          : {
              ...block,
              rows: block.rows.map((r) =>
                r.rowKey === rowKey ? updater(r) : r,
              ),
            },
      ),
    );
  }

  function handleNormalizeBlockYears() {
    if (!selectedBlock?.year) return;
    const targetYear = String(selectedBlock.year).padStart(4, '0');
    setBlocks((prev) =>
      prev.map((block) => {
        if (block.blockId !== selectedBlock.blockId) return block;
        return {
          ...block,
          rows: block.rows.map((row) => {
            if (!row.dueDate || row.dueDate.startsWith(`${targetYear}-`)) {
              return row;
            }
            const nextDue = `${targetYear}${row.dueDate.slice(4)}`;
            const nextPaid =
              row.paidDate && !row.paidDate.startsWith(`${targetYear}-`)
                ? `${targetYear}${row.paidDate.slice(4)}`
                : row.paidDate;
            return {
              ...row,
              dueDate: nextDue,
              paidDate: nextPaid,
              alerts: row.alerts.filter((a) => !a.startsWith('Ano ')),
            };
          }),
        };
      }),
    );
  }

  const blockRows = selectedBlock?.rows ?? [];
  const includedRows = blockRows.filter((r) => r.include && r.amountCents > 0);
  const readyRows = blockRows.filter((r) => !r.skipReason && r.amountCents > 0);
  const duplicateRows = readyRows.filter((r) => r.isDuplicateWarning);
  const ignoredRows = blockRows.filter(
    (r) => Boolean(r.skipReason) || r.amountCents <= 0,
  );
  const alertRows = readyRows.filter((r) => r.alerts.length > 0 || !r.dueDate);
  const mismatchYearCount = blockRows.filter(
    (r) =>
      r.include &&
      selectedBlock?.year &&
      r.dueDate &&
      !r.dueDate.startsWith(`${selectedBlock.year}-`),
  ).length;

  const selectedTotalCents = includedRows.reduce(
    (acc, r) => acc + r.amountCents,
    0,
  );

  const visibleRows =
    deferredFilter === 'ready'
      ? readyRows
      : deferredFilter === 'alerts'
        ? alertRows
        : deferredFilter === 'ignored'
          ? ignoredRows
          : blockRows;

  useLayoutEffect(() => {
    const indicator = tabIndicatorRef.current;
    const container = tablistRef.current;
    const activeButton = tabRefs.current[filterMode];
    if (!indicator || !container || !activeButton) return;

    const placeIndicator = () => {
      indicator.style.width = `${activeButton.offsetWidth}px`;
      indicator.style.height = `${activeButton.offsetHeight}px`;
      indicator.style.transform = `translate3d(${activeButton.offsetLeft}px, ${activeButton.offsetTop}px, 0)`;
      indicator.style.opacity = '1';
    };

    if (!indicator.dataset.ready) {
      indicator.style.transition = 'none';
      placeIndicator();
      void indicator.offsetWidth;
      indicator.style.transition = '';
      indicator.dataset.ready = 'true';
    } else {
      placeIndicator();
    }

    const observer = new ResizeObserver(placeIndicator);
    observer.observe(container);
    return () => observer.disconnect();
  }, [
    filterMode,
    selectedBlock?.blockId,
    duplicatePrompt,
    readyRows.length,
    alertRows.length,
    ignoredRows.length,
    blockRows.length,
  ]);

  useEffect(() => {
    if (tableScrollRef.current) {
      tableScrollRef.current.scrollTop = 0;
    }
  }, [deferredFilter, selectedBlock?.blockId]);

  const selectableVisible = visibleRows.filter((r) => r.amountCents > 0);
  const allVisibleSelected =
    selectableVisible.length > 0 && selectableVisible.every((r) => r.include);

  function handleToggleVisibleSelection() {
    if (!selectedBlock || selectableVisible.length === 0) return;
    const targetKeys = new Set(selectableVisible.map((r) => r.rowKey));
    const nextValue = !allVisibleSelected;
    setBlocks((prev) =>
      prev.map((block) =>
        block.blockId !== selectedBlock.blockId
          ? block
          : {
              ...block,
              rows: block.rows.map((r) =>
                targetKeys.has(r.rowKey) ? { ...r, include: nextValue } : r,
              ),
            },
      ),
    );
  }

  function handleConfirmImport() {
    if (!selectedBlock || includedRows.length === 0) return;

    const invalidDateRow = includedRows.find((r) => !r.dueDate);
    if (invalidDateRow) {
      setError(
        `A linha ${invalidDateRow.lineNumber} ("${invalidDateRow.description}") está sem data válida. Corrija ou desmarque antes de confirmar.`,
      );
      return;
    }

    const drafts: ExpenseDraft[] = includedRows.map((row) => {
      const method =
        row.institution === 'dinheiro'
          ? 'Dinheiro em espécie'
          : row.explicitPaymentMethod
            ? row.paymentMethod
            : defaultMethod;

      return {
        dueDate: row.dueDate,
        amountCents: row.amountCents,
        installment: row.installment,
        description: row.description,
        details: row.details,
        status: row.status,
        institution: row.institution,
        paymentMethod: method,
        discountCents: 0,
        interestCents: 0,
        fineCents: 0,
        paidDate: row.status === 'PAGO' ? row.paidDate || row.dueDate : null,
        paidAmountCents: row.status === 'PAGO' ? row.amountCents : 0,
      };
    });

    onImport(drafts, selectedBlock.dominantLabel);
    handleDialogOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleDialogOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="luma-dialog-backdrop fixed inset-0 z-50 bg-foreground/25 backdrop-blur-[1px]" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex overflow-y-auto p-4">
          <Dialog.Popup
            ref={setPopupEl}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setIsDragging(false);
              }
            }}
            onDrop={async (event) => {
              event.preventDefault();
              setIsDragging(false);
              const file = event.dataTransfer.files?.[0];
              if (file) {
                await importSpreadsheetFile(file);
              }
            }}
            className={cn(
              'luma-dialog-popup relative mx-auto my-auto flex w-full flex-col overflow-hidden rounded-4xl bg-card outline-none',
              selectedBlock && !duplicatePrompt
                ? 'h-[min(90dvh,780px)] max-w-6xl'
                : 'max-h-[90dvh] max-w-md',
              isDragging && 'ring-2 ring-primary/40',
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Cabeçalho unificado com seleção e troca de arquivo */}
            <div
              className={cn(
                'flex items-center justify-between gap-3 pt-5 pb-3',
                selectedBlock && !duplicatePrompt ? 'px-7' : 'px-6',
              )}
            >
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
                <Dialog.Title className="shrink-0 text-lg font-semibold tracking-tight text-foreground">
                  {selectedBlock && duplicatePrompt
                    ? duplicateRows.length === readyRows.length
                      ? 'Planilha já importada'
                      : 'Despesas já listadas'
                    : 'Importar planilha'}
                </Dialog.Title>
                {fileName && !duplicatePrompt && (
                  <span
                    title={fileName}
                    className="inline-flex h-8 max-w-full min-w-0 items-center gap-2 rounded-full bg-muted/65 pr-1.5 pl-3 text-xs font-medium text-foreground sm:max-w-xl"
                  >
                    <FileCsvIcon
                      size={16}
                      weight="duotone"
                      aria-hidden="true"
                      className="shrink-0 text-primary"
                    />
                    <span className="truncate">{fileName}</span>
                    <button
                      type="button"
                      onClick={clearSpreadsheet}
                      aria-label="Remover CSV selecionado"
                      title="Remover planilha"
                      className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                    >
                      <XIcon size={11} weight="bold" aria-hidden="true" />
                    </button>
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {blocks.length > 0 && !duplicatePrompt && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={clearSpreadsheet}
                    >
                      Remover CSV
                    </Button>
                    <Button type="button" size="sm" onClick={openFilePicker}>
                      <UploadSimpleIcon
                        size={14}
                        weight="bold"
                        aria-hidden="true"
                      />
                      Trocar CSV
                    </Button>
                  </>
                )}
                <Dialog.Close
                  aria-label="Fechar"
                  className="ml-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
                >
                  <XIcon size={17} weight="bold" aria-hidden="true" />
                </Dialog.Close>
              </div>
            </div>

            <div
              className={cn(
                'flex min-h-0 flex-1 flex-col gap-3',
                selectedBlock && !duplicatePrompt ? 'px-7 pb-2' : 'px-6 pb-6',
              )}
            >
              {blocks.length === 0 && (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={openFilePicker}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      openFilePicker();
                    }
                  }}
                  className={cn(
                    'luma-panel-enter flex cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl px-5 py-7 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    isDragging
                      ? 'bg-primary/10 text-foreground'
                      : 'bg-muted/35 text-muted-foreground hover:bg-muted/50',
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
                      Arraste o CSV aqui ou escolha um arquivo
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Datas, valores, parcelas e bancos são lidos para revisão.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={(event) => {
                      event.stopPropagation();
                      openFilePicker();
                    }}
                  >
                    <UploadSimpleIcon
                      size={14}
                      weight="bold"
                      aria-hidden="true"
                    />
                    Selecionar CSV
                  </Button>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="luma-panel-enter flex items-center gap-2 rounded-2xl bg-destructive/10 px-4 py-2 text-xs font-medium text-destructive"
                >
                  <WarningCircleIcon
                    size={16}
                    weight="duotone"
                    aria-hidden="true"
                    className="shrink-0"
                  />
                  <span>{error}</span>
                </div>
              )}

              {selectedBlock && duplicatePrompt && (
                <div className="luma-panel-enter grid gap-4">
                  <div
                    title={fileName}
                    className="flex items-center gap-2.5 rounded-xl border border-border/75 bg-muted/30 px-3 py-2.5 text-xs font-medium text-foreground"
                  >
                    <FileCsvIcon
                      size={16}
                      weight="duotone"
                      aria-hidden="true"
                      className="shrink-0 text-primary"
                    />
                    <span className="min-w-0 flex-1 truncate">{fileName}</span>
                    <button
                      type="button"
                      onClick={clearSpreadsheet}
                      aria-label="Remover CSV selecionado"
                      title="Remover planilha"
                      className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                    >
                      <XIcon size={12} weight="bold" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    {duplicateRows.length === readyRows.length
                      ? `Todas as ${duplicateRows.length} despesas deste arquivo já constam na listagem atual.`
                      : `${duplicateRows.length} de ${readyRows.length} despesas deste arquivo já constam na listagem atual.`}{' '}
                    Deseja continuar para abrir a conferência?
                  </p>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        clearSpreadsheet();
                        openFilePicker();
                      }}
                    >
                      Escolher outro CSV
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setDuplicatePrompt(false)}
                    >
                      Continuar
                    </Button>
                  </div>
                </div>
              )}

              {selectedBlock && !duplicatePrompt && (
                <div className="luma-panel-enter flex min-h-0 flex-1 flex-col gap-3">
                  {duplicateRows.length > 0 && (
                    <div
                      role="status"
                      className="status-pill-open flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium"
                    >
                      <WarningCircleIcon
                        size={15}
                        weight="duotone"
                        aria-hidden="true"
                        className="shrink-0"
                      />
                      <span>
                        {duplicateRows.length === readyRows.length
                          ? `Todas as ${duplicateRows.length} despesas desta planilha já estão listadas e foram desmarcadas para evitar duplicidade.`
                          : `${duplicateRows.length} de ${readyRows.length} despesas desta planilha já estão listadas e foram desmarcadas para evitar duplicidade.`}
                      </span>
                    </div>
                  )}

                  {/* Bloco único de filtros + tabela no padrão da tela Despesas */}
                  <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-4 py-2.5">
                      <div
                        ref={tablistRef}
                        role="tablist"
                        aria-label="Filtrar linhas da planilha"
                        className="relative flex flex-wrap items-center gap-1 rounded-2xl bg-muted/60 p-1 sm:rounded-full"
                      >
                        <span
                          ref={tabIndicatorRef}
                          aria-hidden="true"
                          className="luma-tab-indicator pointer-events-none absolute top-0 left-0 z-0 rounded-full bg-primary opacity-0 shadow-2xs"
                        />
                        {(
                          [
                            {
                              mode: 'ready',
                              label: 'Prontas',
                              count: readyRows.length,
                              Icon: CheckCircleIcon,
                            },
                            {
                              mode: 'alerts',
                              label: 'Alertas',
                              count: alertRows.length,
                              Icon: WarningCircleIcon,
                            },
                            {
                              mode: 'ignored',
                              label: 'Ignoradas',
                              count: ignoredRows.length,
                              Icon: EyeSlashIcon,
                            },
                            {
                              mode: 'all',
                              label: 'Todas',
                              count: blockRows.length,
                              Icon: ListBulletsIcon,
                            },
                          ] as const
                        ).map(({ mode, label, count, Icon }) => {
                          const active = filterMode === mode;
                          return (
                            <button
                              key={mode}
                              ref={(el) => {
                                tabRefs.current[mode] = el;
                              }}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => setFilterMode(mode)}
                              className={cn(
                                'relative z-1 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-[color,transform] duration-150 active:scale-95',
                                active
                                  ? 'text-primary-foreground'
                                  : 'text-muted-foreground hover:text-foreground',
                              )}
                            >
                              <Icon
                                size={14}
                                weight="regular"
                                aria-hidden="true"
                              />
                              <span>{label}</span>
                              <span
                                className={cn(
                                  'tabular-nums transition-colors duration-150',
                                  active
                                    ? 'text-primary-foreground/85'
                                    : 'text-muted-foreground/80',
                                )}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="ml-auto flex flex-wrap items-center gap-2.5">
                        {blocks.length > 1 && (
                          <CustomSelect
                            id="import-quinzena-select"
                            label="Quinzena do mês"
                            variant="pill"
                            hoverOpen
                            portalContainer={popupEl}
                            prefixIcon={
                              <CalendarBlankIcon
                                size={14}
                                weight="regular"
                                aria-hidden="true"
                                className="shrink-0 text-muted-foreground"
                              />
                            }
                            value={selectedBlock.blockId}
                            options={blocks.map((block) => {
                              const ready = block.rows.filter(
                                (r) => r.include,
                              ).length;
                              return {
                                value: block.blockId,
                                label: `${block.dominantLabel} (${ready} prontas)`,
                              };
                            })}
                            onChange={setSelectedBlockId}
                            triggerClassName="h-8 rounded-xl bg-muted/60 px-3 shadow-none hover:bg-muted"
                          />
                        )}

                        {mismatchYearCount > 0 && selectedBlock.year && (
                          <button
                            type="button"
                            onClick={handleNormalizeBlockYears}
                            className="status-pill-info inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl px-2.5 text-[11px] font-medium transition-opacity hover:opacity-85"
                          >
                            Ajustar {mismatchYearCount} ano(s) p/{' '}
                            {selectedBlock.year}
                          </button>
                        )}

                        <CustomSelect
                          id="import-default-method"
                          label="Meio de pagamento padrão"
                          variant="pill"
                          hoverOpen
                          hideCaret
                          portalContainer={popupEl}
                          value={defaultMethod}
                          options={paymentMethodSelectOptions}
                          onChange={setDefaultMethod}
                          triggerClassName="h-8 rounded-full bg-muted/70 px-3 shadow-none hover:bg-muted"
                        />
                      </div>
                    </div>

                    <div
                      ref={tableScrollRef}
                      className="min-h-0 flex-1 overflow-auto"
                    >
                      <table className="w-full border-collapse text-left text-sm">
                        <thead className="luma-table-head sticky top-0 z-10 border-b border-border/80 text-[13px] font-medium text-foreground/75">
                          <tr>
                            <th className="w-px py-2.5 pr-2 pl-4 text-center">
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={allVisibleSelected}
                                disabled={selectableVisible.length === 0}
                                aria-label="Selecionar todas visíveis"
                                onClick={handleToggleVisibleSelection}
                                className={cn(
                                  'group mx-auto grid size-4.5 place-items-center rounded-full transition-[background-color,color,transform] duration-150',
                                  selectableVisible.length === 0
                                    ? 'cursor-not-allowed opacity-40'
                                    : 'cursor-pointer active:scale-90',
                                  allVisibleSelected
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted hover:bg-foreground/12',
                                )}
                              >
                                <CheckIcon
                                  size={10}
                                  weight="bold"
                                  aria-hidden="true"
                                  className={cn(
                                    'transition-opacity',
                                    allVisibleSelected
                                      ? 'luma-check-pop opacity-100'
                                      : 'text-foreground/45 opacity-0 group-hover:opacity-100',
                                  )}
                                />
                              </button>
                            </th>
                            <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                              Vencimento
                            </th>
                            <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                              Valor
                            </th>
                            <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                              Parcela
                            </th>
                            <th className="px-3 py-2.5 font-medium">
                              Descrição
                            </th>
                            <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                              Conta financeira
                            </th>
                            <th className="w-px px-3 py-2.5 font-medium whitespace-nowrap">
                              Meio
                            </th>
                            <th className="w-px py-2.5 pr-4 pl-3 font-medium whitespace-nowrap">
                              Situação
                            </th>
                          </tr>
                        </thead>
                        <tbody
                          key={`${selectedBlock.blockId}-${deferredFilter}`}
                          className="divide-y divide-border/60"
                        >
                          {visibleRows.length === 0 ? (
                            <tr className="luma-row-enter">
                              <td
                                colSpan={8}
                                className="px-5 py-12 text-center text-sm text-muted-foreground"
                              >
                                Nenhuma linha encontrada neste filtro.
                              </td>
                            </tr>
                          ) : (
                            visibleRows.map((row, rowIndex) => {
                              const effectiveMethod =
                                row.institution === 'dinheiro'
                                  ? 'Dinheiro em espécie'
                                  : row.explicitPaymentMethod
                                    ? row.paymentMethod
                                    : defaultMethod;

                              const isFixed =
                                row.installment.trim().toUpperCase() === 'FIXO';

                              return (
                                <tr
                                  key={row.rowKey}
                                  style={
                                    rowIndex < 14
                                      ? { animationDelay: `${rowIndex * 14}ms` }
                                      : undefined
                                  }
                                  className={cn(
                                    'luma-row-enter transition-colors duration-150 hover:bg-muted/30',
                                    !row.include && 'opacity-55',
                                  )}
                                >
                                  <td className="w-px py-3 pr-2 pl-4 text-center align-middle">
                                    <button
                                      type="button"
                                      role="checkbox"
                                      aria-checked={row.include}
                                      disabled={row.amountCents <= 0}
                                      aria-label={`Selecionar ${row.description}`}
                                      onClick={() =>
                                        updateRow(row.rowKey, (prev) => ({
                                          ...prev,
                                          include: !prev.include,
                                        }))
                                      }
                                      className={cn(
                                        'group mx-auto grid size-4.5 place-items-center rounded-full transition-[background-color,color,transform] duration-150',
                                        row.amountCents <= 0
                                          ? 'cursor-not-allowed opacity-40'
                                          : 'cursor-pointer active:scale-90',
                                        row.include
                                          ? 'bg-primary text-primary-foreground'
                                          : 'bg-muted hover:bg-foreground/12',
                                      )}
                                    >
                                      <CheckIcon
                                        size={10}
                                        weight="bold"
                                        aria-hidden="true"
                                        className={cn(
                                          'transition-opacity',
                                          row.include
                                            ? 'luma-check-pop opacity-100'
                                            : 'text-foreground/45 opacity-0 group-hover:opacity-100',
                                        )}
                                      />
                                    </button>
                                  </td>
                                  <td className="px-3 py-3 align-middle font-medium whitespace-nowrap text-foreground/85 tabular-nums">
                                    {row.dueDate ? (
                                      formatDateBr(row.dueDate)
                                    ) : (
                                      <input
                                        type="date"
                                        aria-label="Corrigir data"
                                        value={row.dueDate}
                                        onChange={(event) => {
                                          const nextDate =
                                            event.currentTarget.value;
                                          updateRow(row.rowKey, (prev) => ({
                                            ...prev,
                                            dueDate: nextDate,
                                          }));
                                        }}
                                        className="rounded-lg bg-destructive/10 px-2 py-1 text-xs text-destructive outline-none"
                                      />
                                    )}
                                  </td>
                                  <td className="px-3 py-3 text-left align-middle font-semibold tracking-tight whitespace-nowrap text-foreground tabular-nums">
                                    {formatCurrencyCents(row.amountCents)}
                                  </td>
                                  <td className="px-3 py-3 align-middle whitespace-nowrap">
                                    <span
                                      className={cn(
                                        'inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium',
                                        isFixed
                                          ? 'status-pill-info'
                                          : 'status-pill-neutral',
                                      )}
                                    >
                                      {isFixed ? 'Fixo' : row.installment}
                                    </span>
                                  </td>
                                  <td className="min-w-52 px-2.5 py-2.5">
                                    <div className="line-clamp-1 font-medium text-foreground">
                                      {row.description}
                                    </div>
                                    <div className="line-clamp-1 text-[11px] text-muted-foreground">
                                      {row.details}
                                    </div>
                                    {(row.skipReason ||
                                      row.alerts.length > 0) && (
                                      <div className="mt-1 flex flex-wrap gap-1">
                                        {row.skipReason && (
                                          <span className="status-pill-neutral rounded px-1.5 py-0.5 text-[10px] font-medium">
                                            Ignorada: {row.skipReason}
                                          </span>
                                        )}
                                        {row.alerts.map((alert) => (
                                          <span
                                            key={alert}
                                            className="status-pill-open rounded px-1.5 py-0.5 text-[10px] font-medium"
                                          >
                                            {alert}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    <CustomSelect
                                      label={`Conta de ${row.description}`}
                                      variant="pill"
                                      hoverOpen={false}
                                      hideCaret
                                      portalContainer={popupEl}
                                      value={row.institution}
                                      options={institutionSelectOptions}
                                      onChange={(nextInst) =>
                                        updateRow(row.rowKey, (prev) => ({
                                          ...prev,
                                          institution: nextInst,
                                          skipReason: undefined,
                                        }))
                                      }
                                      triggerClassName="-ml-1.5 h-8 rounded-lg bg-transparent px-1.5 shadow-none hover:bg-muted/60"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    <CustomSelect
                                      label={`Meio de ${row.description}`}
                                      variant="pill"
                                      hoverOpen={false}
                                      hideCaret
                                      disabled={row.institution === 'dinheiro'}
                                      portalContainer={popupEl}
                                      value={effectiveMethod}
                                      options={paymentMethodSelectOptions}
                                      onChange={(nextMethod) =>
                                        updateRow(row.rowKey, (prev) => ({
                                          ...prev,
                                          paymentMethod: nextMethod,
                                          explicitPaymentMethod: true,
                                        }))
                                      }
                                      triggerClassName={cn(
                                        '-ml-1.5 h-8 rounded-lg bg-transparent px-1.5 shadow-none',
                                        row.institution === 'dinheiro'
                                          ? 'hover:bg-transparent'
                                          : 'hover:bg-muted/60',
                                      )}
                                    />
                                  </td>
                                  <td className="py-2.5 pr-4 pl-2.5 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateRow(row.rowKey, (prev) => ({
                                          ...prev,
                                          status:
                                            prev.status === 'PAGO'
                                              ? 'EM_ABERTO'
                                              : 'PAGO',
                                          paidDate:
                                            prev.status === 'PAGO'
                                              ? null
                                              : prev.paidDate || prev.dueDate,
                                        }))
                                      }
                                      className="cursor-pointer transition-transform duration-150 active:scale-95"
                                    >
                                      <StatusChip
                                        variant={
                                          row.status === 'PAGO'
                                            ? 'paid'
                                            : 'open'
                                        }
                                        label={
                                          row.status === 'PAGO'
                                            ? 'Pago'
                                            : 'Em aberto'
                                        }
                                      />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5 text-[13px] text-muted-foreground">
                      <span className="tabular-nums">
                        {includedRows.length} de {blockRows.length} selecionadas
                      </span>
                      <span className="font-medium tracking-tight text-foreground tabular-nums">
                        Total selecionado:{' '}
                        {formatCurrencyCents(selectedTotalCents)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {selectedBlock && !duplicatePrompt && (
              <div className="flex items-center justify-end gap-2.5 px-7 pt-2.5 pb-5">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => handleDialogOpenChange(false)}
                >
                  Fechar
                </Button>
                <Button
                  type="button"
                  size="lg"
                  disabled={includedRows.length === 0}
                  onClick={handleConfirmImport}
                >
                  Importar {includedRows.length}{' '}
                  {includedRows.length === 1 ? 'despesa' : 'despesas'}
                </Button>
              </div>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
