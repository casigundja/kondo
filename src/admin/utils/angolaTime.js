/**
 * Utilitários de data/hora para Angola (WAT — Africa/Luanda, UTC+1 sem horário de verão).
 * Normaliza timestamps UTC do SQLite/Cloudflare D1 ("YYYY-MM-DD HH:MM:SS") antes da conversão.
 */

export function normalizeUtcIso(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  const raw = String(value).trim();
  if (!raw) return null;

  // SQLite/D1 datetime('now') devolve "YYYY-MM-DD HH:MM:SS" em UTC sem sufixo "Z"
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(raw)) {
    const parsed = new Date(`${raw.replace(' ', 'T')}Z`);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function getAngolaParts(input) {
  const iso = normalizeUtcIso(input);
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  // Angola (Africa/Luanda) é permanentemente UTC+1 (sem horário de verão)
  const wat = new Date(date.getTime() + 60 * 60 * 1000);
  return {
    day: String(wat.getUTCDate()).padStart(2, '0'),
    month: String(wat.getUTCMonth() + 1).padStart(2, '0'),
    year: String(wat.getUTCFullYear()),
    hours: String(wat.getUTCHours()).padStart(2, '0'),
    minutes: String(wat.getUTCMinutes()).padStart(2, '0'),
  };
}

export function formatAngolaTime(input = new Date()) {
  const p = getAngolaParts(input);
  if (!p) return '';
  return `${p.hours}:${p.minutes}`;
}

export function formatAngolaDateTime(input) {
  const p = getAngolaParts(input);
  if (!p) return '';
  return `${p.day}/${p.month} • ${p.hours}:${p.minutes}`;
}
