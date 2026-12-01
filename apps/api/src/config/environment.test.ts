import { describe, expect, it } from 'vitest';
import { readApiEnvironment } from './environment';

const databaseUrl = 'postgresql://tester:fixture@127.0.0.1:5432/transcom_test';

describe('configuração da API', () => {
  it('usa o endereço e a porta locais por padrão', () => {
    expect(readApiEnvironment({ DATABASE_URL: databaseUrl })).toEqual({
      databaseUrl,
      host: '127.0.0.1',
      port: 3001,
    });
  });

  it('aceita endereço e porta definidos no ambiente', () => {
    expect(
      readApiEnvironment({
        DATABASE_URL: databaseUrl,
        API_HOST: '0.0.0.0',
        API_PORT: '3101',
      }),
    ).toMatchObject({ host: '0.0.0.0', port: 3101 });
  });

  it('usa PORT da plataforma e 0.0.0.0 em produção quando API_* não é informado', () => {
    expect(
      readApiEnvironment({
        DATABASE_URL: databaseUrl,
        NODE_ENV: 'production',
        PORT: '8080',
      }),
    ).toMatchObject({ host: '0.0.0.0', port: 8080 });
  });

  it.each([
    undefined,
    'inválida',
    'https://localhost/db',
    'postgres://localhost',
  ])('rejeita URL de banco ausente ou inválida (%s)', (value) => {
    expect(() => readApiEnvironment({ DATABASE_URL: value })).toThrow(
      'DATABASE_URL',
    );
  });

  it.each(['0', '65536', '3000.5', 'inválida'])(
    'rejeita porta inválida (%s)',
    (value) => {
      expect(() =>
        readApiEnvironment({ DATABASE_URL: databaseUrl, API_PORT: value }),
      ).toThrow('API_PORT');
    },
  );
});
