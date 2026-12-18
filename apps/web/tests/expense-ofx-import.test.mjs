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
    const tsxCandidate = new URL(specifier.slice(2) + '.tsx', SRC_ROOT).href;
    if (existsSync(fileURLToPath(tsxCandidate))) {
      return nextResolve(tsxCandidate, context);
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

const { decodeImportBuffer, isOfxContent, parseOfxExpenses } =
  await import('../src/lib/expense-ofx-import.ts');

test('parses Brazilian SGML OFX statement with bank, methods, plates, and ignored credits', () => {
  const sgml = [
    'OFXHEADER:100',
    'DATA:OFXSGML',
    'VERSION:102',
    'ENCODING:USASCII',
    'CHARSET:1252',
    '',
    '<OFX>',
    '<SIGNONMSGSRSV1><SONRS><FI><ORG>BANCO DO BRASIL S.A.</FI></SONRS></SIGNONMSGSRSV1>',
    '<BANKMSGSRSV1><STMTTRNRS><STMTRS>',
    '<BANKACCTFROM><BANKID>001<ACCTID>12345-6<ACCTTYPE>CHECKING</BANKACCTFROM>',
    '<BANKTRANLIST>',
    '<DTSTART>20261201000000[-3:BRT]',
    '<DTEND>20261215000000[-3:BRT]',
    '<STMTTRN>',
    '<TRNTYPE>DEBIT',
    '<DTPOSTED>20261210120000[-3:BRT]',
    '<TRNAMT>-1850.50',
    '<FITID>20261210001',
    '<MEMO>PIX ENVIADO POSTO ESTRELA RWP4E26',
    '</STMTTRN>',
    '<STMTTRN>',
    '<TRNTYPE>DEBIT',
    '<DTPOSTED>20261212120000[-3:BRT]',
    '<TRNAMT>-420.00',
    '<FITID>20261212002',
    '<MEMO>PAGAMENTO BOLETO MANUTENCAO',
    '</STMTTRN>',
    '<STMTTRN>',
    '<TRNTYPE>CREDIT',
    '<DTPOSTED>20261214120000[-3:BRT]',
    '<TRNAMT>9500.00',
    '<FITID>20261214003',
    '<MEMO>TED RECEBIDA FRETE CLIENTE',
    '</STMTTRN>',
    '</BANKTRANLIST>',
    '</STMTRS></STMTTRNRS></BANKMSGSRSV1>',
    '</OFX>',
  ].join('\n');

  assert.equal(isOfxContent(sgml, 'extrato_bb.ofx'), true);
  const blocks = parseOfxExpenses(sgml);
  assert.equal(blocks.length, 1);
  assert.equal(
    blocks[0].dominantLabel,
    'Banco do Brasil (12345-6) · 01/12/2026 a 15/12/2026',
  );
  assert.equal(blocks[0].rows.length, 3);

  const [pixRow, boletoRow, creditRow] = blocks[0].rows;
  assert.equal(pixRow.institution, 'banco_do_brasil');
  assert.equal(pixRow.amountCents, 185050);
  assert.equal(pixRow.dueDate, '2026-12-10');
  assert.equal(pixRow.paymentMethod, 'Pix');
  assert.equal(pixRow.plate, 'RWP4E26');
  assert.equal(pixRow.status, 'PAGO');
  assert.equal(pixRow.include, true);

  assert.equal(boletoRow.amountCents, 42000);
  assert.equal(boletoRow.paymentMethod, 'Boleto');
  assert.equal(boletoRow.plate, '');
  assert.equal(boletoRow.include, true);

  assert.equal(creditRow.amountCents, 0);
  assert.equal(creditRow.include, false);
  assert.equal(creditRow.skipReason, 'Entrada / crédito no extrato');
  assert.match(creditRow.rawObservation, /Crédito/);
});

test('parses XML OFX 2.x, identifies Itau Unibanco 99778-9 and detects FITID duplicates', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OFX>
  <BANKMSGSRSV1>
    <STMTTRNRS>
      <STMTRS>
        <BANKACCTFROM>
          <BANKID>341</BANKID>
          <ACCTID>99778-9</ACCTID>
          <ACCTTYPE>CHECKING</ACCTTYPE>
        </BANKACCTFROM>
        <BANKTRANLIST>
          <DTSTART>20261201</DTSTART>
          <DTEND>20261218</DTEND>
          <STMTTRN>
            <TRNTYPE>FEE</TRNTYPE>
            <DTPOSTED>20261205</DTPOSTED>
            <TRNAMT>-79.90</TRNAMT>
            <FITID>ITAU-FIT-99</FITID>
            <NAME>TARIFA MENSAL CONTA</NAME>
            <MEMO>PACOTE SERVICOS &amp; TARIFA</MEMO>
          </STMTTRN>
        </BANKTRANLIST>
      </STMTRS>
    </STMTTRNRS>
  </BANKMSGSRSV1>
</OFX>`;

  const blocks = parseOfxExpenses(xml, [
    {
      dueDate: '2026-12-05',
      amountCents: 7990,
      description: 'Outro nome editado',
      installment: '1/1',
      details: 'Extrato OFX · Conta 99778-9 · FITID ITAU-FIT-99',
    },
  ]);

  assert.equal(blocks.length, 1);
  const row = blocks[0].rows[0];
  assert.equal(row.institution, 'itau_unibanco');
  assert.equal(row.paymentMethod, 'Débito automático');
  assert.equal(
    row.description,
    'TARIFA MENSAL CONTA — PACOTE SERVICOS & TARIFA',
  );
  assert.equal(row.isDuplicateWarning, true);
  assert.equal(row.include, false);
});

test('handles unmapped bank OFX and decodes Windows-1252 accented text cleanly', () => {
  const win1252Bytes = Buffer.from(
    'OFXHEADER:100\nCHARSET:1252\n<OFX><STMTRS><BANKACCTFROM><BANKID>260<ACCTID>1122-3</BANKACCTFROM><BANKTRANLIST><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261216<TRNAMT>-300.00<FITID>NU-1<MEMO>Manutenção caminhão</STMTTRN></BANKTRANLIST></STMTRS></OFX>',
    'latin1',
  );
  const decoded = decodeImportBuffer(
    win1252Bytes.buffer.slice(
      win1252Bytes.byteOffset,
      win1252Bytes.byteOffset + win1252Bytes.byteLength,
    ),
  );
  assert.match(decoded, /Manutenção caminhão/);

  const blocks = parseOfxExpenses(decoded);
  assert.equal(blocks.length, 1);
  const row = blocks[0].rows[0];
  assert.equal(row.institution, 'a_definir');
  assert.deepEqual(row.alerts, ['Sem conta financeira — definir banco']);
  assert.equal(row.include, true);
});
