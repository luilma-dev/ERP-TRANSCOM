'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import {
  ArrowsClockwiseIcon,
  ArrowsLeftRightIcon,
  BankIcon,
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
  decodeImportBuffer,
  isOfxContent,
  parseOfxExpenses,
} from '@/lib/expense-ofx-import';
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
          weight="regular"
          className={iconClass}
          aria-hidden="true"
        />
      );
    case 'Débito automático':
      return (
        <ArrowsClockwiseIcon
          size={14}
          weight="regular"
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

const importInstitutionKeys: PaymentInstitutionKey[] = [
  ...institutionKeys,
  'a_definir',
];

const institutionSelectOptions: CustomSelectOption<PaymentInstitutionKey>[] =
  importInstitutionKeys.map((key) => ({
    value: key,
    label: institutions[key].label,
    icon: <InstitutionIcon institution={key} size="sm" />,
    triggerContent:
      key === 'a_definir' ? (
        <span className="inline-flex items-center justify-center gap-1.5 leading-none">
          <BankIcon
            size={14}
            weight="duotone"
            className="shrink-0"
            aria-hidden="true"
          />
          <span className="leading-none">?</span>
        </span>
      ) : undefined,
  }));

function isImportRowComplete(row: ParsedImportRow) {
  return (
    !row.skipReason &&
    row.amountCents > 0 &&
    Boolean(row.dueDate) &&
    row.institution !== 'a_definir' &&
    row.alerts.length === 0
  );
}

/**
 * Normalizes spreadsheet supplier and category labels in crisp uppercase
 * and formats slash-separated categories with balanced spacing.
 */
function formatImportMetaLabel(
  value: string,
  kind: 'supplier' | 'category',
): string {
  const normalized = value.trim().replace(/\s+/g, ' ');
  if (!normalized) return '';

  if (kind === 'category') {
    return normalized
      .split('/')
      .map((part) => part.trim().toLocaleUpperCase('pt-BR'))
      .filter(Boolean)
      .join(' / ');
  }

  return normalized.toLocaleUpperCase('pt-BR');
}

const MISSING_ACCOUNT_ALERTS = new Set([
  'Sem conta financeira — definir banco',
  'Conta associada pela seção — Em aberto (revisar)',
  'Marcado como Em aberto — definir conta financeira',
]);

type AlertSummaryItem = {
  key: string;
  count: number;
  text: string;
  kind: 'missing-bank' | 'missing-date' | 'extra';
};

function buildAlertSummaryItems(
  alertRows: ParsedImportRow[],
): AlertSummaryItem[] {
  const items: AlertSummaryItem[] = [];

  const missingBankCount = alertRows.filter(
    (r) => r.institution === 'a_definir',
  ).length;
  if (missingBankCount > 0) {
    items.push({
      key: 'missing-bank',
      count: missingBankCount,
      text: 'sem conta financeira',
      kind: 'missing-bank',
    });
  }

  const missingDateCount = alertRows.filter((r) => !r.dueDate).length;
  if (missingDateCount > 0) {
    items.push({
      key: 'missing-date',
      count: missingDateCount,
      text: 'sem data de vencimento',
      kind: 'missing-date',
    });
  }

  const extraCounts = new Map<string, number>();
  for (const row of alertRows) {
    for (const alert of row.alerts) {
      if (MISSING_ACCOUNT_ALERTS.has(alert)) continue;
      extraCounts.set(alert, (extraCounts.get(alert) ?? 0) + 1);
    }
  }
  for (const [alertText, count] of extraCounts) {
    items.push({
      key: `extra-${alertText}`,
      count,
      text: alertText,
      kind: 'extra',
    });
  }

  return items;
}

function buildIgnoredSummaryItems(ignoredRows: ParsedImportRow[]) {
  const reasonCounts = new Map<string, number>();
  for (const row of ignoredRows) {
    const reason =
      row.skipReason ||
      (row.amountCents <= 0 ? 'Valor em branco ou zero' : 'Linha ignorada');
    reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
  }
  return Array.from(reasonCounts.entries()).map(([reason, count]) => ({
    reason,
    count,
  }));
}

const paymentMethodSelectOptions: CustomSelectOption<string>[] =
  paymentMethodOptions.map((method) => ({
    value: method,
    label: method,
    icon: getPaymentMethodIcon(method),
  }));

async function readSpreadsheetFileText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  return decodeImportBuffer(buffer);
}

export function ExpenseImportDialog({
  open,
  existingExpenses,
  onOpenChange,
  onImport,
}: {
  open: boolean;
  existingExpenses: (Pick<
    ExpenseDraft,
    'dueDate' | 'amountCents' | 'description' | 'installment'
  > & { details?: string })[];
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

  function getDefaultFilterForBlock(block: ParsedQuinzenaBlock): PreviewFilter {
    if (block.rows.some(isImportRowComplete)) return 'ready';
    if (block.rows.some((r) => !r.skipReason && r.amountCents > 0)) {
      return 'alerts';
    }
    return 'ignored';
  }

  function handleSelectBlock(blockId: string) {
    setSelectedBlockId(blockId);
    const chosen = blocks.find((b) => b.blockId === blockId);
    if (chosen) {
      setFilterMode(getDefaultFilterForBlock(chosen));
    }
  }

  const isOfxSource =
    fileName.toLowerCase().endsWith('.ofx') ||
    blocks.some((b) => b.blockId.startsWith('ofx-'));

  function loadSpreadsheetContent(text: string, sourceLabel: string) {
    setError('');
    const ofx = isOfxContent(text, sourceLabel);
    const yearMatch = /\b(20\d{2})\b/.exec(sourceLabel);
    const yearHint = yearMatch ? Number.parseInt(yearMatch[1], 10) : undefined;
    const parsed = ofx
      ? parseOfxExpenses(text, existingExpenses)
      : parseExpenseSpreadsheet(text, existingExpenses, yearHint);
    if (parsed.length === 0) {
      setFileName('');
      setBlocks([]);
      setSelectedBlockId('');
      setDuplicatePrompt(false);
      setError(
        ofx
          ? 'Não encontramos lançamentos nesse extrato OFX. Confira se o arquivo exportado pelo banco possui transações.'
          : 'Não encontramos linhas de contas a pagar nesse arquivo. Confira se está no formato CSV (.csv, .tsv, .txt) ou extrato bancário (.ofx).',
      );
      return;
    }
    setFileName(sourceLabel);
    setBlocks(parsed);
    const firstWithValid =
      parsed.find((b) => b.rows.some(isImportRowComplete)) ??
      parsed.find((b) =>
        b.rows.some((r) => !r.skipReason && r.amountCents > 0),
      ) ??
      parsed[0];
    setSelectedBlockId(firstWithValid.blockId);
    setFilterMode(getDefaultFilterForBlock(firstWithValid));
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
  const validRows = blockRows.filter((r) => !r.skipReason && r.amountCents > 0);
  const readyRows = validRows.filter(isImportRowComplete);
  const alertRows = validRows.filter((r) => !isImportRowComplete(r));
  const duplicateRows = validRows.filter((r) => r.isDuplicateWarning);
  const ignoredRows = blockRows.filter(
    (r) => Boolean(r.skipReason) || r.amountCents <= 0,
  );

  const alertSummaryItems = buildAlertSummaryItems(alertRows);
  const ignoredSummaryItems = buildIgnoredSummaryItems(ignoredRows);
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
        plate: row.plate || undefined,
        supplier: row.supplier || undefined,
        category: row.category || undefined,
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
        <Dialog.Backdrop className="luma-dialog-backdrop fixed inset-0 z-50 bg-foreground/15 backdrop-blur-sm" />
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
              'luma-dialog-popup glass-surface relative mx-auto my-auto flex w-full flex-col overflow-hidden rounded-2xl outline-none',
              selectedBlock && !duplicatePrompt
                ? 'h-[min(90dvh,780px)] max-w-7xl'
                : 'max-h-[90dvh] max-w-xl',
              isDragging && 'ring-2 ring-primary/40',
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt,.ofx"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Cabeçalho unificado */}
            <div
              className={cn(
                'flex items-center justify-between gap-3 px-7 pt-5 pb-4',
                selectedBlock &&
                  !duplicatePrompt &&
                  'border-b border-border/60',
              )}
            >
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                <Dialog.Title className="shrink-0 text-lg font-semibold tracking-tight text-foreground">
                  {selectedBlock && duplicatePrompt
                    ? duplicateRows.length === validRows.length
                      ? isOfxSource
                        ? 'Extrato já importado'
                        : 'Planilha já importada'
                      : 'Despesas já listadas'
                    : 'Importar despesas'}
                </Dialog.Title>
                {fileName && !duplicatePrompt && (
                  <span
                    title={fileName}
                    className="inline-flex h-7 max-w-full min-w-0 items-center gap-1.5 rounded-full bg-muted/60 pr-1.5 pl-2.5 text-xs font-medium text-muted-foreground sm:max-w-lg"
                  >
                    {isOfxSource ? (
                      <BankIcon
                        size={14}
                        weight="duotone"
                        aria-hidden="true"
                        className="shrink-0 text-primary"
                      />
                    ) : (
                      <FileCsvIcon
                        size={14}
                        weight="duotone"
                        aria-hidden="true"
                        className="shrink-0 text-primary"
                      />
                    )}
                    <span className="truncate text-foreground/85">
                      {fileName}
                    </span>
                    <button
                      type="button"
                      onClick={clearSpreadsheet}
                      aria-label="Remover arquivo selecionado"
                      title="Remover arquivo"
                      className="grid size-4.5 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                    >
                      <XIcon size={10} weight="bold" aria-hidden="true" />
                    </button>
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {blocks.length > 0 && !duplicatePrompt && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={openFilePicker}
                  >
                    <UploadSimpleIcon
                      size={14}
                      weight="regular"
                      aria-hidden="true"
                    />
                    Trocar arquivo
                  </Button>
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
                'flex min-h-0 flex-1 flex-col',
                selectedBlock && !duplicatePrompt ? 'gap-0' : 'gap-4 px-7 pb-7',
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
                    'luma-panel-enter flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border px-8 py-12 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    isDragging
                      ? 'border-primary/50 bg-primary/10 text-foreground'
                      : 'bg-muted/35 text-muted-foreground hover:bg-muted/50',
                  )}
                >
                  <div className="grid size-13 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <FileCsvIcon
                      size={26}
                      weight="duotone"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-heading text-base font-semibold text-foreground">
                      Arraste o CSV ou extrato OFX aqui
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Planilhas (.csv, .tsv, .txt) e extratos bancários (.ofx)
                      são lidos para revisão.
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="lg"
                    onClick={(event) => {
                      event.stopPropagation();
                      openFilePicker();
                    }}
                  >
                    <UploadSimpleIcon
                      size={16}
                      weight="regular"
                      aria-hidden="true"
                    />
                    Selecionar arquivo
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
                    {isOfxSource ? (
                      <BankIcon
                        size={16}
                        weight="duotone"
                        aria-hidden="true"
                        className="shrink-0 text-primary"
                      />
                    ) : (
                      <FileCsvIcon
                        size={16}
                        weight="duotone"
                        aria-hidden="true"
                        className="shrink-0 text-primary"
                      />
                    )}
                    <span className="min-w-0 flex-1 truncate">{fileName}</span>
                    <button
                      type="button"
                      onClick={clearSpreadsheet}
                      aria-label="Remover arquivo selecionado"
                      title="Remover arquivo"
                      className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                    >
                      <XIcon size={12} weight="bold" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    {duplicateRows.length === validRows.length
                      ? `Todas as ${duplicateRows.length} despesas deste arquivo já constam na listagem atual.`
                      : `${duplicateRows.length} de ${validRows.length} despesas deste arquivo já constam na listagem atual.`}{' '}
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
                      Escolher outro arquivo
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
                <div className="luma-panel-enter flex min-h-0 flex-1 flex-col">
                  {duplicateRows.length > 0 && (
                    <div
                      role="status"
                      className="flex items-center gap-2 border-b border-amber-200/70 bg-amber-50/65 px-7 py-2 text-xs font-medium text-amber-900"
                    >
                      <WarningCircleIcon
                        size={15}
                        weight="duotone"
                        aria-hidden="true"
                        className="shrink-0"
                      />
                      <span>
                        {duplicateRows.length === validRows.length
                          ? `Todas as ${duplicateRows.length} despesas deste arquivo já estão listadas e foram desmarcadas para evitar duplicidade.`
                          : `${duplicateRows.length} de ${validRows.length} despesas deste arquivo já estão listadas e foram desmarcadas para evitar duplicidade.`}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 px-7 py-2.5">
                    <div
                      role="tablist"
                      aria-label="Filtrar linhas da planilha"
                      className="inline-flex flex-wrap items-center gap-1 rounded-full bg-muted p-1"
                    >
                      {(
                        [
                          {
                            mode: 'ready',
                            label: 'Prontas',
                            count: readyRows.length,
                            Icon: CheckCircleIcon,
                            activeIconClass: 'text-emerald-600',
                          },
                          {
                            mode: 'alerts',
                            label: 'Alertas',
                            count: alertRows.length,
                            Icon: WarningCircleIcon,
                            activeIconClass: 'text-amber-600',
                          },
                          {
                            mode: 'ignored',
                            label: 'Ignoradas',
                            count: ignoredRows.length,
                            Icon: EyeSlashIcon,
                            activeIconClass: 'text-muted-foreground',
                          },
                          {
                            mode: 'all',
                            label: 'Todas',
                            count: blockRows.length,
                            Icon: ListBulletsIcon,
                            activeIconClass: 'text-primary',
                          },
                        ] as const
                      ).map(({ mode, label, count, Icon, activeIconClass }) => {
                        const active = filterMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setFilterMode(mode)}
                            className={cn(
                              'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-all duration-150',
                              active
                                ? 'bg-card text-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground',
                            )}
                          >
                            <Icon
                              size={14}
                              weight={active ? 'fill' : 'regular'}
                              aria-hidden="true"
                              className={cn(
                                active
                                  ? activeIconClass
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
                              weight="duotone"
                              aria-hidden="true"
                              className="shrink-0 text-muted-foreground"
                            />
                          }
                          value={selectedBlock.blockId}
                          options={blocks.map((block) => {
                            const ready =
                              block.rows.filter(isImportRowComplete).length;
                            const withAlerts = block.rows.filter(
                              (r) =>
                                !r.skipReason &&
                                r.amountCents > 0 &&
                                !isImportRowComplete(r),
                            ).length;
                            return {
                              value: block.blockId,
                              label:
                                ready > 0
                                  ? `${block.dominantLabel} (${ready} prontas)`
                                  : `${block.dominantLabel} (${withAlerts} c/ alertas)`,
                            };
                          })}
                          onChange={handleSelectBlock}
                          triggerClassName="h-9 rounded-full bg-muted px-3.5 shadow-none hover:bg-muted/80"
                        />
                      )}

                      {mismatchYearCount > 0 && selectedBlock.year && (
                        <button
                          type="button"
                          onClick={handleNormalizeBlockYears}
                          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full bg-primary/10 px-3.5 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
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
                        prefixLabel="Padrão:"
                        value={defaultMethod}
                        options={paymentMethodSelectOptions}
                        onChange={setDefaultMethod}
                        triggerClassName="h-9 rounded-full bg-muted px-3.5 shadow-none hover:bg-muted/80"
                      />
                    </div>
                  </div>

                  {deferredFilter === 'alerts' &&
                    alertSummaryItems.length > 0 && (
                      <div className="mx-7 mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-muted/65 px-3 py-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {alertSummaryItems.map((item) => (
                            <span
                              key={item.key}
                              className="inline-flex h-8 items-center gap-2 rounded-full bg-card px-3.5 text-xs shadow-xs tabular-nums"
                            >
                              {item.kind === 'missing-bank' ? (
                                <BankIcon
                                  size={14}
                                  weight="duotone"
                                  aria-hidden="true"
                                  className="shrink-0 text-destructive"
                                />
                              ) : item.kind === 'missing-date' ? (
                                <CalendarBlankIcon
                                  size={14}
                                  weight="duotone"
                                  aria-hidden="true"
                                  className="shrink-0 text-amber-600"
                                />
                              ) : (
                                <WarningCircleIcon
                                  size={14}
                                  weight="duotone"
                                  aria-hidden="true"
                                  className="shrink-0 text-amber-600"
                                />
                              )}
                              <strong className="font-semibold text-foreground">
                                {item.count}
                              </strong>
                              <span className="font-medium text-muted-foreground">
                                {item.text}
                              </span>
                            </span>
                          ))}
                        </div>
                        {alertSummaryItems.some(
                          (item) => item.kind === 'missing-bank',
                        ) && (
                          <span className="text-xs text-muted-foreground">
                            Clique em{' '}
                            <span className="font-semibold text-destructive">
                              ?
                            </span>{' '}
                            na coluna{' '}
                            <span className="font-medium text-foreground">
                              Conta financeira
                            </span>{' '}
                            para definir o banco
                          </span>
                        )}
                      </div>
                    )}

                  {deferredFilter === 'ignored' &&
                    ignoredSummaryItems.length > 0 && (
                      <div className="mx-7 mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-muted/65 px-3 py-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {ignoredSummaryItems.map((item) => (
                            <span
                              key={item.reason}
                              className="inline-flex h-8 items-center gap-2 rounded-full bg-card px-3.5 text-xs shadow-xs tabular-nums"
                            >
                              <EyeSlashIcon
                                size={14}
                                weight="regular"
                                aria-hidden="true"
                                className="shrink-0 text-muted-foreground"
                              />
                              <strong className="font-semibold text-foreground">
                                {item.count}
                              </strong>
                              <span className="font-medium text-muted-foreground">
                                {item.reason}
                              </span>
                            </span>
                          ))}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          Itens ignorados não entram na importação
                        </span>
                      </div>
                    )}

                  {deferredFilter === 'all' &&
                    (readyRows.length > 0 ||
                      alertRows.length > 0 ||
                      ignoredRows.length > 0) && (
                      <div className="mx-7 mb-2.5 flex flex-wrap items-center gap-2 rounded-2xl bg-muted/65 px-3 py-2">
                        <div className="inline-flex h-8 items-center gap-2.5 rounded-full bg-card px-3.5 text-xs shadow-xs tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircleIcon
                              size={14}
                              weight="duotone"
                              aria-hidden="true"
                              className="shrink-0 text-emerald-600"
                            />
                            <strong className="font-semibold text-foreground">
                              {readyRows.length}
                            </strong>
                            <span className="font-medium text-muted-foreground">
                              prontas
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-px bg-border"
                          />
                          <span className="inline-flex items-center gap-1.5">
                            <WarningCircleIcon
                              size={14}
                              weight="duotone"
                              aria-hidden="true"
                              className="shrink-0 text-amber-600"
                            />
                            <strong className="font-semibold text-foreground">
                              {alertRows.length}
                            </strong>
                            <span className="font-medium text-muted-foreground">
                              alertas
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-px bg-border"
                          />
                          <span className="inline-flex items-center gap-1.5">
                            <EyeSlashIcon
                              size={14}
                              weight="regular"
                              aria-hidden="true"
                              className="shrink-0 text-muted-foreground"
                            />
                            <strong className="font-semibold text-foreground">
                              {ignoredRows.length}
                            </strong>
                            <span className="font-medium text-muted-foreground">
                              ignoradas
                            </span>
                          </span>
                        </div>
                      </div>
                    )}

                  <div
                    ref={tableScrollRef}
                    className="min-h-0 flex-1 overflow-auto"
                  >
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="luma-table-head sticky top-0 z-10 border-b border-border/75 text-xs font-medium text-muted-foreground">
                        <tr>
                          <th className="w-px py-2.5 pr-2 pl-7 text-center">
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
                          <th className="w-px px-3 py-2.5 text-center font-medium whitespace-nowrap">
                            Parcela
                          </th>
                          <th className="px-3 py-2.5 font-medium">Descrição</th>
                          <th className="w-px px-2 py-2.5 font-medium whitespace-nowrap">
                            Placa
                          </th>
                          <th className="w-px px-2.5 py-2.5 font-medium whitespace-nowrap">
                            Fornecedor / Categoria
                          </th>
                          <th className="w-px px-2 py-2.5 font-medium whitespace-nowrap">
                            Conta financeira
                          </th>
                          <th className="w-px px-2 py-2.5 font-medium whitespace-nowrap">
                            Meio
                          </th>
                          <th className="w-px py-2.5 pr-7 pl-2 font-medium whitespace-nowrap">
                            Situação
                          </th>
                        </tr>
                      </thead>
                      <tbody
                        key={`${selectedBlock.blockId}-${deferredFilter}`}
                        className="divide-y divide-border/55"
                      >
                        {visibleRows.length === 0 ? (
                          <tr className="luma-row-enter">
                            <td
                              colSpan={10}
                              className="px-7 py-12 text-center text-sm text-muted-foreground"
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
                            const detailAlerts = row.alerts.filter(
                              (a) => !MISSING_ACCOUNT_ALERTS.has(a),
                            );
                            const formattedSupplier = formatImportMetaLabel(
                              row.supplier,
                              'supplier',
                            );
                            const formattedCategory = formatImportMetaLabel(
                              row.category,
                              'category',
                            );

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
                                <td className="w-px py-2.5 pr-2 pl-7 text-center align-middle">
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
                                <td className="px-3 py-2.5 align-middle text-[13px] whitespace-nowrap text-foreground/85 tabular-nums">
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
                                <td
                                  className={cn(
                                    'px-3 py-2.5 text-left align-middle text-[13px] tracking-tight whitespace-nowrap tabular-nums',
                                    row.amountCents <= 0
                                      ? 'font-medium text-muted-foreground/75'
                                      : 'font-semibold text-foreground',
                                  )}
                                >
                                  {formatCurrencyCents(row.amountCents)}
                                </td>
                                <td className="px-3 py-2.5 text-center align-middle whitespace-nowrap">
                                  {isFixed ? (
                                    <span className="status-pill-info inline-flex h-6 items-center justify-center rounded-full px-2.5 text-xs font-medium">
                                      Fixo
                                    </span>
                                  ) : (
                                    <span className="inline-flex h-6 items-center justify-center rounded-full bg-muted px-2.5 text-xs font-medium text-muted-foreground tabular-nums">
                                      {row.installment}
                                    </span>
                                  )}
                                </td>
                                <td className="max-w-72 min-w-52 px-3 py-2.5 align-middle">
                                  <div
                                    title={row.description}
                                    className="line-clamp-1 text-[13px] font-medium text-foreground"
                                  >
                                    {row.description}
                                  </div>
                                  {row.rawObservation && (
                                    <div className="line-clamp-1 text-[11px] text-muted-foreground">
                                      {row.rawObservation}
                                    </div>
                                  )}
                                  {(row.skipReason ||
                                    detailAlerts.length > 0) && (
                                    <div className="mt-1 flex flex-wrap gap-1">
                                      {row.skipReason && (
                                        <span className="status-pill-neutral rounded-full px-2.5 py-0.5 text-[11px] font-medium">
                                          {deferredFilter === 'ignored'
                                            ? row.skipReason
                                            : `Ignorada: ${row.skipReason}`}
                                        </span>
                                      )}
                                      {detailAlerts.map((alert) => (
                                        <span
                                          key={alert}
                                          className="status-pill-open rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                                        >
                                          {alert}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </td>
                                <td className="px-2 py-2.5 align-middle whitespace-nowrap">
                                  {row.plate ? (
                                    <span className="text-[13px] font-medium tracking-[0.02em] text-foreground/85 tabular-nums">
                                      {row.plate}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-muted-foreground/35">
                                      —
                                    </span>
                                  )}
                                </td>
                                <td className="px-2.5 py-2.5 align-middle whitespace-nowrap">
                                  {formattedSupplier || formattedCategory ? (
                                    <div className="flex flex-col gap-0.5">
                                      {formattedSupplier && (
                                        <span
                                          title={row.supplier}
                                          className="text-[13px] leading-snug font-medium text-foreground"
                                        >
                                          {formattedSupplier}
                                        </span>
                                      )}
                                      {formattedCategory && (
                                        <span
                                          title={row.category}
                                          className={cn(
                                            'leading-snug tracking-[0.02em]',
                                            formattedSupplier
                                              ? 'text-[11px] font-medium text-muted-foreground'
                                              : 'text-xs font-medium text-foreground/80',
                                          )}
                                        >
                                          {formattedCategory}
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-muted-foreground/35">
                                      —
                                    </span>
                                  )}
                                </td>
                                <td className="px-2 py-2.5 align-middle whitespace-nowrap">
                                  <CustomSelect
                                    label={`Conta de ${row.description}`}
                                    variant={
                                      row.institution === 'a_definir'
                                        ? 'chip'
                                        : 'pill'
                                    }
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
                                        alerts:
                                          nextInst === 'a_definir'
                                            ? prev.alerts
                                            : prev.alerts.filter(
                                                (a) =>
                                                  !MISSING_ACCOUNT_ALERTS.has(
                                                    a,
                                                  ),
                                              ),
                                      }))
                                    }
                                    triggerClassName={
                                      row.institution === 'a_definir'
                                        ? 'status-pill-danger h-7 justify-center rounded-full px-3 text-xs font-medium hover:brightness-95'
                                        : '-ml-1.5 h-8 rounded-lg bg-transparent px-1.5 shadow-none hover:bg-muted/60'
                                    }
                                  />
                                </td>
                                <td className="px-2 py-2.5 align-middle whitespace-nowrap">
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
                                <td className="py-2.5 pr-7 pl-2 align-middle whitespace-nowrap">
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
                                        row.status === 'PAGO' ? 'paid' : 'open'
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
                </div>
              )}
            </div>

            {selectedBlock && !duplicatePrompt && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/15 px-7 py-3.5">
                <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-muted-foreground tabular-nums">
                  <span>
                    {includedRows.length} de {blockRows.length} selecionadas
                  </span>
                  <span aria-hidden="true" className="h-3.5 w-px bg-border" />
                  <span className="font-semibold tracking-tight text-foreground">
                    Total: {formatCurrencyCents(selectedTotalCents)}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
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
              </div>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
