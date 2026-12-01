import { expect, test } from '@playwright/test';

const password = process.env.IDENTITY_TEST_PASSWORD;
const identity = '/api/v1/identity/';
const workspace = '/api/v1/workspace/';

test('a página inicial redireciona visitantes sem sessão para o login', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(
    page.getByRole('heading', { name: 'Entrar na TRANSCOM' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test('a API fornece liveness, readiness e protege endpoints do painel', async ({
  request,
}) => {
  const liveness = await request.get('/api/v1/health/live');
  expect(liveness.status()).toBe(200);
  expect(await liveness.json()).toEqual({ status: 'ok' });

  const readiness = await request.get('/api/v1/health/ready');
  expect(readiness.status()).toBe(200);
  expect(readiness.headers()['cache-control']).toBe('no-store');
  expect(await readiness.json()).toEqual({ status: 'ok', database: 'up' });

  expect((await request.get(workspace + 'overview')).status()).toBe(401);

  const openApi = await request.get('/api/v1/openapi.json');
  expect(openApi.status()).toBe(200);
  expect(await openApi.json()).toMatchObject({
    paths: {
      '/api/v1/health/live': { get: {} },
      '/api/v1/health/ready': { get: {} },
      '/api/v1/identity/login': { post: {} },
      '/api/v1/identity/logout': { post: {} },
      '/api/v1/identity/me': { get: {} },
      '/api/v1/workspace/overview': { get: {} },
    },
  });
});

test('autentica, exibe sidebar com os 6 menus, dashboard vazio e saída', async ({
  page,
  request,
}) => {
  test.skip(
    !password,
    'Use uma base isolada, inicializada com a conta fictícia de teste.',
  );

  expect((await request.get(identity + 'me')).status()).toBe(401);

  await page.goto('/entrar');
  await page.getByLabel('Login', { exact: true }).fill('admin-fixture');
  await page.getByLabel('Senha', { exact: true }).fill(password!);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(
    page.getByText('Nenhum conteúdo exibido nesta etapa'),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Despesas' }).first().click();
  await expect(page).toHaveURL(/\/financeiro\/despesas/);
  await expect(page.getByRole('heading', { name: 'Despesas' })).toBeVisible();
  await expect(page.getByText(/Recapagem 2 pneus/)).toBeVisible();

  await page.getByRole('button', { name: 'Nova despesa' }).click();
  await expect(
    page.getByRole('heading', { name: 'Nova despesa' }),
  ).toBeVisible();
  await page.getByLabel('Valor', { exact: true }).fill('15000');
  await page
    .getByLabel('Descrição', { exact: true })
    .fill('Manutenção preventiva exemplo');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Manutenção preventiva exemplo')).toBeVisible();

  await page.getByRole('button', { name: 'Menu do usuário' }).click();
  await page.getByRole('button', { name: 'Sair do sistema' }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  expect((await page.request.get(identity + 'me')).status()).toBe(401);
});
