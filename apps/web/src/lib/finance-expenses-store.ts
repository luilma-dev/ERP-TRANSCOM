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
