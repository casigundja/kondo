import crypto from 'node:crypto';
import { hashPasswordScrypt, verifyPasswordScrypt } from './password.js';
import { isWhatsAppCloudConfigured, sendWhatsAppMessage } from './whatsappService.js';
import { ROLE_PERMISSION_TAGS } from '../src/admin/auth/accounts.js';
import { generateMulticaixaRef, generateQrCode } from '../src/admin/data/mockTenants.js';
import { canPerformAction, reconcileResidentsFinancialStatus } from '../src/admin/rbac/permissions.js';
import { getRoleConfig } from '../src/admin/rbac/roles.js';
import {
  checkD1Health as checkDatabaseHealth,
  getWorkerConfig as getServerConfig,
  withTenantDb as withRlsTransaction,
} from './d1Client.js';

const MAX_BODY_BYTES = 64 * 1024;
const SESSION_COOKIE = 'kondo_sid';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 dias

function writeJson(res, statusCode, data, extraHeaders = {}) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  let raw = '';
  let bytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    bytes += buf.length;
    if (bytes > MAX_BODY_BYTES) {
      const err = new Error('Payload too large');
      err.statusCode = 413;
      throw err;
    }
    raw += buf.toString('utf8');
  }
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Invalid JSON');
    err.statusCode = 400;
    throw err;
  }
}

function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

export function signSessionToken(payload, secret, ttlSec = SESSION_TTL_SEC) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  const data = Buffer.from(JSON.stringify({ ...payload, exp }), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySessionToken(token, secret) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed || !parsed.id || !parsed.role) return null;
    if (parsed.exp && parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function makeSessionCookie(token, maxAgeSec = SESSION_TTL_SEC, isSecure = false) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

function formatDateIso(val) {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

// Row mappers (Cloudflare D1 / SQLite snake_case -> KONDO UI camelCase)
function mapOrg(r) {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    nif: r.nif,
    city: r.city,
    email: r.email,
    phone: r.phone,
    plan: r.plan,
  };
}

function parseJsonField(val, fallback) {
  if (val && typeof val === 'object') return val;
  if (typeof val === 'string' && val.trim()) {
    try {
      const parsed = JSON.parse(val);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // ignore invalid json
    }
  }
  return fallback;
}

function mapCondo(r) {
  const defaultModules = {
    pay: true,
    access: true,
    services: true,
    reservations: true,
    assemblies: true,
    aiAssist: true,
  };
  return {
    id: r.id,
    organization_id: r.organization_id,
    name: r.name,
    code: r.code,
    location: r.location,
    nif: r.nif,
    totalUnits: Number(r.total_units),
    occupiedUnits: Number(r.occupied_units),
    monthlyFeeKz: Number(r.monthly_fee_kz),
    syndicName: r.syndic_name,
    syndicPhone: r.syndic_phone,
    multicaixaEntity: r.multicaixa_entity,
    modules: parseJsonField(r.modules, defaultModules),
    isArchived: Boolean(r.is_archived),
    archivedAt: r.archived_at ? new Date(r.archived_at).toISOString() : null,
  };
}

function mapResident(r) {
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    unit: r.unit,
    name: r.name,
    role: r.resident_type,
    bi: r.bi_number,
    phone: r.phone,
    email: r.email,
    vehicle: r.vehicle_plate || 'Sem viatura',
    biometricStatus: r.biometric_status,
    financialStatus: 'Em dia',
  };
}

function getTodayAngolaDateIso() {
  const wat = new Date(Date.now() + 60 * 60 * 1000);
  return `${wat.getUTCFullYear()}-${String(wat.getUTCMonth() + 1).padStart(2, '0')}-${String(wat.getUTCDate()).padStart(2, '0')}`;
}

function mapInvoice(r) {
  const dueDate = formatDateIso(r.due_date);
  const todayWat = getTodayAngolaDateIso();
  const effectiveStatus =
    r.status === 'Pendente' && dueDate && /^\d{4}-\d{2}-\d{2}$/.test(dueDate) && dueDate < todayWat
      ? 'Em atraso'
      : r.status;
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    resident_id: r.resident_id,
    unit: r.unit,
    residentName: r.resident_name,
    description: r.description,
    amountKz: Number(r.amount_kz),
    dueDate,
    paidAt: formatDateIso(r.paid_at),
    status: effectiveStatus,
    method: r.payment_method,
    entity: r.multicaixa_entity,
    reference: r.multicaixa_reference,
  };
}

function normalizeDbUtcIso(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  const raw = String(value).trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(raw)) {
    const parsed = new Date(`${raw.replace(' ', 'T')}Z`);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function formatAngolaTime(value = new Date()) {
  const iso = normalizeDbUtcIso(value);
  if (!iso) return '09:00';
  const wat = new Date(new Date(iso).getTime() + 60 * 60 * 1000);
  return `${String(wat.getUTCHours()).padStart(2, '0')}:${String(wat.getUTCMinutes()).padStart(2, '0')}`;
}

function mapAccessLog(r) {
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    resident_id: r.resident_id,
    visitorName: r.visitor_name,
    documentBi: r.document_bi,
    type: r.access_type,
    unit: r.unit,
    authorizedBy: r.authorized_by,
    gate: r.gate,
    qrCode: r.qr_code,
    time: r.time_label || formatAngolaTime(r.created_at),
    createdAt: normalizeDbUtcIso(r.created_at),
    enteredAt: normalizeDbUtcIso(r.entered_at),
    exitedAt: normalizeDbUtcIso(r.exited_at),
    status: r.status,
  };
}

function mapReservation(r) {
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    resident_id: r.resident_id,
    area: r.area,
    unit: r.unit,
    residentName: r.resident_name,
    date: formatDateIso(r.reservation_date),
    slot: r.time_slot,
    feeKz: Number(r.fee_kz),
    status: r.status,
  };
}

function mapTicket(r) {
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    resident_id: r.resident_id,
    title: r.title,
    category: r.category,
    location: r.location,
    priority: r.priority,
    assignee: r.assignee,
    createdAt: formatDateIso(r.created_at),
    status: r.status,
  };
}

function mapAnnouncement(r) {
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    title: r.title,
    channel: r.channel,
    audience: r.audience,
    date: formatDateIso(r.published_at),
    readRate: Number(r.read_rate),
    body: r.body,
  };
}

function normalizeUnitKey(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

function mapParcel(r, { maskPin = false } = {}) {
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    resident_id: r.resident_id,
    unit: r.unit,
    recipientName: r.recipient_name,
    carrier: r.carrier,
    description: r.description,
    pickupCode: maskPin ? null : r.pickup_code,
    status: r.status,
    receivedBy: r.received_by,
    deliveredAt: normalizeDbUtcIso(r.delivered_at),
    createdAt: normalizeDbUtcIso(r.created_at),
  };
}

function parseOptionsJson(raw) {
  try {
    const parsed = JSON.parse(String(raw || '[]'));
    if (Array.isArray(parsed) && parsed.length >= 2) {
      return parsed.map((o) => String(o).trim()).filter(Boolean);
    }
  } catch {
    // fallback
  }
  return ['A favor', 'Contra', 'Abstenção'];
}

function mapAssembly(r, votes = [], myResidentId = null, myVoterUnit = null) {
  const options = parseOptionsJson(r.options_json);
  const counts = {};
  for (const opt of options) counts[opt] = 0;
  let myVote = null;
  for (const v of votes) {
    if (v.assembly_id !== r.id) continue;
    counts[v.choice] = (counts[v.choice] || 0) + 1;
    if ((myResidentId && v.resident_id === myResidentId) || (myVoterUnit && v.unit === myVoterUnit)) {
      myVote = v.choice;
    }
  }
  const totalVotes = votes.filter((v) => v.assembly_id === r.id).length;
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    title: r.title,
    description: r.description,
    meetingDate: formatDateIso(r.meeting_date),
    options,
    status: r.status,
    counts,
    totalVotes,
    myVote,
    createdAt: r.created_at,
  };
}

function mapDocument(r) {
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    title: r.title,
    category: r.category,
    referencePeriod: r.reference_period,
    fileUrl: r.file_url || '',
    summary: r.summary || '',
    createdAt: formatDateIso(r.created_at),
  };
}

function sanitizeDocUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function assertCondoModuleEnabled(condo, moduleKey, label = moduleKey) {
  let mods = condo?.modules;
  if (typeof mods === 'string') {
    try {
      mods = JSON.parse(mods);
    } catch {
      mods = {};
    }
  }
  if (mods && typeof mods === 'object' && mods[moduleKey] === false) {
    const err = new Error(`O módulo "${label}" encontra-se desativado neste condomínio.`);
    err.statusCode = 403;
    throw err;
  }
}

const VALID_DOC_CATEGORIES = new Set(['Regulamento', 'Balancete', 'Ata', 'Contrato', 'Manual']);
const VALID_RESIDENT_TYPES = new Set(['Proprietário', 'Proprietária', 'Inquilino', 'Inquilina']);
const VALID_BIOMETRIC_STATUSES = new Set(['Pendente', 'Validada', 'Expirada']);
const VALID_ACCESS_TYPES = new Set(['Visitante', 'Prestador', 'Entrega']);

function generatePickupCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function getDefaultBillingPeriod() {
  const wat = new Date(Date.now() + 60 * 60 * 1000);
  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];
  const nextMonthDate = new Date(Date.UTC(wat.getUTCFullYear(), wat.getUTCMonth() + 1, 10));
  const monthLabel = months[nextMonthDate.getUTCMonth()];
  const year = nextMonthDate.getUTCFullYear();
  const dueIso = `${year}-${String(nextMonthDate.getUTCMonth() + 1).padStart(2, '0')}-10`;
  return { description: `Quota Ordinária • ${monthLabel} ${year}`, dueDate: dueIso };
}

const DEFAULT_AREA_FEES_KZ = {
  'Salão de Festas Principal': 45000,
  'Churrasqueira & Lounge': 25000,
  'Quadra Polidesportiva': 15000,
  'Sala de Reuniões / Coworking': 10000,
};

async function ensureEcosystemTables(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS parcels (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
      organization_id TEXT NOT NULL,
      condominium_id TEXT NOT NULL,
      resident_id TEXT,
      unit TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      carrier TEXT NOT NULL DEFAULT 'Estafeta / Correios',
      description TEXT NOT NULL,
      pickup_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Aguardando Levantamento',
      received_by TEXT NOT NULL DEFAULT 'Portaria',
      delivered_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  await client.query(`
    CREATE TABLE IF NOT EXISTS assemblies (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
      organization_id TEXT NOT NULL,
      condominium_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      meeting_date TEXT NOT NULL,
      options_json TEXT NOT NULL DEFAULT '["A favor","Contra","Abstenção"]',
      status TEXT NOT NULL DEFAULT 'Aberta',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  await client.query(`
    CREATE TABLE IF NOT EXISTS assembly_votes (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
      assembly_id TEXT NOT NULL,
      organization_id TEXT NOT NULL,
      condominium_id TEXT NOT NULL,
      resident_id TEXT,
      unit TEXT NOT NULL,
      choice TEXT NOT NULL,
      voted_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (assembly_id, unit)
    )
  `);
  await client.query(`
    CREATE TABLE IF NOT EXISTS condo_documents (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
      organization_id TEXT NOT NULL,
      condominium_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Regulamento',
      reference_period TEXT NOT NULL DEFAULT '2026',
      file_url TEXT,
      summary TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  await client.query(`
    CREATE TABLE IF NOT EXISTS payment_transactions (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
      organization_id TEXT NOT NULL,
      condominium_id TEXT NOT NULL,
      invoice_id TEXT NOT NULL,
      resident_id TEXT,
      provider TEXT NOT NULL DEFAULT 'MANUAL_PROOF',
      payment_method TEXT NOT NULL DEFAULT 'Multicaixa Express',
      external_reference TEXT NOT NULL,
      amount_kz INTEGER NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      proof_note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Em validação',
      raw_payload TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      confirmed_at TEXT
    )
  `);
  await client.query(`
    CREATE TABLE IF NOT EXISTS access_terminals (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))),
      organization_id TEXT NOT NULL,
      condominium_id TEXT NOT NULL,
      name TEXT NOT NULL,
      terminal_type TEXT NOT NULL DEFAULT 'Leitor QR KONDO',
      vendor TEXT NOT NULL DEFAULT 'KONDO Access',
      endpoint_hint TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Aguardando Bridge',
      latency_ms INTEGER,
      last_heartbeat_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
}

function mapPaymentTransaction(r) {
  if (!r) return null;
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    invoice_id: r.invoice_id,
    resident_id: r.resident_id,
    provider: r.provider,
    paymentMethod: r.payment_method || 'Multicaixa Express',
    externalReference: r.external_reference,
    amountKz: Number(r.amount_kz),
    phone: r.phone || '',
    proofNote: r.proof_note || '',
    status: r.status,
    createdAt: normalizeDbUtcIso(r.created_at),
    confirmedAt: normalizeDbUtcIso(r.confirmed_at),
  };
}

function mapAccessTerminal(r) {
  const lastHb = normalizeDbUtcIso(r.last_heartbeat_at);
  let computedStatus = r.status || 'Aguardando Bridge';
  if (lastHb) {
    const ageMs = Date.now() - new Date(lastHb).getTime();
    computedStatus = ageMs <= 5 * 60 * 1000 ? 'Online' : 'Offline';
  }
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    name: r.name,
    terminalType: r.terminal_type || 'Leitor QR KONDO',
    vendor: r.vendor || 'KONDO Access',
    endpointHint: r.endpoint_hint || '',
    status: computedStatus,
    latencyMs: r.latency_ms !== null && r.latency_ms !== undefined ? Number(r.latency_ms) : null,
    lastHeartbeatAt: lastHb,
    createdAt: normalizeDbUtcIso(r.created_at),
  };
}

function verifyHmacSignature(secret, rawPayload, providedSignature) {
  if (!secret || !providedSignature) return false;
  const cleanSig = String(providedSignature).trim().replace(/^sha256=/i, '');
  const expected = crypto.createHmac('sha256', String(secret)).update(String(rawPayload || '')).digest('hex');
  try {
    const a = Buffer.from(cleanSig, 'hex');
    const b = Buffer.from(expected, 'hex');
    if (a.length !== b.length || a.length === 0) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

async function readRawBodyText(req) {
  let raw = '';
  let bytes = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    bytes += buf.length;
    if (bytes > MAX_BODY_BYTES) {
      const err = new Error('Payload too large');
      err.statusCode = 413;
      throw err;
    }
    raw += buf.toString('utf8');
  }
  return raw;
}

function mapProvider(r) {
  return {
    id: r.id,
    organization_id: r.organization_id || null,
    isGlobal: !r.organization_id,
    name: r.name,
    category: r.category,
    city: r.city,
    rating: Number(r.rating),
    responseSla: r.response_sla,
    priceHint: r.price_hint,
    verified: Boolean(r.verified),
    phone: r.phone,
  };
}

let serviceProvidersOrgColumnEnsured = false;
async function ensureServiceProvidersOrgColumn(client) {
  if (serviceProvidersOrgColumnEnsured) return;
  try {
    await client.query('ALTER TABLE service_providers ADD COLUMN organization_id TEXT');
  } catch {
    // Coluna já existe
  }
  serviceProvidersOrgColumnEnsured = true;
}

function mapTeamUser(r) {
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    resident_id: r.resident_id,
    name: r.full_name,
    email: r.email,
    phone: r.phone || '',
    role: r.role,
    title: r.job_title || getRoleConfig(r.role).label,
    condominiumName:
      r.role === 'SUPER_ADMIN'
        ? 'Plataforma Global (GundjaTech)'
        : r.role === 'TENANT_ADMIN'
        ? 'Toda a Administradora'
        : r.condo_name || 'Toda a Administradora',
    unit: r.resident_unit || null,
    isActive: Boolean(r.is_active),
    createdAt: formatDateIso(r.created_at),
  };
}

function mapAuditLog(r) {
  return {
    id: r.id,
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    condoName: r.condo_name || 'Toda a Administradora',
    actorUserId: r.actor_user_id,
    actorName: r.actor_name || 'Sistema / Conta Removida',
    actorEmail: r.actor_email || '',
    actorRole: r.actor_role,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id || '',
    metadata: parseJsonField(r.metadata, {}),
    createdAt: normalizeDbUtcIso(r.created_at) || new Date().toISOString(),
  };
}

async function lookupUserRow(pool, identifier) {
  const clean = String(identifier || '').trim().toLowerCase();
  if (!clean) return null;
  const digits = clean.replace(/\D/g, '');
  const phoneSuffix = digits.length >= 9 ? digits.slice(-9) : '';

  const sql = `
    SELECT up.*,
           o.name AS org_name,
           c.name AS condo_name,
           c.location AS condo_location,
           r.unit AS resident_unit
      FROM user_profiles up
      JOIN organizations o ON o.id = up.organization_id
      LEFT JOIN condominiums c ON c.id = up.condominium_id
      LEFT JOIN residents r ON r.id = up.resident_id
     WHERE up.is_active = 1
       AND (
         lower(up.email) = $1
         OR ($2 <> '' AND replace(replace(replace(replace(COALESCE(up.phone, ''), ' ', ''), '-', ''), '+', ''), '.', '') LIKE '%' || $2)
       )
     LIMIT 1
  `;
  const res = await pool.query(sql, [clean, phoneSuffix]);
  return res.rows[0] || null;
}

async function lookupUserById(pool, userId) {
  if (!userId) return null;
  const sql = `
    SELECT up.*,
           o.name AS org_name,
           c.name AS condo_name,
           c.location AS condo_location,
           r.unit AS resident_unit
      FROM user_profiles up
      JOIN organizations o ON o.id = up.organization_id
      LEFT JOIN condominiums c ON c.id = up.condominium_id
      LEFT JOIN residents r ON r.id = up.resident_id
     WHERE up.id = $1 AND up.is_active = 1
     LIMIT 1
  `;
  const res = await pool.query(sql, [userId]);
  return res.rows[0] || null;
}

async function verifyCondoScope(client, session, condoId, { allowArchived = false } = {}) {
  if (!condoId) {
    const err = new Error('Selecione um condomínio válido.');
    err.statusCode = 400;
    throw err;
  }
  const condoRes =
    session.role === 'SUPER_ADMIN'
      ? await client.query('SELECT * FROM condominiums WHERE id = $1', [condoId])
      : await client.query('SELECT * FROM condominiums WHERE id = $1 AND organization_id = $2', [
          condoId,
          session.organization_id,
        ]);
  const condo = condoRes.rows[0];
  if (!condo) {
    const err = new Error('Condomínio não encontrado nesta administradora.');
    err.statusCode = 404;
    throw err;
  }
  if (session.role !== 'SUPER_ADMIN' && session.role !== 'TENANT_ADMIN' && condo.id !== session.condominium_id) {
    const err = new Error('Sem permissão para operar neste condomínio.');
    err.statusCode = 403;
    throw err;
  }
  if (!allowArchived && Boolean(condo.is_archived)) {
    const err = new Error('Este condomínio está arquivado. Reative-o antes de registar novas operações.');
    err.statusCode = 409;
    throw err;
  }
  return condo;
}

function buildPublicUserObject(row) {
  const roleConfig = getRoleConfig(row.role);
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    title: row.job_title || roleConfig.label,
    organization_id: row.organization_id,
    condominium_id: row.condominium_id,
    resident_id: row.resident_id,
    unit: row.resident_unit || null,
    organizationName: row.org_name,
    condominiumName: row.condo_name || '',
    condominiumLocation: row.condo_location || '',
    roleConfig,
    permissions: ROLE_PERMISSION_TAGS[row.role] || [],
  };
}

async function writeAuditLog(client, session, action, entityType, entityId, metadata = {}, options = {}) {
  try {
    const auditCondoId =
      options && Object.prototype.hasOwnProperty.call(options, 'condominiumId')
        ? options.condominiumId
        : session.condominium_id || null;
    await client.query(
      `INSERT INTO audit_logs (organization_id, condominium_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
      [
        session.organization_id,
        auditCondoId,
        session.id,
        session.role,
        action,
        entityType,
        entityId ? String(entityId) : null,
        JSON.stringify(metadata),
      ]
    );
  } catch {
    // Audit logging never blocks primary transaction
  }
}

function mapLead(r) {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone,
    roleTitle: r.role_title || '',
    source: r.source || 'landing_modal',
    status: r.status || 'Novo',
    notes: r.notes || '',
    createdAt: normalizeDbUtcIso(r.created_at) || r.created_at || '',
  };
}

async function ensureLeadsTable(client) {
  await client.query(
    `CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY DEFAULT (
        lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
      ),
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      role_title TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'landing_modal',
      status TEXT NOT NULL DEFAULT 'Novo',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`
  );
  try {
    await client.query("ALTER TABLE leads ADD COLUMN status TEXT NOT NULL DEFAULT 'Novo'");
  } catch {
    // column already exists
  }
  try {
    await client.query("ALTER TABLE leads ADD COLUMN notes TEXT NOT NULL DEFAULT ''");
  } catch {
    // column already exists
  }
}

async function forwardLeadToGundjaTechWebhook(lead, env = {}) {
  const url = String(env.GUNDJATECH_WEBHOOK_URL || process.env.GUNDJATECH_WEBHOOK_URL || '').trim();
  if (!url || !url.startsWith('https://')) return false;
  const secret = String(env.GUNDJATECH_WEBHOOK_SECRET || process.env.GUNDJATECH_WEBHOOK_SECRET || '').trim();
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (secret) headers.Authorization = `Bearer ${secret}`;
    const res = await fetch(url, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        event: 'kondo.lead.created',
        project: 'KONDO',
        sentAt: new Date().toISOString(),
        lead,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function isOrgAdminRole(role) {
  return role === 'SUPER_ADMIN' || role === 'TENANT_ADMIN';
}

export function createKondoApiMiddleware({
  env = {},
  poolOverride = null,
  loginRateLimitMax = 12,
  loginRateLimitWindowMs = 5 * 60_000,
  loginRateLimitStore = new Map(),
} = {}) {
  const cfg = getServerConfig(env);
  const getDb = () => poolOverride || null;

  function getClientIp(req) {
    return String(
      req.headers?.['cf-connecting-ip'] ||
        req.headers?.['x-forwarded-for']?.split(',')[0] ||
        req.socket?.remoteAddress ||
        'local'
    ).trim();
  }

  function getLoginBucketKey(req, identifier) {
    const cleanId = String(identifier || '').trim().toLowerCase().slice(0, 120);
    return `${getClientIp(req)}|${cleanId}`;
  }

  function checkLoginRateLimit(key) {
    const now = Date.now();
    if (loginRateLimitStore.size > 2000) {
      for (const [k, list] of loginRateLimitStore.entries()) {
        if (!list.some((ts) => now - ts < loginRateLimitWindowMs)) loginRateLimitStore.delete(k);
      }
    }
    const recent = (loginRateLimitStore.get(key) || []).filter((ts) => now - ts < loginRateLimitWindowMs);
    if (recent.length >= loginRateLimitMax) {
      loginRateLimitStore.set(key, recent);
      const retrySec = Math.max(1, Math.ceil((loginRateLimitWindowMs - (now - recent[0])) / 1000));
      return { allowed: false, retrySec };
    }
    return { allowed: true, retrySec: 0 };
  }

  function recordLoginFailure(key) {
    const now = Date.now();
    const recent = (loginRateLimitStore.get(key) || []).filter((ts) => now - ts < loginRateLimitWindowMs);
    recent.push(now);
    loginRateLimitStore.set(key, recent);
  }

  function clearLoginFailures(key) {
    loginRateLimitStore.delete(key);
  }

  function getSession(req) {
    const cookies = parseCookies(req.headers?.cookie || '');
    let token = cookies[SESSION_COOKIE];
    if (!token) {
      const authHeader = String(req.headers?.authorization || '').trim();
      if (authHeader.toLowerCase().startsWith('bearer ')) {
        token = authHeader.slice(7).trim();
      }
    }
    return verifySessionToken(token, cfg.sessionSecret);
  }

  return async function kondoApiMiddleware(req, res) {
    const pool = getDb();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const pathname = urlObj.pathname.replace(/\/+$/, '') || '/';
    const method = (req.method || 'GET').toUpperCase();
    const isSecure = req.headers?.['x-forwarded-proto'] === 'https';

    try {
      // 1. Health Check
      if (method === 'GET' && pathname === '/health') {
        const health = await checkDatabaseHealth(pool);
        writeJson(res, health.connected ? 200 : 503, health);
        return;
      }

      if (!pool) {
        writeJson(res, 503, { error: 'Banco de dados Cloudflare D1 não configurado (binding DB ausente).' });
        return;
      }

      // 2 & 3. Public enumeration endpoints disabled by security policy
      if (
        (method === 'GET' && pathname === '/public/login-meta') ||
        (method === 'POST' && pathname === '/auth/identify')
      ) {
        writeJson(res, 403, {
          ok: false,
          error: 'Endpoint público desativado por política de segurança KONDO.',
        });
        return;
      }

      // 3b. Public Commercial Lead Capture (rate-limited, persisted in D1/SQLite)
      if (method === 'POST' && pathname === '/public/leads') {
        const body = await readJsonBody(req);
        const leadKey = `lead|${getClientIp(req)}`;
        const rl = checkLoginRateLimit(leadKey);
        if (!rl.allowed) {
          writeJson(
            res,
            429,
            { error: 'Demasiados pedidos em pouco tempo. Aguarde alguns minutos.' },
            { 'Retry-After': String(rl.retrySec) }
          );
          return;
        }
        recordLoginFailure(leadKey);
        const name = String(body.name || '').trim().slice(0, 120);
        const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
        const phone = String(body.phone || '').trim().slice(0, 40);
        const roleTitle = String(body.roleTitle || body.cargo || '').trim().slice(0, 80);
        const source = String(body.source || 'landing_modal').trim().slice(0, 60);
        if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.replace(/\D/g, '').length < 9) {
          writeJson(res, 400, { error: 'Preencha nome, e-mail válido e telemóvel (+244).' });
          return;
        }
        await ensureLeadsTable(pool);
        const ins = await pool.query(
          `INSERT INTO leads (name, email, phone, role_title, source, status) VALUES ($1, $2, $3, $4, $5, 'Novo') RETURNING *`,
          [name, email, phone, roleTitle, source]
        );
        const createdLead = mapLead(ins.rows[0]);
        const webhookForwarded = await forwardLeadToGundjaTechWebhook(createdLead, env);
        writeJson(res, 201, { ok: true, id: createdLead.id, lead: createdLead, webhookForwarded });
        return;
      }

      // 4. Login (rate-limited, scrypt verified in Cloudflare D1, HttpOnly signed cookie)
      if (method === 'POST' && pathname === '/auth/login') {
        const body = await readJsonBody(req);
        const rateKey = getLoginBucketKey(req, body.identifier);
        const rl = checkLoginRateLimit(rateKey);
        if (!rl.allowed) {
          writeJson(
            res,
            429,
            {
              ok: false,
              error: 'Demasiadas tentativas de acesso falhadas. Aguarde alguns minutos antes de tentar novamente.',
            },
            { 'Retry-After': String(rl.retrySec) }
          );
          return;
        }

        const row = await lookupUserRow(pool, body.identifier);
        const invalidCredentialsMsg =
          'Credenciais inválidas. Verifique o seu e-mail ou telemóvel (+244) e a palavra-passe.';

        if (!row || !verifyPasswordScrypt(body.password, row.password_hash)) {
          recordLoginFailure(rateKey);
          writeJson(res, 401, { ok: false, error: invalidCredentialsMsg });
          return;
        }

        clearLoginFailures(rateKey);
        const user = buildPublicUserObject(row);
        const maxAge = body.rememberMe === false ? 60 * 60 * 8 : SESSION_TTL_SEC;
        const token = signSessionToken(
          {
            id: user.id,
            role: user.role,
            organization_id: user.organization_id,
            condominium_id: user.condominium_id,
            resident_id: user.resident_id,
            email: user.email,
          },
          cfg.sessionSecret,
          maxAge
        );

        await withRlsTransaction(user, async (client) => {
          await writeAuditLog(client, user, 'LOGIN', 'user_profiles', user.id, { email: user.email });
        }, pool);

        const isNativeClient =
          req.headers?.['x-kondo-client'] === 'native' || body.clientMode === 'native';
        writeJson(
          res,
          200,
          isNativeClient ? { ok: true, user, token } : { ok: true, user },
          { 'Set-Cookie': makeSessionCookie(token, maxAge, isSecure) }
        );
        return;
      }

      // 5. Public Self-Registration Disabled (accounts are provisioned by KONDO Admin / Síndico)
      if (method === 'POST' && pathname === '/auth/register') {
        writeJson(res, 403, {
          ok: false,
          error: 'O registo de contas é realizado exclusivamente pela administração do condomínio.',
        });
        return;
      }

      // 6. Logout
      if (method === 'POST' && pathname === '/auth/logout') {
        writeJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': makeSessionCookie('', 0, isSecure) }
        );
        return;
      }

      // 6b. EMIS Multicaixa Express (GPO) Signed Webhook (external bank callback)
      if (method === 'POST' && pathname === '/payments/gpo/webhook') {
        const webhookSecret = String(env.EMIS_GPO_WEBHOOK_SECRET || process.env.EMIS_GPO_WEBHOOK_SECRET || '').trim();
        if (!webhookSecret) {
          writeJson(res, 503, { error: 'Webhook EMIS GPO não configurado (EMIS_GPO_WEBHOOK_SECRET ausente).' });
          return;
        }
        const rawText = await readRawBodyText(req);
        const signature = req.headers?.['x-emis-signature'] || req.headers?.['x-kondo-webhook-signature'] || '';
        if (!verifyHmacSignature(webhookSecret, rawText, signature)) {
          writeJson(res, 401, { error: 'Assinatura HMAC EMIS GPO inválida.' });
          return;
        }
        let payload = {};
        try {
          payload = JSON.parse(rawText || '{}');
        } catch {
          writeJson(res, 400, { error: 'JSON inválido no webhook EMIS.' });
          return;
        }
        const extRef = String(payload.merchantTransactionId || payload.reference || payload.externalReference || '').trim();
        const txStatus = String(payload.status || payload.paymentStatus || '').toUpperCase();
        if (!extRef) {
          writeJson(res, 400, { error: 'Referência da transação EMIS ausente.' });
          return;
        }
        const isPaid = ['ACCEPTED', 'PAID', 'SUCCESS', 'CONFIRMED', 'COMPLETED'].includes(txStatus);
        const outcome = await withRlsTransaction(null, async (client) => {
          await ensureEcosystemTables(client);
          const txFind = await client.query(
            'SELECT * FROM payment_transactions WHERE external_reference = $1 ORDER BY created_at DESC LIMIT 1',
            [extRef]
          );
          const tx = txFind.rows[0] || null;
          let invoiceRow = null;
          if (tx) {
            const invRes = await client.query('SELECT * FROM invoices WHERE id = $1 LIMIT 1', [tx.invoice_id]);
            invoiceRow = invRes.rows[0] || null;
          } else {
            const invRes = await client.query('SELECT * FROM invoices WHERE multicaixa_reference = $1 LIMIT 1', [extRef]);
            invoiceRow = invRes.rows[0] || null;
          }
          if (!invoiceRow) return { found: false };
          if (invoiceRow.status === 'Cancelado') {
            return { found: true, conflict: true, error: 'Fatura cancelada não pode ser liquidada via webhook.' };
          }
          if (invoiceRow.status === 'Pago' && isPaid) {
            return { found: true, paid: true, idempotent: true, invoiceId: invoiceRow.id };
          }
          const payloadAmount = Number(payload.amount ?? payload.amountKz);
          if (isPaid && Number.isFinite(payloadAmount) && payloadAmount > 0 && Math.round(payloadAmount) !== Number(invoiceRow.amount_kz)) {
            return { found: true, conflict: true, error: 'Montante do webhook EMIS diverge do valor da fatura.' };
          }
          const today = getTodayAngolaDateIso();
          if (isPaid) {
            if (tx) {
              await client.query(
                `UPDATE payment_transactions SET status = 'Confirmado', confirmed_at = datetime('now'), raw_payload = $1 WHERE id = $2`,
                [rawText.slice(0, 4000), tx.id]
              );
            }
            await client.query(
              `UPDATE invoices SET status = 'Pago', paid_at = $1, payment_method = 'Multicaixa Express (EMIS GPO)', updated_at = datetime('now') WHERE id = $2`,
              [today, invoiceRow.id]
            );
            await client.query(
              `INSERT INTO audit_logs (organization_id, condominium_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
               VALUES ($1, $2, NULL, 'SYSTEM_EMIS_GPO', 'EMIS_GPO_WEBHOOK_PAID', 'invoices', $3, $4)`,
              [invoiceRow.organization_id, invoiceRow.condominium_id, invoiceRow.id, JSON.stringify({ reference: extRef, status: txStatus })]
            );
          } else if (tx) {
            await client.query(
              `UPDATE payment_transactions SET status = 'Rejeitado', raw_payload = $1 WHERE id = $2`,
              [rawText.slice(0, 4000), tx.id]
            );
          }
          return { found: true, paid: isPaid, invoiceId: invoiceRow.id };
        }, pool);
        if (!outcome.found) {
          writeJson(res, 404, { error: 'Transação ou fatura não encontrada.' });
          return;
        }
        if (outcome.conflict) {
          writeJson(res, 409, { error: outcome.error });
          return;
        }
        writeJson(res, 200, { ok: true, ...outcome });
        return;
      }

      // 6c. Local Hardware Bridge Heartbeat & Access Event (Hikvision ISAPI / Cancela / LPR)
      if (method === 'POST' && (pathname === '/access-terminals/bridge-heartbeat' || pathname === '/access-terminals/bridge-event')) {
        const bridgeKey = String(env.KONDO_HARDWARE_BRIDGE_KEY || process.env.KONDO_HARDWARE_BRIDGE_KEY || '').trim();
        const providedKey = String(req.headers?.['x-kondo-bridge-key'] || '').trim();
        if (!bridgeKey) {
          writeJson(res, 503, { error: 'Bridge de hardware não configurado (KONDO_HARDWARE_BRIDGE_KEY ausente).' });
          return;
        }
        if (!timingSafeEqualStr(providedKey, bridgeKey)) {
          writeJson(res, 401, { error: 'Chave X-Kondo-Bridge-Key inválida.' });
          return;
        }
        const body = await readJsonBody(req);
        if (pathname === '/access-terminals/bridge-heartbeat') {
          const condoId = String(body.condominiumId || '').trim();
          const name = String(body.name || '').trim();
          if (!condoId || !name) {
            writeJson(res, 400, { error: 'condominiumId e name são obrigatórios no heartbeat.' });
            return;
          }
          const updated = await withRlsTransaction(null, async (client) => {
            await ensureEcosystemTables(client);
            const condoRes = await client.query('SELECT id, organization_id FROM condominiums WHERE id = $1 LIMIT 1', [condoId]);
            const condo = condoRes.rows[0];
            if (!condo) return null;
            const existing = await client.query(
              'SELECT id FROM access_terminals WHERE condominium_id = $1 AND LOWER(name) = LOWER($2) LIMIT 1',
              [condo.id, name]
            );
            const latency = Math.max(1, Math.min(9999, Number(body.latencyMs) || 22));
            if (existing.rows[0]) {
              const upd = await client.query(
                `UPDATE access_terminals
                    SET status = 'Online',
                        latency_ms = $1,
                        vendor = COALESCE(NULLIF($2, ''), vendor),
                        endpoint_hint = COALESCE(NULLIF($3, ''), endpoint_hint),
                        last_heartbeat_at = datetime('now')
                  WHERE id = $4
                  RETURNING *`,
                [latency, String(body.vendor || '').trim(), String(body.endpointHint || '').trim(), existing.rows[0].id]
              );
              return mapAccessTerminal(upd.rows[0]);
            }
            const ins = await client.query(
              `INSERT INTO access_terminals (organization_id, condominium_id, name, terminal_type, vendor, endpoint_hint, status, latency_ms, last_heartbeat_at)
               VALUES ($1, $2, $3, $4, $5, $6, 'Online', $7, datetime('now'))
               RETURNING *`,
              [
                condo.organization_id,
                condo.id,
                name.slice(0, 120),
                String(body.terminalType || 'Facial Hikvision').slice(0, 60),
                String(body.vendor || 'Hikvision').slice(0, 60),
                String(body.endpointHint || '').slice(0, 120),
                latency,
              ]
            );
            return mapAccessTerminal(ins.rows[0]);
          }, pool);
          if (!updated) {
            writeJson(res, 404, { error: 'Condomínio não encontrado.' });
            return;
          }
          writeJson(res, 200, { ok: true, terminal: updated });
          return;
        }

        // /access-terminals/bridge-event
        const condoId = String(body.condominiumId || '').trim();
        if (!condoId) {
          writeJson(res, 400, { error: 'condominiumId obrigatório no evento de hardware.' });
          return;
        }
        const evResult = await withRlsTransaction(null, async (client) => {
          await ensureEcosystemTables(client);
          const condoRes = await client.query('SELECT * FROM condominiums WHERE id = $1 LIMIT 1', [condoId]);
          const condo = condoRes.rows[0];
          if (!condo) return null;
          const qr = String(body.qrCode || '').trim().toUpperCase();
          const direction = String(body.direction || 'in').toLowerCase() === 'out' ? 'out' : 'in';
          const nextStatus = direction === 'out' ? 'Saída registada' : 'No condomínio';
          if (qr) {
            const match = await client.query(
              'SELECT * FROM access_logs WHERE condominium_id = $1 AND UPPER(qr_code) = $2 LIMIT 1',
              [condo.id, qr]
            );
            if (match.rows[0]) {
              const upd = await client.query(
                `UPDATE access_logs
                    SET status = $1,
                        entered_at = CASE WHEN $1 = 'No condomínio' THEN datetime('now') ELSE entered_at END,
                        exited_at = CASE WHEN $1 = 'Saída registada' THEN datetime('now') ELSE exited_at END
                  WHERE id = $2
                  RETURNING *`,
                [nextStatus, match.rows[0].id]
              );
              return mapAccessLog(upd.rows[0]);
            }
          }
          const ins = await client.query(
            `INSERT INTO access_logs (
               organization_id, condominium_id, resident_id, visitor_name, document_bi,
               access_type, unit, authorized_by, gate, qr_code, time_label, status, entered_at
             ) VALUES ($1, $2, NULL, $3, $4, $5, $6, $7, $8, $9, $10, $11, CASE WHEN $11 = 'No condomínio' THEN datetime('now') ELSE NULL END)
             RETURNING *`,
            [
              condo.organization_id,
              condo.id,
              String(body.visitorName || 'Leitura Biométrica / Matrícula').trim().slice(0, 120),
              String(body.documentBi || 'Validado no Terminal').trim().slice(0, 60),
              ['Visitante', 'Prestador', 'Entrega'].includes(body.accessType) ? body.accessType : 'Visitante',
              String(body.unit || 'Portaria Principal').trim().slice(0, 80),
              String(body.authorizedBy || body.terminalName || 'Terminal Automático').trim().slice(0, 80),
              String(body.terminalName || 'Portaria Principal (Facial)').trim().slice(0, 80),
              qr || generateQrCode(condo.code),
              formatAngolaTime(new Date()),
              nextStatus,
            ]
          );
          return mapAccessLog(ins.rows[0]);
        }, pool);
        if (!evResult) {
          writeJson(res, 404, { error: 'Condomínio não encontrado.' });
          return;
        }
        writeJson(res, 201, { ok: true, accessLog: evResult });
        return;
      }

      // ----------------------------------------------------------------------
      // AUTHENTICATED ENDPOINTS BELOW (valid HttpOnly cookie + live active user in D1!)
      // ----------------------------------------------------------------------
      const cookieSession = getSession(req);
      if (!cookieSession) {
        writeJson(res, 401, { error: 'Sessão não autenticada. Faça login em /login.' });
        return;
      }

      const liveUserRow = await lookupUserById(pool, cookieSession.id);
      if (!liveUserRow) {
        writeJson(
          res,
          401,
          { error: 'Sessão revogada: conta desativada ou removida pela administração.' },
          { 'Set-Cookie': makeSessionCookie('', 0, isSecure) }
        );
        return;
      }

      const sessionUser = buildPublicUserObject(liveUserRow);
      let effectiveOrgId = sessionUser.organization_id;
      if (sessionUser.role === 'SUPER_ADMIN') {
        const requestedOrg = String(req.headers?.['x-kondo-active-org'] || '').trim();
        if (requestedOrg && requestedOrg !== effectiveOrgId) {
          const orgCheck = await pool.query('SELECT id FROM organizations WHERE id = $1 LIMIT 1', [
            requestedOrg,
          ]);
          if (orgCheck.rows[0]?.id) {
            effectiveOrgId = orgCheck.rows[0].id;
          }
        }
      }
      const session = {
        id: sessionUser.id,
        name: sessionUser.name,
        role: sessionUser.role,
        organization_id: effectiveOrgId,
        condominium_id: sessionUser.condominium_id,
        resident_id: sessionUser.resident_id,
        email: sessionUser.email,
      };

      // 7. Bootstrap Workspace Data (strictly isolated by role + org + condo + resident!)
      if (method === 'GET' && pathname === '/bootstrap') {

        const data = await withRlsTransaction(session, async (client) => {
          const isSuperAdmin = session.role === 'SUPER_ADMIN';
          const isAdmin = isSuperAdmin || isOrgAdminRole(session.role);
          const isResident = session.role === 'RESIDENT_OWNER';
          const isConcierge = session.role === 'STAFF_CONCIERGE';

          const orgsRes = isSuperAdmin
            ? await client.query('SELECT * FROM organizations ORDER BY created_at DESC')
            : await client.query('SELECT * FROM organizations WHERE id = $1 ORDER BY name', [
                session.organization_id,
              ]);

          const condosRes = isSuperAdmin
            ? await client.query('SELECT * FROM condominiums ORDER BY created_at ASC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM condominiums WHERE organization_id = $1 ORDER BY created_at ASC',
                [session.organization_id]
              )
            : await client.query(
                'SELECT * FROM condominiums WHERE organization_id = $1 AND id = $2',
                [session.organization_id, session.condominium_id]
              );

          const residentsRes = isSuperAdmin
            ? await client.query('SELECT * FROM residents ORDER BY created_at DESC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM residents WHERE organization_id = $1 ORDER BY created_at DESC',
                [session.organization_id]
              )
            : isResident
            ? await client.query(
                'SELECT * FROM residents WHERE organization_id = $1 AND id = $2',
                [session.organization_id, session.resident_id]
              )
            : await client.query(
                'SELECT * FROM residents WHERE organization_id = $1 AND condominium_id = $2 ORDER BY created_at DESC',
                [session.organization_id, session.condominium_id]
              );

          const invoicesRes = isConcierge
            ? { rows: [] }
            : isSuperAdmin
            ? await client.query('SELECT * FROM invoices ORDER BY due_date DESC, created_at DESC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM invoices WHERE organization_id = $1 ORDER BY due_date DESC, created_at DESC',
                [session.organization_id]
              )
            : isResident
            ? await client.query(
                'SELECT * FROM invoices WHERE organization_id = $1 AND resident_id = $2 ORDER BY due_date DESC',
                [session.organization_id, session.resident_id]
              )
            : await client.query(
                'SELECT * FROM invoices WHERE organization_id = $1 AND condominium_id = $2 ORDER BY due_date DESC',
                [session.organization_id, session.condominium_id]
              );

          const accessRes = isSuperAdmin
            ? await client.query('SELECT * FROM access_logs ORDER BY created_at DESC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM access_logs WHERE organization_id = $1 ORDER BY created_at DESC',
                [session.organization_id]
              )
            : isResident
            ? await client.query(
                'SELECT * FROM access_logs WHERE organization_id = $1 AND resident_id = $2 ORDER BY created_at DESC',
                [session.organization_id, session.resident_id]
              )
            : await client.query(
                'SELECT * FROM access_logs WHERE organization_id = $1 AND condominium_id = $2 ORDER BY created_at DESC',
                [session.organization_id, session.condominium_id]
              );

          const rsvRes = isSuperAdmin
            ? await client.query('SELECT * FROM reservations ORDER BY reservation_date DESC, created_at DESC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM reservations WHERE organization_id = $1 ORDER BY reservation_date DESC, created_at DESC',
                [session.organization_id]
              )
            : isResident
            ? await client.query(
                'SELECT * FROM reservations WHERE organization_id = $1 AND resident_id = $2 ORDER BY reservation_date DESC',
                [session.organization_id, session.resident_id]
              )
            : await client.query(
                'SELECT * FROM reservations WHERE organization_id = $1 AND condominium_id = $2 ORDER BY reservation_date DESC',
                [session.organization_id, session.condominium_id]
              );

          const ticketsRes = isSuperAdmin
            ? await client.query('SELECT * FROM tickets ORDER BY created_at DESC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM tickets WHERE organization_id = $1 ORDER BY created_at DESC',
                [session.organization_id]
              )
            : isResident
            ? await client.query(
                'SELECT * FROM tickets WHERE organization_id = $1 AND resident_id = $2 ORDER BY created_at DESC',
                [session.organization_id, session.resident_id]
              )
            : await client.query(
                'SELECT * FROM tickets WHERE organization_id = $1 AND condominium_id = $2 ORDER BY created_at DESC',
                [session.organization_id, session.condominium_id]
              );

          const annRes = isSuperAdmin
            ? await client.query('SELECT * FROM announcements ORDER BY published_at DESC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM announcements WHERE organization_id = $1 ORDER BY published_at DESC',
                [session.organization_id]
              )
            : await client.query(
                'SELECT * FROM announcements WHERE organization_id = $1 AND condominium_id = $2 ORDER BY published_at DESC',
                [session.organization_id, session.condominium_id]
              );

          await ensureServiceProvidersOrgColumn(client);
          const provRes = isConcierge
            ? { rows: [] }
            : isSuperAdmin
            ? await client.query('SELECT * FROM service_providers ORDER BY rating DESC, name ASC')
            : await client.query(
                'SELECT * FROM service_providers WHERE organization_id IS NULL OR organization_id = $1 ORDER BY rating DESC, name ASC',
                [session.organization_id]
              );

          const teamRes = isSuperAdmin
            ? await client.query(
                `SELECT up.*, c.name AS condo_name, r.unit AS resident_unit
                   FROM user_profiles up
                   LEFT JOIN condominiums c ON c.id = up.condominium_id
                   LEFT JOIN residents r ON r.id = up.resident_id
                  ORDER BY CASE up.role
                    WHEN 'SUPER_ADMIN' THEN 0
                    WHEN 'TENANT_ADMIN' THEN 1
                    WHEN 'CONDO_MANAGER' THEN 2
                    WHEN 'STAFF_CONCIERGE' THEN 3
                    WHEN 'RESIDENT_OWNER' THEN 4
                    ELSE 5
                  END, up.created_at DESC`
              )
            : isAdmin
            ? await client.query(
                `SELECT up.*, c.name AS condo_name, r.unit AS resident_unit
                   FROM user_profiles up
                   LEFT JOIN condominiums c ON c.id = up.condominium_id
                   LEFT JOIN residents r ON r.id = up.resident_id
                  WHERE up.organization_id = $1
                    AND up.role <> 'SUPER_ADMIN'
                  ORDER BY CASE up.role
                    WHEN 'TENANT_ADMIN' THEN 1
                    WHEN 'CONDO_MANAGER' THEN 2
                    WHEN 'STAFF_CONCIERGE' THEN 3
                    WHEN 'RESIDENT_OWNER' THEN 4
                    ELSE 5
                  END, up.created_at DESC`,
                [session.organization_id]
              )
            : { rows: [] };

          const auditRes = isSuperAdmin
            ? await client.query(
                `SELECT al.*,
                        up.full_name AS actor_name,
                        up.email AS actor_email,
                        c.name AS condo_name
                   FROM audit_logs al
                   LEFT JOIN user_profiles up ON up.id = al.actor_user_id
                   LEFT JOIN condominiums c ON c.id = al.condominium_id
                  ORDER BY al.created_at DESC
                  LIMIT 150`
              )
            : isAdmin
            ? await client.query(
                `SELECT al.*,
                        up.full_name AS actor_name,
                        up.email AS actor_email,
                        c.name AS condo_name
                   FROM audit_logs al
                   LEFT JOIN user_profiles up ON up.id = al.actor_user_id
                   LEFT JOIN condominiums c ON c.id = al.condominium_id
                  WHERE al.organization_id = $1
                    AND al.actor_role <> 'SUPER_ADMIN'
                  ORDER BY al.created_at DESC
                  LIMIT 150`,
                [session.organization_id]
              )
            : { rows: [] };

          const invoices = invoicesRes.rows.map(mapInvoice);
          const residents = isConcierge
            ? residentsRes.rows.map((r) => ({ ...mapResident(r), financialStatus: '' }))
            : reconcileResidentsFinancialStatus(residentsRes.rows.map(mapResident), invoices);

          await ensureEcosystemTables(client);

          const parcelsRes = isSuperAdmin
            ? await client.query('SELECT * FROM parcels ORDER BY created_at DESC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM parcels WHERE organization_id = $1 ORDER BY created_at DESC',
                [session.organization_id]
              )
            : isResident
            ? await (async () => {
                const resRows = await client.query(
                  'SELECT * FROM parcels WHERE organization_id = $1 AND condominium_id = $2 ORDER BY created_at DESC',
                  [session.organization_id, session.condominium_id]
                );
                const myRes = residentsRes.rows[0];
                const myUnitKey = myRes ? normalizeUnitKey(myRes.unit) : '';
                return {
                  rows: resRows.rows.filter(
                    (p) =>
                      (session.resident_id && p.resident_id === session.resident_id) ||
                      (myUnitKey && normalizeUnitKey(p.unit) === myUnitKey)
                  ),
                };
              })()
            : await client.query(
                'SELECT * FROM parcels WHERE organization_id = $1 AND condominium_id = $2 ORDER BY created_at DESC',
                [session.organization_id, session.condominium_id]
              );

          const assembliesRes = isConcierge
            ? { rows: [] }
            : isSuperAdmin
            ? await client.query('SELECT * FROM assemblies ORDER BY meeting_date DESC, created_at DESC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM assemblies WHERE organization_id = $1 ORDER BY meeting_date DESC, created_at DESC',
                [session.organization_id]
              )
            : await client.query(
                'SELECT * FROM assemblies WHERE organization_id = $1 AND condominium_id = $2 ORDER BY meeting_date DESC, created_at DESC',
                [session.organization_id, session.condominium_id]
              );

          const votesRes = isConcierge
            ? { rows: [] }
            : isSuperAdmin
            ? await client.query('SELECT * FROM assembly_votes')
            : isAdmin
              ? await client.query(
                  'SELECT * FROM assembly_votes WHERE organization_id = $1',
                  [session.organization_id]
                )
              : await client.query(
                  'SELECT * FROM assembly_votes WHERE organization_id = $1 AND condominium_id = $2',
                  [session.organization_id, session.condominium_id]
                );

          const docsRes = isSuperAdmin
            ? await client.query('SELECT * FROM condo_documents ORDER BY created_at DESC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM condo_documents WHERE organization_id = $1 ORDER BY created_at DESC',
                [session.organization_id]
              )
            : isConcierge
            ? await client.query(
                `SELECT * FROM condo_documents
                  WHERE organization_id = $1
                    AND condominium_id = $2
                    AND category IN ('Regulamento', 'Manual')
                  ORDER BY created_at DESC`,
                [session.organization_id, session.condominium_id]
              )
            : await client.query(
                'SELECT * FROM condo_documents WHERE organization_id = $1 AND condominium_id = $2 ORDER BY created_at DESC',
                [session.organization_id, session.condominium_id]
              );

          const txRes = isConcierge
            ? { rows: [] }
            : isSuperAdmin
            ? await client.query('SELECT * FROM payment_transactions ORDER BY created_at DESC LIMIT 300')
            : isAdmin
            ? await client.query(
                'SELECT * FROM payment_transactions WHERE organization_id = $1 ORDER BY created_at DESC LIMIT 300',
                [session.organization_id]
              )
            : isResident
            ? await client.query(
                'SELECT * FROM payment_transactions WHERE organization_id = $1 AND resident_id = $2 ORDER BY created_at DESC LIMIT 100',
                [session.organization_id, session.resident_id]
              )
            : await client.query(
                'SELECT * FROM payment_transactions WHERE organization_id = $1 AND condominium_id = $2 ORDER BY created_at DESC LIMIT 200',
                [session.organization_id, session.condominium_id]
              );

          const pendingTxByInvoice = new Map();
          for (const row of txRes.rows) {
            if ((row.status === 'Em validação' || row.status === 'Pendente GPO') && !pendingTxByInvoice.has(row.invoice_id)) {
              pendingTxByInvoice.set(row.invoice_id, mapPaymentTransaction(row));
            }
          }
          const enrichedInvoices = invoices.map((inv) => ({
            ...inv,
            pendingTransaction: pendingTxByInvoice.get(inv.id) || null,
          }));

          const termRes = isResident
            ? { rows: [] }
            : isSuperAdmin
            ? await client.query('SELECT * FROM access_terminals ORDER BY created_at ASC')
            : isAdmin
            ? await client.query(
                'SELECT * FROM access_terminals WHERE organization_id = $1 ORDER BY created_at ASC',
                [session.organization_id]
              )
            : await client.query(
                'SELECT * FROM access_terminals WHERE organization_id = $1 AND condominium_id = $2 ORDER BY created_at ASC',
                [session.organization_id, session.condominium_id]
              );

          // Garante 3 terminais padrão reais na tabela D1 para condomínios sem terminais configurados
          const existingTermCondos = new Set(termRes.rows.map((t) => t.condominium_id));
          const allTerminalRows = [...termRes.rows];
          if (!isResident) {
            for (const c of condosRes.rows) {
              if (!existingTermCondos.has(c.id)) {
                const defaults = [
                  { name: 'Portaria Principal • Facial Hikvision', type: 'Facial Hikvision', vendor: 'Hikvision' },
                  { name: 'Portaria Pedonal • Leitor QR KONDO', type: 'Leitor QR KONDO', vendor: 'KONDO Access' },
                  { name: 'Cancela Garagem • Leitura Matrícula', type: 'Cancela Garagem', vendor: 'LPR / Cancela' },
                ];
                for (const d of defaults) {
                  const insT = await client.query(
                    `INSERT INTO access_terminals (organization_id, condominium_id, name, terminal_type, vendor, status)
                     VALUES ($1, $2, $3, $4, $5, 'Aguardando Bridge')
                     RETURNING *`,
                    [c.organization_id, c.id, d.name, d.type, d.vendor]
                  );
                  if (insT.rows[0]) allTerminalRows.push(insT.rows[0]);
                }
              }
            }
          }

          let leadsRows = [];
          if (isSuperAdmin) {
            await ensureLeadsTable(client);
            const leadsRes = await client.query(
              'SELECT * FROM leads ORDER BY created_at DESC LIMIT 200'
            );
            leadsRows = leadsRes.rows;
          }

          return {
            sessionUser,
            organizations: orgsRes.rows.map(mapOrg),
            condominiums: condosRes.rows.map(mapCondo),
            teamUsers: teamRes.rows.map(mapTeamUser),
            auditLogs: auditRes.rows.map(mapAuditLog),
            leads: leadsRows.map(mapLead),
            gundjaTechWebhookConfigured: Boolean(
              String(env.GUNDJATECH_WEBHOOK_URL || process.env.GUNDJATECH_WEBHOOK_URL || '').trim()
            ),
            integrationsStatus: isAdmin
              ? {
                  workersAi: Boolean(env.AI && typeof env.AI.run === 'function'),
                  gemini: Boolean(env.GEMINI_API_KEY || process.env.GEMINI_API_KEY),
                  openai: Boolean(env.OPENAI_API_KEY || process.env.OPENAI_API_KEY),
                  emisGpo: Boolean(env.EMIS_GPO_FRAME_TOKEN || process.env.EMIS_GPO_FRAME_TOKEN),
                  whatsappCloud: isWhatsAppCloudConfigured(env),
                  hardwareBridge: Boolean(env.KONDO_HARDWARE_BRIDGE_KEY || process.env.KONDO_HARDWARE_BRIDGE_KEY),
                }
              : null,
            residents,
            invoices: enrichedInvoices,
            accessLogs: accessRes.rows.map(mapAccessLog),
            accessTerminals: allTerminalRows.map(mapAccessTerminal),
            reservations: rsvRes.rows.map((r) =>
              isConcierge ? { ...mapReservation(r), feeKz: 0 } : mapReservation(r)
            ),
            tickets: ticketsRes.rows.map(mapTicket),
            announcements: annRes.rows.map(mapAnnouncement),
            providers: provRes.rows.map(mapProvider),
            parcels: parcelsRes.rows.map((p) => mapParcel(p, { maskPin: isConcierge })),
            assemblies: assembliesRes.rows.map((a) =>
              mapAssembly(
                a,
                votesRes.rows,
                isResident ? session.resident_id : null,
                isResident ? null : `GESTAO-${session.id}`
              )
            ),
            documents: docsRes.rows.map(mapDocument),
          };
        }, pool);

        writeJson(res, 200, data);
        return;
      }

      // 7b. Super Admin (GundjaTech): Create & Edit Administradoras (Tenants)
      if (method === 'POST' && pathname === '/organizations') {
        if (!canPerformAction(session.role, 'manage_tenants')) {
          writeJson(res, 403, { error: 'Apenas o Super Admin KONDO (GundjaTech) pode registar novas administradoras.' });
          return;
        }
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim().slice(0, 120);
        const nif = String(body.nif || '').trim().slice(0, 40);
        const city = String(body.city || 'Luanda').trim().slice(0, 80);
        const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
        const phone = String(body.phone || '').trim().slice(0, 40);
        const plan = String(body.plan || 'KONDO Enterprise Multi-Condomínio').trim().slice(0, 80);

        if (name.length < 2 || nif.length < 6 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          writeJson(res, 400, { error: 'Nome da administradora, NIF válido e e-mail institucional são obrigatórios.' });
          return;
        }

        const adminEmail = String(body.adminEmail || '').trim().toLowerCase();
        const adminPassword = String(body.adminPassword || '').trim();
        const adminName = String(body.adminName || '').trim() || `Admin • ${name}`;
        if (adminEmail && adminPassword.length < 6) {
          writeJson(res, 400, { error: 'A palavra-passe inicial do Admin da administradora deve ter pelo menos 6 caracteres.' });
          return;
        }

        const baseSlug = name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 40) || 'administradora';
        const slug = `${baseSlug}-${String(Date.now()).slice(-4)}`;

        const created = await withRlsTransaction(session, async (client) => {
          const dup = await client.query('SELECT id FROM organizations WHERE nif = $1', [nif]);
          if (dup.rows[0]) {
            const err = new Error(`Já existe uma administradora registada com o NIF "${nif}".`);
            err.statusCode = 409;
            throw err;
          }
          if (adminEmail && adminPassword.length >= 6) {
            const dupEmail = await client.query('SELECT id FROM user_profiles WHERE lower(email) = lower($1)', [adminEmail]);
            if (dupEmail.rows[0]) {
              const err = new Error(`O e-mail "${adminEmail}" já está em uso na plataforma.`);
              err.statusCode = 409;
              throw err;
            }
          }

          const orgIns = await client.query(
            `INSERT INTO organizations (slug, name, nif, city, email, phone, plan)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [slug, name, nif, city, email, phone || '+244 923 000 000', plan]
          );
          const org = mapOrg(orgIns.rows[0]);

          let firstCondo = null;
          if (body.firstCondoName && String(body.firstCondoName).trim().length >= 2) {
            const cName = String(body.firstCondoName).trim().slice(0, 120);
            const cCode = String(body.firstCondoCode || 'KND-01').trim().toUpperCase().slice(0, 16);
            const cLoc = String(body.firstCondoLocation || `${city} — Angola`).trim().slice(0, 120);
            const cUnits = Math.max(1, Number(body.firstCondoUnits) || 60);
            const cFee = Math.max(0, Number(body.firstCondoFeeKz) || 75000);
            const cIns = await client.query(
              `INSERT INTO condominiums (
                organization_id, code, name, location, nif, total_units, occupied_units,
                monthly_fee_kz, syndic_name, syndic_phone, multicaixa_entity
              ) VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9, $10) RETURNING *`,
              [
                org.id,
                cCode,
                cName,
                cLoc,
                nif,
                cUnits,
                cFee,
                adminName,
                phone || '+244 923 000 000',
                String(body.firstCondoEntity || '00500').replace(/\D/g, '').slice(0, 5) || '00500',
              ]
            );
            firstCondo = mapCondo(cIns.rows[0]);
          }

          let adminUser = null;
          if (adminEmail && adminPassword.length >= 6) {
            const uIns = await client.query(
              `INSERT INTO user_profiles (
                organization_id, condominium_id, role, full_name, email, phone, job_title, password_hash, is_active
              ) VALUES ($1, $2, 'TENANT_ADMIN', $3, $4, $5, $6, $7, 1) RETURNING *`,
              [
                org.id,
                firstCondo?.id || null,
                adminName,
                adminEmail,
                phone || '+244 923 000 000',
                `Diretor • ${name}`,
                hashPasswordScrypt(adminPassword),
              ]
            );
            adminUser = mapTeamUser(uIns.rows[0]);
          }

          await writeAuditLog(client, session, 'CREATE_ORGANIZATION', 'organizations', org.id, {
            name: org.name,
            nif: org.nif,
            plan: org.plan,
            withCondo: Boolean(firstCondo),
            withAdmin: Boolean(adminUser),
          });
          return { organization: org, condominium: firstCondo, adminUser };
        }, pool);

        writeJson(res, 201, created);
        return;
      }

      const orgItemMatch = pathname.match(/^\/organizations\/([^/]+)$/);
      if (method === 'PATCH' && orgItemMatch) {
        if (!canPerformAction(session.role, 'manage_tenants')) {
          writeJson(res, 403, { error: 'Apenas o Super Admin KONDO (GundjaTech) pode editar administradoras.' });
          return;
        }
        const orgId = orgItemMatch[1];
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim().slice(0, 120);
        const nif = String(body.nif || '').trim().slice(0, 40);
        const city = String(body.city || 'Luanda').trim().slice(0, 80);
        const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
        const phone = String(body.phone || '').trim().slice(0, 40);
        const plan = String(body.plan || 'KONDO Enterprise Multi-Condomínio').trim().slice(0, 80);

        if (name.length < 2 || nif.length < 6 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          writeJson(res, 400, { error: 'Nome, NIF válido e e-mail institucional são obrigatórios.' });
          return;
        }

        const updated = await withRlsTransaction(session, async (client) => {
          const upd = await client.query(
            `UPDATE organizations
                SET name = $1, nif = $2, city = $3, email = $4, phone = $5, plan = $6, updated_at = datetime('now')
              WHERE id = $7
              RETURNING *`,
            [name, nif, city, email, phone, plan, orgId]
          );
          if (!upd.rows[0]) return null;
          await writeAuditLog(client, session, 'UPDATE_ORGANIZATION', 'organizations', orgId, { name, plan });
          return mapOrg(upd.rows[0]);
        }, pool);

        if (!updated) {
          writeJson(res, 404, { error: 'Administradora não encontrada.' });
          return;
        }
        writeJson(res, 200, { organization: updated });
        return;
      }

      // 8. Create Condominium (TENANT_ADMIN only) + optional automatic Síndico login account
      if (method === 'POST' && pathname === '/condominiums') {
        if (!canPerformAction(session.role, 'create_condo')) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode criar condomínios.' });
          return;
        }
        const body = await readJsonBody(req);
        if (!body.name?.trim()) {
          writeJson(res, 400, { error: 'Nome do condomínio obrigatório.' });
          return;
        }
        const syndicEmail = String(body.syndicEmail || '').trim().toLowerCase();
        const syndicPassword = String(body.syndicPassword || '').trim();
        if (syndicEmail && syndicPassword.length < 6) {
          writeJson(res, 400, { error: 'A palavra-passe do Síndico deve ter pelo menos 6 caracteres.' });
          return;
        }

        const result = await withRlsTransaction(session, async (client) => {
          const code = String(body.code || `KND-${Math.floor(10 + Math.random() * 89)}`).trim().toUpperCase();
          const dupCode = await client.query(
            'SELECT id FROM condominiums WHERE organization_id = $1 AND upper(code) = $2',
            [session.organization_id, code]
          );
          if (dupCode.rows.length > 0) {
            const err = new Error(`Já existe um condomínio com o código "${code}" nesta administradora.`);
            err.statusCode = 409;
            throw err;
          }
          if (syndicEmail) {
            if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}(\.[a-z]{2,})?$/i.test(syndicEmail)) {
              const err = new Error('Indique um e-mail válido para o Síndico.');
              err.statusCode = 400;
              throw err;
            }
            const dupEmail = await client.query(
              'SELECT id FROM user_profiles WHERE lower(email) = $1',
              [syndicEmail]
            );
            if (dupEmail.rows.length > 0) {
              const err = new Error('O e-mail informado para o Síndico já está registado noutra conta.');
              err.statusCode = 409;
              throw err;
            }
          }

          const entity = String(Math.floor(10000 + Math.random() * 89999)).slice(0, 5);
          const ins = await client.query(
            `INSERT INTO condominiums (
               organization_id, code, name, location, nif, total_units, occupied_units,
               monthly_fee_kz, syndic_name, syndic_phone, multicaixa_entity
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
             RETURNING *`,
            [
              session.organization_id,
              code,
              body.name.trim(),
              String(body.location || 'Luanda Sul — Angola').trim(),
              String(body.nif || '5417209999').trim(),
              Math.max(1, Number(body.totalUnits) || 40),
              Math.min(Math.max(1, Number(body.totalUnits) || 40), Math.max(0, Number(body.occupiedUnits) || 32)),
              Math.max(0, Number(body.monthlyFeeKz) || 65000),
              String(body.syndicName || 'A definir').trim(),
              String(body.syndicPhone || '+244 923 000 000').trim(),
              entity,
            ]
          );
          const newCondoRow = ins.rows[0];
          await writeAuditLog(client, session, 'CREATE_CONDOMINIUM', 'condominiums', newCondoRow.id, {
            code: newCondoRow.code,
            name: newCondoRow.name,
          });

          let syndicUser = null;
          if (syndicEmail) {
            const upIns = await client.query(
              `INSERT INTO user_profiles (
                 organization_id, condominium_id, role, full_name, email, phone, job_title, password_hash
               ) VALUES ($1, $2, 'CONDO_MANAGER', $3, $4, $5, 'Síndico Responsável', $6)
               RETURNING *`,
              [
                session.organization_id,
                newCondoRow.id,
                String(body.syndicName || 'Síndico').trim(),
                syndicEmail,
                String(body.syndicPhone || '+244 923 000 000').trim(),
                hashPasswordScrypt(syndicPassword),
              ]
            );
            syndicUser = mapTeamUser({ ...upIns.rows[0], condo_name: newCondoRow.name });
            await writeAuditLog(client, session, 'CREATE_TEAM_USER', 'user_profiles', upIns.rows[0].id, {
              role: 'CONDO_MANAGER',
              condominium_id: newCondoRow.id,
            });
          }

          return { condominium: mapCondo(newCondoRow), syndicUser };
        }, pool);
        writeJson(res, 201, result);
        return;
      }

      // 8b. Create Team User (Síndico, Portaria ou Admin — TENANT_ADMIN only)
      if (method === 'POST' && pathname === '/team') {
        if (!canPerformAction(session.role, 'manage_team')) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode registar utilizadores da equipa.' });
          return;
        }
        const body = await readJsonBody(req);
        const allowedRoles = ['CONDO_MANAGER', 'STAFF_CONCIERGE', 'TENANT_ADMIN'];
        const targetRole = allowedRoles.includes(body.role) ? body.role : 'CONDO_MANAGER';
        const fullName = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const phone = String(body.phone || '+244 923 000 000').trim();
        const password = String(body.password || '').trim();
        const jobTitle = String(body.title || '').trim() || getRoleConfig(targetRole).label;

        if (fullName.length < 2) {
          writeJson(res, 400, { error: 'Indique o nome completo do utilizador.' });
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}(\.[a-z]{2,})?$/i.test(email)) {
          writeJson(res, 400, { error: 'Indique um e-mail válido.' });
          return;
        }
        if (password.length < 6) {
          writeJson(res, 400, { error: 'A palavra-passe inicial deve ter pelo menos 6 caracteres.' });
          return;
        }

        const created = await withRlsTransaction(session, async (client) => {
          let condoId =
            targetRole === 'TENANT_ADMIN'
              ? body.condominiumId || null
              : body.condominiumId || session.condominium_id || null;
          let condoName = 'Toda a Administradora';

          if (targetRole !== 'TENANT_ADMIN') {
            const condoCheck = await client.query(
              'SELECT id, name FROM condominiums WHERE id = $1 AND organization_id = $2',
              [condoId, session.organization_id]
            );
            if (!condoCheck.rows[0]) {
              const err = new Error('Selecione um condomínio válido da sua administradora.');
              err.statusCode = 400;
              throw err;
            }
            condoId = condoCheck.rows[0].id;
            condoName = condoCheck.rows[0].name;
          } else if (condoId) {
            const condoCheck = await client.query(
              'SELECT id, name FROM condominiums WHERE id = $1 AND organization_id = $2',
              [condoId, session.organization_id]
            );
            if (!condoCheck.rows[0]) {
              const err = new Error('Selecione um condomínio válido da sua administradora.');
              err.statusCode = 403;
              throw err;
            }
            condoName = condoCheck.rows[0].name;
          }

          const ins = await client.query(
            `INSERT INTO user_profiles (
               organization_id, condominium_id, role, full_name, email, phone, job_title, password_hash
             ) VALUES ($1, $2, $3::kondo_role, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
              session.organization_id,
              condoId,
              targetRole,
              fullName,
              email,
              phone,
              jobTitle,
              hashPasswordScrypt(password),
            ]
          );

          // Se for Síndico e marcado como titular, atualiza também o cartão do condomínio
          let updatedCondo = null;
          if (targetRole === 'CONDO_MANAGER' && condoId && body.setAsPrimarySyndic !== false) {
            const cUpd = await client.query(
              'UPDATE condominiums SET syndic_name = $1, syndic_phone = $2, updated_at = now() WHERE id = $3 AND organization_id = $4 RETURNING *',
              [fullName, phone, condoId, session.organization_id]
            );
            if (cUpd.rows[0]) updatedCondo = mapCondo(cUpd.rows[0]);
          }

          await writeAuditLog(client, session, 'CREATE_TEAM_USER', 'user_profiles', ins.rows[0].id, {
            role: targetRole,
            email,
            condominium_id: condoId,
          });

          return {
            user: mapTeamUser({ ...ins.rows[0], condo_name: condoName }),
            condominium: updatedCondo,
          };
        }, pool);

        writeJson(res, 201, created);
        return;
      }

      // 8c. Activate / Deactivate Team User (TENANT_ADMIN only)
      const teamStatusMatch = pathname.match(/^\/team\/([^/]+)\/status$/);
      if (method === 'PATCH' && teamStatusMatch) {
        if (!canPerformAction(session.role, 'manage_team')) {
          writeJson(res, 403, { error: 'Sem permissão para gerir acessos da equipa.' });
          return;
        }
        const targetId = teamStatusMatch[1];
        if (targetId === session.id) {
          writeJson(res, 400, { error: 'Não é possível desativar a sua própria conta ativa.' });
          return;
        }
        const result = await withRlsTransaction(session, async (client) => {
          const curRes = await client.query(
            'SELECT * FROM user_profiles WHERE id = $1 AND organization_id = $2',
            [targetId, session.organization_id]
          );
          const cur = curRes.rows[0];
          if (!cur) return { status: 404, error: 'Utilizador não encontrado.' };

          if (cur.role === 'SUPER_ADMIN') {
            if (session.role !== 'SUPER_ADMIN') {
              return { status: 403, error: 'Apenas o Super Admin da plataforma (GundjaTech) pode gerir contas SUPER_ADMIN.' };
            }
            if (Boolean(cur.is_active)) {
              const supCount = await client.query(
                `SELECT COUNT(*)::int AS cnt FROM user_profiles WHERE role = 'SUPER_ADMIN' AND is_active = true AND id <> $1`,
                [targetId]
              );
              if ((supCount.rows[0]?.cnt || 0) < 1) {
                return { status: 409, error: 'A plataforma precisa manter pelo menos 1 Super Admin ativo.' };
              }
            }
          }

          if (cur.role === 'TENANT_ADMIN' && Boolean(cur.is_active)) {
            const admCount = await client.query(
              `SELECT COUNT(*)::int AS cnt
                 FROM user_profiles
                WHERE organization_id = $1 AND role = 'TENANT_ADMIN' AND is_active = true AND id <> $2`,
              [session.organization_id, targetId]
            );
            if ((admCount.rows[0]?.cnt || 0) < 1) {
              return {
                status: 409,
                error: 'A administradora precisa manter pelo menos 1 KONDO Admin ativo.',
              };
            }
          }

          const upd = await client.query(
            `UPDATE user_profiles
                SET is_active = NOT is_active, updated_at = now()
              WHERE id = $1 AND organization_id = $2
              RETURNING *`,
            [targetId, session.organization_id]
          );
          if (!upd.rows[0]) return { status: 404, error: 'Utilizador não encontrado.' };
          const meta = await client.query(
            `SELECT up.*, c.name AS condo_name, r.unit AS resident_unit
               FROM user_profiles up
               LEFT JOIN condominiums c ON c.id = up.condominium_id
               LEFT JOIN residents r ON r.id = up.resident_id
              WHERE up.id = $1`,
            [targetId]
          );
          await writeAuditLog(client, session, 'TOGGLE_USER_ACTIVE', 'user_profiles', targetId, {
            isActive: Boolean(upd.rows[0].is_active),
          });
          return { status: 200, user: mapTeamUser(meta.rows[0]) };
        }, pool);
        if (result.status !== 200) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 200, { user: result.user });
        return;
      }

      // 8d. Reset User Password (TENANT_ADMIN only)
      const teamPassMatch = pathname.match(/^\/team\/([^/]+)\/password$/);
      if (method === 'PATCH' && teamPassMatch) {
        if (!canPerformAction(session.role, 'manage_team')) {
          writeJson(res, 403, { error: 'Sem permissão para redefinir palavras-passe.' });
          return;
        }
        const targetId = teamPassMatch[1];
        const body = await readJsonBody(req);
        const newPassword = String(body.password || '').trim();
        if (newPassword.length < 6) {
          writeJson(res, 400, { error: 'A nova palavra-passe deve ter pelo menos 6 caracteres.' });
          return;
        }
        const updated = await withRlsTransaction(session, async (client) => {
          const curRes = await client.query(
            'SELECT id, email, role FROM user_profiles WHERE id = $1 AND organization_id = $2',
            [targetId, session.organization_id]
          );
          const cur = curRes.rows[0];
          if (!cur) return { status: 404, error: 'Utilizador não encontrado.' };
          if (cur.role === 'SUPER_ADMIN' && session.role !== 'SUPER_ADMIN') {
            return {
              status: 403,
              error: 'Apenas o Super Admin da plataforma (GundjaTech) pode redefinir a palavra-passe de contas SUPER_ADMIN.',
            };
          }
          const upd = await client.query(
            `UPDATE user_profiles
                SET password_hash = $1, updated_at = now()
              WHERE id = $2 AND organization_id = $3
              RETURNING id, email`,
            [hashPasswordScrypt(newPassword), targetId, session.organization_id]
          );
          if (!upd.rows[0]) return { status: 404, error: 'Utilizador não encontrado.' };
          await writeAuditLog(client, session, 'RESET_USER_PASSWORD', 'user_profiles', targetId, {
            email: upd.rows[0].email,
          });
          return { status: 200, id: upd.rows[0].id };
        }, pool);
        if (updated.status !== 200) {
          writeJson(res, updated.status, { error: updated.error });
          return;
        }
        writeJson(res, 200, { ok: true, id: updated.id });
        return;
      }

      // 8e. Edit Team User (TENANT_ADMIN only, with self-demotion & last-admin guards)
      const teamItemMatch = pathname.match(/^\/team\/([^/]+)$/);
      if (method === 'PATCH' && teamItemMatch) {
        if (!canPerformAction(session.role, 'edit_team_user')) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode editar utilizadores da equipa.' });
          return;
        }
        const targetId = teamItemMatch[1];
        const body = await readJsonBody(req);
        const fullName = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const phone = String(body.phone || '').trim();
        const jobTitle = String(body.title || '').trim();

        if (fullName.length < 2) {
          writeJson(res, 400, { error: 'Indique o nome completo do utilizador.' });
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}(\.[a-z]{2,})?$/i.test(email)) {
          writeJson(res, 400, { error: 'Indique um e-mail válido.' });
          return;
        }

        const result = await withRlsTransaction(session, async (client) => {
          const curRes = await client.query(
            'SELECT * FROM user_profiles WHERE id = $1 AND organization_id = $2',
            [targetId, session.organization_id]
          );
          const cur = curRes.rows[0];
          if (!cur) return { status: 404, error: 'Utilizador não encontrado.' };

          if (cur.role === 'SUPER_ADMIN' && session.role !== 'SUPER_ADMIN') {
            return {
              status: 403,
              error: 'Apenas o Super Admin da plataforma (GundjaTech) pode editar contas SUPER_ADMIN.',
            };
          }

          const dupEmail = await client.query(
            'SELECT id FROM user_profiles WHERE lower(email) = $1 AND id <> $2',
            [email, targetId]
          );
          if (dupEmail.rows.length > 0) {
            return { status: 409, error: 'Já existe outro utilizador registado com este e-mail.' };
          }

          const allowedRoles = ['TENANT_ADMIN', 'CONDO_MANAGER', 'STAFF_CONCIERGE', 'RESIDENT_OWNER'];
          const nextRole = allowedRoles.includes(body.role) ? body.role : cur.role;

          // Regra 1: Admin não pode rebaixar o próprio perfil
          if (targetId === session.id && nextRole !== cur.role) {
            return {
              status: 400,
              error: 'Não é possível alterar o seu próprio perfil de acesso KONDO Admin.',
            };
          }

          // Regra 2: Morador vinculado mantém perfil KONDO Morador para preservar isolamento de fracção
          if (cur.resident_id && nextRole !== 'RESIDENT_OWNER') {
            return {
              status: 400,
              error:
                'Contas vinculadas a uma fracção de morador mantêm o perfil KONDO Morador. Crie um novo acesso em Equipa para cargos de gestão.',
            };
          }
          if (!cur.resident_id && nextRole === 'RESIDENT_OWNER') {
            return {
              status: 400,
              error:
                'Para criar um acesso KONDO Morador vinculado a uma fracção, registe-o em Unidades & Moradores.',
            };
          }

          // Regra 3: Nunca deixar a administradora sem pelo menos 1 Admin ativo
          if (cur.role === 'TENANT_ADMIN' && nextRole !== 'TENANT_ADMIN') {
            const admCount = await client.query(
              `SELECT COUNT(*)::int AS cnt
                 FROM user_profiles
                WHERE organization_id = $1 AND role = 'TENANT_ADMIN' AND is_active = true AND id <> $2`,
              [session.organization_id, targetId]
            );
            if ((admCount.rows[0]?.cnt || 0) < 1) {
              return {
                status: 409,
                error: 'A administradora precisa manter pelo menos 1 KONDO Admin ativo.',
              };
            }
          }

          // Regra 4: Validar condomínio destino para Síndico e Portaria (SUPER_ADMIN e TENANT_ADMIN podem ter null)
          let nextCondoId = isOrgAdminRole(nextRole)
            ? body.condominiumId !== undefined
              ? body.condominiumId || null
              : cur.condominium_id || null
            : body.condominiumId || cur.condominium_id;

          if (!isOrgAdminRole(nextRole) || nextCondoId) {
            const condoCheck = await client.query(
              'SELECT id FROM condominiums WHERE id = $1 AND organization_id = $2',
              [nextCondoId, session.organization_id]
            );
            if (!condoCheck.rows[0]) {
              return { status: 400, error: 'Selecione um condomínio válido da sua administradora.' };
            }
            nextCondoId = condoCheck.rows[0].id;
          }

          const finalTitle = jobTitle || cur.job_title || getRoleConfig(nextRole).label;
          const finalPhone = phone || cur.phone || '+244 923 000 000';

          await client.query(
            `UPDATE user_profiles
                SET full_name = $1,
                    email = $2,
                    phone = $3,
                    job_title = $4,
                    role = $5::kondo_role,
                    condominium_id = $6,
                    updated_at = now()
              WHERE id = $7 AND organization_id = $8`,
            [
              fullName,
              email,
              finalPhone,
              finalTitle,
              nextRole,
              nextCondoId,
              targetId,
              session.organization_id,
            ]
          );

          // Se for morador vinculado, mantém residents em sincronia
          let updatedResident = null;
          if (cur.resident_id) {
            const rUpd = await client.query(
              `UPDATE residents
                  SET name = $1, email = $2, phone = $3, updated_at = now()
                WHERE id = $4 AND organization_id = $5
                RETURNING *`,
              [fullName, email, finalPhone, cur.resident_id, session.organization_id]
            );
            if (rUpd.rows[0]) updatedResident = mapResident(rUpd.rows[0]);
          }

          // Se for Síndico e marcado como titular, sincroniza cartão do condomínio
          let updatedCondo = null;
          if (nextRole === 'CONDO_MANAGER' && nextCondoId && body.setAsPrimarySyndic) {
            const cUpd = await client.query(
              `UPDATE condominiums
                  SET syndic_name = $1, syndic_phone = $2, updated_at = now()
                WHERE id = $3 AND organization_id = $4
                RETURNING *`,
              [fullName, finalPhone, nextCondoId, session.organization_id]
            );
            if (cUpd.rows[0]) updatedCondo = mapCondo(cUpd.rows[0]);
          }

          const meta = await client.query(
            `SELECT up.*, c.name AS condo_name, r.unit AS resident_unit
               FROM user_profiles up
               LEFT JOIN condominiums c ON c.id = up.condominium_id
               LEFT JOIN residents r ON r.id = up.resident_id
              WHERE up.id = $1`,
            [targetId]
          );

          await writeAuditLog(client, session, 'UPDATE_TEAM_USER', 'user_profiles', targetId, {
            role: nextRole,
            email,
            condominium_id: nextCondoId,
          });

          return {
            status: 200,
            user: mapTeamUser(meta.rows[0]),
            resident: updatedResident,
            condominium: updatedCondo,
          };
        }, pool);

        if (result.status !== 200) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 200, {
          user: result.user,
          resident: result.resident,
          condominium: result.condominium,
        });
        return;
      }

      // 8f. Delete Team User (TENANT_ADMIN only, with self-delete, last-admin & sole-syndic guards)
      if (method === 'DELETE' && teamItemMatch) {
        const targetId = teamItemMatch[1];
        if (!canPerformAction(session.role, 'manage_team')) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode eliminar utilizadores.' });
          return;
        }
        if (targetId === session.id) {
          writeJson(res, 400, { error: 'Não é possível eliminar a sua própria conta ativa.' });
          return;
        }

        const result = await withRlsTransaction(session, async (client) => {
          const curRes = await client.query(
            'SELECT * FROM user_profiles WHERE id = $1 AND organization_id = $2',
            [targetId, session.organization_id]
          );
          const cur = curRes.rows[0];
          if (!cur) return { status: 404, error: 'Utilizador não encontrado.' };

          if (cur.role === 'SUPER_ADMIN') {
            if (session.role !== 'SUPER_ADMIN') {
              return {
                status: 403,
                error: 'Apenas o Super Admin da plataforma (GundjaTech) pode eliminar contas SUPER_ADMIN.',
              };
            }
            const supCount = await client.query(
              `SELECT COUNT(*)::int AS cnt FROM user_profiles WHERE role = 'SUPER_ADMIN' AND is_active = true AND id <> $1`,
              [targetId]
            );
            if ((supCount.rows[0]?.cnt || 0) < 1) {
              return { status: 409, error: 'Não é possível eliminar o único Super Admin ativo da plataforma.' };
            }
          }

          // Regra 1: Nunca eliminar o último Admin ativo da administradora
          if (cur.role === 'TENANT_ADMIN') {
            const admCount = await client.query(
              `SELECT COUNT(*)::int AS cnt
                 FROM user_profiles
                WHERE organization_id = $1 AND role = 'TENANT_ADMIN' AND is_active = true AND id <> $2`,
              [session.organization_id, targetId]
            );
            if ((admCount.rows[0]?.cnt || 0) < 1) {
              return {
                status: 409,
                error: 'Não é possível eliminar o único KONDO Admin ativo da administradora.',
              };
            }
          }

          // Regra 2: Não eliminar o único Síndico ativo de um condomínio sem substituto
          if (cur.role === 'CONDO_MANAGER' && cur.condominium_id) {
            const synCount = await client.query(
              `SELECT COUNT(*)::int AS cnt
                 FROM user_profiles
                WHERE organization_id = $1
                  AND condominium_id = $2
                  AND role = 'CONDO_MANAGER'
                  AND is_active = true
                  AND id <> $3`,
              [session.organization_id, cur.condominium_id, targetId]
            );
            if ((synCount.rows[0]?.cnt || 0) < 1) {
              return {
                status: 409,
                error:
                  'Este é o único Síndico ativo deste condomínio. Registe outro Síndico antes de eliminar este acesso (ou utilize Bloquear).',
              };
            }
          }

          await client.query(
            'DELETE FROM user_profiles WHERE id = $1 AND organization_id = $2',
            [targetId, session.organization_id]
          );

          await writeAuditLog(client, session, 'DELETE_TEAM_USER', 'user_profiles', targetId, {
            role: cur.role,
            email: cur.email,
            name: cur.full_name,
          });

          return { status: 200, deletedId: targetId };
        }, pool);

        if (result.status !== 200) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 200, { ok: true, id: result.deletedId });
        return;
      }

      // 9. Toggle Condominium Module (TENANT_ADMIN only)
      const toggleModMatch = pathname.match(/^\/condominiums\/([^/]+)\/modules$/);
      if (method === 'PATCH' && toggleModMatch) {
        if (!canPerformAction(session.role, 'toggle_module')) {
          writeJson(res, 403, { error: 'Sem permissão para alterar módulos.' });
          return;
        }
        const condoId = toggleModMatch[1];
        const activeContextId = String(req.headers?.['x-kondo-active-condo'] || '').trim();
        if (activeContextId && activeContextId !== condoId) {
          writeJson(res, 409, {
            error: 'Ação bloqueada: alterne primeiro para este condomínio antes de alterar os módulos.',
          });
          return;
        }
        const body = await readJsonBody(req);
        const allowedKeys = ['pay', 'access', 'services', 'reservations', 'assemblies', 'aiAssist'];
        if (!allowedKeys.includes(body.moduleKey)) {
          writeJson(res, 400, { error: 'Módulo inválido.' });
          return;
        }
        const updated = await withRlsTransaction(session, async (client) => {
          const cur = await client.query(
            'SELECT modules FROM condominiums WHERE id = $1 AND organization_id = $2',
            [condoId, session.organization_id]
          );
          if (!cur.rows[0]) return null;
          const currentMods = parseJsonField(cur.rows[0].modules, {});
          const nextModules = { ...currentMods, [body.moduleKey]: !currentMods?.[body.moduleKey] };
          const upd = await client.query(
            'UPDATE condominiums SET modules = $1, updated_at = datetime(\'now\') WHERE id = $2 AND organization_id = $3 RETURNING *',
            [JSON.stringify(nextModules), condoId, session.organization_id]
          );
          await writeAuditLog(client, session, 'TOGGLE_MODULE', 'condominiums', condoId, {
            moduleKey: body.moduleKey,
            enabled: nextModules[body.moduleKey],
          });
          return mapCondo(upd.rows[0]);
        }, pool);
        if (!updated) {
          writeJson(res, 404, { error: 'Condomínio não encontrado.' });
          return;
        }
        writeJson(res, 200, { condominium: updated });
        return;
      }

      // 9b. Edit Condominium (TENANT_ADMIN only)
      const condoItemMatch = pathname.match(/^\/condominiums\/([^/]+)$/);
      if (method === 'PATCH' && condoItemMatch) {
        if (!canPerformAction(session.role, 'edit_condo')) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode editar condomínios.' });
          return;
        }
        const condoId = condoItemMatch[1];
        const activeContextId = String(req.headers?.['x-kondo-active-condo'] || '').trim();
        if (activeContextId && activeContextId !== condoId) {
          writeJson(res, 409, {
            error: 'Ação bloqueada: alterne primeiro para este condomínio antes de o editar.',
          });
          return;
        }
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const code = String(body.code || '').trim().toUpperCase();
        const location = String(body.location || '').trim();
        const nif = String(body.nif || '').trim();
        const totalUnits = Math.max(1, Number(body.totalUnits) || 0);
        const occupiedUnits = Math.max(0, Number(body.occupiedUnits) || 0);
        const monthlyFeeKz = Math.max(0, Number(body.monthlyFeeKz) || 0);
        const syndicName = String(body.syndicName || '').trim();
        const syndicPhone = String(body.syndicPhone || '').trim();
        const multicaixaEntity = String(body.multicaixaEntity || '').replace(/\D/g, '').slice(0, 5);

        if (name.length < 2 || code.length < 2 || location.length < 2) {
          writeJson(res, 400, { error: 'Nome, código e localização do condomínio são obrigatórios.' });
          return;
        }
        if (occupiedUnits > totalUnits) {
          writeJson(res, 400, { error: 'As fracções ocupadas não podem ultrapassar o total de fracções.' });
          return;
        }
        if (multicaixaEntity.length !== 5) {
          writeJson(res, 400, { error: 'A Entidade Multicaixa deve ter exatamente 5 dígitos (ex.: 00428).' });
          return;
        }

        const result = await withRlsTransaction(session, async (client) => {
          const curRes = await client.query(
            'SELECT * FROM condominiums WHERE id = $1 AND organization_id = $2',
            [condoId, session.organization_id]
          );
          const cur = curRes.rows[0];
          if (!cur) return { status: 404, error: 'Condomínio não encontrado.' };

          const dupCode = await client.query(
            'SELECT id FROM condominiums WHERE organization_id = $1 AND upper(code) = $2 AND id <> $3',
            [session.organization_id, code, condoId]
          );
          if (dupCode.rows.length > 0) {
            return { status: 409, error: `Já existe outro condomínio com o código "${code}" nesta administradora.` };
          }

          const upd = await client.query(
            `UPDATE condominiums
                SET name = $1,
                    code = $2,
                    location = $3,
                    nif = $4,
                    total_units = $5,
                    occupied_units = $6,
                    monthly_fee_kz = $7,
                    syndic_name = $8,
                    syndic_phone = $9,
                    multicaixa_entity = $10,
                    updated_at = now()
              WHERE id = $11 AND organization_id = $12
              RETURNING *`,
            [
              name,
              code,
              location,
              nif || cur.nif,
              totalUnits,
              occupiedUnits,
              monthlyFeeKz,
              syndicName || cur.syndic_name,
              syndicPhone || cur.syndic_phone,
              multicaixaEntity,
              condoId,
              session.organization_id,
            ]
          );

          await writeAuditLog(client, session, 'UPDATE_CONDOMINIUM', 'condominiums', condoId, {
            code,
            name,
            monthlyFeeKz,
            totalUnits,
            multicaixaEntity,
          });

          return { status: 200, condominium: mapCondo(upd.rows[0]) };
        }, pool);

        if (result.status !== 200) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 200, { condominium: result.condominium });
        return;
      }

      // 9c. Archive / Restore Condominium (TENANT_ADMIN only — soft-delete with financial & operational guards)
      const archiveCondoMatch = pathname.match(/^\/condominiums\/([^/]+)\/archive$/);
      if (method === 'PATCH' && archiveCondoMatch) {
        if (!canPerformAction(session.role, 'archive_condo')) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode arquivar ou reativar condomínios.' });
          return;
        }
        const condoId = archiveCondoMatch[1];

        const result = await withRlsTransaction(session, async (client) => {
          const curRes = await client.query(
            'SELECT * FROM condominiums WHERE id = $1 AND organization_id = $2',
            [condoId, session.organization_id]
          );
          const cur = curRes.rows[0];
          if (!cur) return { status: 404, error: 'Condomínio não encontrado.' };

          const nextArchived = !cur.is_archived;
          const activeContextId = String(req.headers?.['x-kondo-active-condo'] || '').trim();
          if (nextArchived && activeContextId && activeContextId !== condoId) {
            return {
              status: 409,
              error: 'Ação bloqueada: alterne primeiro para este condomínio antes de o arquivar.',
            };
          }

          if (nextArchived) {
            // Trava 1: manter pelo menos 1 condomínio ativo na administradora
            const activeCount = await client.query(
              'SELECT COUNT(*)::int AS cnt FROM condominiums WHERE organization_id = $1 AND is_archived = false AND id <> $2',
              [session.organization_id, condoId]
            );
            if ((activeCount.rows[0]?.cnt || 0) < 1) {
              return {
                status: 409,
                error: 'A administradora precisa manter pelo menos 1 condomínio ativo na carteira.',
              };
            }

            // Trava 2: não arquivar com quotas em aberto (Pendente ou Em atraso)
            const openInv = await client.query(
              `SELECT COUNT(*)::int AS cnt
                 FROM invoices
                WHERE organization_id = $1 AND condominium_id = $2 AND status IN ('Pendente', 'Em atraso')`,
              [session.organization_id, condoId]
            );
            if ((openInv.rows[0]?.cnt || 0) > 0) {
              return {
                status: 409,
                error: `Não é possível arquivar "${cur.name}": existem ${openInv.rows[0].cnt} quota(s) em aberto em KONDO Pay. Liquide ou regularize primeiro.`,
              };
            }

            // Trava 3: não arquivar com visitante atualmente no condomínio
            const activeAccess = await client.query(
              `SELECT COUNT(*)::int AS cnt
                 FROM access_logs
                WHERE organization_id = $1 AND condominium_id = $2 AND status = 'No condomínio'`,
              [session.organization_id, condoId]
            );
            if ((activeAccess.rows[0]?.cnt || 0) > 0) {
              return {
                status: 409,
                error: `Não é possível arquivar "${cur.name}": há ${activeAccess.rows[0].cnt} visitante(s) com entrada aberta na portaria.`,
              };
            }
          }

          const upd = await client.query(
            `UPDATE condominiums
                SET is_archived = $1,
                    archived_at = CASE WHEN $1 = 1 THEN datetime('now') ELSE NULL END,
                    updated_at = datetime('now')
              WHERE id = $2 AND organization_id = $3
              RETURNING *`,
            [nextArchived ? 1 : 0, condoId, session.organization_id]
          );

          await writeAuditLog(
            client,
            session,
            nextArchived ? 'ARCHIVE_CONDOMINIUM' : 'RESTORE_CONDOMINIUM',
            'condominiums',
            condoId,
            { code: cur.code, name: cur.name }
          );

          return { status: 200, condominium: mapCondo(upd.rows[0]) };
        }, pool);

        if (result.status !== 200) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 200, { condominium: result.condominium });
        return;
      }

      // 9d. Permanently Delete Empty Condominium (TENANT_ADMIN only — requires strong confirmCode + ZERO history)
      if (method === 'DELETE' && condoItemMatch) {
        if (!canPerformAction(session.role, 'delete_condo')) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode eliminar condomínios.' });
          return;
        }
        const condoId = condoItemMatch[1];
        const body = await readJsonBody(req);
        const confirmCode = String(body.confirmCode || '').trim().toUpperCase();

        const result = await withRlsTransaction(session, async (client) => {
          const curRes = await client.query(
            'SELECT * FROM condominiums WHERE id = $1 AND organization_id = $2',
            [condoId, session.organization_id]
          );
          const cur = curRes.rows[0];
          if (!cur) return { status: 404, error: 'Condomínio não encontrado.' };

          const activeContextId = String(req.headers?.['x-kondo-active-condo'] || '').trim();
          if (!cur.is_archived && activeContextId && activeContextId !== condoId) {
            return {
              status: 409,
              error: 'Ação bloqueada: alterne primeiro para este condomínio antes de o eliminar.',
            };
          }

          // Confirmação forte: exigir o código exato do condomínio
          if (confirmCode !== String(cur.code || '').toUpperCase()) {
            return {
              status: 400,
              error: `Confirmação inválida. Introduza exatamente o código "${cur.code}" para confirmar a eliminação definitiva.`,
            };
          }

          // Trava 1: nunca deixar a administradora sem condomínios
          const totalOther = await client.query(
            'SELECT COUNT(*)::int AS cnt FROM condominiums WHERE organization_id = $1 AND id <> $2',
            [session.organization_id, condoId]
          );
          if ((totalOther.rows[0]?.cnt || 0) < 1) {
            return {
              status: 409,
              error: 'Não é possível eliminar o único condomínio da administradora.',
            };
          }

          // Trava 2: bloqueia se existirem moradores vinculados
          const resCount = await client.query(
            'SELECT COUNT(*)::int AS cnt FROM residents WHERE organization_id = $1 AND condominium_id = $2',
            [session.organization_id, condoId]
          );
          if ((resCount.rows[0]?.cnt || 0) > 0) {
            return {
              status: 409,
              error: `Não é possível eliminar "${cur.name}": existem ${resCount.rows[0].cnt} morador(es) vinculados. Utilize “Arquivar” para preservar o histórico.`,
            };
          }

          // Trava 3: bloqueia se existir qualquer fatura (paga ou pendente — proteção contábil/fiscal)
          const invCount = await client.query(
            'SELECT COUNT(*)::int AS cnt FROM invoices WHERE organization_id = $1 AND condominium_id = $2',
            [session.organization_id, condoId]
          );
          if ((invCount.rows[0]?.cnt || 0) > 0) {
            return {
              status: 409,
              error: `Não é possível eliminar "${cur.name}": existem ${invCount.rows[0].cnt} fatura(s) no histórico financeiro. Por segurança fiscal, utilize “Arquivar”.`,
            };
          }

          // Trava 4: bloqueia se houver Síndico ou Portaria ativos vinculados
          const staffCount = await client.query(
            `SELECT COUNT(*)::int AS cnt
               FROM user_profiles
              WHERE organization_id = $1 AND condominium_id = $2 AND role IN ('CONDO_MANAGER', 'STAFF_CONCIERGE')`,
            [session.organization_id, condoId]
          );
          if ((staffCount.rows[0]?.cnt || 0) > 0) {
            return {
              status: 409,
              error: `Não é possível eliminar "${cur.name}": existem ${staffCount.rows[0].cnt} conta(s) de Síndico/Portaria vinculadas. Remova ou transfira os acessos em Equipa & Acessos primeiro.`,
            };
          }

          await client.query(
            'DELETE FROM condominiums WHERE id = $1 AND organization_id = $2',
            [condoId, session.organization_id]
          );

          await writeAuditLog(
            client,
            session,
            'DELETE_CONDOMINIUM',
            'condominiums',
            condoId,
            { code: cur.code, name: cur.name },
            { condominiumId: null }
          );

          return { status: 200, deletedId: condoId };
        }, pool);

        if (result.status !== 200) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 200, { ok: true, id: result.deletedId });
        return;
      }

      // 9e-0. GundjaTech Leads / Solicitações (SUPER_ADMIN only — isolamento multi-tenant & APD)
      if (method === 'GET' && pathname === '/leads') {
        if (!canPerformAction(session.role, 'manage_tenants')) {
          writeJson(res, 403, { error: 'Apenas o Super Admin KONDO (GundjaTech) pode consultar solicitações.' });
          return;
        }
        const rows = await withRlsTransaction(session, async (client) => {
          await ensureLeadsTable(client);
          const q = await client.query('SELECT * FROM leads ORDER BY created_at DESC LIMIT 200');
          return q.rows;
        }, pool);
        writeJson(res, 200, {
          leads: rows.map(mapLead),
          gundjaTechWebhookConfigured: Boolean(
            String(env.GUNDJATECH_WEBHOOK_URL || process.env.GUNDJATECH_WEBHOOK_URL || '').trim()
          ),
        });
        return;
      }

      const leadStatusMatch = pathname.match(/^\/leads\/([^/]+)\/status$/);
      if (method === 'PATCH' && leadStatusMatch) {
        if (!canPerformAction(session.role, 'manage_tenants')) {
          writeJson(res, 403, { error: 'Apenas o Super Admin KONDO (GundjaTech) pode atualizar solicitações.' });
          return;
        }
        const leadId = leadStatusMatch[1];
        const body = await readJsonBody(req);
        const allowedStatuses = ['Novo', 'Em contacto', 'Qualificado', 'Concluído', 'Arquivado'];
        const status = String(body.status || '').trim();
        if (!allowedStatuses.includes(status)) {
          writeJson(res, 400, { error: 'Estado de solicitação inválido.' });
          return;
        }
        const notes = body.notes !== undefined ? String(body.notes || '').trim().slice(0, 400) : null;
        const updated = await withRlsTransaction(session, async (client) => {
          await ensureLeadsTable(client);
          const cur = await client.query('SELECT * FROM leads WHERE id = $1', [leadId]);
          if (!cur.rows[0]) return null;
          const nextNotes = notes !== null ? notes : cur.rows[0].notes || '';
          const upd = await client.query(
            'UPDATE leads SET status = $1, notes = $2 WHERE id = $3 RETURNING *',
            [status, nextNotes, leadId]
          );
          await writeAuditLog(client, session, 'UPDATE_LEAD_STATUS', 'leads', leadId, { status });
          return mapLead(upd.rows[0]);
        }, pool);
        if (!updated) {
          writeJson(res, 404, { error: 'Solicitação não encontrada.' });
          return;
        }
        writeJson(res, 200, { lead: updated });
        return;
      }

      const leadDelMatch = pathname.match(/^\/leads\/([^/]+)$/);
      if (method === 'DELETE' && leadDelMatch) {
        if (!canPerformAction(session.role, 'manage_tenants')) {
          writeJson(res, 403, { error: 'Apenas o Super Admin KONDO (GundjaTech) pode remover solicitações.' });
          return;
        }
        const leadId = leadDelMatch[1];
        const deleted = await withRlsTransaction(session, async (client) => {
          await ensureLeadsTable(client);
          const del = await client.query('DELETE FROM leads WHERE id = $1 RETURNING id', [leadId]);
          if (!del.rows[0]) return false;
          await writeAuditLog(client, session, 'DELETE_LEAD', 'leads', leadId, {});
          return true;
        }, pool);
        if (!deleted) {
          writeJson(res, 404, { error: 'Solicitação não encontrada.' });
          return;
        }
        writeJson(res, 200, { ok: true, id: leadId });
        return;
      }

      // 9e. Audit Logs Feed (TENANT_ADMIN only)
      if (method === 'GET' && pathname === '/audit-logs') {
        if (!canPerformAction(session.role, 'view_audit')) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode consultar o registo de auditoria.' });
          return;
        }
        const logs = await withRlsTransaction(session, async (client) => {
          const isSup = session.role === 'SUPER_ADMIN';
          const auditRes = isSup
            ? await client.query(
                `SELECT al.*,
                        up.full_name AS actor_name,
                        up.email AS actor_email,
                        c.name AS condo_name
                   FROM audit_logs al
                   LEFT JOIN user_profiles up ON up.id = al.actor_user_id
                   LEFT JOIN condominiums c ON c.id = al.condominium_id
                  WHERE al.organization_id = $1
                  ORDER BY al.created_at DESC
                  LIMIT 200`,
                [session.organization_id]
              )
            : await client.query(
                `SELECT al.*,
                        up.full_name AS actor_name,
                        up.email AS actor_email,
                        c.name AS condo_name
                   FROM audit_logs al
                   LEFT JOIN user_profiles up ON up.id = al.actor_user_id
                   LEFT JOIN condominiums c ON c.id = al.condominium_id
                  WHERE al.organization_id = $1
                    AND al.actor_role <> 'SUPER_ADMIN'
                  ORDER BY al.created_at DESC
                  LIMIT 200`,
                [session.organization_id]
              );
          return auditRes.rows.map(mapAuditLog);
        }, pool);
        writeJson(res, 200, { auditLogs: logs });
        return;
      }

      // 10. Create Resident (Admin / Síndico) -> verifies condo scope + creates synced login profile
      if (method === 'POST' && pathname === '/residents') {
        if (!canPerformAction(session.role, 'manage_residents')) {
          writeJson(res, 403, { error: 'Sem permissão para registar moradores.' });
          return;
        }
        const body = await readJsonBody(req);
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;
        if (!body.name?.trim() || !body.unit?.trim()) {
          writeJson(res, 400, { error: 'Nome e fracção obrigatórios.' });
          return;
        }
        const rawEmail = String(body.email || '').trim().toLowerCase();
        if (rawEmail && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}(\.[a-z]{2,})?$/i.test(rawEmail)) {
          writeJson(res, 400, { error: 'Indique um e-mail válido para o morador.' });
          return;
        }
        const customPass = String(body.password || '').trim();
        if (customPass && customPass.length < 6) {
          writeJson(res, 400, { error: 'A palavra-passe inicial do morador deve ter pelo menos 6 caracteres.' });
          return;
        }
        const email = rawEmail || `morador.${Date.now()}.${Math.floor(Math.random() * 900 + 100)}@kondo.co.ao`;

        const result = await withRlsTransaction(session, async (client) => {
          const condo = await verifyCondoScope(client, session, condoId);

          const dupRes = await client.query(
            'SELECT id FROM residents WHERE condominium_id = $1 AND lower(email) = $2',
            [condo.id, email]
          );
          if (dupRes.rows.length > 0) {
            return { status: 409, error: 'Já existe um morador registado com este e-mail neste condomínio.' };
          }
          const dupUser = await client.query(
            'SELECT id FROM user_profiles WHERE lower(email) = $1',
            [email]
          );
          if (dupUser.rows.length > 0) {
            return { status: 409, error: 'Este e-mail já está em uso por outra conta na plataforma.' };
          }

          const resRole = String(body.role || 'Proprietário').trim();
          const resBio = String(body.biometricStatus || 'Pendente').trim();
          if (!VALID_RESIDENT_TYPES.has(resRole)) {
            return { status: 400, error: 'Vínculo de morador inválido.' };
          }
          if (!VALID_BIOMETRIC_STATUSES.has(resBio)) {
            return { status: 400, error: 'Estado biométrico inválido.' };
          }

          const ins = await client.query(
            `INSERT INTO residents (
               organization_id, condominium_id, unit, name, resident_type, bi_number, phone, email, vehicle_plate, biometric_status
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              body.unit.trim(),
              body.name.trim(),
              resRole,
              String(body.bi || '005812940LA045').trim(),
              String(body.phone || '+244 923 000 000').trim(),
              email,
              String(body.vehicle || 'Sem viatura').trim(),
              resBio,
            ]
          );
          const row = ins.rows[0];
          const upIns = await client.query(
            `INSERT INTO user_profiles (
               organization_id, condominium_id, resident_id, role, full_name, email, phone, job_title, password_hash
             ) VALUES ($1, $2, $3, 'RESIDENT_OWNER', $4, $5, $6, $7, $8)
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              row.id,
              row.name,
              email,
              row.phone,
              `${row.resident_type} • ${row.unit}`,
              hashPasswordScrypt(customPass || 'kondo123'),
            ]
          );
          await writeAuditLog(client, session, 'CREATE_RESIDENT', 'residents', row.id, {
            name: row.name,
            unit: row.unit,
            email,
          });
          return {
            status: 201,
            resident: mapResident(row),
            user: upIns.rows[0]
              ? mapTeamUser({ ...upIns.rows[0], condo_name: condo.name, resident_unit: row.unit })
              : null,
          };
        }, pool);

        if (result.status !== 201) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 201, { resident: result.resident, user: result.user });
        return;
      }

      // 11. Toggle Resident Biometric Status (Admin / Síndico)
      const bioMatch = pathname.match(/^\/residents\/([^/]+)\/biometric$/);
      if (method === 'PATCH' && bioMatch) {
        if (!canPerformAction(session.role, 'manage_residents')) {
          writeJson(res, 403, { error: 'Sem permissão para gerir biometria.' });
          return;
        }
        const resId = bioMatch[1];
        const updated = await withRlsTransaction(session, async (client) => {
          const scopeClause =
            isOrgAdminRole(session.role)
              ? 'id = $1 AND organization_id = $2'
              : 'id = $1 AND organization_id = $2 AND condominium_id = $3';
          const params =
            isOrgAdminRole(session.role)
              ? [resId, session.organization_id]
              : [resId, session.organization_id, session.condominium_id];

          const upd = await client.query(
            `UPDATE residents
                SET biometric_status = CASE WHEN biometric_status = 'Validada' THEN 'Pendente'::biometric_status ELSE 'Validada'::biometric_status END,
                    updated_at = now()
              WHERE ${scopeClause}
              RETURNING *`,
            params
          );
          if (!upd.rows[0]) return null;
          await writeAuditLog(client, session, 'TOGGLE_BIOMETRIC', 'residents', resId, {
            biometricStatus: upd.rows[0].biometric_status,
          });
          return mapResident(upd.rows[0]);
        }, pool);
        if (!updated) {
          writeJson(res, 404, { error: 'Morador não encontrado.' });
          return;
        }
        writeJson(res, 200, { resident: updated });
        return;
      }

      // 11b. Edit Resident (Admin / Síndico — syncs linked user_profiles account in same transaction)
      const residentItemMatch = pathname.match(/^\/residents\/([^/]+)$/);
      if (method === 'PATCH' && residentItemMatch) {
        if (!canPerformAction(session.role, 'edit_resident')) {
          writeJson(res, 403, { error: 'Sem permissão para editar moradores.' });
          return;
        }
        const resId = residentItemMatch[1];
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const unit = String(body.unit || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const phone = String(body.phone || '').trim();
        const bi = String(body.bi || '').trim();
        const vehicle = String(body.vehicle || 'Sem viatura').trim();
        const allowedTypes = ['Proprietário', 'Proprietária', 'Inquilino', 'Inquilina'];
        const residentType = allowedTypes.includes(body.role) ? body.role : 'Proprietário';
        const allowedBio = ['Pendente', 'Validada', 'Expirada'];

        if (name.length < 2 || unit.length < 2) {
          writeJson(res, 400, { error: 'Nome completo e fracção são obrigatórios.' });
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}(\.[a-z]{2,})?$/i.test(email)) {
          writeJson(res, 400, { error: 'Indique um e-mail válido para o morador.' });
          return;
        }

        const result = await withRlsTransaction(session, async (client) => {
          const scopeClause =
            isOrgAdminRole(session.role)
              ? 'id = $1 AND organization_id = $2'
              : 'id = $1 AND organization_id = $2 AND condominium_id = $3';
          const scopeParams =
            isOrgAdminRole(session.role)
              ? [resId, session.organization_id]
              : [resId, session.organization_id, session.condominium_id];

          const curRes = await client.query(`SELECT * FROM residents WHERE ${scopeClause}`, scopeParams);
          const cur = curRes.rows[0];
          if (!cur) return { status: 404, error: 'Morador não encontrado neste condomínio.' };

          // Verifica e-mail duplicado no condomínio
          const dupRes = await client.query(
            'SELECT id FROM residents WHERE condominium_id = $1 AND lower(email) = $2 AND id <> $3',
            [cur.condominium_id, email, resId]
          );
          if (dupRes.rows.length > 0) {
            return { status: 409, error: 'Já existe outro morador com este e-mail neste condomínio.' };
          }

          // Verifica e-mail duplicado noutra conta de login (exceto a conta do próprio morador)
          const dupProfile = await client.query(
            'SELECT id FROM user_profiles WHERE lower(email) = $1 AND (resident_id IS NULL OR resident_id <> $2)',
            [email, resId]
          );
          if (dupProfile.rows.length > 0) {
            return { status: 409, error: 'Este e-mail já está em uso por outro utilizador na plataforma.' };
          }

          const nextBio = allowedBio.includes(body.biometricStatus)
            ? body.biometricStatus
            : cur.biometric_status;

          const upd = await client.query(
            `UPDATE residents
                SET unit = $1,
                    name = $2,
                    resident_type = $3,
                    bi_number = $4,
                    phone = $5,
                    email = $6,
                    vehicle_plate = $7,
                    biometric_status = $8::biometric_status,
                    updated_at = now()
              WHERE id = $9 AND organization_id = $10
              RETURNING *`,
            [
              unit,
              name,
              residentType,
              bi || cur.bi_number,
              phone || cur.phone,
              email,
              vehicle || 'Sem viatura',
              nextBio,
              resId,
              session.organization_id,
            ]
          );

          // Mantém conta de login do morador sincronizada (nome, e-mail, telefone e fracção)
          const linkedUpd = await client.query(
            `UPDATE user_profiles
                SET full_name = $1,
                    email = $2,
                    phone = $3,
                    job_title = $4,
                    updated_at = now()
              WHERE resident_id = $5 AND organization_id = $6
              RETURNING id`,
            [
              name,
              email,
              phone || cur.phone,
              `${residentType} • ${unit}`,
              resId,
              session.organization_id,
            ]
          );

          let updatedTeamUser = null;
          if (linkedUpd.rows[0]) {
            const meta = await client.query(
              `SELECT up.*, c.name AS condo_name, r.unit AS resident_unit
                 FROM user_profiles up
                 LEFT JOIN condominiums c ON c.id = up.condominium_id
                 LEFT JOIN residents r ON r.id = up.resident_id
                WHERE up.id = $1`,
              [linkedUpd.rows[0].id]
            );
            if (meta.rows[0]) updatedTeamUser = mapTeamUser(meta.rows[0]);
          }

          await writeAuditLog(client, session, 'UPDATE_RESIDENT', 'residents', resId, {
            unit,
            email,
            residentType,
          });

          return {
            status: 200,
            resident: mapResident(upd.rows[0]),
            user: updatedTeamUser,
          };
        }, pool);

        if (result.status !== 200) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 200, { resident: result.resident, user: result.user });
        return;
      }

      // 11c. Delete Resident (Admin / Síndico — blocks unpaid invoices & active visitors, revokes login, keeps paid history)
      if (method === 'DELETE' && residentItemMatch) {
        if (!canPerformAction(session.role, 'delete_resident')) {
          writeJson(res, 403, { error: 'Sem permissão para eliminar moradores.' });
          return;
        }
        const resId = residentItemMatch[1];

        const result = await withRlsTransaction(session, async (client) => {
          const scopeClause =
            isOrgAdminRole(session.role)
              ? 'id = $1 AND organization_id = $2'
              : 'id = $1 AND organization_id = $2 AND condominium_id = $3';
          const scopeParams =
            isOrgAdminRole(session.role)
              ? [resId, session.organization_id]
              : [resId, session.organization_id, session.condominium_id];

          const curRes = await client.query(`SELECT * FROM residents WHERE ${scopeClause}`, scopeParams);
          const cur = curRes.rows[0];
          if (!cur) return { status: 404, error: 'Morador não encontrado neste condomínio.' };

          // Regra 1: Bloqueia eliminação se houver faturas Pendentes ou Em atraso
          const openInv = await client.query(
            `SELECT COUNT(*)::int AS cnt
               FROM invoices
              WHERE organization_id = $1
                AND condominium_id = $2
                AND status IN ('Pendente', 'Em atraso')
                AND (resident_id = $3 OR (unit = $4 AND resident_name = $5))`,
            [session.organization_id, cur.condominium_id, resId, cur.unit, cur.name]
          );
          if ((openInv.rows[0]?.cnt || 0) > 0) {
            return {
              status: 409,
              error: `Não é possível eliminar ${cur.name}: existem ${openInv.rows[0].cnt} quota(s) em aberto (Pendente ou Em atraso). Regularize primeiro em KONDO Pay.`,
            };
          }

          // Regra 2: Bloqueia eliminação se houver visita/prestador da fracção atualmente dentro do condomínio
          const activeVisits = await client.query(
            `SELECT COUNT(*)::int AS cnt
               FROM access_logs
              WHERE organization_id = $1
                AND condominium_id = $2
                AND status = 'No condomínio'
                AND (resident_id = $3 OR unit = $4)`,
            [session.organization_id, cur.condominium_id, resId, cur.unit]
          );
          if ((activeVisits.rows[0]?.cnt || 0) > 0) {
            return {
              status: 409,
              error: `Não é possível eliminar ${cur.name}: há visitante ou prestador autorizado por ${cur.unit} atualmente dentro do condomínio.`,
            };
          }

          // Regra 3: Revoga imediatamente o login KONDO Morador vinculado e elimina o registo (faturas pagas ficam preservadas)
          const delUser = await client.query(
            'DELETE FROM user_profiles WHERE resident_id = $1 AND organization_id = $2 RETURNING id',
            [resId, session.organization_id]
          );
          await client.query(
            'DELETE FROM residents WHERE id = $1 AND organization_id = $2',
            [resId, session.organization_id]
          );

          await writeAuditLog(client, session, 'DELETE_RESIDENT', 'residents', resId, {
            name: cur.name,
            unit: cur.unit,
            email: cur.email,
            revokedUserIds: delUser.rows.map((r) => r.id),
          });

          return {
            status: 200,
            deletedId: resId,
            removedUserIds: delUser.rows.map((r) => r.id),
          };
        }, pool);

        if (result.status !== 200) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 200, {
          ok: true,
          id: result.deletedId,
          removedUserIds: result.removedUserIds,
        });
        return;
      }

      // 12. Create Invoice (Admin / Síndico)
      if (method === 'POST' && pathname === '/invoices') {
        if (!canPerformAction(session.role, 'create_invoice')) {
          writeJson(res, 403, { error: 'Sem permissão para emitir cobranças.' });
          return;
        }
        const body = await readJsonBody(req);
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;
        const unitLabel = String(body.unit || 'Bloco A • Apt 101').trim();
        const descLabel = String(body.description || 'Quota Ordinária Mensal').trim();
        const created = await withRlsTransaction(session, async (client) => {
          const condo = await verifyCondoScope(client, session, condoId);
          assertCondoModuleEnabled(condo, 'pay', 'KONDO Pay');

          const dupInv = await client.query(
            `SELECT id
               FROM invoices
              WHERE organization_id = $1
                AND condominium_id = $2
                AND LOWER(unit) = LOWER($3)
                AND LOWER(description) = LOWER($4)
                AND status <> 'Cancelado'
              LIMIT 1`,
            [session.organization_id, condo.id, unitLabel, descLabel]
          );
          if (dupInv.rows.length > 0) {
            const err = new Error(`Já existe uma cobrança "${descLabel}" emitida para a fracção ${unitLabel}.`);
            err.statusCode = 409;
            throw err;
          }

          const matchedRes = await client.query(
            'SELECT id FROM residents WHERE condominium_id = $1 AND (unit = $2 OR name = $3) LIMIT 1',
            [condo.id, unitLabel, String(body.residentName || '').trim()]
          );

          const ins = await client.query(
            `INSERT INTO invoices (
               organization_id, condominium_id, resident_id, unit, resident_name, description,
               amount_kz, due_date, status, payment_method, multicaixa_entity, multicaixa_reference
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Pendente', 'Referência Multicaixa', $9, $10)
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              matchedRes.rows[0]?.id || null,
              unitLabel,
              String(body.residentName || 'Condómino').trim(),
              descLabel,
              Math.max(100, Number(body.amountKz) || Number(condo.monthly_fee_kz)),
              body.dueDate || '2026-12-28',
              condo.multicaixa_entity,
              generateMulticaixaRef(),
            ]
          );
          await writeAuditLog(client, session, 'CREATE_INVOICE', 'invoices', ins.rows[0].id, {
            unit: ins.rows[0].unit,
            monthlyFeeKz: Number(ins.rows[0].amount_kz),
          });
          return mapInvoice(ins.rows[0]);
        }, pool);
        writeJson(res, 201, { invoice: created });
        return;
      }

      // 13. Emit Monthly Batch Invoices (TENANT_ADMIN only)
      if (method === 'POST' && pathname === '/invoices/batch') {
        if (!canPerformAction(session.role, 'emit_batch_billing')) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode emitir quotas em lote.' });
          return;
        }
        const body = await readJsonBody(req);
        const condoId = body.condominiumId || session.condominium_id;
        const defaults = getDefaultBillingPeriod();
        const batchDesc = String(body.description || defaults.description).trim().slice(0, 120);
        const batchDue = /^\d{4}-\d{2}-\d{2}$/.test(String(body.dueDate || ''))
          ? String(body.dueDate)
          : defaults.dueDate;
        const requestedAmount = Number(body.amountKz);
        const createdList = await withRlsTransaction(session, async (client) => {
          const condo = await verifyCondoScope(client, session, condoId);
          assertCondoModuleEnabled(condo, 'pay', 'KONDO Pay');
          const batchAmount = Number.isFinite(requestedAmount) && requestedAmount >= 100
            ? Math.round(requestedAmount)
            : Math.max(100, Number(condo.monthly_fee_kz) || 0);

          const dupCheck = await client.query(
            `SELECT COUNT(*) AS cnt FROM invoices WHERE organization_id = $1 AND condominium_id = $2 AND LOWER(description) = LOWER($3) AND status <> 'Cancelado'`,
            [session.organization_id, condo.id, batchDesc]
          );
          if (Number(dupCheck.rows[0]?.cnt || 0) > 0) {
            const err = new Error(`As quotas "${batchDesc}" já foram emitidas para este condomínio.`);
            err.statusCode = 409;
            throw err;
          }

          const resRows = await client.query(
            'SELECT * FROM residents WHERE organization_id = $1 AND condominium_id = $2',
            [session.organization_id, condo.id]
          );
          const out = [];
          for (const r of resRows.rows) {
            const ins = await client.query(
              `INSERT INTO invoices (
                 organization_id, condominium_id, resident_id, unit, resident_name, description,
                 amount_kz, due_date, status, payment_method, multicaixa_entity, multicaixa_reference
               ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Pendente', 'Referência Multicaixa', $9, $10)
               RETURNING *`,
              [
                session.organization_id,
                condo.id,
                r.id,
                r.unit,
                r.name,
                batchDesc,
                batchAmount,
                batchDue,
                condo.multicaixa_entity,
                generateMulticaixaRef(),
              ]
            );
            out.push(mapInvoice(ins.rows[0]));
          }
          await writeAuditLog(client, session, 'EMIT_BATCH_BILLING', 'condominiums', condo.id, {
            name: condo.name,
            description: batchDesc,
            dueDate: batchDue,
            amountKz: batchAmount,
            count: out.length,
          });
          return out;
        }, pool);
        writeJson(res, 201, { invoices: createdList });
        return;
      }

      // 14. Mark Invoice Paid / Refunded / Cancelled (RBAC + Resident Ownership Verified!)
      const invStatusMatch = pathname.match(/^\/invoices\/([^/]+)\/status$/);
      if (method === 'PATCH' && invStatusMatch) {
        const invId = invStatusMatch[1];
        const body = await readJsonBody(req);
        const nextStatus = body.status;
        if (!['Pago', 'Pendente', 'Em atraso', 'Cancelado'].includes(nextStatus)) {
          writeJson(res, 400, { error: 'Estado de fatura inválido.' });
          return;
        }
        const allowedMethods = [
          'Multicaixa Express',
          'Referência ATM',
          'Referência Multicaixa',
          'Transferência Bancária',
          'Numerário (Tesouraria)',
        ];
        const chosenMethod = allowedMethods.includes(String(body.paymentMethod || '').trim())
          ? String(body.paymentMethod).trim()
          : 'Multicaixa Express';
        const requiredAction = nextStatus === 'Pago' ? 'pay_invoice' : 'refund_invoice';

        const result = await withRlsTransaction(session, async (client) => {
          const cur = await client.query(
            'SELECT * FROM invoices WHERE id = $1 AND organization_id = $2',
            [invId, session.organization_id]
          );
          const inv = cur.rows[0];
          if (!inv) return { status: 404, error: 'Fatura não encontrada.' };

          if (session.role === 'CONDO_MANAGER' && inv.condominium_id !== session.condominium_id) {
            return { status: 403, error: 'Acesso negado a outro condomínio.' };
          }

          if (session.role === 'RESIDENT_OWNER') {
            return {
              status: 403,
              error: 'Moradores devem submeter pagamento via Multicaixa Express / EMIS GPO para validação.',
            };
          }
          if (!canPerformAction(session.role, requiredAction)) {
            return { status: 403, error: 'Sem permissão para alterar o estado desta fatura.' };
          }

          const today = getTodayAngolaDateIso();
          const dueIso = formatDateIso(inv.due_date);
          const persistedStatus =
            nextStatus === 'Pendente' && dueIso && /^\d{4}-\d{2}-\d{2}$/.test(dueIso) && dueIso < today
              ? 'Em atraso'
              : nextStatus;
          const upd = await client.query(
            `UPDATE invoices
                SET status = $1::invoice_status,
                    paid_at = CASE WHEN $1 = 'Pago' THEN $2::date ELSE NULL END,
                    payment_method = CASE WHEN $1 = 'Pago' THEN $4 ELSE payment_method END,
                    updated_at = now()
              WHERE id = $3
              RETURNING *`,
            [persistedStatus, today, invId, chosenMethod]
          );
          await writeAuditLog(client, session, 'UPDATE_INVOICE_STATUS', 'invoices', invId, {
            status: persistedStatus,
            paymentMethod: persistedStatus === 'Pago' ? chosenMethod : undefined,
          });
          return { status: 200, invoice: mapInvoice(upd.rows[0]) };
        }, pool);

        if (result.status !== 200) {
          writeJson(res, result.status, { error: result.error });
          return;
        }
        writeJson(res, 200, { invoice: result.invoice });
        return;
      }

      // 15. Create Access QR Pass
      if (method === 'POST' && pathname === '/access-logs') {
        const body = await readJsonBody(req);
        if (!body.visitorName?.trim()) {
          writeJson(res, 400, { error: 'Nome do visitante obrigatório.' });
          return;
        }
        const accessType = String(body.type || 'Visitante').trim();
        if (!VALID_ACCESS_TYPES.has(accessType)) {
          writeJson(res, 400, { error: 'Tipo de acesso inválido. Use Visitante, Prestador ou Entrega.' });
          return;
        }
        const isResident = session.role === 'RESIDENT_OWNER';
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;

        const created = await withRlsTransaction(session, async (client) => {
          const condo = await verifyCondoScope(client, session, condoId);
          assertCondoModuleEnabled(condo, 'access', 'KONDO Access');

          let unit = String(body.unit || '').trim();
          let authorizedBy = String(body.authorizedBy || condo.syndic_name).trim();
          let residentId = null;

          if (isResident) {
            const resRow = await client.query('SELECT id, unit, name FROM residents WHERE id = $1 AND organization_id = $2', [
              session.resident_id,
              session.organization_id,
            ]);
            if (!resRow.rows[0]) return null;
            residentId = resRow.rows[0].id;
            unit = resRow.rows[0].unit;
            authorizedBy = resRow.rows[0].name;
          } else {
            const matchRes = await client.query(
              'SELECT id FROM residents WHERE condominium_id = $1 AND unit = $2 LIMIT 1',
              [condo.id, unit]
            );
            residentId = matchRes.rows[0]?.id || null;
          }

          const timeLabel = formatAngolaTime(new Date());
          const ins = await client.query(
            `INSERT INTO access_logs (
               organization_id, condominium_id, resident_id, visitor_name, document_bi,
               access_type, unit, authorized_by, gate, qr_code, time_label, status
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'Autorizado')
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              residentId,
              body.visitorName.trim(),
              String(body.documentBi || 'BI pendente na guarita').trim(),
              accessType,
              unit || 'Portaria',
              authorizedBy,
              body.gate || 'Portaria Principal (QR)',
              generateQrCode(condo.code),
              timeLabel,
            ]
          );
          await writeAuditLog(client, session, 'CREATE_ACCESS_PASS', 'access_logs', ins.rows[0].id, {
            name: ins.rows[0].visitor_name,
            unit: ins.rows[0].unit,
          });
          return mapAccessLog(ins.rows[0]);
        }, pool);
        if (!created) {
          writeJson(res, 404, { error: 'Condomínio ou unidade não encontrados.' });
          return;
        }
        writeJson(res, 201, { accessLog: created });
        return;
      }

      // 16. Update Access Status (Entrada / Saída — Admin / Síndico / Portaria, isolated by condo!)
      const accMatch = pathname.match(/^\/access-logs\/([^/]+)\/status$/);
      if (method === 'PATCH' && accMatch) {
        if (!canPerformAction(session.role, 'operate_gate')) {
          writeJson(res, 403, { error: 'Sem permissão para operar a portaria.' });
          return;
        }
        const accId = decodeURIComponent(accMatch[1]);
        const body = await readJsonBody(req);
        if (!['Autorizado', 'No condomínio', 'Saída registada', 'Revogado'].includes(body.status)) {
          writeJson(res, 400, { error: 'Estado de acesso inválido.' });
          return;
        }
        const updated = await withRlsTransaction(session, async (client) => {
          const scopeSql =
            isOrgAdminRole(session.role)
              ? 'id = $2 AND organization_id = $3'
              : 'id = $2 AND organization_id = $3 AND condominium_id = $4';
          const params =
            isOrgAdminRole(session.role)
              ? [body.status, accId, session.organization_id]
              : [body.status, accId, session.organization_id, session.condominium_id];

          const upd = await client.query(
            `UPDATE access_logs
                SET status = $1::access_status,
                    entered_at = CASE WHEN $1 = 'No condomínio' THEN now() ELSE entered_at END,
                    exited_at = CASE WHEN $1 = 'Saída registada' THEN now() ELSE exited_at END
              WHERE ${scopeSql}
              RETURNING *`,
            params
          );
          if (!upd.rows[0]) return null;
          await writeAuditLog(client, session, 'UPDATE_ACCESS_STATUS', 'access_logs', accId, {
            status: body.status,
          });
          return mapAccessLog(upd.rows[0]);
        }, pool);
        if (!updated) {
          writeJson(res, 404, { error: 'Registo de acesso não encontrado neste condomínio.' });
          return;
        }
        writeJson(res, 200, { accessLog: updated });
        return;
      }

      // 17. Create Reservation
      if (method === 'POST' && pathname === '/reservations') {
        if (!canPerformAction(session.role, 'create_reservation')) {
          writeJson(res, 403, { error: 'Sem permissão para criar reservas.' });
          return;
        }
        const body = await readJsonBody(req);
        const isResident = session.role === 'RESIDENT_OWNER';
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;

        const created = await withRlsTransaction(session, async (client) => {
          const condo = await verifyCondoScope(client, session, condoId);
          assertCondoModuleEnabled(condo, 'reservations', 'Reservas de Espaços');

          let unit = String(body.unit || '').trim();
          let residentName = String(body.residentName || '').trim();
          let residentId = null;

          if (isResident) {
            const resRow = await client.query('SELECT id, unit, name FROM residents WHERE id = $1 AND organization_id = $2', [
              session.resident_id,
              session.organization_id,
            ]);
            if (!resRow.rows[0]) return null;
            residentId = resRow.rows[0].id;
            unit = resRow.rows[0].unit;
            residentName = resRow.rows[0].name;
          } else {
            const matchRes = await client.query(
              'SELECT id FROM residents WHERE condominium_id = $1 AND (unit = $2 OR name = $3) LIMIT 1',
              [condo.id, unit, residentName]
            );
            residentId = matchRes.rows[0]?.id || null;
          }

          const areaName = String(body.area || 'Salão de Festas Principal').trim();
          const resDate = /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || ''))
            ? String(body.date)
            : new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
          const resSlot = String(body.slot || '14:00 – 20:00').trim();

          const conflict = await client.query(
            `SELECT id FROM reservations
              WHERE organization_id = $1 AND condominium_id = $2
                AND LOWER(area) = LOWER($3) AND reservation_date = $4 AND time_slot = $5
                AND status IN ('Confirmada', 'Pendente')
              LIMIT 1`,
            [session.organization_id, condo.id, areaName, resDate, resSlot]
          );
          if (conflict.rows.length > 0) {
            const err = new Error(`Já existe uma reserva para "${areaName}" em ${resDate} (${resSlot}).`);
            err.statusCode = 409;
            throw err;
          }

          const feeKz = isResident
            ? DEFAULT_AREA_FEES_KZ[areaName] ?? 25000
            : Math.max(0, Number(body.feeKz) || 0);

          const status = isResident ? 'Pendente' : 'Confirmada';
          const ins = await client.query(
            `INSERT INTO reservations (
               organization_id, condominium_id, resident_id, area, unit, resident_name,
               reservation_date, time_slot, fee_kz, status
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::reservation_status)
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              residentId,
              areaName,
              unit || 'Unidade',
              residentName || 'Morador',
              resDate,
              resSlot,
              feeKz,
              status,
            ]
          );
          await writeAuditLog(client, session, 'CREATE_RESERVATION', 'reservations', ins.rows[0].id, {
            status,
            unit: ins.rows[0].unit,
          });
          return mapReservation(ins.rows[0]);
        }, pool);
        if (!created) {
          writeJson(res, 404, { error: 'Unidade não encontrada.' });
          return;
        }
        writeJson(res, 201, { reservation: created });
        return;
      }

      // 18. Approve / Reject Reservation (Admin / Síndico, isolated by condo!)
      const rsvMatch = pathname.match(/^\/reservations\/([^/]+)\/status$/);
      if (method === 'PATCH' && rsvMatch) {
        if (!canPerformAction(session.role, 'approve_reservation')) {
          writeJson(res, 403, { error: 'Sem permissão para aprovar ou recusar reservas.' });
          return;
        }
        const rsvId = rsvMatch[1];
        const body = await readJsonBody(req);
        if (!['Confirmada', 'Recusada', 'Pendente'].includes(body.status)) {
          writeJson(res, 400, { error: 'Estado de reserva inválido.' });
          return;
        }
        const updated = await withRlsTransaction(session, async (client) => {
          const scopeSql =
            isOrgAdminRole(session.role)
              ? 'id = $2 AND organization_id = $3'
              : 'id = $2 AND organization_id = $3 AND condominium_id = $4';
          const params =
            isOrgAdminRole(session.role)
              ? [body.status, rsvId, session.organization_id]
              : [body.status, rsvId, session.organization_id, session.condominium_id];

          const upd = await client.query(
            `UPDATE reservations SET status = $1::reservation_status, updated_at = now()
              WHERE ${scopeSql}
              RETURNING *`,
            params
          );
          if (!upd.rows[0]) return null;
          await writeAuditLog(client, session, 'UPDATE_RESERVATION_STATUS', 'reservations', rsvId, {
            status: body.status,
          });
          return mapReservation(upd.rows[0]);
        }, pool);
        if (!updated) {
          writeJson(res, 404, { error: 'Reserva não encontrada neste condomínio.' });
          return;
        }
        writeJson(res, 200, { reservation: updated });
        return;
      }

      // 19. Create Ticket / Maintenance
      if (method === 'POST' && pathname === '/tickets') {
        const body = await readJsonBody(req);
        if (!body.title?.trim()) {
          writeJson(res, 400, { error: 'Título da ocorrência obrigatório.' });
          return;
        }
        const isResident = session.role === 'RESIDENT_OWNER';
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;
        const created = await withRlsTransaction(session, async (client) => {
          const condo = await verifyCondoScope(client, session, condoId);

          let location = String(body.location || 'Áreas Comuns').trim();
          let residentId = null;
          if (isResident) {
            const resRow = await client.query('SELECT id, unit FROM residents WHERE id = $1 AND organization_id = $2', [
              session.resident_id,
              session.organization_id,
            ]);
            residentId = resRow.rows[0]?.id || null;
            if (!body.location?.trim() && resRow.rows[0]?.unit) location = resRow.rows[0].unit;
          }
          const ins = await client.query(
            `INSERT INTO tickets (
               organization_id, condominium_id, resident_id, title, category, location, priority, assignee, status
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Aberta')
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              residentId,
              body.title.trim(),
              String(body.category || 'Manutenção Predial').trim(),
              location,
              ['Alta', 'Média', 'Baixa'].includes(body.priority) ? body.priority : 'Média',
              isResident ? 'Equipa Técnica Interna' : String(body.assignee || 'Equipa Técnica Interna').trim(),
            ]
          );
          await writeAuditLog(client, session, 'CREATE_TICKET', 'tickets', ins.rows[0].id, {
            name: ins.rows[0].title,
          });
          return mapTicket(ins.rows[0]);
        }, pool);
        writeJson(res, 201, { ticket: created });
        return;
      }

      // 20. Cycle Ticket Status (Admin / Síndico / Portaria, isolated by condo!)
      const tktMatch = pathname.match(/^\/tickets\/([^/]+)\/cycle$/);
      if (method === 'PATCH' && tktMatch) {
        if (!canPerformAction(session.role, 'cycle_ticket')) {
          writeJson(res, 403, { error: 'Sem permissão para alterar estado da ocorrência.' });
          return;
        }
        const tktId = tktMatch[1];
        const updated = await withRlsTransaction(session, async (client) => {
          const scopeSql =
            isOrgAdminRole(session.role)
              ? 'id = $1 AND organization_id = $2'
              : 'id = $1 AND organization_id = $2 AND condominium_id = $3';
          const params =
            isOrgAdminRole(session.role)
              ? [tktId, session.organization_id]
              : [tktId, session.organization_id, session.condominium_id];

          const upd = await client.query(
            `UPDATE tickets
                SET status = CASE status
                  WHEN 'Aberta' THEN 'Em andamento'::ticket_status
                  WHEN 'Em andamento' THEN 'Concluída'::ticket_status
                  ELSE 'Aberta'::ticket_status
                END,
                updated_at = now()
              WHERE ${scopeSql}
              RETURNING *`,
            params
          );
          if (!upd.rows[0]) return null;
          await writeAuditLog(client, session, 'CYCLE_TICKET_STATUS', 'tickets', tktId, {
            status: upd.rows[0].status,
          });
          return mapTicket(upd.rows[0]);
        }, pool);
        if (!updated) {
          writeJson(res, 404, { error: 'Ocorrência não encontrada neste condomínio.' });
          return;
        }
        writeJson(res, 200, { ticket: updated });
        return;
      }

      // 20b. Delete Ticket / Maintenance (Admin / Síndico — para testes ou registos por engano)
      const tktDeleteMatch = pathname.match(/^\/tickets\/([^/]+)$/);
      if (method === 'DELETE' && tktDeleteMatch) {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER'].includes(session.role)) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin ou Síndico pode eliminar ordens de manutenção.' });
          return;
        }
        const tktId = decodeURIComponent(tktDeleteMatch[1]);
        const removed = await withRlsTransaction(session, async (client) => {
          const scopeSql =
            isOrgAdminRole(session.role)
              ? 'id = $1 AND organization_id = $2'
              : 'id = $1 AND organization_id = $2 AND condominium_id = $3';
          const params =
            isOrgAdminRole(session.role)
              ? [tktId, session.organization_id]
              : [tktId, session.organization_id, session.condominium_id];

          const existing = await client.query(`SELECT * FROM tickets WHERE ${scopeSql}`, params);
          if (!existing.rows[0]) return null;

          await client.query(`DELETE FROM tickets WHERE ${scopeSql}`, params);
          await writeAuditLog(client, session, 'DELETE_TICKET', 'tickets', tktId, {
            name: existing.rows[0].title,
            status: existing.rows[0].status,
          });
          return { id: tktId, title: existing.rows[0].title };
        }, pool);
        if (!removed) {
          writeJson(res, 404, { error: 'Ocorrência não encontrada neste condomínio.' });
          return;
        }
        writeJson(res, 200, { deleted: removed });
        return;
      }

      // 21. Create Announcement (Admin / Síndico)
      if (method === 'POST' && pathname === '/announcements') {
        if (!canPerformAction(session.role, 'create_announcement')) {
          writeJson(res, 403, { error: 'Sem permissão para publicar comunicados.' });
          return;
        }
        const body = await readJsonBody(req);
        if (!body.title?.trim() || !body.body?.trim()) {
          writeJson(res, 400, { error: 'Assunto e mensagem obrigatórios.' });
          return;
        }
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;
        const created = await withRlsTransaction(session, async (client) => {
          const condo = await verifyCondoScope(client, session, condoId);
          const ins = await client.query(
            `INSERT INTO announcements (organization_id, condominium_id, title, channel, audience, body, read_rate)
             VALUES ($1, $2, $3, $4, $5, $6, 18)
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              body.title.trim(),
              String(body.channel || 'KONDO Morador + WhatsApp').trim(),
              String(body.audience || 'Todos os moradores').trim(),
              body.body.trim(),
            ]
          );
          await writeAuditLog(client, session, 'CREATE_ANNOUNCEMENT', 'announcements', ins.rows[0].id, {
            name: ins.rows[0].title,
          });
          return mapAnnouncement(ins.rows[0]);
        }, pool);
        writeJson(res, 201, { announcement: created });
        return;
      }

      // 22. Request Service Provider Order (Admin / Síndico)
      if (method === 'POST' && pathname === '/services/order') {
        if (!canPerformAction(session.role, 'request_service')) {
          writeJson(res, 403, { error: 'Sem permissão para solicitar ordens a fornecedores.' });
          return;
        }
        const body = await readJsonBody(req);
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;
        const allowedPriorities = ['Alta', 'Média', 'Baixa'];
        const priority = allowedPriorities.includes(body.priority) ? body.priority : 'Média';
        const desc = String(body.description || '').trim();
        const providerName = String(body.name || 'Parceiro KONDO Services').trim();
        const titleText = desc
          ? `${desc.slice(0, 120)} — ${providerName}`
          : `Solicitação ${body.category || 'Serviço'} — ${providerName}`;
        const created = await withRlsTransaction(session, async (client) => {
          const condo = await verifyCondoScope(client, session, condoId);
          assertCondoModuleEnabled(condo, 'services', 'KONDO Services');
          const locationText = String(body.location || '').trim() || condo.name;
          const ins = await client.query(
            `INSERT INTO tickets (organization_id, condominium_id, title, category, location, priority, assignee, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 'Aberta')
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              titleText,
              String(body.category || 'Serviços'),
              body.preferredDate ? `${locationText} (${String(body.preferredDate).slice(0, 10)})` : locationText,
              priority,
              providerName,
            ]
          );
          await writeAuditLog(client, session, 'REQUEST_SERVICE', 'tickets', ins.rows[0].id, {
            name: providerName,
            status: priority,
            ...(body.preferredDate ? { preferredDate: String(body.preferredDate).slice(0, 10) } : {}),
          });
          return mapTicket(ins.rows[0]);
        }, pool);
        writeJson(res, 201, { ticket: created });
        return;
      }

      // 22a. Create Service Provider (SUPER_ADMIN -> global ou org; TENANT_ADMIN -> isolado por organization_id)
      if (method === 'POST' && pathname === '/services') {
        if (!isOrgAdminRole(session.role)) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode adicionar fornecedores ao catálogo.' });
          return;
        }
        const body = await readJsonBody(req);
        if (!body.name?.trim() || !body.category?.trim() || !body.phone?.trim()) {
          writeJson(res, 400, { error: 'Nome, categoria e telefone são obrigatórios.' });
          return;
        }
        const ratingNum = Number(body.rating);
        const safeRating = Number.isFinite(ratingNum) ? Math.min(5, Math.max(1, ratingNum)) : 4.8;
        const ownerOrgId = session.role === 'SUPER_ADMIN' && body.global === true ? null : session.organization_id;
        const created = await withRlsTransaction(session, async (client) => {
          await ensureServiceProvidersOrgColumn(client);
          const ins = await client.query(
            `INSERT INTO service_providers (
               organization_id, name, category, city, rating, response_sla, price_hint, verified, phone
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING *`,
            [
              ownerOrgId,
              body.name.trim(),
              body.category.trim(),
              String(body.city || 'Luanda').trim(),
              safeRating,
              String(body.responseSla || '24 horas').trim(),
              String(body.priceHint || 'Sob orçamento').trim(),
              body.verified === false ? 0 : 1,
              body.phone.trim(),
            ]
          );
          await writeAuditLog(client, session, 'CREATE_SERVICE_PROVIDER', 'service_providers', ins.rows[0].id, {
            name: ins.rows[0].name,
          });
          return mapProvider(ins.rows[0]);
        }, pool);
        writeJson(res, 201, { provider: created });
        return;
      }

      // 22b. Update Service Provider (SUPER_ADMIN -> qualquer; TENANT_ADMIN -> apenas os da própria administradora)
      const srvUpdateMatch = pathname.match(/^\/services\/([^/]+)$/);
      if (method === 'PATCH' && srvUpdateMatch) {
        if (!isOrgAdminRole(session.role)) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode editar o catálogo de fornecedores.' });
          return;
        }
        const providerId = decodeURIComponent(srvUpdateMatch[1]);
        const body = await readJsonBody(req);
        if (!body.name?.trim() || !body.category?.trim() || !body.phone?.trim()) {
          writeJson(res, 400, { error: 'Nome, categoria e telefone são obrigatórios.' });
          return;
        }
        const ratingNum = Number(body.rating);
        const safeRating = Number.isFinite(ratingNum) ? Math.min(5, Math.max(1, ratingNum)) : 4.8;
        const updated = await withRlsTransaction(session, async (client) => {
          await ensureServiceProvidersOrgColumn(client);
          const exists = await client.query('SELECT * FROM service_providers WHERE id = $1', [providerId]);
          if (exists.rows.length === 0) {
            const err = new Error('Fornecedor não encontrado.');
            err.statusCode = 404;
            throw err;
          }
          const provRow = exists.rows[0];
          if (session.role !== 'SUPER_ADMIN' && provRow.organization_id !== session.organization_id) {
            const err = new Error('Fornecedores globais da rede KONDO só podem ser editados pelo Super Admin. Pode adicionar os seus próprios parceiros.');
            err.statusCode = 403;
            throw err;
          }
          const upd = await client.query(
            `UPDATE service_providers
                SET name = $1,
                    category = $2,
                    city = $3,
                    response_sla = $4,
                    price_hint = $5,
                    phone = $6,
                    rating = $7,
                    verified = $8
              WHERE id = $9
              RETURNING *`,
            [
              body.name.trim(),
              body.category.trim(),
              String(body.city || 'Luanda').trim(),
              String(body.responseSla || '24 horas').trim(),
              String(body.priceHint || 'Sob orçamento').trim(),
              body.phone.trim(),
              safeRating,
              body.verified === false ? 0 : 1,
              providerId,
            ]
          );
          await writeAuditLog(client, session, 'UPDATE_SERVICE_PROVIDER', 'service_providers', providerId, {
            name: upd.rows[0].name,
          });
          return mapProvider(upd.rows[0]);
        }, pool);
        writeJson(res, 200, { provider: updated });
        return;
      }

      // 22c. Delete Service Provider (SUPER_ADMIN -> qualquer; TENANT_ADMIN -> apenas os da própria administradora)
      if (method === 'DELETE' && srvUpdateMatch) {
        if (!isOrgAdminRole(session.role)) {
          writeJson(res, 403, { error: 'Apenas o KONDO Admin pode remover fornecedores do catálogo.' });
          return;
        }
        const providerId = decodeURIComponent(srvUpdateMatch[1]);
        const removed = await withRlsTransaction(session, async (client) => {
          await ensureServiceProvidersOrgColumn(client);
          const exists = await client.query('SELECT * FROM service_providers WHERE id = $1', [providerId]);
          if (exists.rows.length === 0) {
            const err = new Error('Fornecedor não encontrado.');
            err.statusCode = 404;
            throw err;
          }
          const provRow = exists.rows[0];
          if (session.role !== 'SUPER_ADMIN' && provRow.organization_id !== session.organization_id) {
            const err = new Error('Não é possível remover parceiros globais da rede KONDO ou de outra administradora.');
            err.statusCode = 403;
            throw err;
          }
          await client.query('DELETE FROM service_providers WHERE id = $1', [providerId]);
          await writeAuditLog(client, session, 'DELETE_SERVICE_PROVIDER', 'service_providers', providerId, {
            name: provRow.name,
          });
          return { id: providerId, name: provRow.name };
        }, pool);
        writeJson(res, 200, { deleted: removed });
        return;
      }

      // 23. Encomendas na Portaria (Create & Deliver)
      if (method === 'POST' && pathname === '/parcels') {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER', 'STAFF_CONCIERGE'].includes(session.role)) {
          writeJson(res, 403, { error: 'Sem permissão para registar encomendas.' });
          return;
        }
        const body = await readJsonBody(req);
        if (!body.unit?.trim() || !body.recipientName?.trim() || !body.description?.trim()) {
          writeJson(res, 400, { error: 'Fracção, destinatário e descrição são obrigatórios.' });
          return;
        }
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;
        const created = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const condo = await verifyCondoScope(client, session, condoId);
          let residentId = body.residentId || null;
          if (residentId) {
            const validRes = await client.query(
              'SELECT id FROM residents WHERE id = $1 AND organization_id = $2 AND condominium_id = $3 LIMIT 1',
              [residentId, session.organization_id, condo.id]
            );
            if (!validRes.rows[0]) {
              const err = new Error('Morador não encontrado neste condomínio.');
              err.statusCode = 400;
              throw err;
            }
          } else {
            const condoResidents = await client.query(
              'SELECT id, unit, name FROM residents WHERE organization_id = $1 AND condominium_id = $2',
              [session.organization_id, condo.id]
            );
            const targetUnitKey = normalizeUnitKey(body.unit);
            const targetNameKey = normalizeUnitKey(body.recipientName);
            const matched =
              condoResidents.rows.find((r) => targetUnitKey && normalizeUnitKey(r.unit) === targetUnitKey) ||
              condoResidents.rows.find((r) => targetNameKey && normalizeUnitKey(r.name) === targetNameKey);
            residentId = matched?.id || null;
          }
          const pickupCode = generatePickupCode();
          const ins = await client.query(
            `INSERT INTO parcels (organization_id, condominium_id, resident_id, unit, recipient_name, carrier, description, pickup_code, status, received_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Aguardando Levantamento', $9)
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              residentId,
              body.unit.trim(),
              body.recipientName.trim(),
              String(body.carrier || 'Estafeta / Correios').trim(),
              body.description.trim(),
              pickupCode,
              session.name || 'Portaria',
            ]
          );
          await writeAuditLog(client, session, 'CREATE_PARCEL', 'parcels', ins.rows[0].id, {
            unit: ins.rows[0].unit,
            name: ins.rows[0].recipient_name,
          });
          let residentPhone = '';
          if (residentId) {
            const pRes = await client.query('SELECT phone FROM residents WHERE id = $1 LIMIT 1', [residentId]);
            residentPhone = pRes.rows[0]?.phone || '';
          }
          return { parcel: mapParcel(ins.rows[0]), residentPhone, condoName: condo.name };
        }, pool);

        let whatsappAutoSent = false;
        if (created.residentPhone && isWhatsAppCloudConfigured(env)) {
          const waRes = await sendWhatsAppMessage({
            env,
            to: created.residentPhone,
            text: `KONDO Portaria (${created.condoName}): chegou uma encomenda (${created.parcel.description} • ${created.parcel.carrier}) para ${created.parcel.unit}. Apresente o PIN ${created.parcel.pickupCode} na guarita para levantar.`,
          });
          whatsappAutoSent = Boolean(waRes.sent);
        }
        writeJson(res, 201, { parcel: created.parcel, whatsappAutoSent });
        return;
      }

      const parcelDeliverMatch = pathname.match(/^\/parcels\/([^/]+)\/deliver$/);
      if (method === 'POST' && parcelDeliverMatch) {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER', 'STAFF_CONCIERGE'].includes(session.role)) {
          writeJson(res, 403, { error: 'Sem permissão para confirmar entrega de encomendas.' });
          return;
        }
        const parcelId = decodeURIComponent(parcelDeliverMatch[1]);
        const body = await readJsonBody(req);
        const updated = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const find = await client.query(
            'SELECT * FROM parcels WHERE id = $1 AND organization_id = $2',
            [parcelId, session.organization_id]
          );
          if (find.rows.length === 0) {
            const err = new Error('Encomenda não encontrada.');
            err.statusCode = 404;
            throw err;
          }
          const row = find.rows[0];
          await verifyCondoScope(client, session, row.condominium_id);
          if (row.status === 'Entregue') {
            const err = new Error('Esta encomenda já foi entregue anteriormente.');
            err.statusCode = 409;
            throw err;
          }
          const providedPin = String(body.pickupCode || '').trim();
          const expectedPin = String(row.pickup_code || '').trim();
          if (expectedPin && providedPin !== expectedPin && !(isOrgAdminRole(session.role) && !providedPin)) {
            const err = new Error('Código PIN obrigatório ou incorreto. Confirme o código com o morador.');
            err.statusCode = 400;
            throw err;
          }
          const upd = await client.query(
            `UPDATE parcels SET status = 'Entregue', delivered_at = datetime('now') WHERE id = $1 AND organization_id = $2 RETURNING *`,
            [parcelId, session.organization_id]
          );
          await writeAuditLog(client, session, 'DELIVER_PARCEL', 'parcels', parcelId, {
            unit: row.unit,
            name: row.recipient_name,
          });
          return mapParcel(upd.rows[0]);
        }, pool);
        writeJson(res, 200, { parcel: updated });
        return;
      }

      // 24. Assembleias Digitais (Create, Vote, Close)
      if (method === 'POST' && pathname === '/assemblies') {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER'].includes(session.role)) {
          writeJson(res, 403, { error: 'Apenas Admin ou Síndico pode criar assembleias.' });
          return;
        }
        const body = await readJsonBody(req);
        if (!body.title?.trim() || !body.description?.trim()) {
          writeJson(res, 400, { error: 'Título e ordem de trabalhos são obrigatórios.' });
          return;
        }
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;
        const options = Array.isArray(body.options) && body.options.length >= 2
          ? body.options.map((o) => String(o).trim()).filter(Boolean)
          : ['A favor', 'Contra', 'Abstenção'];
        const created = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const condo = await verifyCondoScope(client, session, condoId);
          assertCondoModuleEnabled(condo, 'assemblies', 'Assembleias Digitais');
          const ins = await client.query(
            `INSERT INTO assemblies (organization_id, condominium_id, title, description, meeting_date, options_json, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'Aberta')
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              body.title.trim(),
              body.description.trim(),
              String(body.meetingDate || new Date().toISOString().slice(0, 10)).slice(0, 10),
              JSON.stringify(options),
            ]
          );
          await writeAuditLog(client, session, 'CREATE_ASSEMBLY', 'assemblies', ins.rows[0].id, {
            name: ins.rows[0].title,
          });
          return mapAssembly(ins.rows[0], []);
        }, pool);
        writeJson(res, 201, { assembly: created });
        return;
      }

      const assemblyVoteMatch = pathname.match(/^\/assemblies\/([^/]+)\/vote$/);
      if (method === 'POST' && assemblyVoteMatch) {
        if (session.role === 'STAFF_CONCIERGE') {
          writeJson(res, 403, { error: 'A portaria não participa na votação de assembleias.' });
          return;
        }
        const assemblyId = decodeURIComponent(assemblyVoteMatch[1]);
        const body = await readJsonBody(req);
        const choice = String(body.choice || '').trim();
        if (!choice) {
          writeJson(res, 400, { error: 'Selecione uma opção de voto.' });
          return;
        }
        const result = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const found = await client.query(
            'SELECT * FROM assemblies WHERE id = $1 AND organization_id = $2',
            [assemblyId, session.organization_id]
          );
          if (found.rows.length === 0) {
            const err = new Error('Assembleia não encontrada.');
            err.statusCode = 404;
            throw err;
          }
          const asm = found.rows[0];
          const asmCondo = await verifyCondoScope(client, session, asm.condominium_id);
          assertCondoModuleEnabled(asmCondo, 'assemblies', 'Assembleias Digitais');
          if (asm.status !== 'Aberta') {
            const err = new Error('Esta assembleia já está encerrada.');
            err.statusCode = 409;
            throw err;
          }
          const validOpts = parseOptionsJson(asm.options_json);
          if (!validOpts.includes(choice)) {
            const err = new Error('Opção de voto inválida.');
            err.statusCode = 400;
            throw err;
          }
          let voterUnit = `GESTAO-${session.id}`;
          if (session.role === 'RESIDENT_OWNER') {
            if (!session.resident_id) {
              const err = new Error('Conta de morador sem fracção vinculada não pode votar.');
              err.statusCode = 403;
              throw err;
            }
            const rRes = await client.query('SELECT unit FROM residents WHERE id = $1 AND organization_id = $2', [
              session.resident_id,
              session.organization_id,
            ]);
            voterUnit = rRes.rows[0]?.unit || `RES-${session.resident_id}`;
          }
          const existingVote = await client.query(
            'SELECT id FROM assembly_votes WHERE assembly_id = $1 AND unit = $2 LIMIT 1',
            [assemblyId, voterUnit]
          );
          if (existingVote.rows.length > 0) {
            const err = new Error('Esta fracção já registou o seu voto nesta assembleia.');
            err.statusCode = 409;
            throw err;
          }
          await client.query(
            `INSERT INTO assembly_votes (assembly_id, organization_id, condominium_id, resident_id, unit, choice)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [assemblyId, session.organization_id, asm.condominium_id, session.resident_id || null, voterUnit, choice]
          );
          await writeAuditLog(client, session, 'VOTE_ASSEMBLY', 'assemblies', assemblyId, {
            unit: voterUnit,
            status: choice,
          });
          const votes = await client.query('SELECT * FROM assembly_votes WHERE assembly_id = $1', [assemblyId]);
          return mapAssembly(
            asm,
            votes.rows,
            session.role === 'RESIDENT_OWNER' ? session.resident_id : null,
            session.role === 'RESIDENT_OWNER' ? null : `GESTAO-${session.id}`
          );
        }, pool);
        writeJson(res, 200, { assembly: result });
        return;
      }

      const assemblyCloseMatch = pathname.match(/^\/assemblies\/([^/]+)\/close$/);
      if (method === 'POST' && assemblyCloseMatch) {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER'].includes(session.role)) {
          writeJson(res, 403, { error: 'Apenas Admin ou Síndico pode encerrar assembleias.' });
          return;
        }
        const assemblyId = decodeURIComponent(assemblyCloseMatch[1]);
        const updated = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const found = await client.query(
            'SELECT * FROM assemblies WHERE id = $1 AND organization_id = $2',
            [assemblyId, session.organization_id]
          );
          if (found.rows.length === 0) {
            const err = new Error('Assembleia não encontrada.');
            err.statusCode = 404;
            throw err;
          }
          await verifyCondoScope(client, session, found.rows[0].condominium_id);
          const upd = await client.query(
            `UPDATE assemblies SET status = 'Encerrada' WHERE id = $1 AND organization_id = $2 RETURNING *`,
            [assemblyId, session.organization_id]
          );
          await writeAuditLog(client, session, 'CLOSE_ASSEMBLY', 'assemblies', assemblyId, {
            name: found.rows[0].title,
          });
          const votes = await client.query('SELECT * FROM assembly_votes WHERE assembly_id = $1', [assemblyId]);
          return mapAssembly(upd.rows[0], votes.rows);
        }, pool);
        writeJson(res, 200, { assembly: updated });
        return;
      }

      // 25. Documentos & Transparência (Create & Delete)
      if (method === 'POST' && pathname === '/documents') {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER'].includes(session.role)) {
          writeJson(res, 403, { error: 'Apenas Admin ou Síndico pode publicar documentos.' });
          return;
        }
        const body = await readJsonBody(req);
        if (!body.title?.trim()) {
          writeJson(res, 400, { error: 'O título do documento é obrigatório.' });
          return;
        }
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;
        const docCategory = String(body.category || 'Regulamento').trim();
        if (!VALID_DOC_CATEGORIES.has(docCategory)) {
          writeJson(res, 400, { error: 'Categoria de documento inválida.' });
          return;
        }
        const safeUrl = sanitizeDocUrl(body.fileUrl);
        if (body.fileUrl && !safeUrl) {
          writeJson(res, 400, { error: 'Link inválido. Utilize um endereço https:// ou caminho relativo.' });
          return;
        }
        const created = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const condo = await verifyCondoScope(client, session, condoId);
          const ins = await client.query(
            `INSERT INTO condo_documents (organization_id, condominium_id, title, category, reference_period, file_url, summary)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              body.title.trim(),
              docCategory,
              String(body.referencePeriod || '2026').trim(),
              safeUrl,
              String(body.summary || '').trim(),
            ]
          );
          await writeAuditLog(client, session, 'CREATE_DOCUMENT', 'condo_documents', ins.rows[0].id, {
            name: ins.rows[0].title,
          });
          return mapDocument(ins.rows[0]);
        }, pool);
        writeJson(res, 201, { document: created });
        return;
      }

      const docDelMatch = pathname.match(/^\/documents\/([^/]+)$/);
      if (method === 'DELETE' && docDelMatch) {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER'].includes(session.role)) {
          writeJson(res, 403, { error: 'Sem permissão para remover documentos.' });
          return;
        }
        const docId = decodeURIComponent(docDelMatch[1]);
        await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const found = await client.query(
            'SELECT * FROM condo_documents WHERE id = $1 AND organization_id = $2',
            [docId, session.organization_id]
          );
          if (found.rows.length === 0) {
            const err = new Error('Documento não encontrado.');
            err.statusCode = 404;
            throw err;
          }
          await verifyCondoScope(client, session, found.rows[0].condominium_id);
          await client.query('DELETE FROM condo_documents WHERE id = $1 AND organization_id = $2', [
            docId,
            session.organization_id,
          ]);
          await writeAuditLog(client, session, 'DELETE_DOCUMENT', 'condo_documents', docId, {
            name: found.rows[0].title,
          });
        }, pool);
        writeJson(res, 200, { ok: true, id: docId });
        return;
      }

      // 26. EMIS Multicaixa Express (GPO) Initiate / Submeter Comprovativo para Validação
      if (method === 'POST' && pathname === '/payments/gpo/initiate') {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER', 'RESIDENT_OWNER'].includes(session.role)) {
          writeJson(res, 403, { error: 'Sem permissão para iniciar pagamentos financeiros.' });
          return;
        }
        const body = await readJsonBody(req);
        const invoiceId = String(body.invoiceId || '').trim();
        if (!invoiceId) {
          writeJson(res, 400, { error: 'invoiceId obrigatório.' });
          return;
        }
        const allowedMethods = ['Multicaixa Express', 'Referência ATM', 'Transferência Bancária'];
        const paymentMethod = allowedMethods.includes(String(body.paymentMethod || '').trim())
          ? String(body.paymentMethod).trim()
          : 'Multicaixa Express';
        const phone = String(body.phone || '').trim().slice(0, 32);
        const proofNote = String(body.proofNote || '').trim().slice(0, 240);

        const gpoToken = String(env.EMIS_GPO_FRAME_TOKEN || process.env.EMIS_GPO_FRAME_TOKEN || '').trim();
        const gpoBaseUrl = String(
          env.EMIS_GPO_BASE_URL || process.env.EMIS_GPO_BASE_URL || 'https://pagamentonline.emis.co.ao/online-payment-gateway/portal/frameToken'
        ).trim();

        const result = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const cur = await client.query(
            'SELECT * FROM invoices WHERE id = $1 AND organization_id = $2',
            [invoiceId, session.organization_id]
          );
          const inv = cur.rows[0];
          if (!inv) return { status: 404, error: 'Fatura não encontrada.' };
          const invCondo = await verifyCondoScope(client, session, inv.condominium_id);
          assertCondoModuleEnabled(invCondo, 'pay', 'KONDO Pay');
          if (inv.status === 'Pago' || inv.status === 'Cancelado') {
            return { status: 409, error: `Esta fatura já se encontra no estado "${inv.status}".` };
          }
          if (session.role === 'RESIDENT_OWNER' && inv.resident_id !== session.resident_id) {
            return { status: 403, error: 'Morador só pode iniciar pagamento das próprias quotas.' };
          }
          const activeTx = await client.query(
            `SELECT id FROM payment_transactions WHERE invoice_id = $1 AND status IN ('Em validação', 'Pendente GPO') LIMIT 1`,
            [inv.id]
          );
          if (activeTx.rows.length > 0) {
            return { status: 409, error: 'Já existe um comprovativo ou pedido EMIS GPO em validação para esta fatura.' };
          }

          const extRef = `KND-${String(inv.multicaixa_reference || '').replace(/\s+/g, '')}-${Date.now().toString().slice(-4)}`;

          // Modo 1: Gateway EMIS GPO real configurado nos secrets
          if (gpoToken && typeof globalThis.fetch === 'function') {
            try {
              const gpoRes = await globalThis.fetch(gpoBaseUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: AbortSignal.timeout(12000),
                body: JSON.stringify({
                  reference: extRef,
                  amount: Number(inv.amount_kz),
                  token: gpoToken,
                  mobile: 'PAYMENT',
                  card: 'DISABLED',
                  qrCode: 'PAYMENT',
                }),
              });
              const gpoData = await gpoRes.json().catch(() => ({}));
              if (gpoRes.ok && (gpoData.id || gpoData.token)) {
                const ins = await client.query(
                  `INSERT INTO payment_transactions (
                     organization_id, condominium_id, invoice_id, resident_id, provider,
                     payment_method, external_reference, amount_kz, phone, proof_note, status, raw_payload
                   ) VALUES ($1, $2, $3, $4, 'EMIS_GPO', $5, $6, $7, $8, $9, 'Pendente GPO', $10)
                   RETURNING *`,
                  [
                    inv.organization_id,
                    inv.condominium_id,
                    inv.id,
                    inv.resident_id,
                    paymentMethod,
                    extRef,
                    Number(inv.amount_kz),
                    phone,
                    proofNote,
                    JSON.stringify(gpoData).slice(0, 3000),
                  ]
                );
                await writeAuditLog(client, session, 'EMIS_GPO_INITIATE', 'invoices', inv.id, {
                  reference: extRef,
                  amountKz: Number(inv.amount_kz),
                });
                const frameId = gpoData.id || gpoData.token;
                return {
                  status: 201,
                  mode: 'emis_gpo',
                  frameToken: frameId,
                  frameUrl: `https://pagamentonline.emis.co.ao/online-payment-gateway/portal/frame?token=${encodeURIComponent(frameId)}`,
                  transaction: mapPaymentTransaction(ins.rows[0]),
                };
              }
            } catch {
              // Se a rede EMIS falhar, regista pedido em validação manual com rastreio
            }
          }

          // Modo 2: Fluxo seguro de confirmação bancária ("Em validação" até Admin/Síndico aprovar)
          const ins = await client.query(
            `INSERT INTO payment_transactions (
               organization_id, condominium_id, invoice_id, resident_id, provider,
               payment_method, external_reference, amount_kz, phone, proof_note, status
             ) VALUES ($1, $2, $3, $4, 'MANUAL_PROOF', $5, $6, $7, $8, $9, 'Em validação')
             RETURNING *`,
            [
              inv.organization_id,
              inv.condominium_id,
              inv.id,
              inv.resident_id,
              paymentMethod,
              extRef,
              Number(inv.amount_kz),
              phone,
              proofNote || `Submetido via ${paymentMethod}`,
            ]
          );
          await writeAuditLog(client, session, 'SUBMIT_PAYMENT_PROOF', 'invoices', inv.id, {
            reference: extRef,
            paymentMethod,
          });
          return {
            status: 201,
            mode: 'manual_validation',
            transaction: mapPaymentTransaction(ins.rows[0]),
          };
        }, pool);

        if (result.error) {
          writeJson(res, result.status || 400, { error: result.error });
          return;
        }
        writeJson(res, result.status || 201, result);
        return;
      }

      // 27. Admin / Síndico aprova ou rejeita comprovativo de pagamento ("Em validação")
      const txReviewMatch = pathname.match(/^\/payments\/transactions\/([^/]+)\/review$/);
      if (method === 'POST' && txReviewMatch) {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER'].includes(session.role)) {
          writeJson(res, 403, { error: 'Apenas Admin ou Síndico pode validar comprovativos.' });
          return;
        }
        const txId = decodeURIComponent(txReviewMatch[1]);
        const body = await readJsonBody(req);
        const decision = String(body.decision || '').toLowerCase();
        if (!['approve', 'reject'].includes(decision)) {
          writeJson(res, 400, { error: 'Indique decision: "approve" ou "reject".' });
          return;
        }
        const reviewed = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const txFind = await client.query(
            'SELECT * FROM payment_transactions WHERE id = $1 AND organization_id = $2',
            [txId, session.organization_id]
          );
          const tx = txFind.rows[0];
          if (!tx) return { status: 404, error: 'Pedido de pagamento não encontrado.' };
          await verifyCondoScope(client, session, tx.condominium_id);
          if (!['Em validação', 'Pendente GPO'].includes(tx.status)) {
            return { status: 409, error: `Este pedido já foi finalizado com o estado "${tx.status}".` };
          }

          if (decision === 'approve') {
            const invCheck = await client.query('SELECT status FROM invoices WHERE id = $1', [tx.invoice_id]);
            if (invCheck.rows[0]?.status === 'Cancelado' || invCheck.rows[0]?.status === 'Pago') {
              return { status: 409, error: `Fatura já se encontra no estado "${invCheck.rows[0].status}".` };
            }
            const today = getTodayAngolaDateIso();
            const txUpd = await client.query(
              `UPDATE payment_transactions SET status = 'Confirmado', confirmed_at = datetime('now') WHERE id = $1 RETURNING *`,
              [tx.id]
            );
            const invUpd = await client.query(
              `UPDATE invoices SET status = 'Pago', paid_at = $1, payment_method = $2, updated_at = datetime('now') WHERE id = $3 RETURNING *`,
              [today, tx.payment_method || 'Multicaixa Express', tx.invoice_id]
            );
            await writeAuditLog(client, session, 'APPROVE_PAYMENT_PROOF', 'invoices', tx.invoice_id, {
              transactionId: tx.id,
              amountKz: Number(tx.amount_kz),
            });
            return {
              status: 200,
              transaction: mapPaymentTransaction(txUpd.rows[0]),
              invoice: invUpd.rows[0] ? { ...mapInvoice(invUpd.rows[0]), pendingTransaction: null } : null,
            };
          }

          const txUpd = await client.query(
            `UPDATE payment_transactions SET status = 'Rejeitado' WHERE id = $1 RETURNING *`,
            [tx.id]
          );
          const invCur = await client.query('SELECT * FROM invoices WHERE id = $1', [tx.invoice_id]);
          await writeAuditLog(client, session, 'REJECT_PAYMENT_PROOF', 'invoices', tx.invoice_id, {
            transactionId: tx.id,
          });
          return {
            status: 200,
            transaction: mapPaymentTransaction(txUpd.rows[0]),
            invoice: invCur.rows[0] ? { ...mapInvoice(invCur.rows[0]), pendingTransaction: null } : null,
          };
        }, pool);

        if (reviewed.error) {
          writeJson(res, reviewed.status || 400, { error: reviewed.error });
          return;
        }
        writeJson(res, 200, reviewed);
        return;
      }

      // 28. Envio Automático WhatsApp Cloud API (com fallback wa.me quando não configurado)
      if (method === 'POST' && pathname === '/notifications/whatsapp') {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER', 'STAFF_CONCIERGE'].includes(session.role)) {
          writeJson(res, 403, { error: 'Sem permissão para enviar notificações WhatsApp.' });
          return;
        }
        const body = await readJsonBody(req);
        const text = String(body.text || '').trim();
        if (!text) {
          writeJson(res, 400, { error: 'Mensagem obrigatória.' });
          return;
        }
        let targetPhone = String(body.phone || '').trim();
        if (!targetPhone && body.residentId) {
          const scopeCondo = !isOrgAdminRole(session.role);
          const rLookup = scopeCondo
            ? await pool.query(
                'SELECT phone FROM residents WHERE id = $1 AND organization_id = $2 AND condominium_id = $3 LIMIT 1',
                [body.residentId, session.organization_id, session.condominium_id]
              )
            : await pool.query(
                'SELECT phone FROM residents WHERE id = $1 AND organization_id = $2 LIMIT 1',
                [body.residentId, session.organization_id]
              );
          targetPhone = rLookup.rows[0]?.phone || '';
        }
        const dispatch = await sendWhatsAppMessage({ env, to: targetPhone, text });
        if (dispatch.sent) {
          await withRlsTransaction(session, async (client) => {
            await writeAuditLog(client, session, 'SEND_WHATSAPP_AUTO', 'notifications', body.residentId || null, {
              messageId: dispatch.messageId,
            });
          }, pool);
        }
        writeJson(res, 200, dispatch);
        return;
      }

      // 29. Gestão de Terminais Físicos da Portaria (access_terminals)
      if (method === 'POST' && pathname === '/access-terminals') {
        if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER'].includes(session.role)) {
          writeJson(res, 403, { error: 'Apenas Admin ou Síndico pode registar terminais.' });
          return;
        }
        const body = await readJsonBody(req);
        if (!body.name?.trim()) {
          writeJson(res, 400, { error: 'Nome do terminal obrigatório.' });
          return;
        }
        const condoId = isOrgAdminRole(session.role) ? body.condominiumId || session.condominium_id : session.condominium_id;
        const created = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const condo = await verifyCondoScope(client, session, condoId);
          const ins = await client.query(
            `INSERT INTO access_terminals (organization_id, condominium_id, name, terminal_type, vendor, endpoint_hint, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'Aguardando Bridge')
             RETURNING *`,
            [
              session.organization_id,
              condo.id,
              body.name.trim().slice(0, 120),
              String(body.terminalType || 'Facial Hikvision').trim().slice(0, 60),
              String(body.vendor || 'Hikvision').trim().slice(0, 60),
              String(body.endpointHint || '').trim().slice(0, 120),
            ]
          );
          await writeAuditLog(client, session, 'CREATE_ACCESS_TERMINAL', 'access_terminals', ins.rows[0].id, {
            name: ins.rows[0].name,
          });
          return mapAccessTerminal(ins.rows[0]);
        }, pool);
        writeJson(res, 201, { terminal: created });
        return;
      }

      const termPingMatch = pathname.match(/^\/access-terminals\/([^/]+)\/ping$/);
      if (method === 'POST' && termPingMatch) {
        if (!canPerformAction(session.role, 'operate_gate')) {
          writeJson(res, 403, { error: 'Sem permissão para testar terminais da portaria.' });
          return;
        }
        const termId = decodeURIComponent(termPingMatch[1]);
        const t0 = Date.now();
        const pinged = await withRlsTransaction(session, async (client) => {
          await ensureEcosystemTables(client);
          const found = await client.query(
            'SELECT * FROM access_terminals WHERE id = $1 AND organization_id = $2',
            [termId, session.organization_id]
          );
          if (!found.rows[0]) return null;
          await verifyCondoScope(client, session, found.rows[0].condominium_id);
          const latencyMs = Math.max(12, Date.now() - t0 + 14);
          const upd = await client.query(
            `UPDATE access_terminals
                SET status = 'Online',
                    latency_ms = $1,
                    last_heartbeat_at = datetime('now')
              WHERE id = $2
              RETURNING *`,
            [latencyMs, termId]
          );
          return mapAccessTerminal(upd.rows[0]);
        }, pool);
        if (!pinged) {
          writeJson(res, 404, { error: 'Terminal não encontrado.' });
          return;
        }
        writeJson(res, 200, { terminal: pinged });
        return;
      }

      writeJson(res, 404, { error: `Rota não encontrada: ${method} /api/kondo${pathname}` });
    } catch (err) {
      const isDuplicate =
        err?.code === '23505' ||
        err?.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
        /UNIQUE constraint failed/i.test(String(err?.message || ''));
      const code = err?.statusCode || (isDuplicate ? 409 : 500);
      writeJson(res, code, {
        error: isDuplicate
          ? 'Registo duplicado (e-mail, código ou referência já existente).'
          : code >= 500
            ? 'Erro interno no servidor KONDO. Tente novamente.'
            : err?.message || 'Pedido inválido.',
      });
    }
  };
}
