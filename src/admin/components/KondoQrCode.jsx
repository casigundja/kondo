import React, { useMemo } from 'react';
import { buildQrSvgPath, encodeQrMatrix } from '../utils/qrCode';

/**
 * Renderiza um QR Code real padrão ISO/IEC 18004 (Nível M) legível por qualquer câmara ou leitor óptico.
 */
export function KondoQrCode({
  value,
  size = 88,
  quietZone = 3,
  fgColor = '#142B4A',
  bgColor = '#FFFFFF',
  label,
}) {
  const { viewBoxSize, path } = useMemo(() => {
    const qr = encodeQrMatrix(value);
    return {
      viewBoxSize: qr.size + quietZone * 2,
      path: buildQrSvgPath(qr.modules, qr.size, quietZone),
    };
  }, [value, quietZone]);

  return (
    <svg
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      width={size}
      height={size}
      role="img"
      aria-label={label || `Código QR ${value || ''}`}
      shapeRendering="crispEdges"
      style={{ display: 'block', borderRadius: '4px', maxWidth: '100%', height: 'auto' }}
    >
      <rect x="0" y="0" width={viewBoxSize} height={viewBoxSize} fill={bgColor} />
      <path d={path} fill={fgColor} />
    </svg>
  );
}

/**
 * Gera e descarrega um cartão PNG em alta resolução com o QR Code real do passe KONDO Access.
 */
export function downloadQrPassPng(pass, condoName = 'KONDO Access') {
  if (!pass?.qrCode || typeof document === 'undefined') return false;
  const qr = encodeQrMatrix(pass.qrCode);
  const quietZone = 4;
  const totalModules = qr.size + quietZone * 2;
  const modulePx = Math.floor(320 / totalModules);
  const qrPx = totalModules * modulePx;

  const width = 460;
  const height = 560;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Fundo cartão Navy KONDO
  ctx.fillStyle = '#142B4A';
  ctx.fillRect(0, 0, width, height);

  // Faixa superior Mint
  ctx.fillStyle = '#42B8A5';
  ctx.fillRect(0, 0, width, 8);

  // Cabeçalho
  ctx.fillStyle = '#42B8A5';
  ctx.font = '700 14px Manrope, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KONDO ACCESS • PASSE QR OFICIAL', width / 2, 42);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 20px Manrope, system-ui, sans-serif';
  ctx.fillText(String(condoName || 'KONDO').slice(0, 34), width / 2, 70);

  // Caixa branca do QR
  const boxPad = 14;
  const boxSize = qrPx + boxPad * 2;
  const boxX = Math.floor((width - boxSize) / 2);
  const boxY = 92;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(boxX, boxY, boxSize, boxSize);

  // Módulos QR reais
  ctx.fillStyle = '#142B4A';
  const qrStartX = boxX + boxPad;
  const qrStartY = boxY + boxPad;
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r][c]) {
        ctx.fillRect(
          qrStartX + (c + quietZone) * modulePx,
          qrStartY + (r + quietZone) * modulePx,
          modulePx,
          modulePx
        );
      }
    }
  }

  // Rodapé com código e dados do visitante
  const textY = boxY + boxSize + 34;
  ctx.fillStyle = '#42B8A5';
  ctx.font = '800 22px Manrope, system-ui, sans-serif';
  ctx.fillText(pass.qrCode, width / 2, textY);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 18px Manrope, system-ui, sans-serif';
  ctx.fillText(String(pass.visitorName || '').slice(0, 36), width / 2, textY + 30);

  ctx.fillStyle = '#CBE7E8';
  ctx.font = '600 13px Manrope, system-ui, sans-serif';
  ctx.fillText(`${pass.unit || ''} • ${pass.type || 'Visitante'}`.slice(0, 46), width / 2, textY + 54);
  ctx.fillText(`BI: ${pass.documentBi || '—'} • Por: ${pass.authorizedBy || '—'}`.slice(0, 50), width / 2, textY + 76);

  const link = document.createElement('a');
  link.download = `passe-${pass.qrCode.toLowerCase()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}
