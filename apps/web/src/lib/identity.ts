export async function identityRequest<T>(
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  const response = await fetch('/api/v1/identity/' + path, {
    method,
    cache: 'no-store',
    headers:
      body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const details = await response.json().catch(() => null);
    throw new IdentityError(
      response.status,
      typeof details?.message === 'string'
        ? details.message
        : 'Falha ao acessar o ERP.',
    );
  }
  return response.json() as Promise<T>;
}

export class IdentityError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export type Account = {
  id: string;
  login: string;
  name: string;
  permissions: string[];
  isSystemAdmin?: boolean;
  roles?: string[];
};

export function apiRequest<T>(url: string, method = 'GET', body?: unknown) {
  return fetch(url, {
    method,
    cache: 'no-store',
    headers:
      body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).then(async (response) => {
    if (!response.ok) {
      const details = await response.json().catch(() => null);
      throw new IdentityError(
        response.status,
        typeof details?.message === 'string'
          ? details.message
          : 'Falha ao acessar o ERP.',
      );
    }
    return response.json() as Promise<T>;
  });
}

export const fieldStyle =
  'flex h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-3.5 py-2 text-sm text-foreground shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none';

export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Não foi possível completar a solicitação.';
}
