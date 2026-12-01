import { headers } from 'next/headers';
import type { Account } from '@/lib/identity';

const apiOrigin = process.env.API_ORIGIN?.trim() || 'http://127.0.0.1:3001';

/** Fetches the active ERP session account on the server, if present. */
export async function getServerSessionAccount(): Promise<Account | null> {
  const requestHeaders = await headers();
  const cookie = requestHeaders.get('cookie');
  if (!cookie) return null;
  try {
    const response = await fetch(new URL('/api/v1/identity/me', apiOrigin), {
      headers: { cookie },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    return (await response.json()) as Account;
  } catch {
    return null;
  }
}

/** Checks on the server whether the incoming request has an active ERP session. */
export async function hasActiveSession() {
  return Boolean(await getServerSessionAccount());
}
