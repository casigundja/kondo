/**
 * Gerador puro de QR Code padrão ISO/IEC 18004 (Byte Mode, Nível de Correção M, Versões 1–6).
 * Sem dependências externas — compatível com qualquer leitor QR (iOS, Android, leitores USB/Bluetooth).
 */

// Tabelas GF(256) com polinómio primitivo 0x11D (x^8 + x^4 + x^3 + x^2 + 1)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeRemainder(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

// ISO/IEC 18004 Tabela 9 — Nível de correção M (15% recuperação), Versões 1 a 6
const VERSION_SPECS = [
  { version: 1, size: 21, align: [], dataCodewords: 16, ecPerBlock: 10, blocks: 1, capacity: 14 },
  { version: 2, size: 25, align: [6, 18], dataCodewords: 28, ecPerBlock: 16, blocks: 1, capacity: 26 },
  { version: 3, size: 29, align: [6, 22], dataCodewords: 44, ecPerBlock: 26, blocks: 1, capacity: 42 },
  { version: 4, size: 33, align: [6, 26], dataCodewords: 64, ecPerBlock: 18, blocks: 2, capacity: 62 },
  { version: 5, size: 37, align: [6, 30], dataCodewords: 86, ecPerBlock: 24, blocks: 2, capacity: 84 },
  { version: 6, size: 41, align: [6, 34], dataCodewords: 108, ecPerBlock: 16, blocks: 4, capacity: 106 },
];

function utf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(str));
  }
  const encoded = unescape(encodeURIComponent(str));
  const out = [];
  for (let i = 0; i < encoded.length; i++) out.push(encoded.charCodeAt(i));
  return out;
}

function getFormatBits(mask) {
  // ECC Level M = 0b00
  const data = (0b00 << 3) | (mask & 0b111);
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function maskCondition(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function evaluatePenalty(modules, size) {
  let penalty = 0;

  // Regra 1: 5+ módulos consecutivos da mesma cor (linhas e colunas)
  for (let r = 0; r < size; r++) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Regra 2: Blocos 2x2 da mesma cor
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Regra 3: Padrões semelhantes a finder (1:1:3:1:1 com 4 brancos de um lado)
  const checkPattern = (line) => {
    let count = 0;
    for (let i = 0; i <= line.length - 11; i++) {
      const a =
        line[i] === 1 && line[i + 1] === 0 && line[i + 2] === 1 && line[i + 3] === 1 &&
        line[i + 4] === 1 && line[i + 5] === 0 && line[i + 6] === 1 &&
        line[i + 7] === 0 && line[i + 8] === 0 && line[i + 9] === 0 && line[i + 10] === 0;
      const b =
        line[i] === 0 && line[i + 1] === 0 && line[i + 2] === 0 && line[i + 3] === 0 &&
        line[i + 4] === 1 && line[i + 5] === 0 && line[i + 6] === 1 && line[i + 7] === 1 &&
        line[i + 8] === 1 && line[i + 9] === 0 && line[i + 10] === 1;
      if (a || b) count += 40;
    }
    return count;
  };
  for (let r = 0; r < size; r++) {
    penalty += checkPattern(modules[r]);
  }
  const colBuf = new Array(size);
  for (let c = 0; c < size; c++) {
    for (let r = 0; r < size; r++) colBuf[r] = modules[r][c];
    penalty += checkPattern(colBuf);
  }

  // Regra 4: Equilíbrio entre módulos escuros e claros
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) dark++;
    }
  }
  const total = size * size;
  const k = Math.floor(Math.abs((dark * 100) / total - 50) / 5);
  penalty += k * 10;

  return penalty;
}

function buildCodewords(bytes, spec) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  // Mode indicator: 0100 (Byte)
  pushBits(0b0100, 4);
  // Character count indicator (8 bits para versões 1–9)
  pushBits(bytes.length, 8);
  // Payload UTF-8
  for (const b of bytes) pushBits(b, 8);

  const totalDataBits = spec.dataCodewords * 8;
  // Terminator (até 4 zeros)
  const termLen = Math.min(4, totalDataBits - bits.length);
  pushBits(0, termLen);
  // Alinhamento a múltiplo de 8
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    dataBytes.push(val);
  }

  // Pad codewords alternados 0xEC / 0x11
  let padToggle = 0;
  while (dataBytes.length < spec.dataCodewords) {
    dataBytes.push(padToggle % 2 === 0 ? 0xec : 0x11);
    padToggle++;
  }

  // Divide em blocos (Versões 1–6 Nível M têm blocos iguais)
  const blockDataLen = spec.dataCodewords / spec.blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataBytes.slice(b * blockDataLen, (b + 1) * blockDataLen);
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeRemainder(slice, spec.ecPerBlock));
  }

  // Interleaving de dados + correção de erro
  const finalBytes = [];
  for (let i = 0; i < blockDataLen; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) finalBytes.push(ecBlocks[b][i]);
  }

  return finalBytes;
}

function drawFormatInfo(modules, size, mask) {
  const format = getFormatBits(mask);
  const bit = (idx) => (format >> idx) & 1;

  // Cópia 1 — à volta do finder superior esquerdo (bits 14..0)
  const topLeftCols = [0, 1, 2, 3, 4, 5, 7, 8];
  for (let i = 0; i < topLeftCols.length; i++) {
    modules[8][topLeftCols[i]] = bit(14 - i);
  }
  const topLeftRows = [7, 5, 4, 3, 2, 1, 0];
  for (let i = 0; i < topLeftRows.length; i++) {
    modules[topLeftRows[i]][8] = bit(6 - i);
  }

  // Cópia 2 — inferior esquerdo (bits 14..8) + superior direito (bits 7..0)
  for (let i = 0; i < 7; i++) {
    modules[size - 1 - i][8] = bit(14 - i);
  }
  for (let i = 0; i < 8; i++) {
    modules[8][size - 8 + i] = bit(7 - i);
  }
}

/**
 * Gera matriz binária NxN de um QR Code real (1 = módulo escuro, 0 = módulo claro).
 */
export function encodeQrMatrix(text) {
  const cleanText = String(text || 'KONDO').trim() || 'KONDO';
  let bytes = utf8Bytes(cleanText);
  if (bytes.length > 106) {
    bytes = bytes.slice(0, 106);
  }

  const spec = VERSION_SPECS.find((v) => bytes.length <= v.capacity) || VERSION_SPECS[VERSION_SPECS.length - 1];
  const { size, align } = spec;

  const base = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunction = Array.from({ length: size }, () => new Uint8Array(size));

  const setFn = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      base[r][c] = val ? 1 : 0;
      isFunction[r][c] = 1;
    }
  };

  // Finder patterns (7x7) + separadores brancos (1 módulo à volta)
  const placeFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        const inPattern = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        setFn(r, c, inPattern && (inBorder || inCore) ? 1 : 0);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment patterns (Versões >= 2)
  if (align.length >= 2) {
    for (const rCenter of align) {
      for (const cCenter of align) {
        // Ignora sobreposição com os 3 finder patterns
        const overlapsTopLeft = rCenter <= 8 && cCenter <= 8;
        const overlapsTopRight = rCenter <= 8 && cCenter >= size - 9;
        const overlapsBottomLeft = rCenter >= size - 9 && cCenter <= 8;
        if (overlapsTopLeft || overlapsTopRight || overlapsBottomLeft) continue;

        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFn(rCenter + dr, cCenter + dc, dist !== 1 ? 1 : 0);
          }
        }
      }
    }
  }

  // Timing patterns (linha 6 e coluna 6)
  for (let i = 8; i < size - 8; i++) {
    if (!isFunction[6][i]) setFn(6, i, i % 2 === 0 ? 1 : 0);
    if (!isFunction[i][6]) setFn(i, 6, i % 2 === 0 ? 1 : 0);
  }

  // Dark module obrigatório
  setFn(size - 8, 8, 1);

  // Reserva áreas de Format Info (preenchidas depois de escolher a máscara)
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isFunction[8][i] = 1;
      isFunction[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    isFunction[8][size - 1 - i] = 1;
    if (i < 7) isFunction[size - 1 - i][8] = 1;
  }

  // Coloca os bits de dados + EC em ziguezague
  const codewords = buildCodewords(bytes, spec);
  const bitStream = [];
  for (const byte of codewords) {
    for (let i = 7; i >= 0; i--) bitStream.push((byte >> i) & 1);
  }

  let bitIdx = 0;
  let dir = -1;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const row = dir === -1 ? size - 1 - step : step;
      for (let offset = 0; offset < 2; offset++) {
        const c = col - offset;
        if (!isFunction[row][c]) {
          base[row][c] = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
        }
      }
    }
    dir = -dir;
  }

  // Testa as 8 máscaras e escolhe a de menor penalidade
  let bestModules = null;
  let bestPenalty = Infinity;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row) => new Uint8Array(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunction[r][c] && maskCondition(mask, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    drawFormatInfo(candidate, size, mask);
    const penalty = evaluatePenalty(candidate, size);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestModules = candidate;
    }
  }

  return {
    version: spec.version,
    size,
    modules: bestModules,
  };
}

/**
 * Converte a matriz QR num caminho SVG único (alta nitidez sem fendas anti-aliasing).
 */
export function buildQrSvgPath(modules, size, quietZone = 4) {
  const parts = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) {
        parts.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
      }
    }
  }
  return parts.join('');
}

/**
 * Extrai o código do passe KONDO (ex.: KND-RAS-2512) de um texto lido por QR/câmara ou partilha WhatsApp.
 */
export function extractKondoPassCode(rawValue) {
  const clean = String(rawValue || '').trim().toUpperCase();
  if (!clean) return '';
  const match = clean.match(/KND-[A-Z0-9]{2,8}-[0-9]{3,6}/);
  if (match) return match[0];
  return clean;
}
