import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildQrSvgPath, encodeQrMatrix, extractKondoPassCode } from '../src/admin/utils/qrCode.js';
import { formatAngolaDateTime, formatAngolaTime, normalizeUtcIso } from '../src/admin/utils/angolaTime.js';

describe('KONDO Access — QR Code ISO/IEC 18004 & Fuso Horário de Angola (WAT)', () => {
  it('gera matriz QR válida versão 1 (21x21) para código KONDO padrão', () => {
    const qr = encodeQrMatrix('KND-RAS-2512');
    assert.equal(qr.version, 1);
    assert.equal(qr.size, 21);
    assert.equal(qr.modules.length, 21);

    // Verifica os 3 finder patterns (cantos 7x7: borda externa escura, centro 3x3 escuro)
    const verifyFinder = (top, left) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const expected =
            r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4) ? 1 : 0;
          assert.equal(qr.modules[top + r][left + c], expected, `Finder mismatch em (${top + r}, ${left + c})`);
        }
      }
    };
    verifyFinder(0, 0);
    verifyFinder(0, 14);
    verifyFinder(14, 0);

    // Dark module obrigatório em (size - 8, 8)
    assert.equal(qr.modules[13][8], 1);

    // Timing patterns alternados na linha 6 e coluna 6
    for (let i = 8; i < 13; i++) {
      assert.equal(qr.modules[6][i], i % 2 === 0 ? 1 : 0);
      assert.equal(qr.modules[i][6], i % 2 === 0 ? 1 : 0);
    }

    const path = buildQrSvgPath(qr.modules, qr.size, 3);
    assert.ok(path.length > 200);
    assert.ok(path.startsWith('M'));
  });

  it('escala automaticamente para versão superior em textos maiores', () => {
    const qr = encodeQrMatrix('KONDO-ACCESS-CONDOMINIO-ATLANTICO-SUL-2026');
    assert.ok(qr.version >= 3);
    assert.equal(qr.size, 17 + qr.version * 4);
    assert.equal(qr.modules[qr.size - 8][8], 1);
  });

  it('extrai código KND-XXX-XXXX mesmo dentro de mensagem WhatsApp', () => {
    assert.equal(
      extractKondoPassCode('KONDO Access • Passe QR knd-ras-2512 para José Jacinto'),
      'KND-RAS-2512'
    );
    assert.equal(extractKondoPassCode('  knd-rmp-3302  '), 'KND-RMP-3302');
  });

  it('normaliza timestamps UTC do SQLite/D1 e converte corretamente para Angola (UTC+1)', () => {
    const iso = normalizeUtcIso('2026-12-21 01:15:30');
    assert.equal(iso, '2026-12-21T01:15:30.000Z');
    assert.equal(formatAngolaTime('2026-12-21 01:15:30'), '02:15');
    assert.equal(formatAngolaDateTime('2026-12-21 23:30:00'), '22/12 • 00:30');
    assert.equal(normalizeUtcIso(null), null);
  });
});
