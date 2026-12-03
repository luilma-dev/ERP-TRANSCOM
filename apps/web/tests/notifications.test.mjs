import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

const srcRootUrl = new URL('../src/', import.meta.url).href;
const hookSource = `
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC_ROOT = ${JSON.stringify(srcRootUrl)};

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const candidate = new URL(specifier.slice(2) + '.ts', SRC_ROOT).href;
    if (existsSync(fileURLToPath(candidate))) {
      return nextResolve(candidate, context);
    }
  }
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    try {
      return await nextResolve(specifier, context);
    } catch {
      const parentUrl = context.parentURL ?? SRC_ROOT;
      const candidate = new URL(specifier + '.ts', parentUrl).href;
      if (existsSync(fileURLToPath(candidate))) {
        return nextResolve(candidate, context);
      }
    }
  }
  return nextResolve(specifier, context);
}
`;

register(
  `data:text/javascript;base64,${Buffer.from(hookSource).toString('base64')}`,
);

const { buildFictitiousExpensesDemo } =
  await import('../src/lib/finance-expenses-store.ts');
const { buildFinanceNotifications } =
  await import('../src/lib/notifications.ts');
const { buildFictitiousLicensingDemo, DEFAULT_IPVA_2026_CALENDAR } =
  await import('../src/lib/vehicle-licensing.ts');

test('builds fictitious installment demo using integer cents across all stages', () => {
  const demo = buildFictitiousExpensesDemo('2026-06-15');
  assert.equal(demo.length, 5);
  for (const item of demo) {
    assert.equal(Number.isInteger(item.amountCents), true);
    assert.equal(Number.isInteger(item.paidAmountCents), true);
  }
  assert.equal(demo.filter((item) => item.status === 'EM_ABERTO').length, 4);
  assert.equal(demo.filter((item) => item.status === 'PAGO').length, 1);
});

test('alerts overdue, due-today, and <=7-day installments ordered by urgency', () => {
  const todayIso = '2026-06-15';
  const expenses = buildFictitiousExpensesDemo(todayIso);

  const notifications = buildFinanceNotifications({
    expenses,
    licensing: {
      calendars: [DEFAULT_IPVA_2026_CALENDAR],
      vehicles: [],
      leadDays: 30,
    },
    todayIso,
  });

  // Overdue (-2d), today (0d), and soon (+3d) appear; future (+22d) and paid (-10d) do not.
  assert.equal(notifications.length, 3);
  assert.deepEqual(
    notifications.map((n) => n.badgeLabel),
    ['Vencida', 'Vence hoje', 'Em 3 dias'],
  );
  assert.deepEqual(
    notifications.map((n) => n.tone),
    ['danger', 'danger', 'open'],
  );
  assert.equal(notifications[0].title, 'Manutenção frota (Exemplo) (1/3)');
  assert.equal(notifications[1].title, 'Seguro carga (Exemplo) (2/4)');
  assert.match(notifications[0].href, /^\/financeiro\/despesas\?q=/);
});

test('combines overdue/upcoming installments with actionable licensing vehicles', () => {
  const todayIso = '2026-06-15';
  const expenses = buildFictitiousExpensesDemo(todayIso);
  const vehicles = buildFictitiousLicensingDemo(todayIso, 2026);

  const notifications = buildFinanceNotifications({
    expenses,
    licensing: {
      calendars: [DEFAULT_IPVA_2026_CALENDAR],
      vehicles,
      leadDays: 30,
    },
    todayIso,
  });

  const licensingNotifs = notifications.filter(
    (n) => n.source === 'licenciamento',
  );
  // AAA1A01 (VENCIDO), BBB2B42 (JANELA_ABERTA +12d), CCC3C55 (EM_ANDAMENTO)
  // DDD4D78 (+75d FUTURO) and EEE5E04 (QUITADO) stay quiet.
  assert.equal(licensingNotifs.length, 3);
  assert.deepEqual(
    licensingNotifs.map((n) => n.badgeLabel),
    ['IPVA vencido', 'Janela aberta', 'Parcelado (2ª cota)'],
  );
  assert.equal(licensingNotifs[0].href, '/financeiro/licenciamento');
  assert.equal(notifications.length, 6);
});
