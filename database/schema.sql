-- ============================================================================
-- KONDO — Gestão Inteligente de Comunidades (Angola • pt-AO • Kwanzas Kz)
-- Esquema Relacional Multiempresa e Multi-Condomínio (PostgreSQL 15+ / Supabase)
-- Inclui isolamento estrito via Row-Level Security (RLS) por:
--   - organization_id (Administradora / Tenant)
--   - condominium_id  (Condomínio)
--   - resident_id     (Fracção do Morador)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Tipos Enumerados Oficiais KONDO
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE kondo_role AS ENUM (
    'SUPER_ADMIN',
    'TENANT_ADMIN',
    'CONDO_MANAGER',
    'RESIDENT_OWNER',
    'STAFF_CONCIERGE'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE invoice_status AS ENUM ('Pendente', 'Pago', 'Em atraso', 'Cancelado');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE biometric_status AS ENUM ('Pendente', 'Validada', 'Expirada');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE access_status AS ENUM ('Autorizado', 'No condomínio', 'Saída registada', 'Revogado');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE reservation_status AS ENUM ('Pendente', 'Confirmada', 'Recusada', 'Cancelada');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ticket_status AS ENUM ('Aberta', 'Em andamento', 'Concluída');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 2. Tabelas Core (Multi-Tenant & Multi-Condomínio)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  nif TEXT NOT NULL UNIQUE,
  city TEXT NOT NULL DEFAULT 'Luanda',
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'KONDO Enterprise Multi-Condomínio',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS condominiums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  nif TEXT NOT NULL,
  total_units INTEGER NOT NULL CHECK (total_units > 0),
  occupied_units INTEGER NOT NULL DEFAULT 0 CHECK (occupied_units >= 0 AND occupied_units <= total_units),
  monthly_fee_kz BIGINT NOT NULL CHECK (monthly_fee_kz >= 0),
  syndic_name TEXT NOT NULL,
  syndic_phone TEXT NOT NULL,
  multicaixa_entity VARCHAR(5) NOT NULL,
  modules JSONB NOT NULL DEFAULT '{"pay":true,"access":true,"services":true,"reservations":true,"assemblies":true,"aiAssist":true}'::jsonb,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, code)
);

-- Migração idempotente para bases existentes
ALTER TABLE condominiums ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE condominiums ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS residents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id UUID NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  unit TEXT NOT NULL,
  name TEXT NOT NULL,
  resident_type TEXT NOT NULL DEFAULT 'Proprietário' CHECK (resident_type IN ('Proprietário', 'Proprietária', 'Inquilino', 'Inquilina')),
  bi_number TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  vehicle_plate TEXT DEFAULT 'Sem viatura',
  biometric_status biometric_status NOT NULL DEFAULT 'Pendente',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (condominium_id, email)
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id UUID REFERENCES condominiums(id) ON DELETE SET NULL,
  resident_id UUID REFERENCES residents(id) ON DELETE SET NULL,
  role kondo_role NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  job_title TEXT,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id UUID NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id UUID REFERENCES residents(id) ON DELETE SET NULL,
  unit TEXT NOT NULL,
  resident_name TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_kz BIGINT NOT NULL CHECK (amount_kz > 0),
  due_date DATE NOT NULL,
  paid_at DATE,
  status invoice_status NOT NULL DEFAULT 'Pendente',
  payment_method TEXT NOT NULL DEFAULT 'Referência Multicaixa',
  multicaixa_entity VARCHAR(5) NOT NULL,
  multicaixa_reference TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (condominium_id, multicaixa_reference)
);

CREATE TABLE IF NOT EXISTS access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id UUID NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id UUID REFERENCES residents(id) ON DELETE SET NULL,
  visitor_name TEXT NOT NULL,
  document_bi TEXT NOT NULL,
  access_type TEXT NOT NULL CHECK (access_type IN ('Visitante', 'Prestador', 'Entrega')),
  unit TEXT NOT NULL,
  authorized_by TEXT NOT NULL,
  gate TEXT NOT NULL,
  qr_code TEXT NOT NULL UNIQUE,
  time_label VARCHAR(10) NOT NULL DEFAULT '09:00',
  status access_status NOT NULL DEFAULT 'Autorizado',
  entered_at TIMESTAMPTZ,
  exited_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id UUID NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id UUID REFERENCES residents(id) ON DELETE SET NULL,
  area TEXT NOT NULL,
  unit TEXT NOT NULL,
  resident_name TEXT NOT NULL,
  reservation_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  fee_kz BIGINT NOT NULL DEFAULT 0 CHECK (fee_kz >= 0),
  status reservation_status NOT NULL DEFAULT 'Pendente',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id UUID NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  resident_id UUID REFERENCES residents(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Média' CHECK (priority IN ('Alta', 'Média', 'Baixa')),
  assignee TEXT NOT NULL DEFAULT 'Equipa Técnica Interna',
  status ticket_status NOT NULL DEFAULT 'Aberta',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id UUID NOT NULL REFERENCES condominiums(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  channel TEXT NOT NULL,
  audience TEXT NOT NULL,
  body TEXT NOT NULL,
  read_rate SMALLINT NOT NULL DEFAULT 0 CHECK (read_rate BETWEEN 0 AND 100),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS service_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  city TEXT NOT NULL,
  rating NUMERIC(2,1) NOT NULL DEFAULT 5.0,
  response_sla TEXT NOT NULL,
  price_hint TEXT NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT true,
  phone TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  condominium_id UUID REFERENCES condominiums(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  actor_role kondo_role NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. Índices de Performance (Isolamento por Tenant & Condomínio)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_condominiums_org ON condominiums(organization_id);
CREATE INDEX IF NOT EXISTS idx_residents_scope ON residents(organization_id, condominium_id);
CREATE INDEX IF NOT EXISTS idx_invoices_scope_status ON invoices(organization_id, condominium_id, status);
CREATE INDEX IF NOT EXISTS idx_invoices_resident ON invoices(resident_id);
CREATE INDEX IF NOT EXISTS idx_access_scope_status ON access_logs(organization_id, condominium_id, status);
CREATE INDEX IF NOT EXISTS idx_reservations_scope ON reservations(organization_id, condominium_id, reservation_date);
CREATE INDEX IF NOT EXISTS idx_tickets_scope ON tickets(organization_id, condominium_id, status);
CREATE INDEX IF NOT EXISTS idx_announcements_scope ON announcements(organization_id, condominium_id);
CREATE INDEX IF NOT EXISTS idx_audit_scope ON audit_logs(organization_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. Funções Auxiliares de Sessão JWT / RLS
--    (Lê claims da sessão PostgreSQL: app.user_id / app.role / app.org_id / app.condo_id / app.resident_id)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION kondo_current_role() RETURNS TEXT LANGUAGE sql STABLE AS $$
  SELECT COALESCE(NULLIF(current_setting('app.role', true), ''), '');
$$;

CREATE OR REPLACE FUNCTION kondo_current_org_id() RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.org_id', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION kondo_current_condo_id() RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.condo_id', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION kondo_current_resident_id() RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.resident_id', true), '')::uuid;
$$;

-- ----------------------------------------------------------------------------
-- 5. Row-Level Security (RLS) — Isolamento Multiempresa e por Fracção
-- ----------------------------------------------------------------------------
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE condominiums ENABLE ROW LEVEL SECURITY;
ALTER TABLE residents ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Organizations: apenas o próprio tenant
DROP POLICY IF EXISTS org_isolation ON organizations;
CREATE POLICY org_isolation ON organizations
  USING (id = kondo_current_org_id());

-- Condominiums: Admin vê toda a carteira da org; demais perfis veem apenas o seu condomínio
DROP POLICY IF EXISTS condo_isolation ON condominiums;
CREATE POLICY condo_isolation ON condominiums
  USING (
    organization_id = kondo_current_org_id()
    AND (kondo_current_role() = 'TENANT_ADMIN' OR id = kondo_current_condo_id())
  );

-- Residents: Admin/Síndico/Portaria veem o condomínio; Morador vê apenas o próprio registo
DROP POLICY IF EXISTS residents_isolation ON residents;
CREATE POLICY residents_isolation ON residents
  USING (
    organization_id = kondo_current_org_id()
    AND (
      kondo_current_role() = 'TENANT_ADMIN'
      OR (kondo_current_role() IN ('CONDO_MANAGER', 'STAFF_CONCIERGE') AND condominium_id = kondo_current_condo_id())
      OR (kondo_current_role() = 'RESIDENT_OWNER' AND id = kondo_current_resident_id())
    )
  );

-- Invoices (KONDO Pay): Portaria NÃO tem acesso; Morador vê apenas as próprias faturas
DROP POLICY IF EXISTS invoices_isolation ON invoices;
CREATE POLICY invoices_isolation ON invoices
  USING (
    organization_id = kondo_current_org_id()
    AND (
      kondo_current_role() = 'TENANT_ADMIN'
      OR (kondo_current_role() = 'CONDO_MANAGER' AND condominium_id = kondo_current_condo_id())
      OR (kondo_current_role() = 'RESIDENT_OWNER' AND resident_id = kondo_current_resident_id())
    )
  );

-- Access Logs (KONDO Access): Morador vê apenas os seus Passes QR
DROP POLICY IF EXISTS access_isolation ON access_logs;
CREATE POLICY access_isolation ON access_logs
  USING (
    organization_id = kondo_current_org_id()
    AND (
      kondo_current_role() = 'TENANT_ADMIN'
      OR (kondo_current_role() IN ('CONDO_MANAGER', 'STAFF_CONCIERGE') AND condominium_id = kondo_current_condo_id())
      OR (kondo_current_role() = 'RESIDENT_OWNER' AND resident_id = kondo_current_resident_id())
    )
  );

-- Reservations: Morador vê apenas as suas reservas
DROP POLICY IF EXISTS reservations_isolation ON reservations;
CREATE POLICY reservations_isolation ON reservations
  USING (
    organization_id = kondo_current_org_id()
    AND (
      kondo_current_role() = 'TENANT_ADMIN'
      OR (kondo_current_role() IN ('CONDO_MANAGER', 'STAFF_CONCIERGE') AND condominium_id = kondo_current_condo_id())
      OR (kondo_current_role() = 'RESIDENT_OWNER' AND resident_id = kondo_current_resident_id())
    )
  );

-- Announcements: todos os perfis autenticados do condomínio podem ler
DROP POLICY IF EXISTS announcements_isolation ON announcements;
CREATE POLICY announcements_isolation ON announcements
  USING (
    organization_id = kondo_current_org_id()
    AND (kondo_current_role() = 'TENANT_ADMIN' OR condominium_id = kondo_current_condo_id())
  );

-- Tickets: Morador vê apenas ocorrências vinculadas à sua fracção
DROP POLICY IF EXISTS tickets_isolation ON tickets;
CREATE POLICY tickets_isolation ON tickets
  USING (
    organization_id = kondo_current_org_id()
    AND (
      kondo_current_role() = 'TENANT_ADMIN'
      OR (kondo_current_role() IN ('CONDO_MANAGER', 'STAFF_CONCIERGE') AND condominium_id = kondo_current_condo_id())
      OR (kondo_current_role() = 'RESIDENT_OWNER' AND resident_id = kondo_current_resident_id())
    )
  );

-- Audit Logs: apenas Admin da Administradora
DROP POLICY IF EXISTS audit_isolation ON audit_logs;
CREATE POLICY audit_isolation ON audit_logs
  USING (
    organization_id = kondo_current_org_id()
    AND kondo_current_role() = 'TENANT_ADMIN'
  );
