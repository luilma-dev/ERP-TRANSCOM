'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ArrowsClockwiseIcon,
  CaretDownIcon,
  CaretUpIcon,
  CheckIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  PrinterIcon,
  TrashIcon,
  UploadSimpleIcon,
  XIcon,
} from '@phosphor-icons/react';
import {
  buildPaymentFormLabel,
  ExpenseFormDialog,
  type ExpenseDraft,
} from '@/components/finance/expense-form-dialog';
import { ExpenseImportDialog } from '@/components/finance/expense-import-dialog';
import { PaymentMethodBadge } from '@/components/finance/payment-method-badge';
import { useAppShell } from '@/components/shell/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  MobileToast,
  type MobileToastData,
} from '@/components/ui/mobile-toast';
import { StatusChip } from '@/components/ui/status-chip';
import { apiRequest, errorMessage } from '@/lib/identity';
import {
  calculateDaysToDue,
  clearFictitiousExpensesDemo,
  DEFAULT_EXPENSES_JSON,
  hasFictitiousExpensesDemo,
  loadFictitiousExpensesDemo,
  parseExpensesRaw,
  readExpensesRaw,
  subscribeExpenses,
  updateStoredExpenses,
  type StoredExpense,
} from '@/lib/finance-expenses-store';
import {
  canSeeGroup,
  formatCurrencyCents,
  formatDateBr,
  navigationGroups,
} from '@/lib/navigation';
import { cn } from '@/lib/utils';

type ExampleExpense = StoredExpense;

type SortKey =
  | 'dueDate'
  | 'amountCents'
  | 'installment'
  | 'description'
  | 'status'
  | 'daysToDue'
  | 'paidAmountCents'
  | 'paidDate'
  | 'paymentForm';

function normalizeSearchValue(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function buildExpenseSearchHaystack(row: ExampleExpense): string {
  const dueBr = formatDateBr(row.dueDate);
  const paidBr = row.paidDate ? formatDateBr(row.paidDate) : '';
  const amountText = formatCurrencyCents(row.amountCents);
  const amountPlain = amountText.replace(/\./g, '');
  const paidText =
    row.paidAmountCents > 0 ? formatCurrencyCents(row.paidAmountCents) : '';
  const paidPlain = paidText.replace(/\./g, '');
  const statusText = row.status === 'PAGO' ? 'pago' : 'em aberto pendente';
  const daysText =
    row.status === 'PAGO'
      ? ''
      : row.daysToDue < 0
        ? `vencida ${Math.abs(row.daysToDue)}d`
        : row.daysToDue === 0
          ? 'hoje vence hoje'
          : `${row.daysToDue} ${row.daysToDue === 1 ? 'dia' : 'dias'}`;
  const installmentText =
    row.installment.toUpperCase() === 'FIXO'
      ? 'fixo fixa'
      : row.installment === '1/1'
        ? '1/1 a vista'
        : row.installment;
  const bankAlias =
    row.institution === 'banco_do_brasil'
      ? 'bb'
      : row.institution === 'itau_unibanco'
        ? 'unibanco 99779-9'
        : row.institution === 'itau'
          ? '99564-3'
          : '';

  return normalizeSearchValue(
    [
      row.description,
      row.details,
      row.paymentForm,
      row.institution,
      bankAlias,
      row.paymentMethod,
      installmentText,
      statusText,
      daysText,
      dueBr,
      row.dueDate,
      paidBr,
      row.paidDate ?? '',
      amountText,
      amountPlain,
      paidText,
      paidPlain,
    ].join(' '),
  );
}

const columns: {
  key: SortKey;
  label: string;
}[] = [
  { key: 'dueDate', label: 'Vencimento' },
  { key: 'amountCents', label: 'Valor' },
  { key: 'installment', label: 'Parcela' },
  { key: 'description', label: 'Descrição' },
  { key: 'status', label: 'Status' },
  { key: 'daysToDue', label: 'Dias p/ vencer' },
  { key: 'paidAmountCents', label: 'Valor Pago' },
  { key: 'paidDate', label: 'Data Pagto' },
  { key: 'paymentForm', label: 'Forma Pagto' },
];

function InstallmentBadge({
  value,
  status,
}: {
  value: string;
  status: ExampleExpense['status'];
}) {
  if (value.trim().toUpperCase() === 'FIXO') {
    return (
      <span
        title="Pagamento fixo recorrente"
        className="status-pill-info inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium"
      >
        <ArrowsClockwiseIcon size={12} weight="regular" aria-hidden="true" />
        Fixo
      </span>
    );
  }

  const parts = value.split('/');
  const current = Number(parts[0]);
  const total = Number(parts[1]);
  const isLastPaid =
    status === 'PAGO' &&
    parts.length === 2 &&
    Number.isInteger(current) &&
    Number.isInteger(total) &&
    total > 1 &&
    current === total;

  if (isLastPaid) {
    return (
      <span
        title="Última parcela paga"
        className="status-pill-paid inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium"
      >
        <CheckIcon size={12} weight="bold" aria-hidden="true" />
        {value}
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
      {value}
    </span>
  );
}

export function ExpensesScreen() {
  const searchParams = useSearchParams();
  const { account } = useAppShell();
  const financeGroup = navigationGroups.find((g) => g.id === 'financeiro')!;
  const clientAllowed = canSeeGroup(financeGroup, account);

  const [serverError, setServerError] = useState('');
  const urlQuery = searchParams.get('q') ?? '';
  const expensesRaw = useSyncExternalStore(
    subscribeExpenses,
    readExpensesRaw,
    () => DEFAULT_EXPENSES_JSON,
  );
  const storedExpenses = useMemo(
    () => parseExpensesRaw(expensesRaw),
    [expensesRaw],
  );
  const expenses = useMemo(
    () =>
      storedExpenses.map((row) => ({
        ...row,
        daysToDue: calculateDaysToDue(row.dueDate, row.status),
      })),
    [storedExpenses],
  );
  const hasDemoExpenses = hasFictitiousExpensesDemo(storedExpenses);
  const setExpenses = updateStoredExpenses;
  const [queryState, setQueryState] = useState<{
    baseUrlQuery: string;
    text: string;
  }>({ baseUrlQuery: urlQuery, text: urlQuery });
  const query =
    urlQuery !== queryState.baseUrlQuery ? urlQuery : queryState.text;
  function setQuery(nextText: string) {
    setQueryState({ baseUrlQuery: urlQuery, text: nextText });
  }
  const [sortKey, setSortKey] = useState<SortKey>('dueDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseDraft | null>(
    null,
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [toast, setToast] = useState<MobileToastData | null>(null);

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

  if (!clientAllowed || serverError) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-destructive">
            <LockKeyIcon size={20} weight="duotone" aria-hidden="true" />
            <CardTitle>Acesso restrito</CardTitle>
          </div>
          <CardDescription>
            {serverError ||
              'Seu perfil não possui permissão para acessar o módulo Financeiro.'}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      if (sortDir === 'asc') {
        setSortDir('desc');
      } else if (key !== 'dueDate') {
        setSortKey('dueDate');
        setSortDir('asc');
      } else {
        setSortDir('asc');
      }
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  function handleSaveExpense(
    draft: ExpenseDraft,
    options?: { keepOpen?: boolean },
  ) {
    const paymentForm = buildPaymentFormLabel(
      draft.institution,
      draft.paymentMethod,
    );
    const daysToDue = calculateDaysToDue(draft.dueDate, draft.status);

    if (draft.id) {
      setExpenses((prev) =>
        prev.map((item) =>
          item.id === draft.id
            ? {
                ...item,
                ...draft,
                id: item.id,
                daysToDue,
                paymentForm,
              }
            : item,
        ),
      );
      showToast(`"${draft.description}" atualizada.`);
    } else {
      const stamp = Date.now();
      setExpenses((prev) => [
        {
          ...draft,
          id: `local-${stamp}-${prev.length + 1}`,
          daysToDue,
          paymentForm,
        },
        ...prev,
      ]);
      showToast(`"${draft.description}" adicionada.`);
    }

    if (!options?.keepOpen) {
      setDialogOpen(false);
      setEditingExpense(null);
    }
  }

  function handleDeleteExpense(id: string) {
    const target = expenses.find((item) => item.id === id);
    setExpenses((prev) => prev.filter((item) => item.id !== id));
    setDialogOpen(false);
    setEditingExpense(null);
    if (target) {
      showToast(`"${target.description}" excluída.`, 'info');
    }
  }

  function handleImportExpenses(drafts: ExpenseDraft[], periodLabel: string) {
    const stamp = Date.now();
    setExpenses((prev) => {
      const imported: ExampleExpense[] = drafts.map((draft, index) => ({
        ...draft,
        id: `import-${stamp}-${index + 1}`,
        daysToDue: calculateDaysToDue(draft.dueDate, draft.status),
        paymentForm: buildPaymentFormLabel(
          draft.institution,
          draft.paymentMethod,
        ),
      }));
      return [...imported, ...prev];
    });
    showToast(
      `${drafts.length} ${drafts.length === 1 ? 'despesa importada' : 'despesas importadas'} (${periodLabel}).`,
    );
  }

  const queryTokens = normalizeSearchValue(query.trim())
    .split(/\s+/)
    .filter(Boolean);
  const visibleRows = expenses
    .filter((row) => {
      if (queryTokens.length === 0) return true;
      const haystack = buildExpenseSearchHaystack(row);
      return queryTokens.every((token) => haystack.includes(token));
    })
    .toSorted((a, b) => {
      let cmp: number;
      if (sortKey === 'paymentForm') {
        const aUndefined = a.institution === 'a_definir' ? 1 : 0;
        const bUndefined = b.institution === 'a_definir' ? 1 : 0;
        cmp = aUndefined - bUndefined;
        if (cmp === 0) {
          cmp = a.paymentForm.localeCompare(b.paymentForm, 'pt-BR');
        }
      } else {
        const av = a[sortKey] ?? '';
        const bv = b[sortKey] ?? '';
        cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv), 'pt-BR');
      }
      const directed = sortDir === 'asc' ? cmp : -cmp;
      if (directed !== 0) return directed;
      return a.dueDate.localeCompare(b.dueDate);
    });

  const visibleTotalCents = visibleRows.reduce(
    (acc, r) => acc + r.amountCents,
    0,
  );
  const selectedIdSet = new Set(selectedIds);
  const selectedExpenses = expenses.filter((row) => selectedIdSet.has(row.id));
  const selectedVisibleCount = visibleRows.filter((row) =>
    selectedIdSet.has(row.id),
  ).length;
  const allVisibleSelected =
    visibleRows.length > 0 && selectedVisibleCount === visibleRows.length;
  const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;
  const selectedTotalCents = selectedExpenses.reduce(
    (acc, row) => acc + row.amountCents,
    0,
  );
  const activeFilters = [...searchParams.entries()].filter(
    ([key]) => key !== 'q',
  );

  function clearSelection() {
    setSelectedIds([]);
    setConfirmBulkDelete(false);
  }

  function toggleSelectAllVisible() {
    if (visibleRows.length === 0) return;
    setConfirmBulkDelete(false);
    const visibleSet = new Set(visibleRows.map((row) => row.id));
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of visibleSet) {
          next.add(id);
        }
        return [...next];
      });
    }
  }

  function toggleSelectRow(id: string) {
    setConfirmBulkDelete(false);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleBulkMarkPaid() {
    if (selectedExpenses.length === 0) return;
    let updatedCount = 0;
    setExpenses((prev) =>
      prev.map((row) => {
        if (!selectedIdSet.has(row.id) || row.status === 'PAGO') return row;
        updatedCount += 1;
        return {
          ...row,
          status: 'PAGO',
          daysToDue: 0,
          paidDate: row.paidDate || row.dueDate,
          paidAmountCents: row.amountCents,
        };
      }),
    );
    clearSelection();
    if (updatedCount > 0) {
      showToast(
        `${updatedCount} ${updatedCount === 1 ? 'despesa marcada' : 'despesas marcadas'} como paga.`,
      );
    }
  }

  function handleBulkDelete() {
    const count = selectedExpenses.length;
    if (count === 0) return;
    setExpenses((prev) => prev.filter((row) => !selectedIdSet.has(row.id)));
    clearSelection();
    showToast(
      `${count} ${count === 1 ? 'despesa excluída' : 'despesas excluídas'}.`,
      'info',
    );
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Despesas
        </h1>
      </div>

      {activeFilters.length > 0 && (
        <div className="luma-panel-enter flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Filtros da rota:
          </span>
          {activeFilters.map(([k, v]) => (
            <Badge key={`${k}-${v}`} variant="outline">
              {k}: {v}
            </Badge>
          ))}
        </div>
      )}

      <MobileToast toast={toast} onDismiss={() => setToast(null)} />

      <Card className="gap-0 overflow-hidden py-0">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          {selectedExpenses.length > 0 ? (
            <div
              key="selection"
              className="luma-panel-enter flex flex-wrap items-center gap-2"
            >
              <div className="inline-flex h-9 items-center gap-2.5 rounded-full bg-muted/75 pr-1.5 pl-3 text-xs tabular-nums">
                <span className="font-medium text-muted-foreground">
                  {selectedExpenses.length}{' '}
                  {selectedExpenses.length === 1
                    ? 'selecionada'
                    : 'selecionadas'}
                </span>
                <span aria-hidden="true" className="h-3.5 w-px bg-border" />
                <span className="font-semibold text-foreground">
                  {formatCurrencyCents(selectedTotalCents)}
                </span>
                <button
                  type="button"
                  onClick={clearSelection}
                  aria-label="Limpar seleção"
                  title="Limpar seleção"
                  className="grid size-5 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
                >
                  <XIcon size={11} weight="bold" aria-hidden="true" />
                </button>
              </div>

              {selectedExpenses.some((row) => row.status === 'EM_ABERTO') && (
                <Button type="button" onClick={handleBulkMarkPaid}>
                  <CheckIcon size={14} weight="bold" aria-hidden="true" />
                  Marcar como pago
                </Button>
              )}

              {confirmBulkDelete ? (
                <div className="luma-panel-enter flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleBulkDelete}
                  >
                    <TrashIcon size={14} weight="regular" aria-hidden="true" />
                    <span>Confirmar exclusão</span>
                    <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-destructive/15 px-1 text-[10px] leading-none font-semibold text-destructive tabular-nums">
                      {selectedExpenses.length}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setConfirmBulkDelete(false)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Cancelar
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <TrashIcon weight="regular" size={14} aria-hidden="true" />
                  Excluir
                </Button>
              )}
            </div>
          ) : (
            <div
              key="default"
              className="luma-panel-enter flex flex-wrap items-center gap-2"
            >
              <Button
                type="button"
                onClick={() => {
                  setEditingExpense(null);
                  setDialogOpen(true);
                }}
              >
                <PlusIcon size={15} weight="bold" aria-hidden="true" />
                Nova despesa
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setImportOpen(true)}
              >
                <UploadSimpleIcon
                  weight="regular"
                  size={15}
                  aria-hidden="true"
                />
                Importar CSV / OFX
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  showToast(
                    'Impressão disponível na etapa de relatórios.',
                    'info',
                  )
                }
                aria-label="Imprimir listagem"
                title="Imprimir listagem"
              >
                <PrinterIcon weight="regular" size={15} aria-hidden="true" />
                Imprimir
              </Button>
            </div>
          )}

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
              onChange={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && query) {
                  event.preventDefault();
                  setQuery('');
                }
              }}
              placeholder="Filtrar despesas"
              title="Busque por descrição, placa, banco, meio, valor, data ou status (Esc limpa)"
              aria-label="Filtro rápido de despesas"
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
        </div>

        <CardContent className="px-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-border bg-card text-[13px] font-medium text-muted-foreground">
                  <th className="w-px py-3 pr-3 pl-5 text-center">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={
                        allVisibleSelected
                          ? true
                          : someVisibleSelected
                            ? 'mixed'
                            : false
                      }
                      disabled={visibleRows.length === 0}
                      aria-label="Selecionar todas as despesas visíveis"
                      title={
                        allVisibleSelected
                          ? 'Desmarcar todas'
                          : 'Selecionar tudo'
                      }
                      onClick={toggleSelectAllVisible}
                      className={cn(
                        'group mx-auto grid size-4 place-items-center rounded-sm border transition-[background-color,border-color,color,transform] duration-150',
                        visibleRows.length === 0
                          ? 'cursor-not-allowed opacity-40'
                          : 'cursor-pointer active:scale-90',
                        allVisibleSelected
                          ? 'fluent-check-on'
                          : someVisibleSelected
                            ? 'border-primary bg-transparent'
                            : 'border-muted-foreground/60 bg-transparent hover:border-foreground/70',
                      )}
                    >
                      {someVisibleSelected ? (
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-xs bg-primary"
                        />
                      ) : (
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
                      )}
                    </button>
                  </th>
                  {columns.map((col) => {
                    const active = sortKey === col.key;
                    const SortIcon =
                      sortDir === 'asc' ? CaretUpIcon : CaretDownIcon;
                    const isNumeric =
                      col.key === 'amountCents' ||
                      col.key === 'paidAmountCents';
                    return (
                      <th
                        key={col.key}
                        className={cn(
                          'px-4 py-3 font-medium whitespace-nowrap',
                          isNumeric ? 'text-right' : 'text-left',
                          col.key !== 'description' && 'w-px',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className={cn(
                            'inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 transition-colors hover:bg-muted/80 hover:text-foreground',
                            isNumeric ? '-mr-1.5' : '-ml-1.5',
                            active && 'font-semibold text-foreground',
                          )}
                        >
                          <span>{col.label}</span>
                          {active && (
                            <SortIcon
                              size={12}
                              weight="bold"
                              aria-hidden="true"
                              className="luma-check-pop shrink-0 text-primary"
                            />
                          )}
                        </button>
                      </th>
                    );
                  })}
                  <th className="w-px py-3 pr-5 pl-4 text-left font-medium whitespace-nowrap">
                    Ações
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border/70">
                {visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={11}
                      className="luma-panel-enter px-5 py-12 text-center text-sm text-muted-foreground"
                    >
                      {expenses.length === 0 ? (
                        <div className="flex flex-col items-center gap-3">
                          <span>Nenhuma despesa cadastrada nesta sessão.</span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              loadFictitiousExpensesDemo();
                              showToast(
                                'Parcelas fictícias carregadas para demonstração no sino.',
                              );
                            }}
                          >
                            Carregar exemplo fictício
                          </Button>
                        </div>
                      ) : (
                        'Nenhuma despesa encontrada para os filtros aplicados.'
                      )}
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row, index) => (
                    <tr
                      key={row.id}
                      style={{
                        animationDelay: `${Math.min(index, 8) * 20}ms`,
                      }}
                      className={cn(
                        'luma-row-enter transition-colors duration-150',
                        selectedIdSet.has(row.id)
                          ? 'fluent-row-selected'
                          : 'hover:bg-muted/50',
                      )}
                    >
                      <td className="w-px py-3.5 pr-3 pl-5 text-center align-middle">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={selectedIdSet.has(row.id)}
                          aria-label={`Selecionar ${row.description}`}
                          onClick={() => toggleSelectRow(row.id)}
                          className={cn(
                            'group mx-auto grid size-4 cursor-pointer place-items-center rounded-sm border transition-[background-color,border-color,color,transform] duration-150 active:scale-90',
                            selectedIdSet.has(row.id)
                              ? 'fluent-check-on'
                              : 'border-muted-foreground/60 bg-transparent hover:border-foreground/70',
                          )}
                        >
                          <CheckIcon
                            size={10}
                            weight="bold"
                            aria-hidden="true"
                            className={cn(
                              'transition-opacity',
                              selectedIdSet.has(row.id)
                                ? 'luma-check-pop opacity-100'
                                : 'text-foreground/45 opacity-0 group-hover:opacity-100',
                            )}
                          />
                        </button>
                      </td>

                      <td className="w-px px-4 py-3.5 text-left align-middle font-medium whitespace-nowrap text-foreground/85">
                        {formatDateBr(row.dueDate)}
                      </td>

                      <td className="w-px px-4 py-3.5 text-right align-middle font-semibold whitespace-nowrap text-foreground">
                        {formatCurrencyCents(row.amountCents)}
                      </td>

                      <td className="w-px px-3 py-3 text-left align-middle whitespace-nowrap">
                        <InstallmentBadge
                          value={row.installment}
                          status={row.status}
                        />
                      </td>

                      <td className="px-3 py-3 text-left align-middle">
                        <div className="flex flex-col items-start gap-0.5">
                          <span className="leading-snug font-medium text-foreground">
                            {row.description}
                          </span>
                          <span className="text-xs leading-snug text-muted-foreground">
                            {row.details}
                          </span>
                        </div>
                      </td>

                      <td className="w-px px-3 py-3 text-left align-middle whitespace-nowrap">
                        {row.status === 'PAGO' ? (
                          <StatusChip variant="paid" label="Pago" />
                        ) : (
                          <StatusChip variant="open" label="Em aberto" />
                        )}
                      </td>

                      <td className="w-px px-3 py-3 text-left align-middle whitespace-nowrap">
                        {row.status === 'PAGO' ? (
                          <span className="text-muted-foreground/60">0</span>
                        ) : row.daysToDue > 0 ? (
                          <span className="font-medium text-foreground/90">
                            {row.daysToDue}{' '}
                            {row.daysToDue === 1 ? 'dia' : 'dias'}
                          </span>
                        ) : row.daysToDue === 0 ? (
                          <span className="font-medium text-foreground">
                            Hoje
                          </span>
                        ) : (
                          <span className="font-medium text-destructive">
                            Vencida ({Math.abs(row.daysToDue)}d)
                          </span>
                        )}
                      </td>

                      <td
                        className={cn(
                          'w-px px-3 py-3 text-right align-middle whitespace-nowrap',
                          row.paidAmountCents > 0
                            ? 'font-medium text-foreground/85'
                            : 'text-muted-foreground/60',
                        )}
                      >
                        {formatCurrencyCents(row.paidAmountCents)}
                      </td>

                      <td className="w-px px-3 py-3 text-left align-middle whitespace-nowrap text-muted-foreground">
                        {row.paidDate ? formatDateBr(row.paidDate) : '—'}
                      </td>

                      <td className="w-px px-3 py-3 text-left align-middle whitespace-nowrap">
                        <PaymentMethodBadge
                          institution={row.institution}
                          method={row.paymentMethod}
                        />
                      </td>

                      <td className="w-px py-3 pr-5 pl-3 text-left align-middle whitespace-nowrap">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                          aria-label={`Editar ${row.description}`}
                          title="Editar despesa"
                          onClick={() => {
                            setEditingExpense(row);
                            setDialogOpen(true);
                          }}
                        >
                          <PencilSimpleIcon
                            weight="regular"
                            size={15}
                            aria-hidden="true"
                          />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-5 py-3 text-[13px] text-muted-foreground">
            <span>
              Mostrando {visibleRows.length} de {expenses.length} despesas
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {hasDemoExpenses && (
                <button
                  type="button"
                  onClick={() => {
                    clearFictitiousExpensesDemo();
                    showToast(
                      'Parcelas fictícias de exemplo removidas.',
                      'info',
                    );
                  }}
                  className="luma-panel-enter inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-muted px-3 text-xs font-medium text-muted-foreground transition-[color,background-color,transform] duration-150 hover:text-foreground active:scale-[0.97]"
                >
                  <XIcon size={11} weight="bold" aria-hidden="true" />
                  Limpar exemplo
                </button>
              )}
              <span className="font-medium text-foreground tabular-nums">
                Total listado: {formatCurrencyCents(visibleTotalCents)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <ExpenseFormDialog
        open={dialogOpen}
        initialExpense={editingExpense}
        onOpenChange={(nextOpen) => {
          setDialogOpen(nextOpen);
          if (!nextOpen) {
            setEditingExpense(null);
          }
        }}
        onSave={handleSaveExpense}
        onDelete={handleDeleteExpense}
      />

      <ExpenseImportDialog
        open={importOpen}
        existingExpenses={expenses}
        onOpenChange={setImportOpen}
        onImport={handleImportExpenses}
      />
    </div>
  );
}
