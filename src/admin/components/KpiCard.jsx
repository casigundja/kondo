import React from 'react';
import { useAnimatedKpiValue } from '../hooks/useAnimatedValue';

const ICON_TONE_CLASS = {
  teal: 'ka-kpi-icon-teal',
  navy: 'ka-kpi-icon-navy',
  mint: 'ka-kpi-icon-mint',
  danger: 'ka-kpi-icon-danger',
  warn: 'ka-kpi-icon-warn',
  ok: 'ka-kpi-icon-ok',
};

/**
 * Padrão Oficial de Card KPI Compacto KONDO (~76px).
 * Estrutura fixa com contador animado ao vivo e micro-interação de brilho no cursor:
 *  1) Topo: título (11.5px) + ícone quadrado arredondado (22x22px)
 *  2) Valor principal tabular animado (19px bold)
 *  3) Rodapé compacto: badge opcional + texto meta + ação inline opcional
 */
export function KpiCard({
  label,
  value,
  icon,
  tone = 'teal',
  valueColor,
  badge,
  badgeTone = 'ok',
  meta,
  actionLabel,
  onAction,
}) {
  const iconClass = ICON_TONE_CLASS[tone] || ICON_TONE_CLASS.teal;
  const animatedValue = useAnimatedKpiValue(value);

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
  };

  return (
    <div className="ka-kpi" onPointerMove={handlePointerMove}>
      <div className="ka-kpi-top">
        <span className="ka-kpi-label">{label}</span>
        {icon && <span className={`ka-kpi-icon ${iconClass}`}>{icon}</span>}
      </div>
      <div className="ka-kpi-val ka-tabular" style={valueColor ? { color: valueColor } : undefined}>
        {animatedValue}
      </div>
      {(badge || meta || actionLabel) && (
        <div className="ka-kpi-meta">
          {badge && <span className={`ka-badge ka-badge-${badgeTone}`}>{badge}</span>}
          {meta && <span className="ka-kpi-meta-text">{meta}</span>}
          {actionLabel && onAction && (
            <button type="button" className="ka-kpi-action" onClick={onAction}>
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
