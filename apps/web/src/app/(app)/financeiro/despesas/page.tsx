import { Suspense } from 'react';
import { ExpensesScreen } from '@/components/finance/expenses-screen';

export default function ExpensesPage() {
  return (
    <Suspense>
      <ExpensesScreen />
    </Suspense>
  );
}
