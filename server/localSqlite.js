import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { normalizeSqlForSqlite } from './d1Client.js';

const DEFAULT_LOCAL_DB_PATH = path.resolve(process.cwd(), 'database/kondo.sqlite');

let cachedDb = null;
let cachedPath = '';

export function getLocalSqliteClient(dbPath = DEFAULT_LOCAL_DB_PATH) {
  if (cachedDb && cachedPath === dbPath) return cachedDb;

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const rawDb = new DatabaseSync(dbPath);
  rawDb.exec('PRAGMA foreign_keys = ON;');
  rawDb.exec('PRAGMA journal_mode = WAL;');

  const client = {
    dialect: 'sqlite-local',
    raw: rawDb,
    exec(sqlScript) {
      rawDb.exec(sqlScript);
    },
    async query(sql, params = []) {
      const { sql: normSql, params: normParams } = normalizeSqlForSqlite(sql, params);
      const stmt = rawDb.prepare(normSql);
      const trimmed = normSql.trim().toUpperCase();
      const returnsRows =
        trimmed.startsWith('SELECT') ||
        trimmed.startsWith('PRAGMA') ||
        /\bRETURNING\b/i.test(normSql);

      if (returnsRows) {
        const rows = stmt.all(...normParams);
        return { rows: rows.map((r) => ({ ...r })) };
      }
      stmt.run(...normParams);
      return { rows: [] };
    },
  };

  cachedDb = client;
  cachedPath = dbPath;
  return client;
}

export function closeLocalSqlite() {
  if (cachedDb?.raw) {
    try {
      cachedDb.raw.close();
    } catch {
      // ignore close errors
    }
  }
  cachedDb = null;
  cachedPath = '';
}
