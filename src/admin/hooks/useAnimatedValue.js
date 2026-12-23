import { useEffect, useRef, useState } from 'react';
import { parseAnimatableKpi } from '../utils/uiHelpers.js';

export { parseAnimatableKpi };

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
