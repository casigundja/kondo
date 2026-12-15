import fs from 'node:fs';
import path from 'node:path';
import { closeDb, getDb } from '../server/db.js';
import { hashPasswordScrypt, verifyPasswordScrypt } from '../server/password.js';

export { hashPasswordScrypt, verifyPasswordScrypt };

const DEMO_PASSWORD = 'kondo123';

const SEED_STAFF_USERS = [
  {
    id: '55555555-5555-4555-8555-555555555500',
    org: '11111111-1111-4111-8111-111111111101',
    condo: null,
    res: null,
    role: 'SUPER_ADMIN',
    name: 'Casimiro Gundja (GundjaTech)',
    email: 'superadmin@kondo.co.ao',
    phone: '+244 923 410 001',
    title: 'Super Admin KONDO • Dono da Plataforma',
  },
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

function sqlEsc(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

async function main() {
  const checkOnly = process.argv.includes('--check');
  const exportD1Sql = process.argv.includes('--export-d1-users');
  const db = getDb();

  try {
    const existing = await db.query(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
    );
    console.log('Cloudflare D1 / SQLite local OK | Tabelas:', existing.rows.map((r) => r.name));

    if (checkOnly) return;

    const schemaSql = fs.readFileSync(path.resolve(process.cwd(), 'database/d1-schema.sql'), 'utf8');
    console.log('Aplicando database/d1-schema.sql...');
    db.exec(schemaSql);

    const seedSql = fs.readFileSync(path.resolve(process.cwd(), 'database/d1-seed.sql'), 'utf8');
    console.log('Aplicando database/d1-seed.sql...');
    db.exec(seedSql);

    const defaultHash = hashPasswordScrypt(DEMO_PASSWORD);
    const d1UserStatements = [
      '-- Utilizadores iniciais KONDO com hash scrypt (idempotente para Cloudflare D1)',
    ];

    for (const u of SEED_STAFF_USERS) {
      await db.query(
        `INSERT OR IGNORE INTO user_profiles (
           id, organization_id, condominium_id, resident_id, role, full_name, email, phone, job_title, password_hash, is_active
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 1)`,
        [u.id, u.org, u.condo, u.res, u.role, u.name, u.email, u.phone, u.title, defaultHash]
      );
      d1UserStatements.push(
        `INSERT OR IGNORE INTO user_profiles (id, organization_id, condominium_id, resident_id, role, full_name, email, phone, job_title, password_hash, is_active) VALUES (${sqlEsc(u.id)}, ${sqlEsc(u.org)}, ${sqlEsc(u.condo)}, NULL, ${sqlEsc(u.role)}, ${sqlEsc(u.name)}, ${sqlEsc(u.email)}, ${sqlEsc(u.phone)}, ${sqlEsc(u.title)}, ${sqlEsc(defaultHash)}, 1);`
      );
    }

    const resRows = await db.query('SELECT * FROM residents ORDER BY id');
    for (const r of resRows.rows) {
      const title = `${r.resident_type} • ${r.unit}`;
      await db.query(
        `INSERT OR IGNORE INTO user_profiles (
           organization_id, condominium_id, resident_id, role, full_name, email, phone, job_title, password_hash, is_active
         ) VALUES ($1, $2, $3, 'RESIDENT_OWNER', $4, $5, $6, $7, $8, 1)`,
        [r.organization_id, r.condominium_id, r.id, r.name, r.email, r.phone, title, defaultHash]
      );
      d1UserStatements.push(
        `INSERT OR IGNORE INTO user_profiles (organization_id, condominium_id, resident_id, role, full_name, email, phone, job_title, password_hash, is_active) VALUES (${sqlEsc(r.organization_id)}, ${sqlEsc(r.condominium_id)}, ${sqlEsc(r.id)}, 'RESIDENT_OWNER', ${sqlEsc(r.name)}, ${sqlEsc(r.email)}, ${sqlEsc(r.phone)}, ${sqlEsc(title)}, ${sqlEsc(defaultHash)}, 1);`
      );
    }

    if (exportD1Sql) {
      const outPath = path.resolve(process.cwd(), 'database/d1-users.sql');
      fs.writeFileSync(outPath, `${d1UserStatements.join('\n')}\n`, 'utf8');
      console.log('Exportado seed de utilizadores para Cloudflare D1:', outPath);
    }

    const summary = await db.query(`
      SELECT
        (SELECT count(*) FROM organizations) AS orgs,
        (SELECT count(*) FROM condominiums) AS condos,
        (SELECT count(*) FROM residents) AS residents,
        (SELECT count(*) FROM user_profiles) AS users,
        (SELECT count(*) FROM invoices) AS invoices,
        (SELECT count(*) FROM access_logs) AS access_logs,
        (SELECT count(*) FROM reservations) AS reservations,
        (SELECT count(*) FROM tickets) AS tickets,
        (SELECT count(*) FROM announcements) AS announcements,
        (SELECT count(*) FROM service_providers) AS providers
    `);
    console.log('Resumo do banco KONDO (D1/SQLite):', summary.rows[0]);
  } finally {
    await closeDb();
  }
}

if (
  process.argv[1] &&
  (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('migrate.js'))
) {
  main().catch((err) => {
    console.error('Erro na migração D1/SQLite:', err.code || '', err.message);
    process.exit(1);
  });
}
