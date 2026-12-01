import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/shell/app-shell';
import { getServerSessionAccount } from '@/lib/server-session';

export default async function AuthenticatedLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const account = await getServerSessionAccount();
  if (!account) {
    redirect('/entrar');
  }

  return <AppShell account={account}>{children}</AppShell>;
}
