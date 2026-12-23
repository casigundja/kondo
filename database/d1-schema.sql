-- ============================================================================
-- KONDO — Gestão Inteligente de Comunidades (Angola • pt-AO • Kwanzas Kz)
-- Esquema Relacional Nativo Cloudflare D1 / SQLite (Multi-Tenant & Multi-Condo)
-- ============================================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  nif TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL DEFAULT 'Luanda',
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'KONDO Enterprise Multi-Condomínio',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS condominiums (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  nif TEXT NOT NULL,
  total_units INTEGER NOT NULL CHECK (total_units > 0),
  occupied_units INTEGER NOT NULL DEFAULT 0 CHECK (occupied_units >= 0 AND occupied_units <= total_units),
  monthly_fee_kz INTEGER NOT NULL CHECK (monthly_fee_kz >= 0),
  syndic_name TEXT NOT NULL,
  syndic_phone TEXT NOT NULL,
  multicaixa_entity TEXT NOT NULL,
  modules TEXT NOT NULL DEFAULT '{"pay":true,"access":true,"services":true,"reservations":true,"assemblies":true,"aiAssist":true}',
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
  archived_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS residents (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  unit TEXT NOT NULL,
  name TEXT NOT NULL,
  resident_type TEXT NOT NULL DEFAULT 'Proprietário' CHECK (resident_type IN ('Proprietário', 'Proprietária', 'Inquilino', 'Inquilina')),
  bi_number TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  vehicle_plate TEXT DEFAULT 'Sem viatura',
  biometric_status TEXT NOT NULL DEFAULT 'Pendente' CHECK (biometric_status IN ('Pendente', 'Validada', 'Expirada')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (condominium_id, email)
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT REFERENCES condominiums(id) ON DELETE SET NULL,
  resident_id TEXT REFERENCES residents(id) ON DELETE SET NULL,
  role TEXT NOT NULL CHECK (role IN ('SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER', 'RESIDENT_OWNER', 'STAFF_CONCIERGE')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  job_title TEXT,
  password_hash TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id TEXT REFERENCES residents(id) ON DELETE SET NULL,
  unit TEXT NOT NULL,
  resident_name TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_kz INTEGER NOT NULL CHECK (amount_kz > 0),
  due_date TEXT NOT NULL,
  paid_at TEXT,
  status TEXT NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Pago', 'Em atraso', 'Cancelado')),
  payment_method TEXT NOT NULL DEFAULT 'Referência Multicaixa',
  multicaixa_entity TEXT NOT NULL,
  multicaixa_reference TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (condominium_id, multicaixa_reference)
);

CREATE TABLE IF NOT EXISTS access_logs (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id TEXT REFERENCES residents(id) ON DELETE SET NULL,
  visitor_name TEXT NOT NULL,
  document_bi TEXT NOT NULL,
  access_type TEXT NOT NULL CHECK (access_type IN ('Visitante', 'Prestador', 'Entrega')),
  unit TEXT NOT NULL,
  authorized_by TEXT NOT NULL,
  gate TEXT NOT NULL,
  qr_code TEXT NOT NULL UNIQUE,
  time_label TEXT NOT NULL DEFAULT '09:00',
  status TEXT NOT NULL DEFAULT 'Autorizado' CHECK (status IN ('Autorizado', 'No condomínio', 'Saída registada', 'Revogado')),
  entered_at TEXT,
  exited_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reservations (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id TEXT REFERENCES residents(id) ON DELETE SET NULL,
  area TEXT NOT NULL,
  unit TEXT NOT NULL,
  resident_name TEXT NOT NULL,
  reservation_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  fee_kz INTEGER NOT NULL DEFAULT 0 CHECK (fee_kz >= 0),
  status TEXT NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Confirmada', 'Recusada', 'Cancelada')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id TEXT REFERENCES residents(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Média' CHECK (priority IN ('Alta', 'Média', 'Baixa')),
  assignee TEXT NOT NULL DEFAULT 'Equipa Técnica Interna',
  status TEXT NOT NULL DEFAULT 'Aberta' CHECK (status IN ('Aberta', 'Em andamento', 'Concluída')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  channel TEXT NOT NULL,
  audience TEXT NOT NULL,
  body TEXT NOT NULL,
  read_rate INTEGER NOT NULL DEFAULT 0 CHECK (read_rate BETWEEN 0 AND 100),
  published_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS service_providers (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  city TEXT NOT NULL,
  rating REAL NOT NULL DEFAULT 5.0,
  response_sla TEXT NOT NULL,
  price_hint TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 1 CHECK (verified IN (0, 1)),
  phone TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT REFERENCES condominiums(id) ON DELETE SET NULL,
  actor_user_id TEXT REFERENCES user_profiles(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS parcels (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id TEXT REFERENCES residents(id) ON DELETE SET NULL,
  unit TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  carrier TEXT NOT NULL DEFAULT 'Estafeta / Correios',
  description TEXT NOT NULL,
  pickup_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Aguardando Levantamento' CHECK (status IN ('Aguardando Levantamento', 'Entregue')),
  received_by TEXT NOT NULL DEFAULT 'Portaria',
  delivered_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS assemblies (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  meeting_date TEXT NOT NULL,
  options_json TEXT NOT NULL DEFAULT '["A favor","Contra","Abstenção"]',
  status TEXT NOT NULL DEFAULT 'Aberta' CHECK (status IN ('Aberta', 'Encerrada')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS assembly_votes (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  assembly_id TEXT NOT NULL REFERENCES assemblies(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id TEXT REFERENCES residents(id) ON DELETE SET NULL,
  unit TEXT NOT NULL,
  choice TEXT NOT NULL,
  voted_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (assembly_id, unit)
);

CREATE TABLE IF NOT EXISTS condo_documents (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Regulamento' CHECK (category IN ('Regulamento', 'Balancete', 'Ata', 'Contrato', 'Manual')),
  reference_period TEXT NOT NULL DEFAULT '2026',
  file_url TEXT,
  summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS leads (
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
);

CREATE TABLE IF NOT EXISTS payment_transactions (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  resident_id TEXT REFERENCES residents(id) ON DELETE SET NULL,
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
);

CREATE TABLE IF NOT EXISTS access_terminals (
  id TEXT PRIMARY KEY DEFAULT (
    lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))
  ),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id TEXT NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  terminal_type TEXT NOT NULL DEFAULT 'Leitor QR KONDO',
  vendor TEXT NOT NULL DEFAULT 'KONDO Access',
  endpoint_hint TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Aguardando Bridge',
  latency_ms INTEGER,
  last_heartbeat_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_condominiums_org ON condominiums(organization_id);
CREATE INDEX IF NOT EXISTS idx_residents_scope ON residents(organization_id, condominium_id);
CREATE INDEX IF NOT EXISTS idx_invoices_scope_status ON invoices(organization_id, condominium_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_resident ON invoices(resident_id);
CREATE INDEX IF NOT EXISTS idx_access_scope_status ON access_logs(organization_id, condominium_id, status);
CREATE INDEX IF NOT EXISTS idx_reservations_scope ON reservations(organization_id, condominium_id, reservation_date);
CREATE INDEX IF NOT EXISTS idx_tickets_scope ON tickets(organization_id, condominium_id, status);
CREATE INDEX IF NOT EXISTS idx_announcements_scope ON announcements(organization_id, condominium_id);
CREATE INDEX IF NOT EXISTS idx_audit_scope ON audit_logs(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_parcels_scope ON parcels(organization_id, condominium_id, status);
CREATE INDEX IF NOT EXISTS idx_assemblies_scope ON assemblies(organization_id, condominium_id, status);
CREATE INDEX IF NOT EXISTS idx_assembly_votes_aid ON assembly_votes(assembly_id);
CREATE INDEX IF NOT EXISTS idx_assembly_votes_scope ON assembly_votes(organization_id, condominium_id);
CREATE INDEX IF NOT EXISTS idx_condo_docs_scope ON condo_documents(organization_id, condominium_id);
CREATE INDEX IF NOT EXISTS idx_users_org_role_active ON user_profiles(organization_id, role, is_active);
CREATE INDEX IF NOT EXISTS idx_users_condo ON user_profiles(condominium_id);
CREATE INDEX IF NOT EXISTS idx_users_resident ON user_profiles(resident_id);
CREATE INDEX IF NOT EXISTS idx_access_resident ON access_logs(resident_id);
CREATE INDEX IF NOT EXISTS idx_reservations_resident ON reservations(resident_id);
CREATE INDEX IF NOT EXISTS idx_tickets_resident ON tickets(resident_id);
CREATE INDEX IF NOT EXISTS idx_parcels_resident ON parcels(resident_id);
CREATE INDEX IF NOT EXISTS idx_providers_org ON service_providers(organization_id);
CREATE INDEX IF NOT EXISTS idx_payment_tx_extref ON payment_transactions(external_reference);
CREATE INDEX IF NOT EXISTS idx_payment_tx_invoice ON payment_transactions(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payment_tx_scope ON payment_transactions(organization_id, condominium_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_access_terminals_scope ON access_terminals(organization_id, condominium_id);
CREATE INDEX IF NOT EXISTS idx_invoices_ref ON invoices(multicaixa_reference);
CREATE INDEX IF NOT EXISTS idx_invoices_scope_due ON invoices(organization_id, condominium_id, due_date);
CREATE INDEX IF NOT EXISTS idx_audit_condo ON audit_logs(condominium_id);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_user_id);
