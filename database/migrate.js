import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { closePool, getPool } from '../server/db.js';

const DEMO_PASSWORD = 'kondo123';

export function hashPasswordScrypt(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordScrypt(plainPassword, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  const candidate = crypto.scryptSync(String(plainPassword), salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

const checkOnly = process.argv.includes('--check');

async function main() {
  const pool = getPool();
  if (!pool) {
    console.error('DATABASE_URL não definida em .env ou variáveis de ambiente.');
    process.exit(1);
  }

  try {
    const info = await pool.query(
      'SELECT current_database() AS db, current_user AS usr, version() AS ver'
    );
    console.log('PostgreSQL OK:', info.rows[0].db, '| user:', info.rows[0].usr);

    const existing = await pool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
    );
    console.log('Tabelas atuais em public:', existing.rows.map((r) => r.table_name));

    if (checkOnly) return;

    const schemaSql = fs.readFileSync(path.resolve(process.cwd(), 'database/schema.sql'), 'utf8');
    console.log('Aplicando database/schema.sql...');
    await pool.query(schemaSql);
    console.log('Schema + RLS aplicados com sucesso.');

    const seedSql = fs.readFileSync(path.resolve(process.cwd(), 'database/seed.sql'), 'utf8');
    console.log('Aplicando database/seed.sql...');
    await pool.query(seedSql);
    console.log('Seed base aplicado com sucesso.');

    // Garantir utilizadores iniciais com senha scrypt (idempotente por email)
    const defaultHash = hashPasswordScrypt(DEMO_PASSWORD);
    const seedUsers = [
      {
        id: '55555555-5555-4555-8555-555555555501',
        org: '11111111-1111-4111-8111-111111111101',
        condo: '22222222-2222-4222-8222-222222222201',
        res: null,
        role: 'TENANT_ADMIN',
        name: 'Casimiro Gundja',
        email: 'admin@kondo.co.ao',
        phone: '+244 923 410 200',
        title: 'Diretor de Operações • Administradora',
      },
      {
        id: '55555555-5555-4555-8555-555555555502',
        org: '11111111-1111-4111-8111-111111111102',
        condo: '22222222-2222-4222-8222-222222222204',
        res: null,
        role: 'TENANT_ADMIN',
        name: 'Dra. Carla Mateus',
        email: 'kilamba@kondo.co.ao',
        phone: '+244 924 880 510',
        title: 'Gestora Geral • Kilamba Assessoria',
      },
      {
        id: '55555555-5555-4555-8555-555555555503',
        org: '11111111-1111-4111-8111-111111111101',
        condo: '22222222-2222-4222-8222-222222222201',
        res: null,
        role: 'CONDO_MANAGER',
        name: 'Eng.º Mateus Cassule',
        email: 'sindico@atlanticosul.co.ao',
        phone: '+244 923 512 901',
        title: 'Síndico Eleito',
      },
      {
        id: '55555555-5555-4555-8555-555555555504',
        org: '11111111-1111-4111-8111-111111111101',
        condo: '22222222-2222-4222-8222-222222222202',
        res: null,
        role: 'CONDO_MANAGER',
        name: 'Dra. Helena Ndala',
        email: 'sindico@miramar.co.ao',
        phone: '+244 922 301 774',
        title: 'Síndica • Miramar Prime',
      },
      {
        id: '55555555-5555-4555-8555-555555555505',
        org: '11111111-1111-4111-8111-111111111101',
        condo: '22222222-2222-4222-8222-222222222201',
        res: null,
        role: 'STAFF_CONCIERGE',
        name: 'Júlio Capemba',
        email: 'portaria@atlanticosul.co.ao',
        phone: '+244 923 512 990',
        title: 'Operador de Guarita • Turno Diurno',
      },
    ];

    for (const u of seedUsers) {
      await pool.query(
        `INSERT INTO user_profiles (
           id, organization_id, condominium_id, resident_id, role, full_name, email, phone, job_title, password_hash
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (email) DO NOTHING`,
        [u.id, u.org, u.condo, u.res, u.role, u.name, u.email, u.phone, u.title, defaultHash]
      );
    }

    // Criar perfil de login para todos os moradores sem user_profile ainda
    const resRows = await pool.query('SELECT * FROM residents');
    for (const r of resRows.rows) {
      await pool.query(
        `INSERT INTO user_profiles (
           id, organization_id, condominium_id, resident_id, role, full_name, email, phone, job_title, password_hash
         ) VALUES (gen_random_uuid(), $1, $2, $3, 'RESIDENT_OWNER', $4, $5, $6, $7, $8)
         ON CONFLICT (email) DO NOTHING`,
        [
          r.organization_id,
          r.condominium_id,
          r.id,
          r.name,
          r.email.toLowerCase(),
          r.phone,
          `${r.resident_type} • ${r.unit}`,
          defaultHash,
        ]
      );
    }

    const summary = await pool.query(`
      SELECT
        (SELECT count(*)::int FROM organizations) AS orgs,
        (SELECT count(*)::int FROM condominiums) AS condos,
        (SELECT count(*)::int FROM residents) AS residents,
        (SELECT count(*)::int FROM user_profiles) AS users,
        (SELECT count(*)::int FROM invoices) AS invoices,
        (SELECT count(*)::int FROM access_logs) AS access_logs,
        (SELECT count(*)::int FROM reservations) AS reservations,
        (SELECT count(*)::int FROM tickets) AS tickets,
        (SELECT count(*)::int FROM announcements) AS announcements,
        (SELECT count(*)::int FROM service_providers) AS providers
    `);
    console.log('Resumo do banco KONDO:', summary.rows[0]);
  } finally {
    await closePool();
  }
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('migrate.js')) {
  main().catch((err) => {
    console.error('Erro na migração PostgreSQL:', err.code || '', err.message);
    process.exit(1);
  });
}
