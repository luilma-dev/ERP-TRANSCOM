import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnvFile } from 'node:process';

export function loadLocalEnvironment() {
  const localFile = resolve(__dirname, '../../../../.env');
  if (process.env.NODE_ENV !== 'production' && existsSync(localFile)) {
    loadEnvFile(localFile);
  }
}

export function readApiEnvironment(env: NodeJS.ProcessEnv = process.env) {
  const databaseUrl = env.DATABASE_URL && URL.parse(env.DATABASE_URL);
  if (
    !databaseUrl ||
    !['postgres:', 'postgresql:'].includes(databaseUrl.protocol) ||
    !databaseUrl.hostname ||
    databaseUrl.pathname.length <= 1
  ) {
    throw new Error('DATABASE_URL deve apontar para um banco PostgreSQL.');
  }

  const rawPort = env.API_PORT ?? env.PORT;
  const port = Number(rawPort ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('API_PORT deve ser um número inteiro entre 1 e 65535.');
  }

  const defaultHost = env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1';

  return {
    databaseUrl: databaseUrl.href,
    host: env.API_HOST?.trim() || defaultHost,
    port,
  };
}
