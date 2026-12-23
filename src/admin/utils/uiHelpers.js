/**
 * Helpers puros de UI (sem dependência de React) para formatação KPI e paginação.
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

export function getPaginationRange(currentPage, totalPages) {
  if (totalPages <= 1) return [1];
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < totalPages - 1) pages.push('ellipsis-right');
  pages.push(totalPages);

  return pages;
}
