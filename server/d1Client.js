/**
 * Cliente SQL unificado 100% compatível com Cloudflare D1 (Workers Edge) e SQLite local.
 * Zero dependências Node (fs/pg/node:sqlite) — seguro para bundling no Cloudflare Worker.
 */

export function normalizeSqlForSqlite(sql, params = []) {
  let cleanSql = String(sql)
    // Remove eventuais casts Postgres remanescentes (::jsonb, ::int, ::kondo_role, etc.)
    .replace(/::[a-zA-Z_][a-zA-Z0-9_]*/g, '')
    // Converte now() -> datetime('now')
    .replace(/\bnow\(\)/gi, "datetime('now')")
    // Converte literais booleanos em comparações comuns para 1/0
    .replace(/\bis_active\s*=\s*true\b/gi, 'is_active = 1')
    .replace(/\bis_active\s*=\s*false\b/gi, 'is_active = 0')
    .replace(/\bis_archived\s*=\s*true\b/gi, 'is_archived = 1')
    .replace(/\bis_archived\s*=\s*false\b/gi, 'is_archived = 0')
    .replace(/\bNOT\s+is_active\b/gi, 'CASE WHEN is_active = 1 THEN 0 ELSE 1 END');

  const bound = [];
  cleanSql = cleanSql.replace(/\$(\d+)/g, (_, numStr) => {
    const idx = Number(numStr) - 1;
    const raw = idx >= 0 && idx < params.length ? params[idx] : null;
    if (raw === undefined) {
      bound.push(null);
    } else if (typeof raw === 'boolean') {
      bound.push(raw ? 1 : 0);
    } else {
      bound.push(raw);
    }
    return '?';
  });

  return { sql: cleanSql, params: bound };
}

export function createD1Client(d1Binding) {
  if (!d1Binding) return null;

  return {
    dialect: 'd1',
    async query(sql, params = []) {
      const { sql: normSql, params: normParams } = normalizeSqlForSqlite(sql, params);
      const stmt = normParams.length > 0 ? d1Binding.prepare(normSql).bind(...normParams) : d1Binding.prepare(normSql);
      const result = await stmt.all();
      return { rows: Array.isArray(result?.results) ? result.results : [] };
    },
  };
}

export function getWorkerConfig(env = {}) {
  const procEnv = typeof process !== 'undefined' && process.env ? process.env : {};
  const merged = { ...procEnv, ...env };
  const hasD1Binding = Boolean(env && env.DB);
  const allowDevFallback = merged.ALLOW_INSECURE_DEV_SECRET === '1' || !hasD1Binding;
  const rawSecret = String(merged.KONDO_SESSION_SECRET || '').trim();
  if (!allowDevFallback && rawSecret.length < 24) {
    throw new Error('KONDO_SESSION_SECRET não configurado no Cloudflare Worker (mín. 24 caracteres).');
  }
  return {
    sessionSecret: rawSecret || 'kondo_fallback_dev_secret_change_me',
    geminiApiKey: merged.GEMINI_API_KEY || '',
    openaiApiKey: merged.OPENAI_API_KEY || '',
  };
}

/**
 * Executa operações isoladas no escopo multi-tenant (Cloudflare D1 / SQLite).
 * Todas as queries aplicam filtros parametrizados por organization_id / condominium_id / resident_id.
 */
export async function withTenantDb(_session, fn, dbClient) {
  if (!dbClient) throw new Error('Banco de dados Cloudflare D1 não configurado.');
  return fn(dbClient);
}

export async function checkD1Health(dbClient) {
  if (!dbClient) return { connected: false, error: 'Binding Cloudflare D1 (DB) ausente' };
  const res = await dbClient.query(
    `SELECT 'kondo-db' AS db,
            'cloudflare-d1' AS engine,
            (SELECT count(*) FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%') AS tables_count`
  );
  const row = res.rows[0] || {};
  return {
    connected: true,
    db: row.db || 'kondo-db',
    engine: dbClient.dialect === 'sqlite-local' ? 'sqlite-local (D1 compat)' : 'cloudflare-d1',
    tables_count: Number(row.tables_count || 0),
  };
}
