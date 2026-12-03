export type PlateEndingRule = {
  finalDigit: number;
  bandMin: number;
  bandMax: number;
  licensingDate: string;
  singleQuotaDate: string;
  quota1Date: string;
  quota2Date: string;
  quota3Date: string;
};

export type LicensingCalendar = {
  year: number;
  label: string;
  rules: PlateEndingRule[];
};

export type LicensingTrackingStatus = 'ABERTO' | 'PARCELADO' | 'QUITADO';

export type VehicleYearSchedule = {
  licensingDate: string;
  singleQuotaDate: string;
  quota1Date: string;
  quota2Date: string;
  quota3Date: string;
};

export type VehicleYearTracking = {
  status: LicensingTrackingStatus;
  customSchedule?: VehicleYearSchedule;
};

export type TrackedVehicle = {
  id: string;
  plate: string;
  label: string;
  trackingByYear: Record<number, VehicleYearTracking>;
};

export type LicensingAlertStage =
  'VENCIDO' | 'JANELA_ABERTA' | 'EM_ANDAMENTO' | 'FUTURO' | 'QUITADO';

export type LicensingEvaluation = {
  stage: LicensingAlertStage;
  stageLabel: string;
  nextMilestoneLabel: string;
  nextMilestoneDate: string;
  daysUntilMilestone: number;
  daysUntilLicensing: number;
  isActionable: boolean;
};

export type ParsedLicensingImport = {
  calendar: LicensingCalendar | null;
  vehicles: {
    plate: string;
    schedule: VehicleYearSchedule | null;
    year: number | null;
  }[];
  ignoredRows: number;
};

/**
 * Calendário oficial de vencimentos do IPVA 2026 (regra pública por dois
 * últimos dígitos da placa). Novos anos podem ser importados via CSV.
 */
export const DEFAULT_IPVA_2026_CALENDAR: LicensingCalendar = {
  year: 2026,
  label: 'Calendário IPVA 2026',
  rules: [
    {
      finalDigit: 1,
      bandMin: 1,
      bandMax: 31,
      licensingDate: '2026-03-06',
      singleQuotaDate: '2026-01-06',
      quota1Date: '2026-01-06',
      quota2Date: '2026-02-06',
      quota3Date: '2026-03-06',
    },
    {
      finalDigit: 1,
      bandMin: 41,
      bandMax: 61,
      licensingDate: '2026-03-13',
      singleQuotaDate: '2026-01-13',
      quota1Date: '2026-01-13',
      quota2Date: '2026-02-13',
      quota3Date: '2026-03-13',
    },
    {
      finalDigit: 1,
      bandMin: 71,
      bandMax: 91,
      licensingDate: '2026-03-20',
      singleQuotaDate: '2026-01-20',
      quota1Date: '2026-01-20',
      quota2Date: '2026-02-20',
      quota3Date: '2026-03-20',
    },
    {
      finalDigit: 2,
      bandMin: 2,
      bandMax: 32,
      licensingDate: '2026-03-27',
      singleQuotaDate: '2026-01-27',
      quota1Date: '2026-01-27',
      quota2Date: '2026-02-27',
      quota3Date: '2026-03-27',
    },
    {
      finalDigit: 2,
      bandMin: 42,
      bandMax: 62,
      licensingDate: '2026-04-10',
      singleQuotaDate: '2026-02-10',
      quota1Date: '2026-02-10',
      quota2Date: '2026-03-10',
      quota3Date: '2026-04-10',
    },
    {
      finalDigit: 2,
      bandMin: 72,
      bandMax: 92,
      licensingDate: '2026-04-17',
      singleQuotaDate: '2026-02-19',
      quota1Date: '2026-02-19',
      quota2Date: '2026-03-17',
      quota3Date: '2026-04-17',
    },
    {
      finalDigit: 3,
      bandMin: 3,
      bandMax: 33,
      licensingDate: '2026-04-24',
      singleQuotaDate: '2026-02-24',
      quota1Date: '2026-02-24',
      quota2Date: '2026-03-24',
      quota3Date: '2026-04-24',
    },
    {
      finalDigit: 3,
      bandMin: 43,
      bandMax: 63,
      licensingDate: '2026-05-08',
      singleQuotaDate: '2026-03-09',
      quota1Date: '2026-03-09',
      quota2Date: '2026-04-08',
      quota3Date: '2026-05-08',
    },
    {
      finalDigit: 3,
      bandMin: 73,
      bandMax: 93,
      licensingDate: '2026-05-15',
      singleQuotaDate: '2026-03-16',
      quota1Date: '2026-03-16',
      quota2Date: '2026-04-15',
      quota3Date: '2026-05-15',
    },
    {
      finalDigit: 4,
      bandMin: 4,
      bandMax: 34,
      licensingDate: '2026-05-22',
      singleQuotaDate: '2026-03-23',
      quota1Date: '2026-03-23',
      quota2Date: '2026-04-22',
      quota3Date: '2026-05-22',
    },
    {
      finalDigit: 4,
      bandMin: 44,
      bandMax: 64,
      licensingDate: '2026-05-29',
      singleQuotaDate: '2026-03-30',
      quota1Date: '2026-03-30',
      quota2Date: '2026-04-29',
      quota3Date: '2026-05-29',
    },
    {
      finalDigit: 4,
      bandMin: 74,
      bandMax: 94,
      licensingDate: '2026-06-12',
      singleQuotaDate: '2026-04-13',
      quota1Date: '2026-04-13',
      quota2Date: '2026-05-12',
      quota3Date: '2026-06-12',
    },
    {
      finalDigit: 5,
      bandMin: 5,
      bandMax: 35,
      licensingDate: '2026-06-19',
      singleQuotaDate: '2026-04-20',
      quota1Date: '2026-04-20',
      quota2Date: '2026-05-19',
      quota3Date: '2026-06-19',
    },
    {
      finalDigit: 5,
      bandMin: 45,
      bandMax: 65,
      licensingDate: '2026-06-26',
      singleQuotaDate: '2026-04-27',
      quota1Date: '2026-04-27',
      quota2Date: '2026-05-26',
      quota3Date: '2026-06-26',
    },
    {
      finalDigit: 5,
      bandMin: 75,
      bandMax: 95,
      licensingDate: '2026-07-03',
      singleQuotaDate: '2026-05-04',
      quota1Date: '2026-05-04',
      quota2Date: '2026-06-03',
      quota3Date: '2026-07-03',
    },
    {
      finalDigit: 6,
      bandMin: 6,
      bandMax: 36,
      licensingDate: '2026-07-10',
      singleQuotaDate: '2026-05-11',
      quota1Date: '2026-05-11',
      quota2Date: '2026-06-10',
      quota3Date: '2026-07-10',
    },
    {
      finalDigit: 6,
      bandMin: 46,
      bandMax: 66,
      licensingDate: '2026-07-17',
      singleQuotaDate: '2026-05-18',
      quota1Date: '2026-05-18',
      quota2Date: '2026-06-17',
      quota3Date: '2026-07-17',
    },
    {
      finalDigit: 6,
      bandMin: 76,
      bandMax: 96,
      licensingDate: '2026-08-07',
      singleQuotaDate: '2026-06-08',
      quota1Date: '2026-06-08',
      quota2Date: '2026-07-07',
      quota3Date: '2026-08-07',
    },
    {
      finalDigit: 7,
      bandMin: 7,
      bandMax: 37,
      licensingDate: '2026-08-14',
      singleQuotaDate: '2026-06-15',
      quota1Date: '2026-06-15',
      quota2Date: '2026-07-14',
      quota3Date: '2026-08-14',
    },
    {
      finalDigit: 7,
      bandMin: 47,
      bandMax: 67,
      licensingDate: '2026-08-21',
      singleQuotaDate: '2026-06-22',
      quota1Date: '2026-06-22',
      quota2Date: '2026-07-21',
      quota3Date: '2026-08-21',
    },
    {
      finalDigit: 7,
      bandMin: 77,
      bandMax: 97,
      licensingDate: '2026-08-28',
      singleQuotaDate: '2026-06-29',
      quota1Date: '2026-06-29',
      quota2Date: '2026-07-28',
      quota3Date: '2026-08-28',
    },
    {
      finalDigit: 8,
      bandMin: 8,
      bandMax: 38,
      licensingDate: '2026-09-04',
      singleQuotaDate: '2026-07-06',
      quota1Date: '2026-07-06',
      quota2Date: '2026-08-04',
      quota3Date: '2026-09-04',
    },
    {
      finalDigit: 8,
      bandMin: 48,
      bandMax: 68,
      licensingDate: '2026-09-11',
      singleQuotaDate: '2026-07-13',
      quota1Date: '2026-07-13',
      quota2Date: '2026-08-11',
      quota3Date: '2026-09-11',
    },
    {
      finalDigit: 8,
      bandMin: 78,
      bandMax: 98,
      licensingDate: '2026-09-18',
      singleQuotaDate: '2026-07-20',
      quota1Date: '2026-07-20',
      quota2Date: '2026-08-18',
      quota3Date: '2026-09-18',
    },
    {
      finalDigit: 9,
      bandMin: 9,
      bandMax: 39,
      licensingDate: '2026-09-25',
      singleQuotaDate: '2026-07-27',
      quota1Date: '2026-07-27',
      quota2Date: '2026-08-25',
      quota3Date: '2026-09-25',
    },
    {
      finalDigit: 9,
      bandMin: 49,
      bandMax: 69,
      licensingDate: '2026-10-02',
      singleQuotaDate: '2026-08-03',
      quota1Date: '2026-08-03',
      quota2Date: '2026-09-02',
      quota3Date: '2026-10-02',
    },
    {
      finalDigit: 9,
      bandMin: 79,
      bandMax: 99,
      licensingDate: '2026-10-16',
      singleQuotaDate: '2026-08-17',
      quota1Date: '2026-08-17',
      quota2Date: '2026-09-16',
      quota3Date: '2026-10-16',
    },
    {
      finalDigit: 0,
      bandMin: 0,
      bandMax: 30,
      licensingDate: '2026-10-23',
      singleQuotaDate: '2026-08-24',
      quota1Date: '2026-08-24',
      quota2Date: '2026-09-23',
      quota3Date: '2026-10-23',
    },
    {
      finalDigit: 0,
      bandMin: 40,
      bandMax: 60,
      licensingDate: '2026-11-06',
      singleQuotaDate: '2026-09-08',
      quota1Date: '2026-09-08',
      quota2Date: '2026-10-06',
      quota3Date: '2026-11-06',
    },
    {
      finalDigit: 0,
      bandMin: 70,
      bandMax: 90,
      licensingDate: '2026-11-13',
      singleQuotaDate: '2026-09-14',
      quota1Date: '2026-09-14',
      quota2Date: '2026-10-13',
      quota3Date: '2026-11-13',
    },
  ],
};

const PLATE_REGEX = /^[A-Z]{3}(?:\d{4}|\d[A-Z]\d{2})$/;

export function normalizePlate(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function isValidBrazilianPlate(raw: string): boolean {
  return PLATE_REGEX.test(normalizePlate(raw));
}

export function getPlateLastTwoDigits(raw: string): number | null {
  const plate = normalizePlate(raw);
  if (!PLATE_REGEX.test(plate)) return null;
  const lastTwo = Number.parseInt(plate.slice(-2), 10);
  return Number.isNaN(lastTwo) ? null : lastTwo;
}

export function formatBandRange(min: number, max: number): string {
  return `${String(min).padStart(2, '0')} a ${String(max).padStart(2, '0')}`;
}

/**
 * Localiza a regra oficial do calendário correspondente aos dois últimos
 * dígitos da placa (suporta padrão antigo LLLNNNN e Mercosul LLLNLNN).
 */
export function findCalendarRuleForPlate(
  plate: string,
  calendar: LicensingCalendar,
): PlateEndingRule | null {
  const lastTwo = getPlateLastTwoDigits(plate);
  if (lastTwo === null) return null;
  const finalDigit = lastTwo % 10;

  return (
    calendar.rules.find(
      (rule) =>
        rule.finalDigit === finalDigit &&
        lastTwo >= rule.bandMin &&
        lastTwo <= rule.bandMax,
    ) ?? null
  );
}

export function resolveVehicleSchedule(
  plate: string,
  calendar: LicensingCalendar,
  customSchedule?: VehicleYearSchedule,
): VehicleYearSchedule | null {
  if (customSchedule) return customSchedule;
  const rule = findCalendarRuleForPlate(plate, calendar);
  if (!rule) return null;
  return {
    licensingDate: rule.licensingDate,
    singleQuotaDate: rule.singleQuotaDate,
    quota1Date: rule.quota1Date,
    quota2Date: rule.quota2Date,
    quota3Date: rule.quota3Date,
  };
}

function parseIsoDayUtc(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  return Date.UTC(year, month - 1, day);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const fromMs = parseIsoDayUtc(fromIso);
  const toMs = parseIsoDayUtc(toIso);
  if (fromMs === null || toMs === null) return 0;
  return Math.round((toMs - fromMs) / 86_400_000);
}

export function formatShortDayMonth(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  return `${match[3]}/${match[2]}`;
}

export function formatCountdownLabel(days: number): string {
  if (days < 0) {
    const abs = Math.abs(days);
    return abs === 1 ? 'há 1 dia' : `há ${abs} dias`;
  }
  if (days === 0) return 'vence hoje';
  if (days === 1) return 'em 1 dia';
  return `em ${days} dias`;
}

/**
 * Classifica o estágio preventivo de licenciamento/IPVA de um veículo
 * considerando a antecedência configurada antes da 1ª Cota / Cota Única.
 */
export function evaluateLicensingAlert(
  schedule: VehicleYearSchedule,
  trackingStatus: LicensingTrackingStatus,
  todayIso: string,
  leadDays = 30,
): LicensingEvaluation {
  const daysUntilLicensing = diffDaysIso(todayIso, schedule.licensingDate);

  if (trackingStatus === 'QUITADO') {
    return {
      stage: 'QUITADO',
      stageLabel: 'Quitado',
      nextMilestoneLabel: 'Licenciamento',
      nextMilestoneDate: schedule.licensingDate,
      daysUntilMilestone: daysUntilLicensing,
      daysUntilLicensing,
      isActionable: false,
    };
  }

  if (daysUntilLicensing < 0) {
    return {
      stage: 'VENCIDO',
      stageLabel: 'Vencido',
      nextMilestoneLabel: 'Licenciamento vencido',
      nextMilestoneDate: schedule.licensingDate,
      daysUntilMilestone: daysUntilLicensing,
      daysUntilLicensing,
      isActionable: true,
    };
  }

  const daysUntilQuota1 = diffDaysIso(todayIso, schedule.quota1Date);
  if (daysUntilQuota1 >= 0) {
    if (daysUntilQuota1 <= leadDays) {
      return {
        stage: 'JANELA_ABERTA',
        stageLabel: 'Prazo aberto',
        nextMilestoneLabel: '1ª Cota / Cota Única',
        nextMilestoneDate: schedule.quota1Date,
        daysUntilMilestone: daysUntilQuota1,
        daysUntilLicensing,
        isActionable: true,
      };
    }

    return {
      stage: 'FUTURO',
      stageLabel: 'No prazo',
      nextMilestoneLabel: '1ª Cota / Cota Única',
      nextMilestoneDate: schedule.quota1Date,
      daysUntilMilestone: daysUntilQuota1,
      daysUntilLicensing,
      isActionable: false,
    };
  }

  const daysUntilQuota2 = diffDaysIso(todayIso, schedule.quota2Date);
  if (daysUntilQuota2 >= 0) {
    return {
      stage: 'EM_ANDAMENTO',
      stageLabel:
        trackingStatus === 'PARCELADO' ? 'Parcelado (2ª cota)' : 'Em andamento',
      nextMilestoneLabel: '2ª Cota',
      nextMilestoneDate: schedule.quota2Date,
      daysUntilMilestone: daysUntilQuota2,
      daysUntilLicensing,
      isActionable: true,
    };
  }

  return {
    stage: 'EM_ANDAMENTO',
    stageLabel:
      trackingStatus === 'PARCELADO' ? 'Parcelado (3ª cota)' : 'Prazo final',
    nextMilestoneLabel: '3ª Cota / Licenciamento',
    nextMilestoneDate: schedule.licensingDate,
    daysUntilMilestone: daysUntilLicensing,
    daysUntilLicensing,
    isActionable: true,
  };
}

function normalizeHeaderText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function detectDelimiter(text: string): string {
  const sample = text.slice(0, 2000);
  const commas = (sample.match(/,/g) ?? []).length;
  const semicolons = (sample.match(/;/g) ?? []).length;
  const tabs = (sample.match(/\t/g) ?? []).length;
  if (tabs > commas && tabs > semicolons) return '\t';
  if (semicolons > commas) return ';';
  return ',';
}

function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(clean);
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const char = clean[i];
    if (inQuotes) {
      if (char === '"') {
        if (clean[i + 1] === '"') {
          currentCell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (char === '\r' || char === '\n') {
      if (char === '\r' && clean[i + 1] === '\n') {
        i += 1;
      }
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  return rows;
}

function parseFlexibleDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) return trimmed;

  const brMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (brMatch) {
    const day = brMatch[1].padStart(2, '0');
    const month = brMatch[2].padStart(2, '0');
    const year = brMatch[3];
    return `${year}-${month}-${day}`;
  }

  return null;
}

function extractYearFromDate(iso: string | null): number | null {
  if (!iso) return null;
  const year = Number.parseInt(iso.slice(0, 4), 10);
  return Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : null;
}

/**
 * Lê planilhas CSV contendo a tabela de calendário IPVA (por final de placa),
 * a lista de placas da frota, ou ambos no mesmo arquivo.
 */
export function parseLicensingSpreadsheet(
  csvText: string,
): ParsedLicensingImport {
  const matrix = parseCsvMatrix(csvText);
  const rules: PlateEndingRule[] = [];
  const vehicleMap = new Map<
    string,
    {
      plate: string;
      schedule: VehicleYearSchedule | null;
      year: number | null;
    }
  >();

  let detectedCalendarYear: number | null = null;
  let ignoredRows = 0;

  for (const row of matrix) {
    const nonEmpty = row.filter((cell) => cell.trim().length > 0);
    if (nonEmpty.length === 0) continue;

    const joinedNormalized = normalizeHeaderText(nonEmpty.join(' '));
    const titleYearMatch = /IPVA\s+(20\d{2})|LICENCIAM\w*\s+(20\d{2})/.exec(
      joinedNormalized,
    );
    if (titleYearMatch) {
      const candidate = Number.parseInt(
        titleYearMatch[1] ?? titleYearMatch[2],
        10,
      );
      if (!Number.isNaN(candidate)) {
        detectedCalendarYear = candidate;
      }
    }

    // 1. Verifica se a linha contém uma placa brasileira válida
    const plateColIndex = row.findIndex((cell) => isValidBrazilianPlate(cell));
    if (plateColIndex >= 0) {
      const plate = normalizePlate(row[plateColIndex]);
      const datesAfterPlate = row
        .slice(plateColIndex + 1)
        .map(parseFlexibleDate)
        .filter((d): d is string => d !== null);

      const schedule: VehicleYearSchedule | null =
        datesAfterPlate.length >= 5
          ? {
              licensingDate: datesAfterPlate[0],
              singleQuotaDate: datesAfterPlate[1],
              quota1Date: datesAfterPlate[2],
              quota2Date: datesAfterPlate[3],
              quota3Date: datesAfterPlate[4],
            }
          : null;

      const year =
        extractYearFromDate(schedule?.licensingDate ?? null) ??
        detectedCalendarYear;

      vehicleMap.set(plate, { plate, schedule, year });
      continue;
    }

    // 2. Verifica se a linha pertence à tabela de calendário (5 datas + faixa numérica)
    const dateCells: { index: number; iso: string }[] = [];
    row.forEach((cell, idx) => {
      const parsed = parseFlexibleDate(cell);
      if (parsed) dateCells.push({ index: idx, iso: parsed });
    });

    if (dateCells.length >= 5) {
      const firstDateIdx = dateCells[0].index;
      const numericBeforeDate = row
        .slice(0, firstDateIdx)
        .map((cell) => cell.trim())
        .filter((cell) => /^\d{1,2}$/.test(cell))
        .map((cell) => Number.parseInt(cell, 10));

      if (numericBeforeDate.length >= 2) {
        const finalDigit = numericBeforeDate[0] % 10;
        const bandMin =
          numericBeforeDate.length >= 3
            ? numericBeforeDate[1]
            : numericBeforeDate[0];
        const bandMax =
          numericBeforeDate.length >= 3
            ? numericBeforeDate[2]
            : numericBeforeDate[1];

        const licensingDate = dateCells[0].iso;
        const singleQuotaDate = dateCells[1].iso;
        const quota1Date = dateCells[2].iso;
        const quota2Date = dateCells[3].iso;
        const quota3Date = dateCells[4].iso;

        detectedCalendarYear ??= extractYearFromDate(licensingDate);

        rules.push({
          finalDigit,
          bandMin,
          bandMax,
          licensingDate,
          singleQuotaDate,
          quota1Date,
          quota2Date,
          quota3Date,
        });
        continue;
      }
    }

    // Cabeçalhos ou linhas auxiliares sem placa nem 5 datas
    if (
      !joinedNormalized.includes('CALENDARIO') &&
      !joinedNormalized.includes('FINAL DE PLACA') &&
      !joinedNormalized.includes('PLACAS') &&
      !joinedNormalized.includes('COTA') &&
      !joinedNormalized.includes('PARCELAMENTO')
    ) {
      ignoredRows += 1;
    }
  }

  const calendar: LicensingCalendar | null =
    rules.length > 0 && detectedCalendarYear !== null
      ? {
          year: detectedCalendarYear,
          label: `Calendário IPVA ${detectedCalendarYear}`,
          rules,
        }
      : null;

  return {
    calendar,
    vehicles: Array.from(vehicleMap.values()),
    ignoredRows,
  };
}

export type LicensingLaunchMode = 'COTA_UNICA' | 'PARCELADO_3X';

export type LicensingExpenseItem = {
  id: string;
  dueDate: string;
  amountCents: number;
  installment: string;
  description: string;
  details: string;
};

/**
 * Divide um total em centavos inteiros em N parcelas iguais colocando eventual
 * resto de centavos na última parcela (sem aritmética de ponto flutuante).
 */
export function splitTotalCentsIntoQuotas(
  totalCents: number,
  count: number,
): number[] {
  if (!Number.isInteger(totalCents) || totalCents <= 0 || count <= 0) {
    return [];
  }
  const base = Math.floor(totalCents / count);
  const remainder = totalCents - base * count;
  return Array.from({ length: count }, (_, idx) =>
    idx === count - 1 ? base + remainder : base,
  );
}

/**
 * Prefixo determinístico de origem para impedir duplicidade de despesas de
 * licenciamento/IPVA para o mesmo veículo e exercício.
 */
export function getLicensingExpensePrefix(year: number, plate: string): string {
  return `licensing:${year}:${normalizePlate(plate)}:`;
}

export function buildLicensingExpenseItems(params: {
  plate: string;
  vehicleLabel?: string;
  year: number;
  schedule: VehicleYearSchedule;
  mode: LicensingLaunchMode;
  totalAmountCents: number;
}): LicensingExpenseItem[] {
  const plate = normalizePlate(params.plate);
  const prefix = getLicensingExpensePrefix(params.year, plate);
  const detailParts = [
    `Placa ${plate}`,
    params.vehicleLabel?.trim() || null,
    'IPVA / LICENCIAMENTO',
  ].filter(Boolean);
  const details = detailParts.join(' · ');

  if (params.mode === 'COTA_UNICA') {
    if (params.totalAmountCents <= 0) return [];
    return [
      {
        id: `${prefix}cota-unica`,
        dueDate: params.schedule.singleQuotaDate,
        amountCents: params.totalAmountCents,
        installment: '1/1',
        description: `IPVA / LICENCIAMENTO ${params.year} - ${plate} (COTA ÚNICA)`,
        details,
      },
    ];
  }

  const quotaAmounts = splitTotalCentsIntoQuotas(params.totalAmountCents, 3);
  const quotaDates = [
    params.schedule.quota1Date,
    params.schedule.quota2Date,
    params.schedule.quota3Date,
  ];

  return quotaAmounts.map((amountCents, index) => ({
    id: `${prefix}cota-${index + 1}`,
    dueDate: quotaDates[index],
    amountCents,
    installment: `${index + 1}/3`,
    description: `IPVA / LICENCIAMENTO ${params.year} - ${plate}`,
    details,
  }));
}

export type StoredLicensingState = {
  calendars: LicensingCalendar[];
  vehicles: TrackedVehicle[];
  leadDays: number;
};

const LICENSING_STORAGE_KEY = 'transcom:licensing:v1';
const LICENSING_STORAGE_EVENT = 'transcom:licensing-updated';

export const DEFAULT_LICENSING_STATE: StoredLicensingState = {
  calendars: [DEFAULT_IPVA_2026_CALENDAR],
  vehicles: [],
  leadDays: 30,
};

export const DEFAULT_LICENSING_STATE_JSON = JSON.stringify(
  DEFAULT_LICENSING_STATE,
);

export function readLicensingRaw(): string {
  if (typeof window === 'undefined') return DEFAULT_LICENSING_STATE_JSON;
  try {
    return (
      window.localStorage.getItem(LICENSING_STORAGE_KEY) ??
      DEFAULT_LICENSING_STATE_JSON
    );
  } catch {
    return DEFAULT_LICENSING_STATE_JSON;
  }
}

export function parseLicensingRaw(raw: string): StoredLicensingState {
  try {
    const parsed = JSON.parse(raw) as Partial<StoredLicensingState>;
    const calendars =
      Array.isArray(parsed.calendars) && parsed.calendars.length > 0
        ? parsed.calendars
        : [DEFAULT_IPVA_2026_CALENDAR];
    const vehicles = Array.isArray(parsed.vehicles) ? parsed.vehicles : [];
    const leadDays =
      typeof parsed.leadDays === 'number' && parsed.leadDays > 0
        ? parsed.leadDays
        : 30;
    return { calendars, vehicles, leadDays };
  } catch {
    return DEFAULT_LICENSING_STATE;
  }
}

export function subscribeLicensing(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(LICENSING_STORAGE_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(LICENSING_STORAGE_EVENT, handler);
  };
}

export function updateStoredLicensing(
  updater: (prev: StoredLicensingState) => StoredLicensingState,
) {
  const current = parseLicensingRaw(readLicensingRaw());
  const next = updater(current);
  try {
    window.localStorage.setItem(LICENSING_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(LICENSING_STORAGE_EVENT));
  } catch {
    // storage indisponível no navegador
  }
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getStageSortPriority(stage: LicensingAlertStage): number {
  switch (stage) {
    case 'VENCIDO':
      return 0;
    case 'JANELA_ABERTA':
      return 1;
    case 'EM_ANDAMENTO':
      return 2;
    case 'FUTURO':
      return 3;
    case 'QUITADO':
      return 4;
  }
}

export const DEMO_VEHICLE_ID_PREFIX = 'demo-licensing:';

export function addDaysIso(baseIso: string, deltaDays: number): string {
  const baseMs = parseIsoDayUtc(baseIso);
  if (baseMs === null) return baseIso;
  const date = new Date(baseMs + deltaDays * 86_400_000);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Gera 5 veículos estritamente fictícios ancorados na data informada para
 * demonstrar todos os estágios (vencido, janela 3x/única, em andamento,
 * futuro e quitado) sem depender do mês corrente do relógio.
 */
export function buildFictitiousLicensingDemo(
  todayIso: string,
  year: number,
): TrackedVehicle[] {
  const makeSchedule = (quota1OffsetDays: number): VehicleYearSchedule => {
    const quota1 = addDaysIso(todayIso, quota1OffsetDays);
    const quota2 = addDaysIso(todayIso, quota1OffsetDays + 30);
    const quota3 = addDaysIso(todayIso, quota1OffsetDays + 60);
    return {
      licensingDate: quota3,
      singleQuotaDate: quota1,
      quota1Date: quota1,
      quota2Date: quota2,
      quota3Date: quota3,
    };
  };

  return [
    {
      id: `${DEMO_VEHICLE_ID_PREFIX}AAA1A01`,
      plate: 'AAA1A01',
      label: 'Caminhão Baú 01 (Exemplo)',
      trackingByYear: {
        [year]: { status: 'ABERTO', customSchedule: makeSchedule(-70) },
      },
    },
    {
      id: `${DEMO_VEHICLE_ID_PREFIX}BBB2B42`,
      plate: 'BBB2B42',
      label: 'Carreta Sider 02 (Exemplo)',
      trackingByYear: {
        [year]: { status: 'ABERTO', customSchedule: makeSchedule(12) },
      },
    },
    {
      id: `${DEMO_VEHICLE_ID_PREFIX}CCC3C55`,
      plate: 'CCC3C55',
      label: 'Cavalo Mecânico 03 (Exemplo)',
      trackingByYear: {
        [year]: { status: 'PARCELADO', customSchedule: makeSchedule(-16) },
      },
    },
    {
      id: `${DEMO_VEHICLE_ID_PREFIX}DDD4D78`,
      plate: 'DDD4D78',
      label: 'Bitrem Carga 04 (Exemplo)',
      trackingByYear: {
        [year]: { status: 'ABERTO', customSchedule: makeSchedule(75) },
      },
    },
    {
      id: `${DEMO_VEHICLE_ID_PREFIX}EEE5E04`,
      plate: 'EEE5E04',
      label: 'Truck Refrigerado 05 (Exemplo)',
      trackingByYear: {
        [year]: { status: 'QUITADO', customSchedule: makeSchedule(-65) },
      },
    },
  ];
}

export function loadFictitiousLicensingDemo(year: number) {
  const todayIso = getTodayIso();
  const demoVehicles = buildFictitiousLicensingDemo(todayIso, year);
  updateStoredLicensing((prev) => {
    const existingPlates = new Set(prev.vehicles.map((v) => v.plate));
    const additions = demoVehicles.filter((v) => !existingPlates.has(v.plate));
    if (additions.length === 0) return prev;
    return {
      ...prev,
      vehicles: [...prev.vehicles, ...additions],
    };
  });
}

export function clearFictitiousLicensingDemo() {
  updateStoredLicensing((prev) => ({
    ...prev,
    vehicles: prev.vehicles.filter(
      (v) => !v.id.startsWith(DEMO_VEHICLE_ID_PREFIX),
    ),
  }));
}
