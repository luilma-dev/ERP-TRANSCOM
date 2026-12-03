import {
  institutions,
  type PaymentInstitutionKey,
} from '@/components/finance/payment-method-badge';
import type { ExpenseDraft } from '@/components/finance/expense-form-dialog';

export type ParsedImportRow = {
  rowKey: string;
  lineNumber: number;
  subSection: string;
  include: boolean;
  skipReason?: string;
  alerts: string[];
  isPersonalAccount: boolean;
  isDuplicateWarning: boolean;
  rawBank: string;
  rawObservation: string;
  dueDate: string;
  amountCents: number;
  installment: string;
  description: string;
  details: string;
  plate: string;
  supplier: string;
  category: string;
  status: 'PAGO' | 'EM_ABERTO';
  institution: PaymentInstitutionKey;
  paymentMethod: string;
  explicitPaymentMethod: boolean;
  paidDate: string | null;
};

export type ParsedQuinzenaBlock = {
  blockId: string;
  headerTitle: string;
  half: 1 | 2 | null;
  month: number | null;
  year: number | null;
  headerMismatch: boolean;
  dominantLabel: string;
  rows: ParsedImportRow[];
};

const PT_MONTHS: Record<string, number> = {
  JAN: 1,
  JANEIRO: 1,
  FEV: 2,
  FEB: 2,
  FEVEREIRO: 2,
  MAR: 3,
  MARCO: 3,
  ABR: 4,
  APR: 4,
  ABRIL: 4,
  MAI: 5,
  MAY: 5,
  MAIO: 5,
  JUN: 6,
  JUNHO: 6,
  JUL: 7,
  JULHO: 7,
  AGO: 8,
  AUG: 8,
  AGOSTO: 8,
  SET: 9,
  SEP: 9,
  SETEMBRO: 9,
  OUT: 10,
  OCT: 10,
  OUTUBRO: 10,
  NOV: 11,
  NOVEMBRO: 11,
  DEZ: 12,
  DEC: 12,
  DEZEMBRO: 12,
};

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function stripAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

function detectDelimiter(sample: string): ',' | ';' | '\t' {
  const firstLines = sample.split(/\r?\n/).slice(0, 8).join('\n');
  const tabs = (firstLines.match(/\t/g) ?? []).length;
  const semis = (firstLines.match(/;/g) ?? []).length;
  const commas = (firstLines.match(/,/g) ?? []).length;
  if (tabs >= semis && tabs >= commas && tabs > 0) return '\t';
  if (semis > commas) return ';';
  return ',';
}

export function parseDelimitedRows(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  if (!text.trim()) return [];
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

/**
 * Converte valor monetário da planilha em centavos inteiros sem ponto flutuante binário,
 * tratando artefatos de exportação como `.900000000009` ou `.65000000000003`.
 */
export function parseSpreadsheetAmountCents(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-' || trimmed === '--') return null;
  if (/^nan$/i.test(trimmed)) return null;

  const cleaned = trimmed.replace(/[^\d.,-]/g, '');
  if (!cleaned || cleaned === '-') return null;
  if (cleaned.startsWith('-')) return null;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let intRaw: string;
  let decRaw = '';

  if (lastComma !== -1 && lastDot !== -1) {
    const splitIndex = Math.max(lastComma, lastDot);
    intRaw = cleaned.slice(0, splitIndex).replace(/\D/g, '');
    decRaw = cleaned.slice(splitIndex + 1).replace(/\D/g, '');
  } else if (lastComma !== -1) {
    intRaw = cleaned.slice(0, lastComma).replace(/\D/g, '');
    decRaw = cleaned.slice(lastComma + 1).replace(/\D/g, '');
  } else if (lastDot !== -1) {
    const dotCount = (cleaned.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      intRaw = cleaned.replace(/\D/g, '');
    } else {
      intRaw = cleaned.slice(0, lastDot).replace(/\D/g, '');
      decRaw = cleaned.slice(lastDot + 1).replace(/\D/g, '');
    }
  } else {
    intRaw = cleaned.replace(/\D/g, '');
  }

  if (!intRaw && !decRaw) return null;
  const twoDec = (decRaw + '00').slice(0, 2);
  const roundUp = decRaw.length > 2 && decRaw[2] >= '5' ? 1 : 0;
  const cents = Number.parseInt(`${intRaw || '0'}${twoDec}`, 10) + roundUp;
  if (!Number.isFinite(cents) || cents <= 0) return null;
  return cents;
}

function parseSpreadsheetDate(
  raw: string,
  fallbackYear: number,
): { iso: string; alert?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { iso: '', alert: 'Data ausente na planilha' };
  }

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number.parseInt(isoMatch[1], 10);
    const month = Number.parseInt(isoMatch[2], 10);
    const day = Number.parseInt(isoMatch[3], 10);
    const pad = (n: number) => String(n).padStart(2, '0');
    const check = new Date(Date.UTC(year, month - 1, day));
    if (
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31 &&
      check.getUTCFullYear() === year &&
      check.getUTCMonth() === month - 1 &&
      check.getUTCDate() === day
    ) {
      const iso = `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
      if (year < 2020 || year > 2099) {
        return { iso, alert: `Ano incomum (${year}) — revisar` };
      }
      return { iso };
    }
  }

  const textMonthMatch =
    /^(\d{1,2})(?:\s+DE)?[\s./-]+([A-Z]{3,10})(?:(?:\s+DE)?[\s./-]+(\d{2,4}))?$/.exec(
      stripAccents(trimmed),
    );
  if (textMonthMatch) {
    const day = Number.parseInt(textMonthMatch[1], 10);
    const monthToken = textMonthMatch[2];
    const month = PT_MONTHS[monthToken] ?? PT_MONTHS[monthToken.slice(0, 3)];
    const year = textMonthMatch[3]
      ? textMonthMatch[3].length === 2
        ? 2000 + Number.parseInt(textMonthMatch[3], 10)
        : Number.parseInt(textMonthMatch[3], 10)
      : fallbackYear;

    if (month && day >= 1 && day <= 31) {
      const check = new Date(Date.UTC(year, month - 1, day));
      if (
        check.getUTCFullYear() === year &&
        check.getUTCMonth() === month - 1 &&
        check.getUTCDate() === day
      ) {
        const pad = (n: number) => String(n).padStart(2, '0');
        return {
          iso: `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`,
        };
      }
    }
  }

  // Trata datas numéricas brasileiras (16/11/2026) ou digitações truncadas (16/004, 21/70)
  const slashMatch = /^(\d{1,2})[./-](\d{1,4})(?:[./-](\d{2,4}))?$/.exec(
    trimmed,
  );
  if (slashMatch) {
    const day = Number.parseInt(slashMatch[1], 10);
    const rawMonth = Number.parseInt(slashMatch[2], 10);
    const rawYear = slashMatch[3]
      ? slashMatch[3].length === 2
        ? 2000 + Number.parseInt(slashMatch[3], 10)
        : Number.parseInt(slashMatch[3], 10)
      : fallbackYear;
    if (day >= 1 && day <= 31 && rawMonth >= 1 && rawMonth <= 12) {
      const pad = (n: number) => String(n).padStart(2, '0');
      const iso = `${rawYear}-${pad(rawMonth)}-${pad(day)}`;
      const needsAlert = slashMatch[2].length > 2 || !slashMatch[3];
      return {
        iso,
        alert: needsAlert
          ? `Data "${trimmed}" interpretada como ${pad(day)}/${pad(rawMonth)}/${rawYear}`
          : undefined,
      };
    }
    return { iso: '', alert: `Data inválida "${trimmed}" — preencher` };
  }

  return { iso: '', alert: `Data inválida "${trimmed}" — preencher` };
}

function parseInstallmentCell(raw: string): {
  value: string;
  alert?: string;
} {
  const norm = stripAccents(raw);
  if (!norm) {
    return { value: '1/1', alert: 'Parcela em branco → 1/1' };
  }
  if (norm === 'FIXO' || norm === 'FIXA') {
    return { value: 'FIXO' };
  }
  const fracMatch = /^(\d{1,3})\s*\/\s*(\d{1,3})$/.exec(norm);
  if (fracMatch) {
    const cur = Math.max(1, Number.parseInt(fracMatch[1], 10));
    const tot = Math.max(1, Number.parseInt(fracMatch[2], 10));
    return { value: `${cur}/${tot}` };
  }
  const xMatch = /^(\d{1,3})\s*X$/.exec(norm);
  if (xMatch) {
    const tot = Math.max(1, Number.parseInt(xMatch[1], 10));
    return {
      value: `1/${tot}`,
      alert: `Parcela "${raw.trim()}" convertida para 1/${tot}`,
    };
  }
  if (/^\d{1,3}$/.test(norm)) {
    return {
      value: `${Number.parseInt(norm, 10)}/${Number.parseInt(norm, 10)}`,
      alert: `Parcela "${raw.trim()}" sem total — revisar`,
    };
  }
  return {
    value: '1/1',
    alert: `Parcela "${raw.trim()}" convertida para 1/1`,
  };
}

function mapBankToken(
  rawBank: string,
  subSection = '',
): {
  institution: PaymentInstitutionKey | null;
  alert?: string;
  skipReason?: string;
  impliedMethod?: string;
  fromExplicitBank: boolean;
} {
  const trimmed = rawBank.trim();
  const norm = stripAccents(trimmed);

  if (norm.includes('CANCELAD')) {
    return {
      institution: null,
      skipReason: 'Cancelado',
      fromExplicitBank: false,
    };
  }

  if (
    !trimmed ||
    trimmed === '-' ||
    norm === 'ABERTO' ||
    norm === 'EM ABERTO'
  ) {
    const subNorm = stripAccents(subSection);
    if (subNorm.includes('ITAU') || /9977\d|99564/.test(subNorm)) {
      const isUnibanco = subNorm.includes('UNIBANCO') || /9977\d/.test(subNorm);
      return {
        institution: isUnibanco ? 'itau_unibanco' : 'itau',
        impliedMethod: subNorm.includes('DEB')
          ? 'Débito automático'
          : undefined,
        alert: 'Conta associada pela seção — Em aberto (revisar)',
        fromExplicitBank: false,
      };
    }
    if (subNorm.includes('BRADESCO')) {
      return {
        institution: 'bradesco',
        impliedMethod: subNorm.includes('CARTAO')
          ? 'Cartão de crédito'
          : subNorm.includes('DEB')
            ? 'Débito automático'
            : undefined,
        alert: 'Conta associada pela seção — Em aberto (revisar)',
        fromExplicitBank: false,
      };
    }

    return {
      institution: null,
      alert:
        norm === 'ABERTO' || norm === 'EM ABERTO'
          ? 'Marcado como Em aberto — definir conta financeira'
          : 'Sem conta financeira — definir banco',
      fromExplicitBank: false,
    };
  }

  if (norm.includes('DINHEIRO') || norm.includes('ESPECIE')) {
    return {
      institution: 'dinheiro',
      impliedMethod: 'Dinheiro em espécie',
      fromExplicitBank: true,
    };
  }

  if (
    norm.includes('UNIBANCO') ||
    /9977\d/.test(norm) ||
    norm.includes('9977')
  ) {
    const exactMatch = norm.includes('99778-9') || norm.includes('99779-9');
    return {
      institution: 'itau_unibanco',
      fromExplicitBank: true,
      alert:
        !exactMatch && /\d/.test(norm) && !norm.includes('UNIBANCO')
          ? `Conta "${trimmed}" associada a Itaú Unibanco`
          : undefined,
    };
  }

  if (
    norm.includes('ITAU') ||
    /99564|999564|995643|9954-?3|9964-?3|99164-?3/.test(norm)
  ) {
    const isExact99564 = norm.includes('99564-3') || norm.includes('99564.3');
    return {
      institution: 'itau',
      fromExplicitBank: true,
      alert:
        !isExact99564 && /\d/.test(norm) && !norm.includes('ITAU')
          ? `Conta "${trimmed}" associada a Itaú`
          : undefined,
    };
  }

  if (norm.includes('BRADESCO') || norm.includes('BRADECSCO')) {
    const isCard = norm.includes('CARTAO');
    return {
      institution: 'bradesco',
      impliedMethod: isCard ? 'Cartão de crédito' : undefined,
      fromExplicitBank: true,
      alert: norm.includes('BRADECSCO')
        ? `Grafia "${trimmed}" associada a Bradesco`
        : undefined,
    };
  }

  if (norm.includes('BASA') || norm.includes('070.917')) {
    return { institution: 'basa', fromExplicitBank: true };
  }

  if (norm === 'BB' || norm.includes('BANCO DO BRASIL')) {
    return { institution: 'banco_do_brasil', fromExplicitBank: true };
  }

  if (norm.includes('CAIXA')) {
    return { institution: 'caixa', fromExplicitBank: true };
  }

  if (norm === 'CARTAO') {
    return {
      institution: 'bradesco',
      impliedMethod: 'Cartão de crédito',
      fromExplicitBank: true,
      alert: 'Banco marcado como "CARTÃO" → revisar conta',
    };
  }

  if (norm.includes('DEB')) {
    return {
      institution: 'bradesco',
      impliedMethod: 'Débito automático',
      fromExplicitBank: true,
      alert: `Banco "${trimmed}" → revisar conta`,
    };
  }

  return {
    institution: null,
    fromExplicitBank: false,
    skipReason: `Conta não reconhecida ("${trimmed}")`,
  };
}

function detectPaymentStatus(
  rawObs: string,
  dueDate: string,
  referenceYear: number,
  hasBankAccount: boolean,
): { status: 'PAGO' | 'EM_ABERTO'; paidDate: string | null } {
  if (!hasBankAccount) {
    return { status: 'EM_ABERTO', paidDate: null };
  }

  const norm = stripAccents(rawObs);
  if (norm && /\b(NAO\s+PAGO|EM\s+ABERTO|A\s+PAGAR|AGUARDANDO)\b/.test(norm)) {
    return { status: 'EM_ABERTO', paidDate: null };
  }

  // Datas soltas na coluna OBSERVAÇÃO como `2026-05-22` indicam a data efetiva do pagamento
  const isoObs = /(\d{4}-\d{2}-\d{2})/.exec(rawObs);
  if (isoObs) {
    return { status: 'PAGO', paidDate: isoObs[1] };
  }

  const hasExplicitPaid =
    /\bPG\b|\bPAG\b|\bPAGO\b|\bCOMPENSADO\b|DEBITO EM CONTA PG/.test(norm);

  if (hasExplicitPaid) {
    const brDate = /(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?/.exec(rawObs);
    if (brDate) {
      const day = Number.parseInt(brDate[1], 10);
      const month = Number.parseInt(brDate[2], 10);
      const year = brDate[3]
        ? brDate[3].length === 2
          ? 2000 + Number.parseInt(brDate[3], 10)
          : Number.parseInt(brDate[3], 10)
        : referenceYear;
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        const pad = (n: number) => String(n).padStart(2, '0');
        return {
          status: 'PAGO',
          paidDate: `${year}-${pad(month)}-${pad(day)}`,
        };
      }
    }
  }

  // Na planilha operacional, preencher o banco/conta indica que a despesa foi paga por ele
  return { status: 'PAGO', paidDate: dueDate || null };
}

function detectExplicitMethod(
  rawObs: string,
  rawCategory: string,
  rawDesc: string,
  impliedFromBank?: string,
): { method: string; explicit: boolean } {
  if (impliedFromBank) {
    return { method: impliedFromBank, explicit: true };
  }
  const combined = stripAccents(`${rawObs} ${rawCategory} ${rawDesc}`);
  if (/\bPIX\b/.test(combined)) return { method: 'Pix', explicit: true };
  if (/\bCARTAO\b|\bFATURA\b/.test(combined)) {
    return { method: 'Cartão de crédito', explicit: true };
  }
  if (/\bDEB\.?\s*CONTA\b|\bDEBITO EM CONTA\b/.test(combined)) {
    return { method: 'Débito automático', explicit: true };
  }
  return { method: 'Boleto', explicit: false };
}

function parseQuinzenaHeader(lineText: string): {
  title: string;
  half: 1 | 2 | null;
  month: number | null;
  year: number | null;
} | null {
  const norm = stripAccents(lineText);
  const match =
    /CONTAS\s+A\s+PAGAR\s+([12])[°ºO]?\s*QNZ\s*(?:DE\s+)?([A-Z]+)(?:\s+(\d{4}))?/.exec(
      norm,
    );
  if (!match) return null;
  const half = match[1] === '1' ? 1 : 2;
  const month = PT_MONTHS[match[2]] ?? null;
  const year = match[3] ? Number.parseInt(match[3], 10) : null;
  const cleanTitle = lineText.replace(/^,+|,+$/g, '').trim();
  return { title: cleanTitle, half, month, year };
}

type ColumnMap = {
  date: number;
  amount: number;
  installment: number;
  description: number;
  plate: number;
  supplier: number;
  category: number;
  bank: number;
  observation: number;
};

const defaultColumns: ColumnMap = {
  date: 0,
  amount: 1,
  installment: 2,
  description: 3,
  plate: 4,
  supplier: 5,
  category: 6,
  bank: 7,
  observation: 8,
};

function mapHeaderColumns(cells: string[]): ColumnMap | null {
  const norms = cells.map(stripAccents);
  const hasDate = norms[0] === 'VENC' || norms[0] === 'DATA';
  const hasValue = norms[1] === 'VALOR';
  const looksLikeMainHeader =
    hasValue &&
    norms.some((c) => ['DESC', 'PARC', 'PAR', 'PLACA', 'BANCO'].includes(c));
  if ((!hasDate && !looksLikeMainHeader) || !hasValue) return null;

  const findIdx = (patterns: string[], fallback: number) => {
    const idx = norms.findIndex((c) => patterns.some((p) => c === p));
    return idx === -1 ? fallback : idx;
  };

  return {
    date: 0,
    amount: 1,
    installment: findIdx(['PARC', 'PAR'], 2),
    description: findIdx(['DESC'], 3),
    plate: findIdx(['PLACA'], 4),
    supplier: findIdx(['FORNECEDOR'], 5),
    category: findIdx(['CATEGORIA'], 6),
    bank: findIdx(['BANCO'], 7),
    observation: findIdx(['OBSERVACAO', 'OBS'], 8),
  };
}

function finalizeBlockSummary(block: ParsedQuinzenaBlock): ParsedQuinzenaBlock {
  const monthCounts = new Map<string, number>();
  let firstHalfCount = 0;
  let secondHalfCount = 0;

  for (const row of block.rows) {
    if (!row.dueDate) continue;
    const parts = row.dueDate.split('-');
    if (parts.length !== 3) continue;
    const year = Number.parseInt(parts[0], 10);
    const month = Number.parseInt(parts[1], 10);
    const day = Number.parseInt(parts[2], 10);
    if (year >= 2020 && year <= 2099 && month >= 1 && month <= 12) {
      const ym = `${year}-${String(month).padStart(2, '0')}`;
      monthCounts.set(ym, (monthCounts.get(ym) ?? 0) + 1);
      if (day <= 15) firstHalfCount += 1;
      else secondHalfCount += 1;
    }
  }

  let dominantYm = '';
  let maxCount = 0;
  for (const [ym, count] of monthCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      dominantYm = ym;
    }
  }

  let resolvedYear = block.year;
  let resolvedMonth = block.month;
  let resolvedHalf = block.half;

  if (dominantYm) {
    const [yStr, mStr] = dominantYm.split('-');
    resolvedYear = Number.parseInt(yStr, 10);
    resolvedMonth = Number.parseInt(mStr, 10);
    if (firstHalfCount !== secondHalfCount) {
      resolvedHalf = firstHalfCount > secondHalfCount ? 1 : 2;
    }
  }

  const headerMismatch = Boolean(
    dominantYm &&
    ((block.month && block.month !== resolvedMonth) ||
      (block.year && block.year !== resolvedYear) ||
      (block.half && block.half !== resolvedHalf)),
  );

  // Marca linhas dentro do bloco cujo ano ou mês diferem da quinzena dominante
  for (const row of block.rows) {
    if (!row.dueDate) continue;
    const parts = row.dueDate.split('-');
    if (parts.length !== 3) continue;
    const rowYear = Number.parseInt(parts[0], 10);
    const rowMonth = Number.parseInt(parts[1], 10);

    if (resolvedYear && rowYear !== resolvedYear) {
      const msg = `Ano ${rowYear} difere da quinzena (${resolvedYear})`;
      if (!row.alerts.includes(msg)) {
        row.alerts.push(msg);
      }
    }

    if (
      resolvedMonth &&
      rowMonth >= 1 &&
      rowMonth <= 12 &&
      rowMonth !== resolvedMonth
    ) {
      const rowMonthName = MONTH_NAMES[rowMonth - 1];
      const expectedMonthName = MONTH_NAMES[resolvedMonth - 1];
      if (rowMonthName && expectedMonthName) {
        const msg = `Vencimento em ${rowMonthName} difere da quinzena (${expectedMonthName})`;
        if (!row.alerts.includes(msg)) {
          row.alerts.push(msg);
        }
      }
    }
  }

  const halfLabel =
    resolvedHalf === 1
      ? '1ª quinzena'
      : resolvedHalf === 2
        ? '2ª quinzena'
        : 'Quinzena';
  const monthLabel =
    resolvedMonth && MONTH_NAMES[resolvedMonth - 1]
      ? `${MONTH_NAMES[resolvedMonth - 1]}/${resolvedYear ?? ''}`
      : block.headerTitle;

  return {
    ...block,
    half: resolvedHalf,
    month: resolvedMonth,
    year: resolvedYear,
    headerMismatch,
    dominantLabel: `${halfLabel} · ${monthLabel}`,
  };
}

function cleanOptionalField(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const norm = stripAccents(trimmed);
  if (['-', '--', 'S/N', 'S/P', 'S/C'].includes(norm)) return '';
  return trimmed;
}

function buildDetailsString(
  plate: string,
  supplier: string,
  category: string,
  observation: string,
): string {
  const parts: string[] = [];
  const cleanPlate = cleanOptionalField(plate);
  if (cleanPlate) {
    parts.push(cleanPlate.length <= 10 ? `Placa ${cleanPlate}` : cleanPlate);
  }
  const cleanSupplier = cleanOptionalField(supplier);
  if (cleanSupplier) {
    parts.push(cleanSupplier);
  }
  const cleanCategory = cleanOptionalField(category);
  if (cleanCategory) {
    parts.push(cleanCategory);
  }
  const cleanObs = cleanOptionalField(observation);
  if (cleanObs) {
    parts.push(cleanObs);
  }
  return parts.join(' · ') || 'Importado da planilha';
}

export function parseExpenseSpreadsheet(
  rawText: string,
  existingExpenses: Pick<
    ExpenseDraft,
    'dueDate' | 'amountCents' | 'description' | 'installment'
  >[] = [],
  fallbackYearHint?: number,
): ParsedQuinzenaBlock[] {
  const matrix = parseDelimitedRows(rawText);
  if (matrix.length === 0) return [];
  const defaultYear = fallbackYearHint ?? new Date().getFullYear();

  const existingKeys = new Set(
    existingExpenses.map(
      (item) =>
        `${item.dueDate}|${item.amountCents}|${stripAccents(item.description)}|${stripAccents(item.installment)}`,
    ),
  );

  const blocks: ParsedQuinzenaBlock[] = [];
  let currentBlock: ParsedQuinzenaBlock | null = null;
  let currentSubSection = 'Contas a pagar';
  let currentColumns: ColumnMap = defaultColumns;

  function ensureBlock(fallbackTitle: string): ParsedQuinzenaBlock {
    if (!currentBlock) {
      currentBlock = {
        blockId: `block-${blocks.length + 1}`,
        headerTitle: fallbackTitle,
        half: null,
        month: null,
        year: defaultYear,
        headerMismatch: false,
        dominantLabel: fallbackTitle,
        rows: [],
      };
      blocks.push(currentBlock);
    }
    return currentBlock;
  }

  matrix.forEach((cells, index) => {
    const nonEmptyCells = cells.filter((c) => c !== '');
    if (nonEmptyCells.length === 0) return;

    const joined = cells.join(' ').trim();
    const headerInfo = parseQuinzenaHeader(joined);
    if (headerInfo) {
      currentBlock = {
        blockId: `block-${blocks.length + 1}`,
        headerTitle: headerInfo.title,
        half: headerInfo.half,
        month: headerInfo.month,
        year: headerInfo.year ?? defaultYear,
        headerMismatch: false,
        dominantLabel: headerInfo.title,
        rows: [],
      };
      blocks.push(currentBlock);
      currentSubSection = 'Contas a pagar';
      currentColumns = defaultColumns;
      return;
    }

    const mappedHeader = mapHeaderColumns(cells);
    if (mappedHeader) {
      currentColumns = mappedHeader;
      return;
    }

    const firstNorm = stripAccents(cells[0] ?? '');
    const joinedNorm = stripAccents(joined);

    if (
      firstNorm.startsWith('TOTAL') ||
      joinedNorm.startsWith('TOTAL GERAL') ||
      joinedNorm === 'TOTAL'
    ) {
      return;
    }

    if (
      joinedNorm.includes('NOTAS AVULSAS - PAGAS PELA CONTA PESSOAL') ||
      joinedNorm.includes('CONTA PESSOAL')
    ) {
      if (!cells[1]?.trim()) {
        currentSubSection = 'Notas avulsas (Conta pessoal)';
        return;
      }
    }

    if (joinedNorm === 'NOTAS AVULSAS') {
      currentSubSection = 'Notas avulsas';
      return;
    }

    if (
      nonEmptyCells.length <= 2 &&
      (joinedNorm.startsWith('BRADESCO') ||
        joinedNorm.startsWith('ITAU') ||
        joinedNorm.startsWith('PAGAMENTOS CONTA'))
    ) {
      currentSubSection = nonEmptyCells[0];
      return;
    }

    // Linha com apenas total solto sem data nem descrição
    if (!cells[0]?.trim() && !cells[3]?.trim() && nonEmptyCells.length <= 2) {
      return;
    }

    const block = ensureBlock('Planilha importada');
    const fallbackYear = block.year ?? new Date().getFullYear();

    const rawDate = cells[currentColumns.date] ?? '';
    const rawAmount = cells[currentColumns.amount] ?? '';
    const rawInstallment = cells[currentColumns.installment] ?? '';
    const rawDesc = cells[currentColumns.description] ?? '';
    const rawPlate = cells[currentColumns.plate] ?? '';
    const rawSupplier = cells[currentColumns.supplier] ?? '';
    const rawCategory = cells[currentColumns.category] ?? '';
    const rawBank = cells[currentColumns.bank] ?? '';
    const rawObs = cells[currentColumns.observation] ?? '';

    const amountCents = parseSpreadsheetAmountCents(rawAmount);
    const cleanPlate = cleanOptionalField(rawPlate);
    const cleanSupplier = cleanOptionalField(rawSupplier);
    const cleanCategory = cleanOptionalField(rawCategory);
    const cleanObs = cleanOptionalField(rawObs);

    if (amountCents === null) {
      // Ignora linhas puramente de calendário vazio (apenas data, sem descrição/dados)
      const hasAnyContent = Boolean(
        rawDesc.trim() ||
        cleanPlate ||
        cleanSupplier ||
        cleanCategory ||
        rawBank.trim() ||
        cleanObs,
      );
      if (!hasAnyContent) return;
      block.rows.push({
        rowKey: `${block.blockId}-line-${index + 1}`,
        lineNumber: index + 1,
        subSection: currentSubSection,
        include: false,
        skipReason:
          rawAmount.trim() === '-' || stripAccents(rawObs).includes('CANCEL')
            ? 'Cancelado / sem valor'
            : 'Valor em branco ou zero',
        alerts: [],
        isPersonalAccount: currentSubSection.includes('Conta pessoal'),
        isDuplicateWarning: false,
        rawBank,
        rawObservation: cleanObs,
        dueDate: parseSpreadsheetDate(rawDate, fallbackYear).iso,
        amountCents: 0,
        installment: '1/1',
        description: rawDesc.trim() || '(Sem descrição)',
        details: buildDetailsString(rawPlate, rawSupplier, rawCategory, rawObs),
        plate: cleanPlate,
        supplier: cleanSupplier,
        category: cleanCategory,
        status: 'EM_ABERTO',
        institution: 'a_definir',
        paymentMethod: 'Boleto',
        explicitPaymentMethod: false,
        paidDate: null,
      });
      return;
    }

    const bankResult = mapBankToken(rawBank, currentSubSection);
    const alerts: string[] = [];

    if (bankResult.alert) alerts.push(bankResult.alert);

    const dateResult = parseSpreadsheetDate(rawDate, fallbackYear);
    if (dateResult.alert) alerts.push(dateResult.alert);

    const installmentResult = parseInstallmentCell(rawInstallment);
    if (installmentResult.alert) alerts.push(installmentResult.alert);

    const obsNorm = stripAccents(rawObs);
    const isCanceled = obsNorm.includes('CANCELAD');
    const isPersonal =
      currentSubSection.includes('Conta pessoal') ||
      obsNorm.includes('CONTA PESSOAL');
    if (isPersonal) {
      alerts.push('Pago por conta pessoal — revisar');
    }

    const hasExplicitPaidSignal =
      /\bPG\b|\bPAG\b|\bPAGO\b|\bCOMPENSADO\b|DEBITO EM CONTA|\bDEB\.?\s*CONTA\b/.test(
        obsNorm,
      );
    const hasBankAccount =
      (bankResult.fromExplicitBank || hasExplicitPaidSignal) &&
      bankResult.institution !== null &&
      !isCanceled;
    const paymentStatus = detectPaymentStatus(
      rawObs,
      dateResult.iso,
      fallbackYear,
      hasBankAccount,
    );
    const methodInfo = detectExplicitMethod(
      rawObs,
      rawCategory,
      `${rawDesc} ${rawPlate}`,
      bankResult.impliedMethod,
    );

    let skipReason = bankResult.skipReason;
    if (isCanceled) {
      skipReason = 'Marcado como cancelado';
    }

    const description =
      rawDesc.trim() || rawCategory.trim() || '(Sem descrição)';
    const duplicateKey = `${dateResult.iso}|${amountCents}|${stripAccents(description)}|${stripAccents(installmentResult.value)}`;
    const isDuplicateWarning = existingKeys.has(duplicateKey);

    const resolvedInstitution = bankResult.institution ?? 'a_definir';

    block.rows.push({
      rowKey: `${block.blockId}-line-${index + 1}`,
      lineNumber: index + 1,
      subSection: currentSubSection,
      include: !skipReason && Boolean(dateResult.iso) && !isDuplicateWarning,
      skipReason,
      alerts,
      isPersonalAccount: isPersonal,
      isDuplicateWarning,
      rawBank,
      rawObservation: cleanObs,
      dueDate: dateResult.iso,
      amountCents,
      installment: installmentResult.value,
      description,
      details: buildDetailsString(rawPlate, rawSupplier, rawCategory, rawObs),
      plate: cleanPlate,
      supplier: cleanSupplier,
      category: cleanCategory,
      status: paymentStatus.status,
      institution: resolvedInstitution,
      paymentMethod: methodInfo.method,
      explicitPaymentMethod: methodInfo.explicit,
      paidDate: paymentStatus.paidDate,
    });
  });

  return blocks
    .filter((block) => block.rows.length > 0)
    .map(finalizeBlockSummary);
}

export function getInstitutionShortLabel(key: PaymentInstitutionKey): string {
  return institutions[key].label;
}
