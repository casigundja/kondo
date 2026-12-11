import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;

function readEnvFile(cwd = process.cwd()) {
  const result = {};
  try {
    const raw = fs.readFileSync(path.join(cwd, '.env'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      result[key] = val;
    }
  } catch {
    // .env optional when env vars are injected by host
  }
  return result;
}

export function getServerConfig(overrideEnv = {}) {
  const fileEnv = overrideEnv?.DATABASE_URL ? {} : readEnvFile();
  const procEnv = typeof process !== 'undefined' && process.env ? process.env : {};
  const merged = { ...fileEnv, ...procEnv, ...overrideEnv };
  return {
    databaseUrl: merged.DATABASE_URL || '',
    sessionSecret: merged.KONDO_SESSION_SECRET || 'kondo_fallback_dev_secret_change_me',
    geminiApiKey: merged.GEMINI_API_KEY || '',
    openaiApiKey: merged.OPENAI_API_KEY || '',
  };
}

let sharedPool = null;
let sharedUrl = '';

export function getPool(overrideUrl = '') {
  const url = overrideUrl || getServerConfig().databaseUrl;
  if (!url) return null;
  if (sharedPool && sharedUrl === url) return sharedPool;

  const isLocal = /localhost|127\.0\.0\.1/i.test(url);
  sharedPool = new Pool({
    connectionString: url,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
  sharedUrl = url;
  return sharedPool;
}

export async function closePool() {
  if (sharedPool) {
    const p = sharedPool;
    sharedPool = null;
    sharedUrl = '';
    await p.end();
  }
}

/**
 * Executa uma transação PostgreSQL aplicando as variáveis de sessão RLS
 * de forma 100% parametrizada via set_config(..., true) [escopo transacional LOCAL].
 */
export async function withRlsTransaction(session, fn, pool = getPool()) {
  if (!pool) throw new Error('DATABASE_URL não configurada no servidor.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `SELECT
         set_config('app.role', $1, true),
         set_config('app.org_id', $2, true),
         set_config('app.condo_id', $3, true),
         set_config('app.resident_id', $4, true)`,
      [
        String(session?.role || ''),
        String(session?.organization_id || ''),
        String(session?.condominium_id || ''),
        String(session?.resident_id || ''),
      ]
    );
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function checkDatabaseHealth(pool = getPool()) {
  if (!pool) return { connected: false, error: 'DATABASE_URL ausente' };
  const res = await pool.query(
    `SELECT current_database() AS db,
            current_user AS usr,
            (SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public') AS tables_count`
  );
  return { connected: true, ...res.rows[0] };
}
