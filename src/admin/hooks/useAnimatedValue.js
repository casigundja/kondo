import { useEffect, useRef, useState } from 'react';

/**
 * Parses numeric KPI strings while preserving their exact formatting
 * (e.g. "805 000 Kz", "94%", "1 no local", "3 reserva(s)", or plain numbers like 12).
 * Returns null for non-numeric strings or leading-zero codes like "00428" or "Online".
 */
export function parseAnimatableKpi(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { target: value, prefix: '', suffix: '', useSpaces: value >= 1000 };
  }
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();
  // Skip Multicaixa entity codes with leading zeros (e.g. "00428") or pure text ("Online")
  if (/^0\d+/.test(trimmed)) return null;

  const match = trimmed.match(/^([^\d-]*)(\d(?:[\d\s.\u00A0]*\d)?)(.*)$/);
  if (!match) return null;

  const [, prefix, rawNum, suffix] = match;
  const normalized = rawNum.replace(/[\s\u00A0.]/g, '');
  const target = Number(normalized);
  if (!Number.isFinite(target)) return null;

  const useSpaces = /[\s\u00A0]/.test(rawNum) || target >= 1000;
  return { target, prefix, suffix, useSpaces };
}

function formatGroupedInt(n, useSpaces) {
  const rounded = Math.round(n);
  if (!useSpaces) return String(rounded);
  return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/**
 * Smoothly animates KPI numbers with easeOutCubic when the panel mounts
 * or when live Cloudflare D1 figures change (e.g. after paying an invoice or switching condo).
 */
export function useAnimatedKpiValue(value, durationMs = 520) {
  const parsed = parseAnimatableKpi(value);
  const target = parsed ? parsed.target : null;
  const prefix = parsed ? parsed.prefix : '';
  const suffix = parsed ? parsed.suffix : '';
  const useSpaces = parsed ? parsed.useSpaces : false;

  const prevTargetRef = useRef(0);
  const [frame, setFrame] = useState(null);

  useEffect(() => {
    if (target === null) return undefined;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (reducedMotion) {
      prevTargetRef.current = target;
      return undefined;
    }

    const from = prevTargetRef.current;
    if (from === target) return undefined;

    let rafId = null;
    const startTs = performance.now();

    const tick = (now) => {
      const elapsed = now - startTs;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (target - from) * eased;

      if (progress < 1) {
        setFrame({
          forValue: value,
          text: `${prefix}${formatGroupedInt(current, useSpaces)}${suffix}`,
        });
        rafId = window.requestAnimationFrame(tick);
      } else {
        prevTargetRef.current = target;
        setFrame(null);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      prevTargetRef.current = target;
    };
  }, [value, target, prefix, suffix, useSpaces, durationMs]);

  if (target === null || !frame || frame.forValue !== value) {
    return value;
  }
  return frame.text;
}
