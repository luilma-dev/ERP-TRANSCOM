import type { ExpenseDraft } from '@/components/finance/expense-form-dialog';
import type { PaymentInstitutionKey } from '@/components/finance/payment-method-badge';
import type {
  ParsedImportRow,
  ParsedQuinzenaBlock,
} from '@/lib/expense-spreadsheet-import';

const NON_PLATE_BANK_PREFIXES = new Set([
  'PIX',
  'DOC',
  'TED',
  'TEF',
  'REF',
  'FAT',
  'COD',
  'NUM',
  'CPF',
  'NSU',
  'AUT',
  'TAR',
  'IOF',
  'DEB',
]);

const brCurrencyFmt = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function stripAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    });
}

function readOfxTag(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}>\\s*([^<]*)`, 'i');
  const match = regex.exec(block);
  if (!match) return '';
  return decodeXmlEntities(match[1]).replace(/\s+/g, ' ').trim();
}

function readOfxSection(block: string, sectionTag: string): string {
  const regex = new RegExp(
    `<${sectionTag}>([\\s\\S]*?)(?:<\\/${sectionTag}>|$)`,
    'i',
  );
  return regex.exec(block)?.[1] ?? '';
}

/**
 * Detecta se o arquivo é um extrato bancário OFX (SGML 1.x ou XML 2.x).
 */
export function isOfxContent(rawText: string, fileName?: string): boolean {
  if (fileName?.toLowerCase().endsWith('.ofx')) return true;
  const head = rawText.slice(0, 2000);
  return /OFXHEADER\s*:|<OFX\b|<STMTTRN>/i.test(head);
}

/**
 * Decodifica um buffer de arquivo respeitando o cabeçalho `CHARSET` / `ENCODING`
 * presente em arquivos OFX brasileiros (Windows-1252 / ISO-8859-1 / UTF-8).
 */
export function decodeImportBuffer(buffer: ArrayBuffer): string {
  const asciiProbe = new TextDecoder('ascii', { fatal: false }).decode(
    buffer.slice(0, 1024),
  );
  const declaredCharset = /CHARSET\s*:\s*([^\r\n]+)/i
    .exec(asciiProbe)?.[1]
    ?.trim()
    .toUpperCase();
  const declaredEncoding = /ENCODING\s*:\s*([^\r\n]+)/i
    .exec(asciiProbe)?.[1]
    ?.trim()
    .toUpperCase();

  if (
    declaredCharset === '1252' ||
    declaredCharset === 'ISO-8859-1' ||
    (declaredEncoding === 'USASCII' && declaredCharset !== 'UTF-8')
  ) {
    const win = new TextDecoder('windows-1252').decode(buffer);
    const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
    // Usa UTF-8 se o arquivo estiver de fato codificado em UTF-8 válido sem erros
    return utf8.includes('\uFFFD')
      ? win
      : declaredCharset === '1252'
        ? win
        : utf8;
  }

  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  if (utf8.includes('\uFFFD')) {
    return new TextDecoder('windows-1252').decode(buffer);
  }
  return utf8;
}

function parseOfxDateIso(rawDate: string): string {
  const match = /^(\d{4})(\d{2})(\d{2})/.exec(rawDate.trim());
  if (!match) return '';
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  if (
    year < 1990 ||
    year > 2099 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return '';
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
}

function formatIsoBr(iso: string): string {
  if (!iso || iso.length < 10) return '';
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

function parseOfxAmountSignedCents(rawAmount: string): number | null {
  const cleaned = rawAmount.trim().replace(/\s+/g, '');
  if (!cleaned) return null;

  const sign = cleaned.startsWith('-') ? -1 : 1;
  const unsigned = cleaned.replace(/^[+-]/, '').replace(/[^\d.,]/g, '');
  if (!unsigned) return null;

  const lastDot = unsigned.lastIndexOf('.');
  const lastComma = unsigned.lastIndexOf(',');
  let intRaw: string;
  let decRaw = '';

  if (lastDot !== -1 && lastComma !== -1) {
    const splitIndex = Math.max(lastDot, lastComma);
    intRaw = unsigned.slice(0, splitIndex).replace(/\D/g, '');
    decRaw = unsigned.slice(splitIndex + 1).replace(/\D/g, '');
  } else if (lastDot !== -1 || lastComma !== -1) {
    const sepIndex = Math.max(lastDot, lastComma);
    const tail = unsigned.slice(sepIndex + 1).replace(/\D/g, '');
    if (tail.length <= 2) {
      intRaw = unsigned.slice(0, sepIndex).replace(/\D/g, '');
      decRaw = tail;
    } else {
      intRaw = unsigned.replace(/\D/g, '');
    }
  } else {
    intRaw = unsigned.replace(/\D/g, '');
  }

  if (!intRaw && !decRaw) return null;
  const intVal = Number.parseInt(intRaw || '0', 10);
  const decVal = Number.parseInt(decRaw.padEnd(2, '0').slice(0, 2), 10);
  if (!Number.isFinite(intVal) || !Number.isFinite(decVal)) return null;

  return sign * (intVal * 100 + decVal);
}

function mapOfxInstitution(params: {
  bankId: string;
  acctId: string;
  org: string;
}): {
  institution: PaymentInstitutionKey;
  bankLabel: string;
  alert?: string;
} {
  const bankDigits = params.bankId.replace(/\D/g, '');
  const bankNoLeading = bankDigits.replace(/^0+/, '');
  const acctNorm = stripAccents(params.acctId);
  const orgNorm = stripAccents(params.org);

  if (
    bankNoLeading === '1' ||
    bankDigits === '00000000' ||
    orgNorm.includes('BANCO DO BRASIL') ||
    orgNorm === 'BB'
  ) {
    return { institution: 'banco_do_brasil', bankLabel: 'Banco do Brasil' };
  }

  if (
    bankNoLeading === '237' ||
    bankDigits === '60746948' ||
    orgNorm.includes('BRADESCO')
  ) {
    return { institution: 'bradesco', bankLabel: 'Bradesco' };
  }

  if (
    bankNoLeading === '341' ||
    bankDigits === '60701190' ||
    orgNorm.includes('ITAU') ||
    orgNorm.includes('UNIBANCO')
  ) {
    if (orgNorm.includes('UNIBANCO') || /9977\d|9977/.test(acctNorm)) {
      return { institution: 'itau_unibanco', bankLabel: 'Itaú Unibanco' };
    }
    return { institution: 'itau', bankLabel: 'Itaú' };
  }

  if (
    bankNoLeading === '104' ||
    bankDigits === '00360305' ||
    orgNorm.includes('CAIXA') ||
    orgNorm === 'CEF'
  ) {
    return { institution: 'caixa', bankLabel: 'Caixa' };
  }

  if (
    bankNoLeading === '3' ||
    bankDigits === '04902979' ||
    orgNorm.includes('BASA') ||
    orgNorm.includes('AMAZONIA')
  ) {
    return { institution: 'basa', bankLabel: 'BASA' };
  }

  const label =
    params.org ||
    (params.bankId ? `Banco ${params.bankId}` : 'Extrato bancário');
  return {
    institution: 'a_definir',
    bankLabel: label,
    alert: 'Sem conta financeira — definir banco',
  };
}

function detectOfxPaymentMethod(
  trntype: string,
  descNorm: string,
  isCreditCard: boolean,
): { method: string; explicit: boolean } {
  if (isCreditCard) {
    return { method: 'Cartão de crédito', explicit: true };
  }
  if (/\bPIX\b/.test(descNorm)) {
    return { method: 'Pix', explicit: true };
  }
  if (
    /\bBOLETO\b|PAGAMENTO\s+(?:DE\s+)?TITULO|LIQ\.?\s*TIT|\bCOBRANCA\b/.test(
      descNorm,
    )
  ) {
    return { method: 'Boleto', explicit: true };
  }
  if (
    /\bCARTAO\s+DEB|COMPRA\s+(?:NO\s+)?DEB|\bPOS\b/.test(descNorm) ||
    trntype === 'POS' ||
    trntype === 'DEBITCARD'
  ) {
    return { method: 'Cartão de débito', explicit: true };
  }
  if (/CARTAO\s+CRED|\bFATURA\b/.test(descNorm)) {
    return { method: 'Cartão de crédito', explicit: true };
  }
  if (
    /\bTED\b|\bDOC\b|\bTEF\b|TRANSF(?:ERENCIA)?/.test(descNorm) ||
    trntype === 'XFER'
  ) {
    return { method: 'Transferência bancária', explicit: true };
  }
  if (/\bSAQUE\b|\bATM\b/.test(descNorm) || trntype === 'ATM') {
    return { method: 'Dinheiro em espécie', explicit: true };
  }
  if (
    /DEB\.?\s*AUTOM|DEBITO\s+EM\s+CONTA|\bTARIFA\b|\bIOF\b|CONCESSIONARIA/.test(
      descNorm,
    ) ||
    ['FEE', 'SRVCHG', 'DIRECTDEBIT'].includes(trntype)
  ) {
    return { method: 'Débito automático', explicit: true };
  }
  return { method: 'Transferência bancária', explicit: false };
}

function extractPlateFromText(text: string): string {
  const upper = stripAccents(text);
  const regex = /\b([A-Z]{3})[- ]?(\d[A-Z0-9]\d{2})\b/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(upper)) !== null) {
    if (!NON_PLATE_BANK_PREFIXES.has(match[1])) {
      return `${match[1]}${match[2]}`;
    }
  }
  return '';
}

function buildOfxDescription(
  name: string,
  memo: string,
  trntype: string,
): string {
  const cleanName = name.trim();
  const cleanMemo = memo.trim();
  if (cleanName && cleanMemo) {
    const nameNorm = stripAccents(cleanName);
    const memoNorm = stripAccents(cleanMemo);
    if (memoNorm.includes(nameNorm)) return cleanMemo;
    if (nameNorm.includes(memoNorm)) return cleanName;
    return `${cleanName} — ${cleanMemo}`;
  }
  return cleanMemo || cleanName || trntype || '(Lançamento OFX)';
}

function extractStatementBlocks(rawText: string): {
  body: string;
  isCreditCard: boolean;
}[] {
  const matches: { index: number; body: string; isCreditCard: boolean }[] = [];
  const bankRegex = /<STMTRS>([\s\S]*?)<\/STMTRS>/gi;
  let match: RegExpExecArray | null;
  while ((match = bankRegex.exec(rawText)) !== null) {
    matches.push({ index: match.index, body: match[1], isCreditCard: false });
  }

  const ccRegex = /<CCSTMTRS>([\s\S]*?)<\/CCSTMTRS>/gi;
  while ((match = ccRegex.exec(rawText)) !== null) {
    matches.push({ index: match.index, body: match[1], isCreditCard: true });
  }

  if (matches.length > 0) {
    return matches
      .sort((a, b) => a.index - b.index)
      .map(({ body, isCreditCard }) => ({ body, isCreditCard }));
  }

  if (/<STMTTRN>/i.test(rawText)) {
    return [
      {
        body: rawText,
        isCreditCard: /<CCACCTFROM>|<CREDITCARDMSGSRSV1>/i.test(rawText),
      },
    ];
  }

  return [];
}

function extractExistingFitIds(
  existingExpenses: { details?: string }[],
): Set<string> {
  const fitIds = new Set<string>();
  const pattern = /\bFITID\s+([A-Za-z0-9._:/-]+)/gi;
  for (const expense of existingExpenses) {
    if (!expense.details) continue;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(expense.details)) !== null) {
      fitIds.add(match[1].toUpperCase());
    }
  }
  return fitIds;
}

/**
 * Converte um extrato bancário OFX em blocos revisáveis para o modal de
 * importação de despesas, identificando banco, meio de pagamento e duplicidades.
 */
export function parseOfxExpenses(
  rawText: string,
  existingExpenses: (Pick<
    ExpenseDraft,
    'dueDate' | 'amountCents' | 'description' | 'installment'
  > & { details?: string })[] = [],
): ParsedQuinzenaBlock[] {
  const statements = extractStatementBlocks(rawText);
  if (statements.length === 0) return [];

  const fileOrg = readOfxTag(readOfxSection(rawText, 'FI') || rawText, 'ORG');
  const existingKeys = new Set(
    existingExpenses.map(
      (item) =>
        `${item.dueDate}|${item.amountCents}|${stripAccents(item.description)}|${stripAccents(item.installment)}`,
    ),
  );
  const existingFitIds = extractExistingFitIds(existingExpenses);

  const blocks: ParsedQuinzenaBlock[] = [];

  statements.forEach((stmt, stmtIndex) => {
    const acctSection =
      readOfxSection(
        stmt.body,
        stmt.isCreditCard ? 'CCACCTFROM' : 'BANKACCTFROM',
      ) || stmt.body;
    const bankId = readOfxTag(acctSection, 'BANKID');
    const acctId = readOfxTag(acctSection, 'ACCTID');
    const stmtOrg = readOfxTag(stmt.body, 'ORG') || fileOrg;
    const tranList = readOfxSection(stmt.body, 'BANKTRANLIST') || stmt.body;

    const dtStart = parseOfxDateIso(readOfxTag(tranList, 'DTSTART'));
    const dtEnd = parseOfxDateIso(readOfxTag(tranList, 'DTEND'));

    const instInfo = mapOfxInstitution({
      bankId,
      acctId,
      org: stmtOrg,
    });

    const periodText =
      dtStart && dtEnd
        ? `${formatIsoBr(dtStart)} a ${formatIsoBr(dtEnd)}`
        : dtStart
          ? formatIsoBr(dtStart)
          : dtEnd
            ? formatIsoBr(dtEnd)
            : '';
    const acctSuffix = acctId ? ` (${acctId})` : '';
    const dominantLabel = periodText
      ? `${instInfo.bankLabel}${acctSuffix} · ${periodText}`
      : `Extrato ${instInfo.bankLabel}${acctSuffix}`;

    const rows: ParsedImportRow[] = [];
    const trnRegex =
      /<STMTTRN>([\s\S]*?)(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>|$)/gi;
    let trnMatch: RegExpExecArray | null;
    let lineIndex = 0;

    while ((trnMatch = trnRegex.exec(tranList)) !== null) {
      lineIndex += 1;
      const chunk = trnMatch[1];
      const trntype = readOfxTag(chunk, 'TRNTYPE').toUpperCase();
      const dtpostedRaw = readOfxTag(chunk, 'DTPOSTED');
      const trnamtRaw = readOfxTag(chunk, 'TRNAMT');
      const fitid = readOfxTag(chunk, 'FITID');
      const checknum = readOfxTag(chunk, 'CHECKNUM');
      const name = readOfxTag(chunk, 'NAME');
      const memo = readOfxTag(chunk, 'MEMO');

      const isoDate = parseOfxDateIso(dtpostedRaw);
      const signedCents = parseOfxAmountSignedCents(trnamtRaw);
      const description = buildOfxDescription(name, memo, trntype);
      const descNorm = stripAccents(description);
      const plate = extractPlateFromText(description);
      const methodInfo = detectOfxPaymentMethod(
        trntype,
        descNorm,
        stmt.isCreditCard,
      );

      const alerts: string[] = [];
      if (instInfo.alert) alerts.push(instInfo.alert);
      if (!isoDate) {
        alerts.push('Data inválida no extrato — preencher');
      }

      const detailParts: string[] = ['Extrato OFX'];
      if (acctId) detailParts.push(`Conta ${acctId}`);
      if (plate) detailParts.push(`Placa ${plate}`);
      if (checknum && checknum !== fitid) detailParts.push(`Doc. ${checknum}`);
      if (fitid) detailParts.push(`FITID ${fitid}`);

      if (signedCents === null || signedCents === 0) {
        rows.push({
          rowKey: `ofx-${stmtIndex + 1}-trn-${lineIndex}`,
          lineNumber: lineIndex,
          subSection: instInfo.bankLabel,
          include: false,
          skipReason: 'Valor em branco ou zero',
          alerts,
          isPersonalAccount: false,
          isDuplicateWarning: false,
          rawBank: bankId || stmtOrg || 'OFX',
          rawObservation: fitid ? `FITID ${fitid}` : '',
          dueDate: isoDate,
          amountCents: 0,
          installment: '1/1',
          description,
          details: detailParts.join(' · '),
          plate,
          supplier: '',
          category: stmt.isCreditCard ? 'CARTÃO DE CRÉDITO' : 'EXTRATO OFX',
          status: 'PAGO',
          institution: instInfo.institution,
          paymentMethod: methodInfo.method,
          explicitPaymentMethod: methodInfo.explicit,
          paidDate: isoDate || null,
        });
        continue;
      }

      if (signedCents > 0) {
        rows.push({
          rowKey: `ofx-${stmtIndex + 1}-trn-${lineIndex}`,
          lineNumber: lineIndex,
          subSection: instInfo.bankLabel,
          include: false,
          skipReason: 'Entrada / crédito no extrato',
          alerts: [],
          isPersonalAccount: false,
          isDuplicateWarning: false,
          rawBank: bankId || stmtOrg || 'OFX',
          rawObservation: `Crédito +${brCurrencyFmt.format(signedCents / 100)}${fitid ? ` · FITID ${fitid}` : ''}`,
          dueDate: isoDate,
          amountCents: 0,
          installment: '1/1',
          description,
          details: detailParts.join(' · '),
          plate,
          supplier: '',
          category: 'CRÉDITO / ENTRADA',
          status: 'PAGO',
          institution: instInfo.institution,
          paymentMethod: methodInfo.method,
          explicitPaymentMethod: methodInfo.explicit,
          paidDate: isoDate || null,
        });
        continue;
      }

      const amountCents = Math.abs(signedCents);
      const duplicateKey = `${isoDate}|${amountCents}|${stripAccents(description)}|1/1`;
      const hasFitIdMatch =
        Boolean(fitid) && existingFitIds.has(fitid.toUpperCase());
      const isDuplicateWarning =
        hasFitIdMatch || existingKeys.has(duplicateKey);

      const obsParts: string[] = [];
      if (acctId) obsParts.push(`Conta ${acctId}`);
      if (checknum && checknum !== fitid) obsParts.push(`Doc. ${checknum}`);
      if (fitid) obsParts.push(`FITID ${fitid}`);

      rows.push({
        rowKey: `ofx-${stmtIndex + 1}-trn-${lineIndex}`,
        lineNumber: lineIndex,
        subSection: instInfo.bankLabel,
        include: Boolean(isoDate) && !isDuplicateWarning,
        alerts,
        isPersonalAccount: false,
        isDuplicateWarning,
        rawBank: bankId || stmtOrg || 'OFX',
        rawObservation: obsParts.join(' · '),
        dueDate: isoDate,
        amountCents,
        installment: '1/1',
        description,
        details: detailParts.join(' · '),
        plate,
        supplier: '',
        category: stmt.isCreditCard ? 'CARTÃO DE CRÉDITO' : 'EXTRATO OFX',
        status: 'PAGO',
        institution: instInfo.institution,
        paymentMethod: methodInfo.method,
        explicitPaymentMethod: methodInfo.explicit,
        paidDate: isoDate || null,
      });
    }

    if (rows.length > 0) {
      const refIso =
        dtEnd || dtStart || rows.find((r) => r.dueDate)?.dueDate || '';
      const refYear = refIso
        ? Number.parseInt(refIso.slice(0, 4), 10)
        : new Date().getFullYear();
      const refMonth = refIso ? Number.parseInt(refIso.slice(5, 7), 10) : null;

      blocks.push({
        blockId: `ofx-${stmtIndex + 1}`,
        headerTitle: dominantLabel,
        half: null,
        month: Number.isFinite(refMonth) ? refMonth : null,
        year: Number.isFinite(refYear) ? refYear : null,
        headerMismatch: false,
        dominantLabel,
        rows,
      });
    }
  });

  return blocks;
}
