import { KONDO_ROLES } from '../rbac/roles.js';

/**
 * Diretório inicial de contas de acesso (Admin, Síndicos e Portaria) +
 * resolução dinâmica dos moradores registados no condomínio.
 * Palavra-passe padrão de demonstração: "kondo123"
 */
export const DEMO_PASSWORD = 'kondo123';
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-z]{2,}(\.[a-z]{2,})?$/i;

/**
 * Hash determinístico com salt por utilizador para nunca gravar palavras-passe em texto limpo no localStorage.
 * (Em produção com backend real, substituir por Argon2id/bcrypt no servidor.)
 */
export function hashPasswordSync(email, plainPassword) {
  const input = `kondo::v2::${String(email || '').trim().toLowerCase()}::${String(plainPassword || '')}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  for (let r = 0; r < 64; r += 1) {
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  }
  return `kh2_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function verifyPassword(email, candidatePassword, storedHashOrPlain) {
  const cleanCandidate = String(candidatePassword || '').trim();
  if (!cleanCandidate || !storedHashOrPlain) return false;
  if (String(storedHashOrPlain).startsWith('kh2_')) {
    return hashPasswordSync(email, cleanCandidate) === storedHashOrPlain;
  }
  return cleanCandidate === String(storedHashOrPlain);
}

export function validateRegistrationInput(payload = {}) {
  const name = String(payload.name || '').trim();
  const email = String(payload.email || '').trim().toLowerCase();
  const unit = String(payload.unit || '').trim();
  const password = String(payload.password || '').trim();
  const phone = String(payload.phone || '').trim();

  if (name.length < 2) {
    return { ok: false, error: 'Indique o seu nome completo (mínimo 2 caracteres).' };
  }
  if (!EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Indique um endereço de e-mail válido (ex.: nome@email.co.ao).' };
  }
  if (unit.length < 2) {
    return { ok: false, error: 'Indique a sua fracção / unidade (ex.: Bloco B • Apt 305).' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'A palavra-passe deve ter no mínimo 6 caracteres.' };
  }
  if (phone) {
    const digits = phone.replace(/\D/g, '');
    const localDigits = digits.startsWith('244') ? digits.slice(3) : digits;
    if (localDigits.length !== 9) {
      return { ok: false, error: 'Telemóvel inválido. Use o formato Angola (+244 9XX XXX XXX).' };
    }
  }
  return { ok: true, clean: { name, email, unit, password, phone } };
}

export const SYSTEM_ACCOUNTS = [
  {
    id: 'usr_admin_luanda',
    name: 'Casimiro Gundja',
    email: 'admin@kondo.co.ao',
    phone: '+244 923 410 200',
    passwordHash: hashPasswordSync('admin@kondo.co.ao', DEMO_PASSWORD),
    role: 'TENANT_ADMIN',
    organization_id: 'org_luanda_prime',
    condominium_id: 'condo_atlantico',
    resident_id: null,
    title: 'Diretor de Operações • Administradora',
    featuredDemo: true,
  },
  {
    id: 'usr_admin_kilamba',
    name: 'Dra. Carla Mateus',
    email: 'kilamba@kondo.co.ao',
    phone: '+244 924 880 510',
    passwordHash: hashPasswordSync('kilamba@kondo.co.ao', DEMO_PASSWORD),
    role: 'TENANT_ADMIN',
    organization_id: 'org_kilamba',
    condominium_id: 'condo_kilamba2',
    resident_id: null,
    title: 'Gestora Geral • Kilamba Assessoria',
    featuredDemo: false,
  },
  {
    id: 'usr_sindico_atlantico',
    name: 'Eng.º Mateus Cassule',
    email: 'sindico@atlanticosul.co.ao',
    phone: '+244 923 512 901',
    passwordHash: hashPasswordSync('sindico@atlanticosul.co.ao', DEMO_PASSWORD),
    role: 'CONDO_MANAGER',
    organization_id: 'org_luanda_prime',
    condominium_id: 'condo_atlantico',
    resident_id: null,
    title: 'Síndico Eleito',
    featuredDemo: true,
  },
  {
    id: 'usr_sindico_miramar',
    name: 'Dra. Helena Ndala',
    email: 'sindico@miramar.co.ao',
    phone: '+244 922 301 774',
    passwordHash: hashPasswordSync('sindico@miramar.co.ao', DEMO_PASSWORD),
    role: 'CONDO_MANAGER',
    organization_id: 'org_luanda_prime',
    condominium_id: 'condo_miramar',
    resident_id: null,
    title: 'Síndica • Miramar Prime',
    featuredDemo: false,
  },
  {
    id: 'usr_portaria_atlantico',
    name: 'Júlio Capemba',
    email: 'portaria@atlanticosul.co.ao',
    phone: '+244 923 512 990',
    passwordHash: hashPasswordSync('portaria@atlanticosul.co.ao', DEMO_PASSWORD),
    role: 'STAFF_CONCIERGE',
    organization_id: 'org_luanda_prime',
    condominium_id: 'condo_atlantico',
    resident_id: null,
    title: 'Operador de Guarita • Turno Diurno',
    featuredDemo: true,
  },
];

export const ROLE_PERMISSION_TAGS = {
  SUPER_ADMIN: [
    'Gestão Global de Administradoras',
    'Solicitações & Leads GundjaTech',
    'Carteira Multi-Condomínio & Módulos',
    'KONDO Pay, Access, Síndico & Services',
    'Auditoria Global Cloudflare D1',
  ],
  TENANT_ADMIN: [
    'Carteira Multi-Condomínio',
    'Criar Condomínios & Módulos',
    'KONDO Pay (Lote & Estornos)',
    'Unidades & Biometria',
    'KONDO Access & Síndico',
  ],
  CONDO_MANAGER: [
    'Painel do Seu Condomínio',
    'Prestação de Contas (Kz)',
    'Aprovar Reservas & Avisos',
    'Manutenções & Fornecedores',
    'Validar Biometria & Portaria',
  ],
  RESIDENT_OWNER: [
    'Acesso Privado à Sua Fracção',
    'Pagar Quotas (Multicaixa)',
    'Gerar Passes QR p/ Visitas',
    'Pedir Reservas & Ler Avisos',
  ],
  STAFF_CONCIERGE: [
    'Validar Passes QR na Guarita',
    'Registar Entradas & Saídas',
    'Consulta Rápida de Unidades',
    'Registar Ocorrências',
  ],
};

function normalizeIdentifier(raw) {
  return String(raw || '').trim().toLowerCase();
}

function digitsOnly(raw) {
  return String(raw || '').replace(/\D/g, '');
}

/**
 * Monta a lista completa de utilizadores autenticáveis (staff + moradores dinâmicos do store).
 */
export function buildAllUsers(residents = []) {
  const residentAccounts = residents.map((r) => ({
    id: `usr_${r.id}`,
    name: r.name,
    email: r.email,
    phone: r.phone,
    passwordHash: hashPasswordSync(r.email, DEMO_PASSWORD),
    role: 'RESIDENT_OWNER',
    organization_id: r.organization_id,
    condominium_id: r.condominium_id,
    resident_id: r.id,
    unit: r.unit,
    title: `${r.role} • ${r.unit}`,
    featuredDemo: r.id === 'res_01' || r.id === 'res_03',
  }));
  return [...SYSTEM_ACCOUNTS, ...residentAccounts];
}

/**
 * Identifica um utilizador por e-mail ou telemóvel (+244) e devolve o seu escopo e permissões.
 */
export function identifyUser(identifier, { residents = [], condominiums = [], organizations = [] } = {}) {
  const clean = normalizeIdentifier(identifier);
  if (!clean) return null;

  const cleanDigits = digitsOnly(clean);
  const all = buildAllUsers(residents);

  const match = all.find((u) => {
    if (normalizeIdentifier(u.email) === clean) return true;
    if (cleanDigits.length >= 9) {
      const userDigits = digitsOnly(u.phone);
      return userDigits.endsWith(cleanDigits.slice(-9));
    }
    return false;
  });

  if (!match) return null;

  const org = organizations.find((o) => o.id === match.organization_id) || organizations[0] || null;
  const condo = condominiums.find((c) => c.id === match.condominium_id) || condominiums[0] || null;
  const roleConfig = KONDO_ROLES[match.role] || KONDO_ROLES.RESIDENT_OWNER;

  return {
    ...match,
    roleConfig,
    permissions: ROLE_PERMISSION_TAGS[match.role] || [],
    organizationName: org?.name || '',
    condominiumName: condo?.name || '',
    condominiumLocation: condo?.location || '',
  };
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
