import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFictitiousLicensingDemo,
  buildLicensingExpenseItems,
  DEFAULT_IPVA_2026_CALENDAR,
  evaluateLicensingAlert,
  findCalendarRuleForPlate,
  getLicensingExpensePrefix,
  isValidBrazilianPlate,
  parseLicensingSpreadsheet,
  resolveVehicleSchedule,
  splitTotalCentsIntoQuotas,
} from '../src/lib/vehicle-licensing.ts';

test('validates legacy and Mercosul Brazilian plates using fictitious data', () => {
  assert.equal(isValidBrazilianPlate('AAA1A01'), true);
  assert.equal(isValidBrazilianPlate('bbb-2242'), true);
  assert.equal(isValidBrazilianPlate('CCC3C00'), true);
  assert.equal(isValidBrazilianPlate('1234567'), false);
  assert.equal(isValidBrazilianPlate('PLACA'), false);
});

test('resolves 2026 calendar schedule by last two digits across all bands', () => {
  const r01 = findCalendarRuleForPlate('AAA1A01', DEFAULT_IPVA_2026_CALENDAR);
  assert.ok(r01);
  assert.equal(r01.licensingDate, '2026-03-06');
  assert.equal(r01.quota1Date, '2026-01-06');

  const r42 = findCalendarRuleForPlate('BBB2B42', DEFAULT_IPVA_2026_CALENDAR);
  assert.ok(r42);
  assert.equal(r42.licensingDate, '2026-04-10');
  assert.equal(r42.singleQuotaDate, '2026-02-10');

  const r00 = findCalendarRuleForPlate('CCC3C00', DEFAULT_IPVA_2026_CALENDAR);
  assert.ok(r00);
  assert.equal(r00.licensingDate, '2026-10-23');
  assert.equal(r00.quota1Date, '2026-08-24');

  const r59 = findCalendarRuleForPlate('DDD4459', DEFAULT_IPVA_2026_CALENDAR);
  assert.ok(r59);
  assert.equal(r59.licensingDate, '2026-10-02');
  assert.equal(r59.quota2Date, '2026-09-02');
});

test('evaluates alert stages accurately relative to today and lead days', () => {
  const schedule = resolveVehicleSchedule(
    'AAA1A06',
    DEFAULT_IPVA_2026_CALENDAR,
  );
  assert.ok(schedule);

  const future = evaluateLicensingAlert(schedule, 'ABERTO', '2026-03-01', 30);
  assert.equal(future.stage, 'FUTURO');
  assert.equal(future.isActionable, false);

  const openWindow = evaluateLicensingAlert(
    schedule,
    'ABERTO',
    '2026-04-20',
    30,
  );
  assert.equal(openWindow.stage, 'JANELA_ABERTA');
  assert.equal(openWindow.isActionable, true);
  assert.equal(openWindow.nextMilestoneDate, '2026-05-11');

  const inProgress = evaluateLicensingAlert(
    schedule,
    'PARCELADO',
    '2026-05-25',
    30,
  );
  assert.equal(inProgress.stage, 'EM_ANDAMENTO');
  assert.equal(inProgress.nextMilestoneDate, '2026-06-10');

  const overdue = evaluateLicensingAlert(schedule, 'ABERTO', '2026-07-20', 30);
  assert.equal(overdue.stage, 'VENCIDO');
  assert.equal(overdue.daysUntilLicensing, -10);

  const settled = evaluateLicensingAlert(schedule, 'QUITADO', '2026-07-20', 30);
  assert.equal(settled.stage, 'QUITADO');
  assert.equal(settled.isActionable, false);
});

test('parses combined calendar + fictitious plates CSV with multiline headers', () => {
  const sampleCsv = [
    ',CALENDÁRIO DE VENCIMENTOS DO IPVA 2027,,,,,,,',
    ',FINAL DE PLACA,,,"DATA DO\nLICENCIAMENTO\n2027",ANTECIPAÇÃO 2027,,,',
    ',1,1,31,2027-03-05,2027-01-05,2027-01-05,2027-02-05,2027-03-05',
    ',,41,61,2027-03-12,2027-01-12,2027-01-12,2027-02-12,2027-03-12',
    ',,,,,,',
    ',PLACAS,"DATA DO \nLICENCIAMENTO\n2027","COTA\nÚNICA",1 COTA,2 COTA,3 COTA',
    ',AAA1A01,2027-03-05,2027-01-05,2027-01-05,2027-02-05,2027-03-05',
    ',BBB2B41,2027-03-12,2027-01-12,2027-01-12,2027-02-12,2027-03-12',
  ].join('\n');

  const parsed = parseLicensingSpreadsheet(sampleCsv);
  assert.ok(parsed.calendar);
  assert.equal(parsed.calendar.year, 2027);
  assert.equal(parsed.calendar.rules.length, 2);
  assert.equal(parsed.vehicles.length, 2);
  assert.equal(parsed.vehicles[0].plate, 'AAA1A01');
  assert.equal(parsed.vehicles[0].schedule?.licensingDate, '2027-03-05');
  assert.equal(parsed.vehicles[1].plate, 'BBB2B41');
  assert.equal(parsed.vehicles[1].schedule?.quota2Date, '2027-02-12');
});

test('splits integer cents evenly with remainder placed on the last quota', () => {
  assert.deepEqual(splitTotalCentsIntoQuotas(10000, 3), [3333, 3333, 3334]);
  assert.deepEqual(splitTotalCentsIntoQuotas(30000, 3), [10000, 10000, 10000]);
  assert.deepEqual(splitTotalCentsIntoQuotas(0, 3), []);
});

test('builds deterministic traceable expense items for single and 3x quotas', () => {
  const schedule = resolveVehicleSchedule(
    'AAA1A06',
    DEFAULT_IPVA_2026_CALENDAR,
  );
  assert.ok(schedule);

  const single = buildLicensingExpenseItems({
    plate: 'AAA1A06',
    vehicleLabel: 'Caminhão Fictício 01',
    year: 2026,
    schedule,
    mode: 'COTA_UNICA',
    totalAmountCents: 245000,
  });
  assert.equal(single.length, 1);
  assert.equal(
    single[0].id,
    `${getLicensingExpensePrefix(2026, 'AAA1A06')}cota-unica`,
  );
  assert.equal(single[0].dueDate, '2026-05-11');
  assert.equal(single[0].amountCents, 245000);
  assert.equal(single[0].installment, '1/1');

  const three = buildLicensingExpenseItems({
    plate: 'AAA1A06',
    year: 2026,
    schedule,
    mode: 'PARCELADO_3X',
    totalAmountCents: 100000,
  });
  assert.equal(three.length, 3);
  assert.deepEqual(
    three.map((item) => item.amountCents),
    [33333, 33333, 33334],
  );
  assert.deepEqual(
    three.map((item) => item.dueDate),
    ['2026-05-11', '2026-06-10', '2026-07-10'],
  );
  assert.equal(
    three.reduce((sum, item) => sum + item.amountCents, 0),
    100000,
  );
});

test('builds fictitious demo fleet spanning all licensing alert stages', () => {
  const demo = buildFictitiousLicensingDemo('2026-06-15', 2026);
  assert.equal(demo.length, 5);

  const stages = demo.map((vehicle) => {
    const tracking = vehicle.trackingByYear[2026];
    assert.ok(tracking?.customSchedule);
    const evalResult = evaluateLicensingAlert(
      tracking.customSchedule,
      tracking.status,
      '2026-06-15',
      30,
    );
    return evalResult.stage;
  });

  assert.deepEqual(stages, [
    'VENCIDO',
    'JANELA_ABERTA',
    'EM_ANDAMENTO',
    'FUTURO',
    'QUITADO',
  ]);
});
