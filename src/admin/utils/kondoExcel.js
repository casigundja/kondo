/**
 * Gerador nativo de ficheiros Excel (.xlsx / OOXML) com Identidade Visual Oficial KONDO.
 *
 * - Zero dependências externas (ZIP Store + CRC-32 + OOXML compatível com Microsoft Excel,
 *   LibreOffice Calc, Google Sheets e Apple Numbers sem avisos de segurança).
 * - Paleta oficial KONDO: Navy (#142B4A), Teal (#167C80), Mint (#42B8A5), Light (#F4F7FA), White (#FFFFFF).
 * - Regras de UX: Cabeçalho institucional, faixa de KPIs executivos, cabeçalho de tabela congelado,
 *   AutoFilter ativo, zebra striping subtil, larguras automáticas, valores numéricos reais em Kwanzas (Kz),
 *   fórmula SUM automática no rodapé de totais e configuração de impressão A4 Paisagem.
 */

import { normalizeUtcIso } from './angolaTime.js';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// ── CRC-32 (IEEE 802.3) & ZIP Store (Method 0) ───────────────────────────────
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function getDosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  return { dosDate, dosTime };
}

function buildZipStore(entries) {
  const encoder = new TextEncoder();
  const { dosDate, dosTime } = getDosDateTime(new Date());

  const prepared = entries.map((entry) => {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = typeof entry.content === 'string' ? encoder.encode(entry.content) : entry.content;
    return {
      nameBytes,
      dataBytes,
      crc: crc32(dataBytes),
    };
  });

  let localTotalSize = 0;
  let centralTotalSize = 0;
  prepared.forEach((p) => {
    localTotalSize += 30 + p.nameBytes.length + p.dataBytes.length;
    centralTotalSize += 46 + p.nameBytes.length;
  });

  const out = new Uint8Array(localTotalSize + centralTotalSize + 22);
  const view = new DataView(out.buffer);
  const offsets = [];

  let offset = 0;
  prepared.forEach((p) => {
    offsets.push(offset);
    // Local file header signature
    view.setUint32(offset, 0x04034b50, true);
    view.setUint16(offset + 4, 20, true); // version needed 2.0
    view.setUint16(offset + 6, 0x0800, true); // UTF-8 flag
    view.setUint16(offset + 8, 0, true); // compression method: 0 (store)
    view.setUint16(offset + 10, dosTime, true);
    view.setUint16(offset + 12, dosDate, true);
    view.setUint32(offset + 14, p.crc, true);
    view.setUint32(offset + 18, p.dataBytes.length, true);
    view.setUint32(offset + 22, p.dataBytes.length, true);
    view.setUint16(offset + 26, p.nameBytes.length, true);
    view.setUint16(offset + 28, 0, true); // extra field length
    out.set(p.nameBytes, offset + 30);
    offset += 30 + p.nameBytes.length;
    out.set(p.dataBytes, offset);
    offset += p.dataBytes.length;
  });

  const centralStart = offset;
  prepared.forEach((p, idx) => {
    view.setUint32(offset, 0x02014b50, true);
    view.setUint16(offset + 4, 20, true); // version made by
    view.setUint16(offset + 6, 20, true); // version needed
    view.setUint16(offset + 8, 0x0800, true); // UTF-8 flag
    view.setUint16(offset + 10, 0, true); // store
    view.setUint16(offset + 12, dosTime, true);
    view.setUint16(offset + 14, dosDate, true);
    view.setUint32(offset + 16, p.crc, true);
    view.setUint32(offset + 20, p.dataBytes.length, true);
    view.setUint32(offset + 24, p.dataBytes.length, true);
    view.setUint16(offset + 28, p.nameBytes.length, true);
    view.setUint16(offset + 30, 0, true); // extra len
    view.setUint16(offset + 32, 0, true); // comment len
    view.setUint16(offset + 34, 0, true); // disk number
    view.setUint16(offset + 36, 0, true); // internal attrs
    view.setUint32(offset + 38, 0, true); // external attrs
    view.setUint32(offset + 42, offsets[idx], true); // local header offset
    out.set(p.nameBytes, offset + 46);
    offset += 46 + p.nameBytes.length;
  });

  // End of central directory record
  view.setUint32(offset, 0x06054b50, true);
  view.setUint16(offset + 4, 0, true);
  view.setUint16(offset + 6, 0, true);
  view.setUint16(offset + 8, prepared.length, true);
  view.setUint16(offset + 10, prepared.length, true);
  view.setUint32(offset + 12, centralTotalSize, true);
  view.setUint32(offset + 16, centralStart, true);
  view.setUint16(offset + 20, 0, true);

  return out;
}

// ── XML & Excel Helpers ──────────────────────────────────────────────────────
function xmlEscape(value) {
  return String(value ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetter(colIndex) {
  let n = colIndex + 1;
  let s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function cellRef(colIndex, rowNumber) {
  return `${colIndexToLetter(colIndex)}${rowNumber}`;
}

function sanitizeSheetName(name) {
  const cleaned = String(name || 'KONDO')
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || 'KONDO').slice(0, 31);
}

function formatNowAngolaWat(dateInput = new Date()) {
  const iso = normalizeUtcIso(dateInput) || new Date().toISOString();
  const wat = new Date(new Date(iso).getTime() + 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(wat.getUTCDate())}/${pad(wat.getUTCMonth() + 1)}/${wat.getUTCFullYear()} ${pad(wat.getUTCHours())}:${pad(wat.getUTCMinutes())} WAT`;
}

// ── Style Registry (xl/styles.xml) ───────────────────────────────────────────
// Fonts:
//  0: Base text (10pt #1E293B)
//  1: Brand Banner Title (14pt Bold #FFFFFF)
//  2: Context Ribbon (9.5pt #142B4A)
//  3: Table Header (10pt Bold #FFFFFF)
//  4: Primary Bold Navy (10pt Bold #142B4A)
//  5: Secondary Muted (9.5pt #475569)
//  6: KPI Label (8.5pt Bold #536379)
//  7: KPI Value Navy (13pt Bold #142B4A)
//  8: KPI Value Teal (13pt Bold #167C80)
//  9: KPI Value OK (13pt Bold #0E8A5F)
// 10: KPI Value Warn (13pt Bold #B45309)
// 11: KPI Value Err (13pt Bold #B42318)
// 12: Status OK (10pt Bold #0E8A5F)
// 13: Status Warn (10pt Bold #B45309)
// 14: Status Err (10pt Bold #B42318)
// 15: Status Teal (10pt Bold #167C80)
// 16: Status Mint (10pt Bold #0F766E)
// 17: Status Navy (10pt Bold #142B4A)
// 18: Footer Note (8.5pt Italic #637792)
// 19: Totals Row Bold (10.5pt Bold #142B4A)

// Fills (0 = none, 1 = gray125 required by OOXML):
//  2: Navy (#142B4A)
//  3: Context Soft Mint (#EDF7F6)
//  4: Light Zebra / KPI (#F4F7FA)
//  5: Pure White (#FFFFFF)
//  6: Soft OK (#ECFDF5)
//  7: Soft Warn (#FFFBEB)
//  8: Soft Err (#FEF2F2)
//  9: Soft Teal (#EDF8F8)
// 10: Soft Mint (#EAFBF6)
// 11: Soft Navy (#EEF2F7)
// 12: Totals Band (#E6F3F3)

// Borders:
//  0: None
//  1: Banner Bottom Mint (medium #42B8A5)
//  2: Context Ribbon Bottom (thin #CBE3E0)
//  3: Table Header (thin #2A456A sides/top, medium #42B8A5 bottom)
//  4: Data Cell (thin #DCE5EE all sides)
//  5: KPI Top Card (thin #DCE5EE left/right/top)
//  6: KPI Bottom Navy (thin #DCE5EE left/right, medium #142B4A bottom)
//  7: KPI Bottom Teal (thin #DCE5EE left/right, medium #167C80 bottom)
//  8: KPI Bottom OK (thin #DCE5EE left/right, medium #0E8A5F bottom)
//  9: KPI Bottom Warn (thin #DCE5EE left/right, medium #B45309 bottom)
// 10: KPI Bottom Err (thin #DCE5EE left/right, medium #B42318 bottom)
// 11: Totals Row (medium #167C80 top, medium #142B4A bottom, thin #CBE3E0 sides)
// 12: Footer Top (thin #DCE5EE top)

const STYLE_IDS = {
  DEFAULT: 0,
  BANNER: 1,
  SUBTITLE: 2,
  KPI_LABEL: 3,
  KPI_VAL_NAVY: 4,
  KPI_VAL_TEAL: 5,
  KPI_VAL_OK: 6,
  KPI_VAL_WARN: 7,
  KPI_VAL_ERR: 8,
  TH_LEFT: 9,
  TH_CENTER: 10,
  TH_RIGHT: 11,
  // Data text cells (white / zebra)
  TD_LEFT_W: 12,
  TD_LEFT_Z: 13,
  TD_CENTER_W: 14,
  TD_CENTER_Z: 15,
  TD_RIGHT_W: 16,
  TD_RIGHT_Z: 17,
  // Primary bold text (white / zebra)
  TD_BOLD_W: 18,
  TD_BOLD_Z: 19,
  // Numeric / Currency Kz (white / zebra)
  TD_NUM_W: 20,
  TD_NUM_Z: 21,
  TD_KZ_W: 22,
  TD_KZ_Z: 23,
  TD_KZ_ERR_W: 24,
  TD_KZ_ERR_Z: 25,
  // Semantic status badges (soft tinted fills, bold semantic text)
  TONE_OK_L: 26,
  TONE_OK_C: 27,
  TONE_WARN_L: 28,
  TONE_WARN_C: 29,
  TONE_ERR_L: 30,
  TONE_ERR_C: 31,
  TONE_TEAL_L: 32,
  TONE_TEAL_C: 33,
  TONE_MINT_L: 34,
  TONE_MINT_C: 35,
  TONE_NAVY_L: 36,
  TONE_NAVY_C: 37,
  // Totals row
  TOTAL_LABEL: 38,
  TOTAL_NUM: 39,
  TOTAL_KZ: 40,
  // Footer
  FOOTER: 41,
};

function buildStylesXml() {
  const font = (size, color, { bold = false, italic = false } = {}) =>
    `<font>${bold ? '<b/>' : ''}${italic ? '<i/>' : ''}<sz val="${size}"/><color rgb="FF${color}"/><name val="Calibri"/><family val="2"/></font>`;

  const solidFill = (rgb) =>
    `<fill><patternFill patternType="solid"><fgColor rgb="FF${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;

  const border = ({ left, right, top, bottom } = {}) => {
    const side = (tag, spec) =>
      spec ? `<${tag} style="${spec.style}"><color rgb="FF${spec.color}"/></${tag}>` : `<${tag}/>`;
    return `<border>${side('left', left)}${side('right', right)}${side('top', top)}${side('bottom', bottom)}<diagonal/></border>`;
  };

  const xf = ({
    numFmtId = 0,
    fontId = 0,
    fillId = 0,
    borderId = 0,
    horizontal = 'left',
    vertical = 'center',
    wrapText = false,
    indent = 0,
  }) => {
    const attrs = [
      `numFmtId="${numFmtId}"`,
      `fontId="${fontId}"`,
      `fillId="${fillId}"`,
      `borderId="${borderId}"`,
      'xfId="0"',
      numFmtId ? 'applyNumberFormat="1"' : '',
      fontId ? 'applyFont="1"' : '',
      fillId ? 'applyFill="1"' : '',
      borderId ? 'applyBorder="1"' : '',
      'applyAlignment="1"',
    ]
      .filter(Boolean)
      .join(' ');
    const alignAttrs = [
      `horizontal="${horizontal}"`,
      `vertical="${vertical}"`,
      wrapText ? 'wrapText="1"' : '',
      indent ? `indent="${indent}"` : '',
    ]
      .filter(Boolean)
      .join(' ');
    return `<xf ${attrs}><alignment ${alignAttrs}/></xf>`;
  };

  const fonts = [
    font(10, '1E293B'), // 0
    font(14, 'FFFFFF', { bold: true }), // 1
    font(9.5, '142B4A'), // 2
    font(10, 'FFFFFF', { bold: true }), // 3
    font(10, '142B4A', { bold: true }), // 4
    font(9.5, '475569'), // 5
    font(8.5, '536379', { bold: true }), // 6
    font(13, '142B4A', { bold: true }), // 7
    font(13, '167C80', { bold: true }), // 8
    font(13, '0E8A5F', { bold: true }), // 9
    font(13, 'B45309', { bold: true }), // 10
    font(13, 'B42318', { bold: true }), // 11
    font(10, '0E8A5F', { bold: true }), // 12
    font(10, 'B45309', { bold: true }), // 13
    font(10, 'B42318', { bold: true }), // 14
    font(10, '167C80', { bold: true }), // 15
    font(10, '0F766E', { bold: true }), // 16
    font(10, '142B4A', { bold: true }), // 17
    font(8.5, '637792', { italic: true }), // 18
    font(10.5, '142B4A', { bold: true }), // 19
  ];

  const fills = [
    '<fill><patternFill patternType="none"/></fill>', // 0 (required)
    '<fill><patternFill patternType="gray125"/></fill>', // 1 (required)
    solidFill('142B4A'), // 2 Navy
    solidFill('EDF7F6'), // 3 Context Mint tint
    solidFill('F4F7FA'), // 4 Light Zebra / KPI
    solidFill('FFFFFF'), // 5 White
    solidFill('ECFDF5'), // 6 Soft OK
    solidFill('FFFBEB'), // 7 Soft Warn
    solidFill('FEF2F2'), // 8 Soft Err
    solidFill('EDF8F8'), // 9 Soft Teal
    solidFill('EAFBF6'), // 10 Soft Mint
    solidFill('EEF2F7'), // 11 Soft Navy
    solidFill('E6F3F3'), // 12 Totals Band
  ];

  const thinLight = { style: 'thin', color: 'DCE5EE' };
  const thinHeader = { style: 'thin', color: '2A456A' };
  const medMint = { style: 'medium', color: '42B8A5' };

  const borders = [
    border(), // 0
    border({ bottom: medMint }), // 1 Banner
    border({ bottom: { style: 'thin', color: 'CBE3E0' } }), // 2 Context
    border({ left: thinHeader, right: thinHeader, top: thinHeader, bottom: medMint }), // 3 Table header
    border({ left: thinLight, right: thinLight, top: thinLight, bottom: thinLight }), // 4 Data cell
    border({ left: thinLight, right: thinLight, top: thinLight }), // 5 KPI top
    border({ left: thinLight, right: thinLight, bottom: { style: 'medium', color: '142B4A' } }), // 6 KPI bottom navy
    border({ left: thinLight, right: thinLight, bottom: { style: 'medium', color: '167C80' } }), // 7 KPI bottom teal
    border({ left: thinLight, right: thinLight, bottom: { style: 'medium', color: '0E8A5F' } }), // 8 KPI bottom ok
    border({ left: thinLight, right: thinLight, bottom: { style: 'medium', color: 'B45309' } }), // 9 KPI bottom warn
    border({ left: thinLight, right: thinLight, bottom: { style: 'medium', color: 'B42318' } }), // 10 KPI bottom err
    border({
      left: { style: 'thin', color: 'CBE3E0' },
      right: { style: 'thin', color: 'CBE3E0' },
      top: { style: 'medium', color: '167C80' },
      bottom: { style: 'medium', color: '142B4A' },
    }), // 11 Totals row
    border({ top: thinLight }), // 12 Footer
  ];

  const cellXfs = [
    xf({ fontId: 0 }), // 0 DEFAULT
    xf({ fontId: 1, fillId: 2, borderId: 1, horizontal: 'left', indent: 1 }), // 1 BANNER
    xf({ fontId: 2, fillId: 3, borderId: 2, horizontal: 'left', indent: 1 }), // 2 SUBTITLE
    xf({ fontId: 6, fillId: 4, borderId: 5, horizontal: 'left', indent: 1 }), // 3 KPI_LABEL
    xf({ fontId: 7, fillId: 4, borderId: 6, horizontal: 'left', indent: 1 }), // 4 KPI_VAL_NAVY
    xf({ fontId: 8, fillId: 4, borderId: 7, horizontal: 'left', indent: 1 }), // 5 KPI_VAL_TEAL
    xf({ fontId: 9, fillId: 4, borderId: 8, horizontal: 'left', indent: 1 }), // 6 KPI_VAL_OK
    xf({ fontId: 10, fillId: 4, borderId: 9, horizontal: 'left', indent: 1 }), // 7 KPI_VAL_WARN
    xf({ fontId: 11, fillId: 4, borderId: 10, horizontal: 'left', indent: 1 }), // 8 KPI_VAL_ERR
    xf({ fontId: 3, fillId: 2, borderId: 3, horizontal: 'left', wrapText: true }), // 9 TH_LEFT
    xf({ fontId: 3, fillId: 2, borderId: 3, horizontal: 'center', wrapText: true }), // 10 TH_CENTER
    xf({ fontId: 3, fillId: 2, borderId: 3, horizontal: 'right', wrapText: true }), // 11 TH_RIGHT
    xf({ fontId: 0, fillId: 5, borderId: 4, horizontal: 'left', wrapText: true }), // 12 TD_LEFT_W
    xf({ fontId: 0, fillId: 4, borderId: 4, horizontal: 'left', wrapText: true }), // 13 TD_LEFT_Z
    xf({ fontId: 0, fillId: 5, borderId: 4, horizontal: 'center', wrapText: true }), // 14 TD_CENTER_W
    xf({ fontId: 0, fillId: 4, borderId: 4, horizontal: 'center', wrapText: true }), // 15 TD_CENTER_Z
    xf({ fontId: 0, fillId: 5, borderId: 4, horizontal: 'right' }), // 16 TD_RIGHT_W
    xf({ fontId: 0, fillId: 4, borderId: 4, horizontal: 'right' }), // 17 TD_RIGHT_Z
    xf({ fontId: 4, fillId: 5, borderId: 4, horizontal: 'left', wrapText: true }), // 18 TD_BOLD_W
    xf({ fontId: 4, fillId: 4, borderId: 4, horizontal: 'left', wrapText: true }), // 19 TD_BOLD_Z
    xf({ numFmtId: 165, fontId: 4, fillId: 5, borderId: 4, horizontal: 'right' }), // 20 TD_NUM_W
    xf({ numFmtId: 165, fontId: 4, fillId: 4, borderId: 4, horizontal: 'right' }), // 21 TD_NUM_Z
    xf({ numFmtId: 164, fontId: 4, fillId: 5, borderId: 4, horizontal: 'right' }), // 22 TD_KZ_W
    xf({ numFmtId: 164, fontId: 4, fillId: 4, borderId: 4, horizontal: 'right' }), // 23 TD_KZ_Z
    xf({ numFmtId: 164, fontId: 14, fillId: 8, borderId: 4, horizontal: 'right' }), // 24 TD_KZ_ERR_W
    xf({ numFmtId: 164, fontId: 14, fillId: 8, borderId: 4, horizontal: 'right' }), // 25 TD_KZ_ERR_Z
    xf({ fontId: 12, fillId: 6, borderId: 4, horizontal: 'left', wrapText: true }), // 26 TONE_OK_L
    xf({ fontId: 12, fillId: 6, borderId: 4, horizontal: 'center', wrapText: true }), // 27 TONE_OK_C
    xf({ fontId: 13, fillId: 7, borderId: 4, horizontal: 'left', wrapText: true }), // 28 TONE_WARN_L
    xf({ fontId: 13, fillId: 7, borderId: 4, horizontal: 'center', wrapText: true }), // 29 TONE_WARN_C
    xf({ fontId: 14, fillId: 8, borderId: 4, horizontal: 'left', wrapText: true }), // 30 TONE_ERR_L
    xf({ fontId: 14, fillId: 8, borderId: 4, horizontal: 'center', wrapText: true }), // 31 TONE_ERR_C
    xf({ fontId: 15, fillId: 9, borderId: 4, horizontal: 'left', wrapText: true }), // 32 TONE_TEAL_L
    xf({ fontId: 15, fillId: 9, borderId: 4, horizontal: 'center', wrapText: true }), // 33 TONE_TEAL_C
    xf({ fontId: 16, fillId: 10, borderId: 4, horizontal: 'left', wrapText: true }), // 34 TONE_MINT_L
    xf({ fontId: 16, fillId: 10, borderId: 4, horizontal: 'center', wrapText: true }), // 35 TONE_MINT_C
    xf({ fontId: 17, fillId: 11, borderId: 4, horizontal: 'left', wrapText: true }), // 36 TONE_NAVY_L
    xf({ fontId: 17, fillId: 11, borderId: 4, horizontal: 'center', wrapText: true }), // 37 TONE_NAVY_C
    xf({ fontId: 19, fillId: 12, borderId: 11, horizontal: 'left' }), // 38 TOTAL_LABEL
    xf({ numFmtId: 165, fontId: 19, fillId: 12, borderId: 11, horizontal: 'right' }), // 39 TOTAL_NUM
    xf({ numFmtId: 164, fontId: 19, fillId: 12, borderId: 11, horizontal: 'right' }), // 40 TOTAL_KZ
    xf({ fontId: 18, fillId: 5, borderId: 12, horizontal: 'left', indent: 1 }), // 41 FOOTER
  ];

  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    '<numFmts count="2">',
    '<numFmt numFmtId="164" formatCode="#,##0&quot; Kz&quot;"/>',
    '<numFmt numFmtId="165" formatCode="#,##0"/>',
    '</numFmts>',
    `<fonts count="${fonts.length}">${fonts.join('')}</fonts>`,
    `<fills count="${fills.length}">${fills.join('')}</fills>`,
    `<borders count="${borders.length}">${borders.join('')}</borders>`,
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>',
    `<cellXfs count="${cellXfs.length}">${cellXfs.join('')}</cellXfs>`,
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
    '</styleSheet>',
  ].join('');
}

function getToneStyleId(tone, align = 'left') {
  const isCenter = align === 'center';
  switch (tone) {
    case 'ok':
      return isCenter ? STYLE_IDS.TONE_OK_C : STYLE_IDS.TONE_OK_L;
    case 'warn':
      return isCenter ? STYLE_IDS.TONE_WARN_C : STYLE_IDS.TONE_WARN_L;
    case 'err':
    case 'danger':
      return isCenter ? STYLE_IDS.TONE_ERR_C : STYLE_IDS.TONE_ERR_L;
    case 'teal':
      return isCenter ? STYLE_IDS.TONE_TEAL_C : STYLE_IDS.TONE_TEAL_L;
    case 'mint':
      return isCenter ? STYLE_IDS.TONE_MINT_C : STYLE_IDS.TONE_MINT_L;
    case 'navy':
      return isCenter ? STYLE_IDS.TONE_NAVY_C : STYLE_IDS.TONE_NAVY_L;
    default:
      return null;
  }
}

function getKpiValueStyleId(tone) {
  switch (tone) {
    case 'teal':
    case 'mint':
      return STYLE_IDS.KPI_VAL_TEAL;
    case 'ok':
      return STYLE_IDS.KPI_VAL_OK;
    case 'warn':
      return STYLE_IDS.KPI_VAL_WARN;
    case 'err':
    case 'danger':
      return STYLE_IDS.KPI_VAL_ERR;
    default:
      return STYLE_IDS.KPI_VAL_NAVY;
  }
}

function renderStringCell(colIdx, rowNum, value, styleId) {
  const ref = cellRef(colIdx, rowNum);
  const text = String(value ?? '');
  if (!text) {
    return `<c r="${ref}" s="${styleId}"/>`;
  }
  return `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(text)}</t></is></c>`;
}

function renderNumericCell(colIdx, rowNum, value, styleId) {
  const ref = cellRef(colIdx, rowNum);
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return renderStringCell(colIdx, rowNum, '', styleId);
  }
  return `<c r="${ref}" s="${styleId}"><v>${num}</v></c>`;
}

function renderFormulaCell(colIdx, rowNum, formula, styleId, cachedValue = null) {
  const ref = cellRef(colIdx, rowNum);
  const vTag = Number.isFinite(cachedValue) ? `<v>${cachedValue}</v>` : '';
  return `<c r="${ref}" s="${styleId}"><f>${xmlEscape(formula)}</f>${vTag}</c>`;
}

/**
 * Distribui os cards de KPI pelas colunas disponíveis da folha sem sobreposições.
 */
function distributeKpiSpans(colCount, kpiCount) {
  const count = Math.min(colCount, kpiCount);
  const baseSpan = Math.floor(colCount / count);
  const extra = colCount % count;
  const spans = [];
  let cursor = 0;
  for (let i = 0; i < count; i += 1) {
    const span = baseSpan + (i < extra ? 1 : 0);
    spans.push({ start: cursor, end: cursor + span - 1 });
    cursor += span;
  }
  return spans;
}

/**
 * Constrói o buffer binário (.xlsx) com layout KONDO completo.
 *
 * @param {object} config
 * @param {string} config.title - Título principal do relatório (ex.: "Registo de Auditoria")
 * @param {string} [config.subtitle] - Linha de contexto (administradora, condomínio, filtros)
 * @param {string} [config.sheetName] - Nome da folha (máx. 31 caracteres)
 * @param {Array<{label: string, value: string|number, tone?: string}>} [config.summary] - Cards KPI executivos
 * @param {Array<{header: string, key?: string, width?: number, minWidth?: number, maxWidth?: number, align?: 'left'|'center'|'right', type?: 'text'|'number'|'currency', bold?: boolean, sum?: boolean}>} config.columns
 * @param {Array<Array<any>>} config.rows - Cada linha é um array de valores ou objetos `{ value, tone, bold }`
 * @param {string} [config.totalsLabel] - Se definido, adiciona linha de totais com fórmula SUM
 * @param {string} [config.footerNote] - Nota de rodapé personalizada
 * @param {Date|string} [config.generatedAt] - Timestamp de geração (default: agora em Angola WAT)
 * @returns {Uint8Array}
 */
export function buildKondoXlsxBytes({
  title = 'Relatório KONDO',
  subtitle = '',
  sheetName = 'Relatório KONDO',
  summary = [],
  columns = [],
  rows = [],
  totalsLabel = '',
  footerNote = '',
  generatedAt = new Date(),
}) {
  const safeCols = columns.length > 0 ? columns : [{ header: 'Informação', width: 32 }];
  const colCount = safeCols.length;
  const lastColLetter = colIndexToLetter(colCount - 1);
  const generatedLabel = formatNowAngolaWat(generatedAt);

  const rowXmlList = [];
  const merges = [];
  let rowNum = 1;

  // ── Row 1: Brand Title Banner (Navy #142B4A + Mint accent bar) ─────────────
  const bannerCells = [];
  for (let c = 0; c < colCount; c += 1) {
    bannerCells.push(
      renderStringCell(c, rowNum, c === 0 ? `KONDO  |  ${title}` : '', STYLE_IDS.BANNER)
    );
  }
  rowXmlList.push(`<row r="${rowNum}" ht="36" customHeight="1">${bannerCells.join('')}</row>`);
  if (colCount > 1) merges.push(`A${rowNum}:${lastColLetter}${rowNum}`);
  rowNum += 1;

  // ── Row 2: Context & Metadata Ribbon ───────────────────────────────────────
  const contextParts = [subtitle, `Gerado em ${generatedLabel}`, `${rows.length} registo(s)`].filter(Boolean);
  const subCells = [];
  for (let c = 0; c < colCount; c += 1) {
    subCells.push(
      renderStringCell(c, rowNum, c === 0 ? contextParts.join('  •  ') : '', STYLE_IDS.SUBTITLE)
    );
  }
  rowXmlList.push(`<row r="${rowNum}" ht="22" customHeight="1">${subCells.join('')}</row>`);
  if (colCount > 1) merges.push(`A${rowNum}:${lastColLetter}${rowNum}`);
  rowNum += 1;

  // ── Row 3: Breathing Space ─────────────────────────────────────────────────
  rowXmlList.push(`<row r="${rowNum}" ht="10" customHeight="1"/>`);
  rowNum += 1;

  // ── Optional Executive KPI Strip (2 rows: Labels + Values) ─────────────────
  const visibleSummary = (summary || []).filter(Boolean).slice(0, Math.min(4, colCount));
  if (visibleSummary.length > 0) {
    const spans = distributeKpiSpans(colCount, visibleSummary.length);
    const labelRowNum = rowNum;
    const valueRowNum = rowNum + 1;
    const labelCells = [];
    const valueCells = [];

    spans.forEach((span, idx) => {
      const item = visibleSummary[idx];
      const valStyle = getKpiValueStyleId(item.tone);
      for (let c = span.start; c <= span.end; c += 1) {
        labelCells.push(
          renderStringCell(
            c,
            labelRowNum,
            c === span.start ? String(item.label || '').toUpperCase() : '',
            STYLE_IDS.KPI_LABEL
          )
        );
        valueCells.push(
          renderStringCell(
            c,
            valueRowNum,
            c === span.start ? String(item.value ?? '—') : '',
            valStyle
          )
        );
      }
      if (span.end > span.start) {
        merges.push(`${cellRef(span.start, labelRowNum)}:${cellRef(span.end, labelRowNum)}`);
        merges.push(`${cellRef(span.start, valueRowNum)}:${cellRef(span.end, valueRowNum)}`);
      }
    });

    rowXmlList.push(`<row r="${labelRowNum}" ht="17" customHeight="1">${labelCells.join('')}</row>`);
    rowXmlList.push(`<row r="${valueRowNum}" ht="25" customHeight="1">${valueCells.join('')}</row>`);
    rowNum += 2;

    // Breathing space before table header
    rowXmlList.push(`<row r="${rowNum}" ht="10" customHeight="1"/>`);
    rowNum += 1;
  }

  // ── Table Header Row (Navy #142B4A, Frozen + AutoFilter) ───────────────────
  const headerRowNum = rowNum;
  const headerCells = safeCols.map((col, c) => {
    const styleId =
      col.align === 'right' || col.type === 'currency' || col.type === 'number'
        ? STYLE_IDS.TH_RIGHT
        : col.align === 'center'
        ? STYLE_IDS.TH_CENTER
        : STYLE_IDS.TH_LEFT;
    return renderStringCell(c, headerRowNum, col.header || '', styleId);
  });
  rowXmlList.push(`<row r="${headerRowNum}" ht="26" customHeight="1">${headerCells.join('')}</row>`);
  rowNum += 1;

  // ── Auto-compute column widths from header + content ───────────────────────
  const maxCharLen = safeCols.map((col) => String(col.header || '').length + 3);

  // ── Data Rows (Zebra Striping + Semantic Colors + True Numbers) ────────────
  const firstDataRowNum = rowNum;
  const numericSums = safeCols.map(() => 0);

  rows.forEach((row, rIdx) => {
    const isZebra = rIdx % 2 === 1;
    let maxWrappedLines = 1;

    const getCellRawValue = (colIdx) => {
      const colSpec = safeCols[colIdx];
      const cell = Array.isArray(row) ? row[colIdx] : colSpec?.key ? row?.[colSpec.key] : '';
      return cell !== null && typeof cell === 'object' && !Array.isArray(cell) && !(cell instanceof Date)
        ? cell.value
        : cell;
    };

    const cellsXml = safeCols.map((col, c) => {
      const rawCell = Array.isArray(row) ? row[c] : col.key ? row?.[col.key] : '';
      const isObj = rawCell !== null && typeof rawCell === 'object' && !Array.isArray(rawCell) && !(rawCell instanceof Date);
      const val = isObj ? rawCell.value : rawCell;
      const tone = isObj ? rawCell.tone : null;
      const forceBold = isObj ? Boolean(rawCell.bold) : Boolean(col.bold);
      const colType = col.type || 'text';
      const align = col.align || (colType === 'currency' || colType === 'number' ? 'right' : 'left');

      if (colType === 'currency' || colType === 'number') {
        const num = Number(val ?? 0);
        const safeNum = Number.isFinite(num) ? num : 0;
        const excluded =
          col.sumExclude &&
          String(getCellRawValue(col.sumExclude.colIndex) ?? '') === String(col.sumExclude.value);
        if (!excluded) {
          numericSums[c] += safeNum;
        }
        const formattedLen = `${Math.round(safeNum).toLocaleString('pt-PT')}${colType === 'currency' ? ' Kz' : ''}`.length + 3;
        if (formattedLen > maxCharLen[c]) maxCharLen[c] = formattedLen;

        let styleId;
        if (colType === 'currency') {
          if (tone === 'err' || tone === 'danger') {
            styleId = isZebra ? STYLE_IDS.TD_KZ_ERR_Z : STYLE_IDS.TD_KZ_ERR_W;
          } else {
            styleId = isZebra ? STYLE_IDS.TD_KZ_Z : STYLE_IDS.TD_KZ_W;
          }
        } else {
          styleId = isZebra ? STYLE_IDS.TD_NUM_Z : STYLE_IDS.TD_NUM_W;
        }
        return renderNumericCell(c, rowNum, safeNum, styleId);
      }

      const strVal = String(val ?? '');
      const longestLine = strVal.split('\n').reduce((m, s) => Math.max(m, s.length), 0);
      if (longestLine > maxCharLen[c]) maxCharLen[c] = longestLine;

      const estimatedColCap = col.maxWidth || 44;
      const wrapped = Math.max(
        strVal.split('\n').length,
        Math.ceil(Math.max(1, strVal.length) / Math.max(12, estimatedColCap - 2))
      );
      if (wrapped > maxWrappedLines) maxWrappedLines = Math.min(4, wrapped);

      let styleId = getToneStyleId(tone, align);
      if (styleId === null) {
        if (forceBold && align === 'left') {
          styleId = isZebra ? STYLE_IDS.TD_BOLD_Z : STYLE_IDS.TD_BOLD_W;
        } else if (align === 'center') {
          styleId = isZebra ? STYLE_IDS.TD_CENTER_Z : STYLE_IDS.TD_CENTER_W;
        } else if (align === 'right') {
          styleId = isZebra ? STYLE_IDS.TD_RIGHT_Z : STYLE_IDS.TD_RIGHT_W;
        } else {
          styleId = isZebra ? STYLE_IDS.TD_LEFT_Z : STYLE_IDS.TD_LEFT_W;
        }
      }
      return renderStringCell(c, rowNum, strVal, styleId);
    });

    const rowHeight = maxWrappedLines > 1 ? Math.min(62, 16 * maxWrappedLines + 6) : 22;
    rowXmlList.push(`<row r="${rowNum}" ht="${rowHeight}" customHeight="1">${cellsXml.join('')}</row>`);
    rowNum += 1;
  });

  const lastDataRowNum = Math.max(headerRowNum, rowNum - 1);

  // ── Optional Totals Row with live Excel =SUM() formulas ────────────────────
  const hasSumColumns = safeCols.some((c) => c.sum && (c.type === 'currency' || c.type === 'number'));
  if ((totalsLabel || hasSumColumns) && rows.length > 0) {
    const firstSumIdx = safeCols.findIndex((c) => c.sum && (c.type === 'currency' || c.type === 'number'));
    const labelEndIdx = firstSumIdx > 0 ? firstSumIdx - 1 : colCount - 1;
    const totalsCells = safeCols.map((col, c) => {
      if (col.sum && (col.type === 'currency' || col.type === 'number')) {
        const colLetter = colIndexToLetter(c);
        let formula = `SUM(${colLetter}${firstDataRowNum}:${colLetter}${lastDataRowNum})`;
        if (col.sumExclude && Number.isInteger(col.sumExclude.colIndex)) {
          const condLetter = colIndexToLetter(col.sumExclude.colIndex);
          const excVal = String(col.sumExclude.value ?? '').replace(/"/g, '""');
          formula = `SUMIF(${condLetter}${firstDataRowNum}:${condLetter}${lastDataRowNum},"<>${excVal}",${colLetter}${firstDataRowNum}:${colLetter}${lastDataRowNum})`;
        }
        const styleId = col.type === 'currency' ? STYLE_IDS.TOTAL_KZ : STYLE_IDS.TOTAL_NUM;
        return renderFormulaCell(c, rowNum, formula, styleId, numericSums[c]);
      }
      if (c === 0) {
        return renderStringCell(c, rowNum, totalsLabel || `TOTAL (${rows.length} registos)`, STYLE_IDS.TOTAL_LABEL);
      }
      return renderStringCell(c, rowNum, '', STYLE_IDS.TOTAL_LABEL);
    });
    rowXmlList.push(`<row r="${rowNum}" ht="25" customHeight="1">${totalsCells.join('')}</row>`);
    if (labelEndIdx > 0) {
      merges.push(`A${rowNum}:${colIndexToLetter(labelEndIdx)}${rowNum}`);
    }
    rowNum += 1;
  }

  // ── Spacer + Brand Footer ──────────────────────────────────────────────────
  rowXmlList.push(`<row r="${rowNum}" ht="8" customHeight="1"/>`);
  rowNum += 1;

  const finalFooterText =
    footerNote ||
    `KONDO — Gestão Inteligente de Comunidades (Angola)  •  Exportado em ${generatedLabel}  •  ${rows.length} registo(s)`;
  const footerCells = [];
  for (let c = 0; c < colCount; c += 1) {
    footerCells.push(renderStringCell(c, rowNum, c === 0 ? finalFooterText : '', STYLE_IDS.FOOTER));
  }
  rowXmlList.push(`<row r="${rowNum}" ht="20" customHeight="1">${footerCells.join('')}</row>`);
  if (colCount > 1) merges.push(`A${rowNum}:${lastColLetter}${rowNum}`);
  const lastRowNum = rowNum;

  // ── Column Widths (<cols>) ─────────────────────────────────────────────────
  const colsXml = safeCols
    .map((col, c) => {
      const minW = col.minWidth || 12;
      const maxW = col.maxWidth || 46;
      const computed = Math.min(maxW, Math.max(minW, maxCharLen[c] + 4));
      const width = Number(col.width || computed).toFixed(1);
      return `<col min="${c + 1}" max="${c + 1}" width="${width}" customWidth="1"/>`;
    })
    .join('');

  const topLeftScrollCell = `A${headerRowNum + 1}`;
  const autoFilterRef = `A${headerRowNum}:${lastColLetter}${lastDataRowNum}`;

  const sheetXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>',
    `<dimension ref="A1:${lastColLetter}${lastRowNum}"/>`,
    '<sheetViews>',
    `<sheetView workbookViewId="0" showGridLines="0">`,
    `<pane ySplit="${headerRowNum}" topLeftCell="${topLeftScrollCell}" activePane="bottomLeft" state="frozen"/>`,
    `<selection pane="bottomLeft" activeCell="${topLeftScrollCell}" sqref="${topLeftScrollCell}"/>`,
    '</sheetView>',
    '</sheetViews>',
    '<sheetFormatPr defaultRowHeight="21"/>',
    `<cols>${colsXml}</cols>`,
    `<sheetData>${rowXmlList.join('')}</sheetData>`,
    `<autoFilter ref="${autoFilterRef}"/>`,
    merges.length > 0
      ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`
      : '',
    '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>',
    '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>',
    '</worksheet>',
  ].join('');

  const safeTabName = sanitizeSheetName(sheetName);
  const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  const workbookXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    '<sheets>',
    `<sheet name="${xmlEscape(safeTabName)}" sheetId="1" r:id="rId1"/>`,
    '</sheets>',
    '</workbook>',
  ].join('');

  const workbookRelsXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>',
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
    '</Relationships>',
  ].join('');

  const rootRelsXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>',
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>',
    '</Relationships>',
  ].join('');

  const contentTypesXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>',
    '</Types>',
  ].join('');

  const coreXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
    `<dc:title>${xmlEscape(`KONDO — ${title}`)}</dc:title>`,
    '<dc:creator>KONDO — Gestão Inteligente de Comunidades</dc:creator>',
    `<dcterms:created xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:created>`,
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${nowIso}</dcterms:modified>`,
    '</cp:coreProperties>',
  ].join('');

  const appXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">',
    '<Application>KONDO Plataforma</Application>',
    '<Company>GundjaTech • KONDO Angola</Company>',
    '</Properties>',
  ].join('');

  return buildZipStore([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'docProps/core.xml', content: coreXml },
    { name: 'docProps/app.xml', content: appXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: buildStylesXml() },
    { name: 'xl/worksheets/sheet1.xml', content: sheetXml },
  ]);
}

/**
 * Gera e descarrega diretamente um ficheiro Excel (.xlsx) estilizado com identidade KONDO.
 */
export function downloadKondoExcel({ filename = 'relatorio-kondo.xlsx', ...config }) {
  const bytes = buildKondoXlsxBytes(config);
  const finalName = filename.toLowerCase().endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  const blob = new Blob([bytes], { type: XLSX_MIME });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = finalName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}
