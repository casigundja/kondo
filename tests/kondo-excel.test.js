import test from 'node:test';
import assert from 'node:assert/strict';
import { buildKondoXlsxBytes } from '../src/admin/utils/kondoExcel.js';

function parseZipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const entries = new Map();
  let offset = 0;

  while (offset + 4 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;
    const method = view.getUint16(offset + 8, true);
    assert.equal(method, 0, 'ZIP entry should use Store method (0)');
    const compSize = view.getUint32(offset + 18, true);
    const uncompSize = view.getUint32(offset + 22, true);
    assert.equal(compSize, uncompSize);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const name = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
    const dataStart = nameStart + nameLen + extraLen;
    const data = decoder.decode(bytes.subarray(dataStart, dataStart + compSize));
    entries.set(name, data);
    offset = dataStart + compSize;
  }

  return entries;
}

test('buildKondoXlsxBytes gera pacote OOXML (.xlsx) válido com identidade visual KONDO', () => {
  const bytes = buildKondoXlsxBytes({
    title: 'Registo de Auditoria — Luanda Gestão Imobiliária',
    subtitle: 'Todos os condomínios • Categoria: Todos',
    sheetName: 'Auditoria: KONDO / 2026',
    summary: [
      { label: 'Eventos', value: 2, tone: 'navy' },
      { label: 'Financeiro', value: 1, tone: 'ok' },
    ],
    columns: [
      { header: 'Data & Hora (WAT)', align: 'center' },
      { header: 'Ação Executada' },
      { header: 'Responsável', bold: true },
      { header: 'Montante (Kz)', type: 'currency', sum: true, sumExclude: { colIndex: 1, value: 'Cancelado' } },
    ],
    rows: [
      ['23/12/2026 21:32', { value: 'Login & <Audit>', tone: 'teal' }, 'Casimiro Gundja', 85000],
      ['23/12/2026 21:35', { value: 'Cancelado', tone: 'navy' }, 'Nádia Tchissola', 85000],
    ],
    totalsLabel: 'TOTAL ATIVO',
    generatedAt: '2026-12-23T20:40:00Z',
  });

  // Assinatura ZIP PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);

  const entries = parseZipEntries(bytes);
  const requiredFiles = [
    '[Content_Types].xml',
    '_rels/.rels',
    'docProps/core.xml',
    'docProps/app.xml',
    'xl/workbook.xml',
    'xl/_rels/workbook.xml.rels',
    'xl/styles.xml',
    'xl/worksheets/sheet1.xml',
  ];
  for (const file of requiredFiles) {
    assert.ok(entries.has(file), `Falta entrada OOXML obrigatória: ${file}`);
  }

  // Paleta oficial KONDO e preenchimentos obrigatórios OOXML (none + gray125), sem vermelho nem verde
  const stylesXml = entries.get('xl/styles.xml');
  assert.match(stylesXml, /patternType="none"/);
  assert.match(stylesXml, /patternType="gray125"/);
  assert.match(stylesXml, /FF142B4A/); // Navy
  assert.match(stylesXml, /FF167C80/); // Teal
  assert.match(stylesXml, /FF42B8A5/); // Mint
  assert.match(stylesXml, /FFF4F7FA/); // Light
  assert.doesNotMatch(stylesXml, /FFB42318|FFFEF2F2|FF0E8A5F|FFECFDF5|FFB45309|FFFFFBEB/);
  assert.match(stylesXml, /#,##0&quot; Kz&quot;/); // Formato Kwanza Angola

  // Nome da folha sanitizado (sem ":" nem "/")
  const workbookXml = entries.get('xl/workbook.xml');
  assert.match(workbookXml, /name="Auditoria KONDO 2026"/);

  // Folha principal: congelamento, AutoFilter, escape XML e fórmula SUMIF excluindo Cancelado
  const sheetXml = entries.get('xl/worksheets/sheet1.xml');
  assert.match(sheetXml, /showGridLines="0"/);
  assert.match(sheetXml, /state="frozen"/);
  assert.match(sheetXml, /<autoFilter ref="A7:D9"\/>/);
  assert.match(sheetXml, /Login &amp; &lt;Audit&gt;/);
  assert.match(sheetXml, /SUMIF\(B8:B9,&quot;&lt;&gt;Cancelado&quot;,D8:D9\)/);
  assert.match(sheetXml, /<v>85000<\/v>/);
  assert.match(sheetXml, /23\/12\/2026 21:40 WAT/);
});
