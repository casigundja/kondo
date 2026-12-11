import fs from 'node:fs';
import path from 'node:path';
import { checkD1Health, createD1Client, getWorkerConfig, withTenantDb } from './d1Client.js';
import { closeLocalSqlite, getLocalSqliteClient } from './localSqlite.js';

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
  const fileEnv = readEnvFile();
  return getWorkerConfig({ ...fileEnv, ...overrideEnv });
}

export function getDb(overrideDbPath = '') {
  return getLocalSqliteClient(overrideDbPath || undefined);
}

export async function closeDb() {
  closeLocalSqlite();
}

export { checkD1Health, createD1Client, withTenantDb };
