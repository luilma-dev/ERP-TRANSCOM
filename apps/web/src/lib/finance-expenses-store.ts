import type { PaymentInstitutionKey } from '@/components/finance/payment-method-badge';

export type StoredExpense = {
  id: string;
  dueDate: string;
  amountCents: number;
  installment: string;
  description: string;
  details: string;
  status: 'PAGO' | 'EM_ABERTO';
  daysToDue: number;
  discountCents: number;
  interestCents: number;
  fineCents: number;
  paidAmountCents: number;
  paidDate: string | null;
  institution: PaymentInstitutionKey;
  paymentMethod: string;
  paymentForm: string;
};

export const EXPENSES_STORAGE_KEY = 'transcom.finance.expenses.v1';
const EXPENSES_CHANGE_EVENT = 'transcom:expenses-change';
const INITIAL_EXPENSES: StoredExpense[] = [];
export const DEFAULT_EXPENSES_JSON = JSON.stringify(INITIAL_EXPENSES);

let memoryExpensesRaw = DEFAULT_EXPENSES_JSON;

export function subscribeExpenses(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', onChange);
  window.addEventListener(EXPENSES_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(EXPENSES_CHANGE_EVENT, onChange);
  };
}

export function readExpensesRaw(): string {
  if (typeof window === 'undefined') return DEFAULT_EXPENSES_JSON;
  try {
    return (
      window.localStorage.getItem(EXPENSES_STORAGE_KEY) ?? memoryExpensesRaw
    );
  } catch {
    return memoryExpensesRaw;
  }
}

export function parseExpensesRaw(raw: string): StoredExpense[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? (parsed as StoredExpense[])
      : INITIAL_EXPENSES;
  } catch {
    return INITIAL_EXPENSES;
  }
}

export function updateStoredExpenses(
  updater: (prev: StoredExpense[]) => StoredExpense[],
) {
  const current = parseExpensesRaw(readExpensesRaw());
  const nextRaw = JSON.stringify(updater(current));
  memoryExpensesRaw = nextRaw;
  try {
    window.localStorage.setItem(EXPENSES_STORAGE_KEY, nextRaw);
    window.dispatchEvent(new Event(EXPENSES_CHANGE_EVENT));
  } catch {
    window.dispatchEvent(new Event(EXPENSES_CHANGE_EVENT));
  }
}

export function calculateDaysToDue(
  dueDate: string,
  status: 'PAGO' | 'EM_ABERTO',
): number {
  if (status === 'PAGO') return 0;
  const parts = dueDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  const dueUtc = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((dueUtc - todayUtc) / 86_400_000);
}

export const DEMO_EXPENSE_ID_PREFIX = 'demo-expense:';

function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIsoLocal(baseIso: string, deltaDays: number): string {
  const parts = baseIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return baseIso;
  const date = new Date(
    Date.UTC(parts[0], parts[1] - 1, parts[2]) + deltaDays * 86_400_000,
  );
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Gera parcelas e contas estritamente fictícias ancoradas na data informada
 * para demonstrar vencimento atrasado, vencendo hoje, próximo (<= 7 dias),
 * futuro (> 7 dias) e item já quitado.
 */
export function buildFictitiousExpensesDemo(todayIso: string): StoredExpense[] {
  const overdueDue = addDaysIsoLocal(todayIso, -2);
  const todayDue = todayIso;
  const soonDue = addDaysIsoLocal(todayIso, 3);
  const futureDue = addDaysIsoLocal(todayIso, 22);
  const paidDate = addDaysIsoLocal(todayIso, -10);

  return [
    {
      id: `${DEMO_EXPENSE_ID_PREFIX}parcela-vencida`,
      dueDate: overdueDue,
      amountCents: 185000,
      installment: '1/3',
      description: 'Manutenção frota (Exemplo)',
      details: 'Placa AAA1A01 · Oficina fictícia',
      status: 'EM_ABERTO',
      daysToDue: -2,
      discountCents: 0,
      interestCents: 0,
      fineCents: 0,
      paidAmountCents: 0,
      paidDate: null,
      institution: 'itau',
      paymentMethod: 'Boleto bancário',
      paymentForm: 'Itaú (99564-3) / Boleto',
    },
    {
      id: `${DEMO_EXPENSE_ID_PREFIX}parcela-hoje`,
      dueDate: todayDue,
      amountCents: 94000,
      installment: '2/4',
      description: 'Seguro carga (Exemplo)',
      details: 'Seguradora fictícia · Boleto',
      status: 'EM_ABERTO',
      daysToDue: 0,
      discountCents: 0,
      interestCents: 0,
      fineCents: 0,
      paidAmountCents: 0,
      paidDate: null,
      institution: 'banco_do_brasil',
      paymentMethod: 'Boleto bancário',
      paymentForm: 'BB (93135-7) / Boleto',
    },
    {
      id: `${DEMO_EXPENSE_ID_PREFIX}parcela-breve`,
      dueDate: soonDue,
      amountCents: 312000,
      installment: '3/3',
      description: 'Abastecimento diesel (Exemplo)',
      details: 'Placa BBB2B42 · Posto fictício',
      status: 'EM_ABERTO',
      daysToDue: 3,
      discountCents: 0,
      interestCents: 0,
      fineCents: 0,
      paidAmountCents: 0,
      paidDate: null,
      institution: 'itau_unibanco',
      paymentMethod: 'PIX',
      paymentForm: 'Itaú Unibanco (99779-9) / PIX',
    },
    {
      id: `${DEMO_EXPENSE_ID_PREFIX}parcela-futura`,
      dueDate: futureDue,
      amountCents: 240000,
      installment: '1/2',
      description: 'Recapagem pneus (Exemplo)',
      details: 'Placa CCC3C55 · Borracharia fictícia',
      status: 'EM_ABERTO',
      daysToDue: 22,
      discountCents: 0,
      interestCents: 0,
      fineCents: 0,
      paidAmountCents: 0,
      paidDate: null,
      institution: 'a_definir',
      paymentMethod: 'A definir',
      paymentForm: 'A definir',
    },
    {
      id: `${DEMO_EXPENSE_ID_PREFIX}parcela-paga`,
      dueDate: paidDate,
      amountCents: 68000,
      installment: '1/1',
      description: 'Pedágio mensal (Exemplo)',
      details: 'Fatura fictícia · Quitado',
      status: 'PAGO',
      daysToDue: 0,
      discountCents: 0,
      interestCents: 0,
      fineCents: 0,
      paidAmountCents: 68000,
      paidDate,
      institution: 'banco_do_brasil',
      paymentMethod: 'Débito automático',
      paymentForm: 'BB (93135-7) / Débito',
    },
  ];
}

export function hasFictitiousExpensesDemo(expenses: StoredExpense[]): boolean {
  return expenses.some((item) => item.id.startsWith(DEMO_EXPENSE_ID_PREFIX));
}

export function loadFictitiousExpensesDemo() {
  const demoItems = buildFictitiousExpensesDemo(getTodayIsoLocal());
  return appendExpensesWithoutDuplicates(demoItems);
}

export function clearFictitiousExpensesDemo() {
  updateStoredExpenses((prev) =>
    prev.filter((item) => !item.id.startsWith(DEMO_EXPENSE_ID_PREFIX)),
  );
}

/**
 * Adiciona despesas garantindo identidade única pelo `id` de origem,
 * impedindo duplicidade ao lançar novamente o mesmo evento financeiro.
 */
export function appendExpensesWithoutDuplicates(incoming: StoredExpense[]): {
  addedCount: number;
  skippedCount: number;
} {
  let addedCount = 0;
  let skippedCount = 0;

  updateStoredExpenses((prev) => {
    const existingIds = new Set(prev.map((item) => item.id));
    const uniqueIncoming: StoredExpense[] = [];

    for (const item of incoming) {
      if (existingIds.has(item.id)) {
        skippedCount += 1;
      } else {
        existingIds.add(item.id);
        uniqueIncoming.push(item);
        addedCount += 1;
      }
    }

    if (uniqueIncoming.length === 0) return prev;
    return [...uniqueIncoming, ...prev];
  });

  return { addedCount, skippedCount };
}
