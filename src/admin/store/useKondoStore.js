import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { kondoApi, setApiActiveOrg } from '../api/kondoApi.js';
import {
  DEMO_PASSWORD,
  hashPasswordSync,
  identifyUser,
  validateRegistrationInput,
  verifyPassword,
} from '../auth/accounts.js';
import {
  INITIAL_ACCESS_LOGS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CONDOMINIUMS,
  INITIAL_INVOICES,
  INITIAL_ORGANIZATIONS,
  INITIAL_RESERVATIONS,
  INITIAL_RESIDENTS,
  INITIAL_TICKETS,
  SERVICE_PROVIDERS,
  generateMulticaixaRef,
  generateQrCode,
} from '../data/mockTenants.js';
import {
  canPerformAction,
  getEffectiveAllowedTabs,
  getTodayAngolaIso,
  normalizeInvoicesStatus,
  reconcileResidentsFinancialStatus,
} from '../rbac/permissions.js';
import { getRoleConfig } from '../rbac/roles.js';
import { formatAngolaTime } from '../utils/angolaTime.js';

const STORAGE_KEY = 'kondo_admin_state_v2';

const DEFAULT_PERSISTED = {
  organizations: INITIAL_ORGANIZATIONS,
  condominiums: INITIAL_CONDOMINIUMS,
  residents: reconcileResidentsFinancialStatus(INITIAL_RESIDENTS, INITIAL_INVOICES),
  invoices: INITIAL_INVOICES,
  accessLogs: INITIAL_ACCESS_LOGS,
  reservations: INITIAL_RESERVATIONS,
  tickets: INITIAL_TICKETS,
  announcements: INITIAL_ANNOUNCEMENTS,
  providers: SERVICE_PROVIDERS,
  teamUsers: [],
  auditLogs: [],
  activeOrgId: INITIAL_ORGANIZATIONS[0].id,
  activeCondoId: INITIAL_CONDOMINIUMS[0].id,
  activeRole: 'TENANT_ADMIN',
  activeResidentId: INITIAL_RESIDENTS[0].id,
  sessionUser: null,
  rememberSession: true,
  customPasswords: {},
};

function sanitizePersistedState(parsed) {
  if (!parsed || typeof parsed !== 'object') return DEFAULT_PERSISTED;
  if (!Array.isArray(parsed.organizations) || parsed.organizations.length === 0) return DEFAULT_PERSISTED;
  if (!Array.isArray(parsed.condominiums) || parsed.condominiums.length === 0) return DEFAULT_PERSISTED;

  const residents = Array.isArray(parsed.residents) ? parsed.residents : INITIAL_RESIDENTS;
  const invoices = Array.isArray(parsed.invoices) ? parsed.invoices : INITIAL_INVOICES;

  return {
    ...DEFAULT_PERSISTED,
    ...parsed,
    residents: reconcileResidentsFinancialStatus(residents, invoices),
    invoices,
    accessLogs: Array.isArray(parsed.accessLogs) ? parsed.accessLogs : INITIAL_ACCESS_LOGS,
    reservations: Array.isArray(parsed.reservations) ? parsed.reservations : INITIAL_RESERVATIONS,
    tickets: Array.isArray(parsed.tickets) ? parsed.tickets : INITIAL_TICKETS,
    announcements: Array.isArray(parsed.announcements) ? parsed.announcements : INITIAL_ANNOUNCEMENTS,
    providers: Array.isArray(parsed.providers) ? parsed.providers : SERVICE_PROVIDERS,
    teamUsers: Array.isArray(parsed.teamUsers) ? parsed.teamUsers : [],
    auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    customPasswords:
      parsed.customPasswords && typeof parsed.customPasswords === 'object'
        ? parsed.customPasswords
        : {},
  };
}

function loadInitialState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    return sanitizePersistedState(JSON.parse(raw));
  } catch {
    return DEFAULT_PERSISTED;
  }
}

const KondoContext = createContext(null);

export function KondoStoreProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [toasts, setToasts] = useState([]);
  const [dbMode, setDbMode] = useState('checking'); // 'checking' | 'd1' | 'local'

  const notify = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((cur) => [...cur, { id, message, tone }]);
    setTimeout(() => {
      setToasts((cur) => cur.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((cur) => cur.filter((t) => t.id !== id));
  }, []);

  const hydrateFromServer = useCallback(async () => {
    const res = await kondoApi.bootstrap();
    if (!res.ok) return false;
    const d = res.data;
    setState((cur) => ({
      ...cur,
      organizations: Array.isArray(d.organizations) ? d.organizations : [],
      condominiums: Array.isArray(d.condominiums) ? d.condominiums : [],
      teamUsers: Array.isArray(d.teamUsers) ? d.teamUsers : [],
      auditLogs: Array.isArray(d.auditLogs) ? d.auditLogs : [],
      leads: Array.isArray(d.leads) ? d.leads : [],
      gundjaTechWebhookConfigured: Boolean(d.gundjaTechWebhookConfigured),
      integrationsStatus: d.integrationsStatus || {},
      residents: d.residents || [],
      invoices: d.invoices || [],
      accessLogs: d.accessLogs || [],
      accessTerminals: Array.isArray(d.accessTerminals) ? d.accessTerminals : [],
      reservations: d.reservations || [],
      tickets: d.tickets || [],
      announcements: d.announcements || [],
      parcels: Array.isArray(d.parcels) ? d.parcels : [],
      assemblies: Array.isArray(d.assemblies) ? d.assemblies : [],
      documents: Array.isArray(d.documents) ? d.documents : [],
      providers: Array.isArray(d.providers) ? d.providers : [],
      sessionUser: d.sessionUser || null,
      activeRole: d.sessionUser?.role || cur.activeRole,
      activeOrgId:
        d.sessionUser?.role === 'SUPER_ADMIN' &&
        d.organizations?.some((o) => o.id === cur.activeOrgId)
          ? cur.activeOrgId
          : d.sessionUser?.organization_id || d.organizations?.[0]?.id || cur.activeOrgId,
      activeCondoId:
        d.condominiums?.some((c) => c.id === cur.activeCondoId) &&
        (d.sessionUser?.role === 'TENANT_ADMIN' || d.sessionUser?.role === 'SUPER_ADMIN')
          ? cur.activeCondoId
          : d.sessionUser?.condominium_id || d.condominiums?.[0]?.id || null,
      activeResidentId: d.sessionUser?.resident_id || d.residents?.[0]?.id || cur.activeResidentId,
    }));
    return true;
  }, []);

  // Detect live Cloudflare D1 backend on mount and restore active HttpOnly session if present
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const health = await kondoApi.health();
        if (!alive) return;
        if (health.ok && health.data?.connected) {
          setDbMode('d1');
          const restored = await hydrateFromServer();
          if (!restored && alive) {
            // Backend is live, no valid HttpOnly session cookie -> clear stale local session
            setState((cur) => (cur.sessionUser ? { ...cur, sessionUser: null } : cur));
          }
        } else {
          setDbMode('local');
        }
      } catch {
        if (alive) setDbMode('local');
      }
    })();
    return () => {
      alive = false;
    };
  }, [hydrateFromServer]);

  // Em modo Cloudflare D1: nunca gravar PII/dados financeiros no localStorage (apenas preferências leves de navegação).
  // Expõe snapshot em memória para o KONDO AI sem persistir dados sensíveis em disco.
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.__KONDO_LIVE_STATE__ = state;
      }
      if (dbMode === 'd1') {
        const prefsOnly = {
          activeOrgId: state.activeOrgId,
          activeCondoId: state.activeCondoId,
          rememberSession: state.rememberSession,
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefsOnly));
      } else if (dbMode === 'local') {
        const toStore = state.rememberSession ? state : { ...state, sessionUser: null };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
      }
    } catch {
      // Ignore quota/storage errors
    }
  }, [state, dbMode]);

  // Silent background sync every 30s (and on tab focus) so Admin, Síndico, Portaria & Morador stay aligned
  useEffect(() => {
    if (dbMode !== 'd1' || !state.sessionUser) return undefined;
    const syncNow = () => {
      if (document.hidden) return;
      hydrateFromServer().catch(() => {});
    };
    const interval = setInterval(syncNow, 30000);
    document.addEventListener('visibilitychange', syncNow);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncNow);
    };
  }, [dbMode, state.sessionUser, hydrateFromServer]);

  // Tenant & Condo context isolation
  const activeOrg = useMemo(
    () => state.organizations.find((o) => o.id === state.activeOrgId) || state.organizations[0],
    [state.organizations, state.activeOrgId]
  );

  // Sincroniza cabeçalho X-Kondo-Active-Org para SUPER_ADMIN operar em qualquer Administradora
  useEffect(() => {
    setApiActiveOrg(state.activeRole === 'SUPER_ADMIN' ? activeOrg?.id || '' : '');
  }, [state.activeRole, activeOrg?.id]);

  const orgCondominiums = useMemo(
    () => state.condominiums.filter((c) => c.organization_id === activeOrg.id),
    [state.condominiums, activeOrg.id]
  );

  const activeOrgCondominiums = useMemo(
    () => orgCondominiums.filter((c) => !c.isArchived),
    [orgCondominiums]
  );

  const activeCondo = useMemo(
    () =>
      orgCondominiums.find((c) => c.id === state.activeCondoId && !c.isArchived) ||
      activeOrgCondominiums[0] ||
      orgCondominiums[0] ||
      null,
    [orgCondominiums, activeOrgCondominiums, state.activeCondoId]
  );

  const roleConfig = useMemo(() => getRoleConfig(state.activeRole), [state.activeRole]);

  const effectiveAllowedTabs = useMemo(
    () => getEffectiveAllowedTabs(state.activeRole, activeCondo?.modules),
    [state.activeRole, activeCondo?.modules]
  );

  const scopedResidents = useMemo(
    () =>
      activeCondo
        ? state.residents.filter(
            (r) => r.organization_id === activeOrg.id && r.condominium_id === activeCondo.id
          )
        : [],
    [state.residents, activeOrg.id, activeCondo]
  );

  const activeResident = useMemo(
    () => scopedResidents.find((r) => r.id === state.activeResidentId) || scopedResidents[0] || null,
    [scopedResidents, state.activeResidentId]
  );

  const scopedInvoices = useMemo(
    () =>
      activeCondo
        ? normalizeInvoicesStatus(
            state.invoices.filter(
              (i) => i.organization_id === activeOrg.id && i.condominium_id === activeCondo.id
            )
          )
        : [],
    [state.invoices, activeOrg.id, activeCondo]
  );

  const scopedAccessLogs = useMemo(
    () =>
      activeCondo
        ? state.accessLogs.filter(
            (a) => a.organization_id === activeOrg.id && a.condominium_id === activeCondo.id
          )
        : [],
    [state.accessLogs, activeOrg.id, activeCondo]
  );

  const scopedAccessTerminals = useMemo(
    () =>
      activeCondo
        ? (state.accessTerminals || []).filter(
            (t) => t.organization_id === activeOrg.id && t.condominium_id === activeCondo.id
          )
        : [],
    [state.accessTerminals, activeOrg.id, activeCondo]
  );

  const scopedReservations = useMemo(
    () =>
      activeCondo
        ? state.reservations.filter(
            (r) => r.organization_id === activeOrg.id && r.condominium_id === activeCondo.id
          )
        : [],
    [state.reservations, activeOrg.id, activeCondo]
  );

  const scopedTickets = useMemo(
    () =>
      activeCondo
        ? state.tickets.filter(
            (t) => t.organization_id === activeOrg.id && t.condominium_id === activeCondo.id
          )
        : [],
    [state.tickets, activeOrg.id, activeCondo]
  );

  const scopedAnnouncements = useMemo(
    () =>
      activeCondo
        ? state.announcements.filter(
            (a) => a.organization_id === activeOrg.id && a.condominium_id === activeCondo.id
          )
        : [],
    [state.announcements, activeOrg.id, activeCondo]
  );

  const scopedParcels = useMemo(
    () =>
      activeCondo
        ? (state.parcels || []).filter(
            (p) => p.organization_id === activeOrg.id && p.condominium_id === activeCondo.id
          )
        : [],
    [state.parcels, activeOrg.id, activeCondo]
  );

  const scopedAssemblies = useMemo(
    () =>
      activeCondo
        ? (state.assemblies || []).filter(
            (a) => a.organization_id === activeOrg.id && a.condominium_id === activeCondo.id
          )
        : [],
    [state.assemblies, activeOrg.id, activeCondo]
  );

  const scopedDocuments = useMemo(
    () =>
      activeCondo
        ? (state.documents || []).filter(
            (d) => d.organization_id === activeOrg.id && d.condominium_id === activeCondo.id
          )
        : [],
    [state.documents, activeOrg.id, activeCondo]
  );

  const scopedTeamUsers = useMemo(
    () =>
      activeOrg
        ? (state.teamUsers || []).filter((u) => !u.organization_id || u.organization_id === activeOrg.id)
        : [],
    [state.teamUsers, activeOrg]
  );

  const scopedAuditLogs = useMemo(
    () =>
      activeOrg
        ? (state.auditLogs || []).filter((a) => !a.organization_id || a.organization_id === activeOrg.id)
        : [],
    [state.auditLogs, activeOrg]
  );

  // Context switchers (Admin only)
  const switchOrganization = useCallback(
    (orgId) => {
      if (!canPerformAction(state.activeRole, 'switch_org')) return;
      if (state.activeRole === 'SUPER_ADMIN') {
        setApiActiveOrg(orgId);
      }
      setState((cur) => {
        const nextCondo = cur.condominiums.find((c) => c.organization_id === orgId);
        return {
          ...cur,
          activeOrgId: orgId,
          activeCondoId: nextCondo ? nextCondo.id : '',
        };
      });
      const targetOrg = state.organizations.find((o) => o.id === orgId);
      if (targetOrg) notify(`Contexto alterado para ${targetOrg.name}`, 'info');
    },
    [state.activeRole, state.organizations, notify]
  );

  const switchCondominium = useCallback(
    (condoId) => {
      if (!canPerformAction(state.activeRole, 'switch_condo')) return;
      setState((cur) => ({ ...cur, activeCondoId: condoId }));
      const targetCondo = state.condominiums.find((c) => c.id === condoId);
      if (targetCondo) notify(`Condomínio ativo: ${targetCondo.name}`, 'info');
    },
    [state.activeRole, state.condominiums, notify]
  );

  const setActiveRole = useCallback(
    (role) => {
      const cfg = getRoleConfig(role);
      setState((cur) => ({ ...cur, activeRole: role }));
      notify(`Perfil alterado para ${cfg.product} (${cfg.label})`, 'info');
    },
    [notify]
  );

  const switchResident = useCallback(
    (residentId) => {
      setState((cur) => ({ ...cur, activeResidentId: residentId }));
      const found = state.residents.find((r) => r.id === residentId);
      if (found) notify(`Sessão do morador: ${found.name} (${found.unit})`, 'info');
    },
    [state.residents, notify]
  );

  // CRUD Mutations (Cloudflare D1-first when connected, local fallback if static preview)
  const addCondominium = useCallback(
    async (payload) => {
      if (!canPerformAction(state.activeRole, 'create_condo')) {
        return { ok: false, error: 'Apenas o KONDO Admin pode criar condomínios.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.createCondominium(payload);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao criar condomínio no banco.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const created = res.data.condominium;
        const syndicUser = res.data.syndicUser || null;
        setState((cur) => ({
          ...cur,
          condominiums: [created, ...cur.condominiums],
          teamUsers: syndicUser ? [syndicUser, ...cur.teamUsers] : cur.teamUsers,
          activeCondoId: created.id,
        }));
        notify(
          syndicUser
            ? `Condomínio "${created.name}" criado e login do Síndico (${syndicUser.email}) ativado no Cloudflare D1.`
            : `Condomínio "${created.name}" guardado no Cloudflare D1.`
        );
        return { ok: true, condominium: created };
      }

      const id = `condo_${Date.now()}`;
      const newCondo = {
        id,
        organization_id: activeOrg.id,
        name: payload.name.trim(),
        code: (payload.code || 'KND-01').toUpperCase(),
        location: payload.location.trim(),
        nif: payload.nif || activeOrg.nif,
        totalUnits: Number(payload.totalUnits) || 40,
        occupiedUnits: Number(payload.occupiedUnits) || 32,
        monthlyFeeKz: Number(payload.monthlyFeeKz) || 65000,
        syndicName: payload.syndicName.trim() || 'A definir',
        syndicPhone: payload.syndicPhone || '+244 923 000 000',
        multicaixaEntity: String(Math.floor(10000 + Math.random() * 89999)).slice(0, 5),
        modules: {
          pay: true,
          access: true,
          services: true,
          reservations: true,
          assemblies: true,
          aiAssist: true,
        },
      };
      setState((cur) => ({
        ...cur,
        condominiums: [newCondo, ...cur.condominiums],
        activeCondoId: id,
      }));
      notify(`Condomínio "${newCondo.name}" criado na carteira ${activeOrg.name}.`);
      return { ok: true, condominium: newCondo };
    },
    [dbMode, state.activeRole, activeOrg, notify]
  );

  const toggleCondoModule = useCallback(
    async (condoId, moduleKey) => {
      if (!canPerformAction(state.activeRole, 'toggle_module')) return;
      if (activeCondo && condoId !== activeCondo.id) {
        notify('Ação bloqueada: alterne primeiro para este condomínio antes de alterar módulos.', 'info');
        return;
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.toggleModule(condoId, moduleKey, activeCondo?.id || '');
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao atualizar módulo.', 'info');
          return;
        }
        const updated = res.data.condominium;
        setState((cur) => ({
          ...cur,
          condominiums: cur.condominiums.map((c) => (c.id === condoId ? updated : c)),
        }));
        notify('Módulo atualizado no Cloudflare D1.');
        return;
      }

      setState((cur) => ({
        ...cur,
        condominiums: cur.condominiums.map((c) =>
          c.id === condoId
            ? { ...c, modules: { ...c.modules, [moduleKey]: !c.modules[moduleKey] } }
            : c
        ),
      }));
      notify('Configuração de módulo atualizada em tempo real.');
    },
    [dbMode, state.activeRole, activeCondo, notify]
  );

  const refreshAuditLogs = useCallback(async ({ silent = false } = {}) => {
    if (!canPerformAction(state.activeRole, 'view_audit')) return { ok: false };
    if (dbMode === 'd1') {
      const res = await kondoApi.getAuditLogs();
      if (!res.ok) {
        if (!silent) notify(res.data?.error || 'Erro ao atualizar registo de auditoria.', 'info');
        return { ok: false };
      }
      setState((cur) => ({
        ...cur,
        auditLogs: Array.isArray(res.data?.auditLogs) ? res.data.auditLogs : [],
      }));
      if (!silent) notify('Registo de auditoria atualizado.');
      return { ok: true };
    }
    return { ok: true };
  }, [dbMode, state.activeRole, notify]);

  const addOrganization = useCallback(
    async (payload) => {
      if (!canPerformAction(state.activeRole, 'manage_tenants')) {
        return { ok: false, error: 'Apenas o Super Admin KONDO (GundjaTech) pode criar administradoras.' };
      }
      if (dbMode === 'd1') {
        const res = await kondoApi.createOrganization(payload);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao registar administradora.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const { organization, condominium, adminUser } = res.data;
        setState((cur) => ({
          ...cur,
          organizations: [organization, ...cur.organizations],
          condominiums: condominium ? [...cur.condominiums, condominium] : cur.condominiums,
          teamUsers: adminUser ? [adminUser, ...cur.teamUsers] : cur.teamUsers,
          activeOrgId: organization.id,
          activeCondoId: condominium?.id || null,
        }));
        notify(
          `Administradora "${organization.name}" criada no Cloudflare D1${adminUser ? ` com login ${adminUser.email}` : ''}.`
        );
        return { ok: true, organization, condominium, adminUser };
      }
      const newOrg = {
        id: `org_${Date.now()}`,
        slug: String(payload.name || 'tenant').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: payload.name.trim(),
        nif: payload.nif.trim(),
        city: payload.city?.trim() || 'Luanda',
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone?.trim() || '+244 923 000 000',
        plan: payload.plan || 'KONDO Enterprise Multi-Condomínio',
      };
      setState((cur) => ({
        ...cur,
        organizations: [newOrg, ...cur.organizations],
        activeOrgId: newOrg.id,
      }));
      notify(`Administradora "${newOrg.name}" criada.`);
      return { ok: true, organization: newOrg };
    },
    [dbMode, state.activeRole, notify]
  );

  const updateOrganization = useCallback(
    async (orgId, payload) => {
      if (!canPerformAction(state.activeRole, 'manage_tenants')) {
        return { ok: false, error: 'Apenas o Super Admin KONDO (GundjaTech) pode editar administradoras.' };
      }
      if (dbMode === 'd1') {
        const res = await kondoApi.updateOrganization(orgId, payload);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao atualizar administradora.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const updated = res.data.organization;
        setState((cur) => ({
          ...cur,
          organizations: cur.organizations.map((o) => (o.id === orgId ? updated : o)),
        }));
        notify(`Administradora "${updated.name}" atualizada no Cloudflare D1.`);
        return { ok: true, organization: updated };
      }
      setState((cur) => ({
        ...cur,
        organizations: cur.organizations.map((o) =>
          o.id === orgId ? { ...o, ...payload } : o
        ),
      }));
      notify('Administradora atualizada.');
      return { ok: true };
    },
    [dbMode, state.activeRole, notify]
  );

  const refreshLeads = useCallback(async () => {
    if (!canPerformAction(state.activeRole, 'manage_tenants')) return { ok: false };
    if (dbMode === 'd1') {
      const res = await kondoApi.getLeads();
      if (!res.ok) {
        notify(res.data?.error || 'Erro ao atualizar solicitações.', 'info');
        return { ok: false };
      }
      setState((cur) => ({
        ...cur,
        leads: Array.isArray(res.data?.leads) ? res.data.leads : [],
        gundjaTechWebhookConfigured: Boolean(res.data?.gundjaTechWebhookConfigured),
      }));
      return { ok: true };
    }
    return { ok: true };
  }, [dbMode, state.activeRole, notify]);

  const updateLeadStatus = useCallback(
    async (leadId, status, notes) => {
      if (!canPerformAction(state.activeRole, 'manage_tenants')) return { ok: false };
      if (dbMode === 'd1') {
        const res = await kondoApi.updateLeadStatus(leadId, status, notes);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao atualizar solicitação.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const updated = res.data.lead;
        setState((cur) => ({
          ...cur,
          leads: (cur.leads || []).map((l) => (l.id === leadId ? updated : l)),
        }));
        notify(notes !== undefined ? 'Notas e estado da solicitação guardados.' : `Solicitação atualizada para "${updated.status}".`);
        return { ok: true, lead: updated };
      }
      setState((cur) => ({
        ...cur,
        leads: (cur.leads || []).map((l) =>
          l.id === leadId ? { ...l, status, ...(notes !== undefined ? { notes } : {}) } : l
        ),
      }));
      return { ok: true };
    },
    [dbMode, state.activeRole, notify]
  );

  const deleteLead = useCallback(
    async (leadId) => {
      if (!canPerformAction(state.activeRole, 'manage_tenants')) return { ok: false };
      if (dbMode === 'd1') {
        const res = await kondoApi.deleteLead(leadId);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao remover solicitação.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        setState((cur) => ({
          ...cur,
          leads: (cur.leads || []).filter((l) => l.id !== leadId),
        }));
        notify('Solicitação removida.');
        return { ok: true };
      }
      setState((cur) => ({
        ...cur,
        leads: (cur.leads || []).filter((l) => l.id !== leadId),
      }));
      return { ok: true };
    },
    [dbMode, state.activeRole, notify]
  );

  const updateCondominium = useCallback(
    async (condoId, payload) => {
      if (!canPerformAction(state.activeRole, 'edit_condo')) {
        return { ok: false, error: 'Apenas o KONDO Admin pode editar condomínios.' };
      }
      const targetCondo = state.condominiums.find((c) => c.id === condoId);
      if (targetCondo && !targetCondo.isArchived && activeCondo && condoId !== activeCondo.id) {
        const msg = 'Ação bloqueada: alterne primeiro para este condomínio antes de o editar.';
        notify(msg, 'info');
        return { ok: false, error: msg };
      }
      if (dbMode === 'd1') {
        const res = await kondoApi.updateCondominium(condoId, payload, activeCondo?.id || '');
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao atualizar condomínio.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const updated = res.data.condominium;
        setState((cur) => ({
          ...cur,
          condominiums: cur.condominiums.map((c) => (c.id === condoId ? updated : c)),
        }));
        notify(`Condomínio "${updated.name}" atualizado no Cloudflare D1.`);
        return { ok: true, condominium: updated };
      }

      setState((cur) => ({
        ...cur,
        condominiums: cur.condominiums.map((c) =>
          c.id === condoId
            ? {
                ...c,
                name: payload.name.trim(),
                code: payload.code.trim().toUpperCase(),
                location: payload.location.trim(),
                nif: payload.nif?.trim() || c.nif,
                totalUnits: Math.max(1, Number(payload.totalUnits) || c.totalUnits),
                occupiedUnits: Math.max(0, Number(payload.occupiedUnits) || 0),
                monthlyFeeKz: Math.max(0, Number(payload.monthlyFeeKz) || 0),
                syndicName: payload.syndicName?.trim() || c.syndicName,
                syndicPhone: payload.syndicPhone?.trim() || c.syndicPhone,
                multicaixaEntity: payload.multicaixaEntity?.trim() || c.multicaixaEntity,
              }
            : c
        ),
      }));
      notify('Condomínio atualizado.');
      return { ok: true };
    },
    [dbMode, state.activeRole, state.condominiums, activeCondo, notify]
  );

  const toggleArchiveCondominium = useCallback(
    async (condoId) => {
      if (!canPerformAction(state.activeRole, 'archive_condo')) {
        return { ok: false, error: 'Apenas o KONDO Admin pode arquivar ou reativar condomínios.' };
      }
      const targetCondo = state.condominiums.find((c) => c.id === condoId);
      if (targetCondo && !targetCondo.isArchived && activeCondo && condoId !== activeCondo.id) {
        const msg = 'Ação bloqueada: alterne primeiro para este condomínio antes de o arquivar.';
        notify(msg, 'info');
        return { ok: false, error: msg };
      }
      if (dbMode === 'd1') {
        const res = await kondoApi.toggleArchiveCondominium(condoId, activeCondo?.id || '');
        if (!res.ok) {
          const msg = res.data?.error || 'Não foi possível arquivar o condomínio.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const updated = res.data.condominium;
        setState((cur) => {
          const nextCondos = cur.condominiums.map((c) => (c.id === condoId ? updated : c));
          const nextActive =
            cur.activeCondoId === condoId && updated.isArchived
              ? nextCondos.find((c) => c.organization_id === cur.activeOrgId && !c.isArchived)?.id || cur.activeCondoId
              : cur.activeCondoId;
          return { ...cur, condominiums: nextCondos, activeCondoId: nextActive };
        });
        notify(
          updated.isArchived
            ? `Condomínio "${updated.name}" arquivado com preservação de histórico.`
            : `Condomínio "${updated.name}" reativado na carteira.`
        );
        return { ok: true, condominium: updated };
      }

      const target = state.condominiums.find((c) => c.id === condoId);
      if (!target) return { ok: false, error: 'Condomínio não encontrado.' };
      const nextArchived = !target.isArchived;
      if (nextArchived) {
        const remaining = orgCondominiums.filter((c) => !c.isArchived && c.id !== condoId);
        if (remaining.length < 1) {
          return { ok: false, error: 'A administradora precisa manter pelo menos 1 condomínio ativo.' };
        }
      }
      setState((cur) => ({
        ...cur,
        condominiums: cur.condominiums.map((c) =>
          c.id === condoId ? { ...c, isArchived: nextArchived, archivedAt: nextArchived ? new Date().toISOString() : null } : c
        ),
      }));
      notify(nextArchived ? 'Condomínio arquivado.' : 'Condomínio reativado.');
      return { ok: true };
    },
    [dbMode, state.activeRole, state.condominiums, activeCondo, orgCondominiums, notify]
  );

  const deleteCondominium = useCallback(
    async (condoId, confirmCode) => {
      if (!canPerformAction(state.activeRole, 'delete_condo')) {
        return { ok: false, error: 'Apenas o KONDO Admin pode eliminar condomínios.' };
      }
      const targetCondo = state.condominiums.find((c) => c.id === condoId);
      if (targetCondo && !targetCondo.isArchived && activeCondo && condoId !== activeCondo.id) {
        const msg = 'Ação bloqueada: alterne primeiro para este condomínio antes de o eliminar.';
        notify(msg, 'info');
        return { ok: false, error: msg };
      }
      if (dbMode === 'd1') {
        const res = await kondoApi.deleteCondominium(condoId, confirmCode, activeCondo?.id || '');
        if (!res.ok) {
          const msg = res.data?.error || 'Não foi possível eliminar o condomínio.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        setState((cur) => {
          const nextCondos = cur.condominiums.filter((c) => c.id !== condoId);
          const nextActive =
            cur.activeCondoId === condoId
              ? nextCondos.find((c) => c.organization_id === cur.activeOrgId && !c.isArchived)?.id || ''
              : cur.activeCondoId;
          return { ...cur, condominiums: nextCondos, activeCondoId: nextActive };
        });
        notify('Condomínio vazio eliminado definitivamente do Cloudflare D1.');
        return { ok: true };
      }

      const target = state.condominiums.find((c) => c.id === condoId);
      if (!target) return { ok: false, error: 'Condomínio não encontrado.' };
      if (String(confirmCode || '').trim().toUpperCase() !== String(target.code || '').toUpperCase()) {
        return { ok: false, error: `Introduza exatamente "${target.code}" para confirmar.` };
      }
      setState((cur) => ({
        ...cur,
        condominiums: cur.condominiums.filter((c) => c.id !== condoId),
      }));
      notify(`Condomínio "${target.name}" eliminado.`);
      return { ok: true };
    },
    [dbMode, state.activeRole, state.condominiums, activeCondo, notify]
  );

  const addTeamUser = useCallback(
    async (payload) => {
      if (!canPerformAction(state.activeRole, 'manage_team')) {
        return { ok: false, error: 'Apenas o KONDO Admin pode registar utilizadores da equipa.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.createTeamUser(payload);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao registar utilizador.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const createdUser = res.data.user;
        const updatedCondo = res.data.condominium || null;
        setState((cur) => ({
          ...cur,
          teamUsers: [createdUser, ...cur.teamUsers],
          condominiums: updatedCondo
            ? cur.condominiums.map((c) => (c.id === updatedCondo.id ? updatedCondo : c))
            : cur.condominiums,
        }));
        notify(
          `Perfil ${getRoleConfig(createdUser.role).shortLabel} criado para ${createdUser.name} (${createdUser.email}) no Cloudflare D1.`
        );
        return { ok: true, user: createdUser };
      }

      const targetCondo = state.condominiums.find((c) => c.id === payload.condominiumId);
      const localUser = {
        id: `usr_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: payload.role === 'TENANT_ADMIN' ? null : targetCondo?.id || activeCondo?.id || null,
        resident_id: null,
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone?.trim() || '+244 923 000 000',
        role: payload.role || 'CONDO_MANAGER',
        title: payload.title?.trim() || getRoleConfig(payload.role).label,
        condominiumName:
          payload.role === 'TENANT_ADMIN'
            ? 'Toda a Administradora'
            : targetCondo?.name || activeCondo?.name || '',
        unit: null,
        isActive: true,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((cur) => ({
        ...cur,
        teamUsers: [localUser, ...cur.teamUsers],
      }));
      notify(`Perfil criado para ${localUser.name}.`);
      return { ok: true, user: localUser };
    },
    [dbMode, state.activeRole, state.condominiums, activeOrg.id, activeCondo, notify]
  );

  const toggleTeamUserActive = useCallback(
    async (userId) => {
      if (!canPerformAction(state.activeRole, 'manage_team')) return;

      if (dbMode === 'd1') {
        const res = await kondoApi.toggleTeamUserStatus(userId);
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao alterar estado da conta.', 'info');
          return;
        }
        const updated = res.data.user;
        setState((cur) => ({
          ...cur,
          teamUsers: cur.teamUsers.map((u) => (u.id === userId ? updated : u)),
        }));
        notify(
          updated.isActive
            ? `Acesso de ${updated.name} reativado no Cloudflare D1.`
            : `Acesso de ${updated.name} bloqueado no Cloudflare D1.`,
          'info'
        );
        return;
      }

      setState((cur) => ({
        ...cur,
        teamUsers: cur.teamUsers.map((u) =>
          u.id === userId ? { ...u, isActive: !u.isActive } : u
        ),
      }));
      notify('Estado de acesso atualizado.');
    },
    [dbMode, state.activeRole, notify]
  );

  const resetTeamUserPassword = useCallback(
    async (userId, newPassword) => {
      if (!canPerformAction(state.activeRole, 'manage_team')) return { ok: false };

      if (dbMode === 'd1') {
        const res = await kondoApi.resetTeamUserPassword(userId, newPassword);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao redefinir palavra-passe.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        notify('Nova palavra-passe gravada com encriptação scrypt no Cloudflare D1.');
        return { ok: true };
      }

      notify('Palavra-passe atualizada.');
      return { ok: true };
    },
    [dbMode, state.activeRole, notify]
  );

  const updateTeamUser = useCallback(
    async (userId, payload) => {
      if (!canPerformAction(state.activeRole, 'edit_team_user')) {
        return { ok: false, error: 'Apenas o KONDO Admin pode editar utilizadores.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.updateTeamUser(userId, payload);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao atualizar utilizador.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const updatedUser = res.data.user;
        const updatedResident = res.data.resident || null;
        const updatedCondo = res.data.condominium || null;
        setState((cur) => ({
          ...cur,
          teamUsers: cur.teamUsers.map((u) => (u.id === userId ? updatedUser : u)),
          residents: updatedResident
            ? reconcileResidentsFinancialStatus(
                cur.residents.map((r) => (r.id === updatedResident.id ? updatedResident : r)),
                cur.invoices
              )
            : cur.residents,
          condominiums: updatedCondo
            ? cur.condominiums.map((c) => (c.id === updatedCondo.id ? updatedCondo : c))
            : cur.condominiums,
          sessionUser:
            cur.sessionUser && cur.sessionUser.id === userId
              ? { ...cur.sessionUser, name: updatedUser.name, email: updatedUser.email, phone: updatedUser.phone }
              : cur.sessionUser,
        }));
        notify(`Utilizador ${updatedUser.name} atualizado no Cloudflare D1.`);
        return { ok: true, user: updatedUser };
      }

      const target = state.teamUsers.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'Utilizador não encontrado.' };
      if (state.sessionUser && userId === state.sessionUser.id && payload.role !== target.role) {
        return { ok: false, error: 'Não é possível alterar o seu próprio perfil de acesso KONDO Admin.' };
      }
      const nextCondo = state.condominiums.find((c) => c.id === payload.condominiumId);
      const updatedLocal = {
        ...target,
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone?.trim() || target.phone,
        title: payload.title?.trim() || target.title,
        role: payload.role || target.role,
        condominium_id: payload.role === 'TENANT_ADMIN' ? null : payload.condominiumId || target.condominium_id,
        condominiumName:
          payload.role === 'TENANT_ADMIN'
            ? 'Toda a Administradora'
            : nextCondo?.name || target.condominiumName,
      };
      setState((cur) => ({
        ...cur,
        teamUsers: cur.teamUsers.map((u) => (u.id === userId ? updatedLocal : u)),
      }));
      notify(`Utilizador ${updatedLocal.name} atualizado.`);
      return { ok: true, user: updatedLocal };
    },
    [dbMode, state.activeRole, state.teamUsers, state.condominiums, state.sessionUser, notify]
  );

  const deleteTeamUser = useCallback(
    async (userId) => {
      if (
        !canPerformAction(state.activeRole, 'delete_team_user', {
          targetUserId: userId,
          sessionUserId: state.sessionUser?.id,
        })
      ) {
        const msg =
          state.sessionUser?.id === userId
            ? 'Não é possível eliminar a sua própria conta ativa.'
            : 'Apenas o KONDO Admin pode eliminar utilizadores.';
        notify(msg, 'info');
        return { ok: false, error: msg };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.deleteTeamUser(userId);
        if (!res.ok) {
          const msg = res.data?.error || 'Não foi possível eliminar o utilizador.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        setState((cur) => ({
          ...cur,
          teamUsers: cur.teamUsers.filter((u) => u.id !== userId),
        }));
        notify('Conta de utilizador removida do Cloudflare D1.');
        return { ok: true };
      }

      const target = state.teamUsers.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'Utilizador não encontrado.' };
      if (target.role === 'TENANT_ADMIN') {
        const remaining = state.teamUsers.filter((u) => u.role === 'TENANT_ADMIN' && u.isActive && u.id !== userId);
        if (remaining.length < 1) {
          return { ok: false, error: 'Não é possível eliminar o único KONDO Admin ativo da administradora.' };
        }
      }
      if (target.role === 'CONDO_MANAGER' && target.condominium_id) {
        const remainingSyn = state.teamUsers.filter(
          (u) => u.role === 'CONDO_MANAGER' && u.condominium_id === target.condominium_id && u.isActive && u.id !== userId
        );
        if (remainingSyn.length < 1) {
          return {
            ok: false,
            error: 'Este é o único Síndico ativo deste condomínio. Registe outro Síndico antes de eliminar.',
          };
        }
      }
      setState((cur) => ({
        ...cur,
        teamUsers: cur.teamUsers.filter((u) => u.id !== userId),
      }));
      notify(`Acesso de ${target.name} eliminado.`);
      return { ok: true };
    },
    [dbMode, state.activeRole, state.sessionUser, state.teamUsers, notify]
  );

  const addResident = useCallback(
    async (payload) => {
      if (!activeCondo || !canPerformAction(state.activeRole, 'manage_residents')) {
        return { ok: false, error: 'Sem permissão para registar moradores.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.createResident({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao registar morador.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const created = res.data.resident;
        const createdUser = res.data.user || null;
        setState((cur) => ({
          ...cur,
          residents: reconcileResidentsFinancialStatus([created, ...cur.residents], cur.invoices),
          teamUsers: createdUser ? [createdUser, ...cur.teamUsers] : cur.teamUsers,
        }));
        notify(`Morador ${created.name} guardado no Cloudflare D1 (acesso pronto no /login).`);
        return { ok: true, resident: created, user: createdUser };
      }

      const newRes = {
        id: `res_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        unit: payload.unit.trim(),
        name: payload.name.trim(),
        role: payload.role || 'Proprietário',
        bi: (payload.bi || '').trim() || '005812940LA045',
        phone: (payload.phone || '').trim() || '+244 923 000 000',
        email: (payload.email || '').trim().toLowerCase() || `morador.${Date.now()}@kondo.co.ao`,
        vehicle: (payload.vehicle || '').trim() || 'Sem viatura',
        biometricStatus: payload.biometricStatus || 'Pendente',
        financialStatus: 'Em dia',
      };
      setState((cur) => ({
        ...cur,
        residents: reconcileResidentsFinancialStatus([newRes, ...cur.residents], cur.invoices),
      }));
      notify(`Morador ${newRes.name} registado na unidade ${newRes.unit}.`);
      return { ok: true, resident: newRes };
    },
    [dbMode, state.activeRole, activeOrg.id, activeCondo, notify]
  );

  const toggleResidentBiometric = useCallback(
    async (resId) => {
      if (!canPerformAction(state.activeRole, 'manage_residents')) return;

      if (dbMode === 'd1') {
        const res = await kondoApi.toggleBiometric(resId);
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao atualizar biometria.', 'info');
          return;
        }
        const updated = res.data.resident;
        setState((cur) => ({
          ...cur,
          residents: cur.residents.map((r) =>
            r.id === resId ? { ...r, biometricStatus: updated.biometricStatus } : r
          ),
        }));
        notify('Estado biométrico (KONDO Access) guardado no Cloudflare D1.');
        return;
      }

      setState((cur) => ({
        ...cur,
        residents: cur.residents.map((r) =>
          r.id === resId
            ? { ...r, biometricStatus: r.biometricStatus === 'Validada' ? 'Pendente' : 'Validada' }
            : r
        ),
      }));
      notify('Estado biométrico (KONDO Access) atualizado.');
    },
    [dbMode, state.activeRole, notify]
  );

  const updateResident = useCallback(
    async (resId, payload) => {
      if (!canPerformAction(state.activeRole, 'edit_resident')) {
        return { ok: false, error: 'Sem permissão para editar moradores.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.updateResident(resId, payload);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao atualizar morador.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const updated = res.data.resident;
        const updatedUser = res.data.user || null;
        setState((cur) => ({
          ...cur,
          residents: reconcileResidentsFinancialStatus(
            cur.residents.map((r) => (r.id === resId ? updated : r)),
            cur.invoices
          ),
          teamUsers: updatedUser
            ? cur.teamUsers.map((u) => (u.id === updatedUser.id ? updatedUser : u))
            : cur.teamUsers,
        }));
        notify(`Dados de ${updated.name} atualizados no Cloudflare D1.`);
        return { ok: true, resident: updated };
      }

      setState((cur) => ({
        ...cur,
        residents: reconcileResidentsFinancialStatus(
          cur.residents.map((r) =>
            r.id === resId
              ? {
                  ...r,
                  name: payload.name.trim(),
                  unit: payload.unit.trim(),
                  role: payload.role || r.role,
                  bi: payload.bi?.trim() || r.bi,
                  phone: payload.phone?.trim() || r.phone,
                  email: payload.email.trim().toLowerCase(),
                  vehicle: payload.vehicle?.trim() || 'Sem viatura',
                  biometricStatus: payload.biometricStatus || r.biometricStatus,
                }
              : r
          ),
          cur.invoices
        ),
      }));
      notify('Dados do morador atualizados.');
      return { ok: true };
    },
    [dbMode, state.activeRole, notify]
  );

  const deleteResident = useCallback(
    async (resId) => {
      if (!canPerformAction(state.activeRole, 'delete_resident')) {
        return { ok: false, error: 'Sem permissão para eliminar moradores.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.deleteResident(resId);
        if (!res.ok) {
          const msg = res.data?.error || 'Não foi possível eliminar o morador.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const removedUserIds = Array.isArray(res.data?.removedUserIds) ? res.data.removedUserIds : [];
        setState((cur) => ({
          ...cur,
          residents: cur.residents.filter((r) => r.id !== resId),
          teamUsers:
            removedUserIds.length > 0
              ? cur.teamUsers.filter((u) => !removedUserIds.includes(u.id))
              : cur.teamUsers.filter((u) => u.resident_id !== resId),
        }));
        notify('Morador removido e acesso KONDO Morador revogado no Cloudflare D1.');
        return { ok: true };
      }

      const target = state.residents.find((r) => r.id === resId);
      if (!target) return { ok: false, error: 'Morador não encontrado.' };
      const openInvoices = state.invoices.filter(
        (i) =>
          i.condominium_id === target.condominium_id &&
          (i.status === 'Pendente' || i.status === 'Em atraso') &&
          (i.unit === target.unit || i.residentName === target.name)
      );
      if (openInvoices.length > 0) {
        return {
          ok: false,
          error: `Não é possível eliminar ${target.name}: existem ${openInvoices.length} quota(s) em aberto. Regularize em KONDO Pay.`,
        };
      }
      const activeVisits = state.accessLogs.filter(
        (a) =>
          a.condominium_id === target.condominium_id &&
          a.status === 'No condomínio' &&
          a.unit === target.unit
      );
      if (activeVisits.length > 0) {
        return {
          ok: false,
          error: `Não é possível eliminar ${target.name}: há visitante autorizado por ${target.unit} atualmente dentro do condomínio.`,
        };
      }
      setState((cur) => ({
        ...cur,
        residents: cur.residents.filter((r) => r.id !== resId),
        teamUsers: cur.teamUsers.filter((u) => u.resident_id !== resId),
      }));
      notify(`Morador ${target.name} eliminado.`);
      return { ok: true };
    },
    [dbMode, state.activeRole, state.residents, state.invoices, state.accessLogs, notify]
  );

  const addInvoice = useCallback(
    async (payload) => {
      if (!activeCondo || !canPerformAction(state.activeRole, 'create_invoice')) {
        return { ok: false, error: 'Sem permissão para emitir cobranças.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.createInvoice({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao emitir cobrança.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const created = res.data.invoice;
        setState((cur) => {
          const nextInvoices = [created, ...cur.invoices];
          return {
            ...cur,
            invoices: nextInvoices,
            residents: reconcileResidentsFinancialStatus(cur.residents, nextInvoices),
          };
        });
        notify(`Referência Multicaixa ${created.reference} gravada no Cloudflare D1.`);
        return { ok: true, invoice: created };
      }

      const newInv = {
        id: `inv_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        unit: payload.unit.trim(),
        residentName: payload.residentName.trim(),
        description: payload.description.trim() || 'Quota Ordinária Mensal',
        amountKz: Math.max(100, Number(payload.amountKz) || activeCondo.monthlyFeeKz),
        dueDate: payload.dueDate || '2026-12-28',
        paidAt: null,
        status: 'Pendente',
        method: 'Referência Multicaixa',
        entity: activeCondo.multicaixaEntity,
        reference: generateMulticaixaRef(),
      };
      setState((cur) => {
        const nextInvoices = [newInv, ...cur.invoices];
        return {
          ...cur,
          invoices: nextInvoices,
          residents: reconcileResidentsFinancialStatus(cur.residents, nextInvoices),
        };
      });
      notify(`Referência Multicaixa ${newInv.reference} emitida via KONDO Pay.`);
      return { ok: true, invoice: newInv };
    },
    [dbMode, state.activeRole, activeOrg.id, activeCondo, notify]
  );

  const emitMonthlyBatch = useCallback(async (options = {}) => {
    if (
      !activeCondo ||
      scopedResidents.length === 0 ||
      !canPerformAction(state.activeRole, 'emit_batch_billing')
    ) {
      return { ok: false };
    }

    if (dbMode === 'd1') {
      const res = await kondoApi.emitMonthlyBatch(activeCondo.id, options);
      if (!res.ok) {
        notify(res.data?.error || 'Erro ao emitir lote.', 'info');
        return { ok: false, error: res.data?.error };
      }
      const batch = res.data.invoices || [];
      setState((cur) => {
        const nextInvoices = [...batch, ...cur.invoices];
        return {
          ...cur,
          invoices: nextInvoices,
          residents: reconcileResidentsFinancialStatus(cur.residents, nextInvoices),
        };
      });
      notify(`${batch.length} cobranças emitidas em lote e guardadas no Cloudflare D1.`);
      return { ok: true, count: batch.length };
    }

    const now = new Date();
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const defaultDesc = `Quota Ordinária • ${months[now.getMonth()]} ${now.getFullYear()}`;
    const defaultDue = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-10`;
    const batchAmount =
      Number.isFinite(Number(options.amountKz)) && Number(options.amountKz) >= 100
        ? Math.round(Number(options.amountKz))
        : activeCondo.monthlyFeeKz;
    const batch = scopedResidents.map((res, idx) => ({
      id: `inv_batch_${Date.now()}_${idx}`,
      organization_id: activeOrg.id,
      condominium_id: activeCondo.id,
      unit: res.unit,
      residentName: res.name,
      description: options.description || defaultDesc,
      amountKz: batchAmount,
      dueDate: options.dueDate || defaultDue,
      paidAt: null,
      status: 'Pendente',
      method: 'Referência Multicaixa',
      entity: activeCondo.multicaixaEntity,
      reference: generateMulticaixaRef(),
    }));
    setState((cur) => {
      const nextInvoices = [...batch, ...cur.invoices];
      return {
        ...cur,
        invoices: nextInvoices,
        residents: reconcileResidentsFinancialStatus(cur.residents, nextInvoices),
      };
    });
    notify(`${batch.length} cobranças emitidas em lote via KONDO Pay (${activeCondo.name}).`);
    return { ok: true, count: batch.length };
  }, [dbMode, state.activeRole, activeOrg.id, activeCondo, scopedResidents, notify]);

  const markInvoiceStatus = useCallback(
    async (invoiceId, status, paymentMethod = '') => {
      const targetInvoice = state.invoices.find((i) => i.id === invoiceId);
      if (!targetInvoice) return { ok: false, error: 'Fatura não encontrada.' };

      const requiredAction = status === 'Pago' ? 'pay_invoice' : 'refund_invoice';
      if (
        !canPerformAction(state.activeRole, requiredAction, {
          invoice: targetInvoice,
          activeResident,
        })
      ) {
        return { ok: false, error: 'Sem permissão para alterar esta fatura.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.updateInvoiceStatus(invoiceId, status, paymentMethod);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao atualizar pagamento.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const updated = res.data.invoice;
        setState((cur) => {
          const nextInvoices = cur.invoices.map((inv) => (inv.id === invoiceId ? updated : inv));
          return {
            ...cur,
            invoices: nextInvoices,
            residents: reconcileResidentsFinancialStatus(cur.residents, nextInvoices),
          };
        });
        notify(
          status === 'Pago'
            ? 'Pagamento reconciliado no Cloudflare D1 (KONDO Pay).'
            : status === 'Cancelado'
            ? 'Cobrança cancelada e removida do saldo em aberto.'
            : `Estado da cobrança atualizado para ${status}.`
        );
        return { ok: true, invoice: updated };
      }

      const today = getTodayAngolaIso();
      const nextMethod = paymentMethod || 'Multicaixa Express';
      setState((cur) => {
        const nextInvoices = cur.invoices.map((inv) =>
          inv.id === invoiceId
            ? {
                ...inv,
                status,
                paidAt: status === 'Pago' ? today : null,
                method: status === 'Pago' ? nextMethod : inv.method,
              }
            : inv
        );
        return {
          ...cur,
          invoices: nextInvoices,
          residents: reconcileResidentsFinancialStatus(cur.residents, nextInvoices),
        };
      });
      notify(
        status === 'Pago'
          ? 'Pagamento reconciliado no KONDO Pay.'
          : status === 'Cancelado'
          ? 'Cobrança cancelada e removida do saldo em aberto.'
          : `Estado da cobrança atualizado para ${status}.`
      );
      return { ok: true };
    },
    [dbMode, state.invoices, state.activeRole, activeResident, notify]
  );

  const addAccessPass = useCallback(
    async (payload) => {
      if (!activeCondo || !canPerformAction(state.activeRole, 'create_access_pass')) {
        return { ok: false, error: 'Sem permissão para emitir Passes QR.' };
      }
      const isResident = state.activeRole === 'RESIDENT_OWNER';
      if (isResident && !activeResident) return { ok: false, error: 'Unidade do morador não encontrada.' };

      if (dbMode === 'd1') {
        const res = await kondoApi.createAccessPass({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao gerar Passe QR.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const entry = res.data.accessLog;
        setState((cur) => ({ ...cur, accessLogs: [entry, ...cur.accessLogs] }));
        notify(`Passe QR ${entry.qrCode} gravado no Cloudflare D1 para ${entry.visitorName}.`);
        return { ok: true, accessLog: entry };
      }

      const now = new Date();
      const time = formatAngolaTime(now);
      const entry = {
        id: `acc_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        visitorName: payload.visitorName.trim(),
        documentBi: payload.documentBi.trim() || 'BI pendente na guarita',
        type: payload.type || 'Visitante',
        unit: isResident ? activeResident.unit : payload.unit.trim(),
        authorizedBy: isResident ? activeResident.name : payload.authorizedBy.trim() || activeCondo.syndicName,
        gate: payload.gate || 'Portaria Principal (QR)',
        qrCode: generateQrCode(activeCondo.code),
        time,
        createdAt: now.toISOString(),
        enteredAt: null,
        exitedAt: null,
        status: 'Autorizado',
      };
      setState((cur) => ({ ...cur, accessLogs: [entry, ...cur.accessLogs] }));
      notify(`Passe QR ${entry.qrCode} gerado para ${entry.visitorName}.`);
      return { ok: true, accessLog: entry };
    },
    [dbMode, state.activeRole, activeResident, activeOrg.id, activeCondo, notify]
  );

  const updateAccessStatus = useCallback(
    async (accessId, nextStatus) => {
      if (!canPerformAction(state.activeRole, 'operate_gate')) return;

      if (dbMode === 'd1') {
        const res = await kondoApi.updateAccessStatus(accessId, nextStatus);
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao atualizar portaria.', 'info');
          return;
        }
        const updated = res.data.accessLog;
        setState((cur) => ({
          ...cur,
          accessLogs: cur.accessLogs.map((a) => (a.id === accessId ? updated : a)),
        }));
        notify(`Portaria atualizada no Cloudflare D1: ${nextStatus}.`);
        return;
      }

      const nowIso = new Date().toISOString();
      setState((cur) => ({
        ...cur,
        accessLogs: cur.accessLogs.map((a) =>
          a.id === accessId
            ? {
                ...a,
                status: nextStatus,
                enteredAt: nextStatus === 'No condomínio' ? nowIso : a.enteredAt || null,
                exitedAt: nextStatus === 'Saída registada' ? nowIso : a.exitedAt || null,
              }
            : a
        ),
      }));
      notify(`Portaria atualizada: ${nextStatus}.`);
    },
    [dbMode, state.activeRole, notify]
  );

  const addReservation = useCallback(
    async (payload) => {
      if (!activeCondo || !canPerformAction(state.activeRole, 'create_reservation')) {
        return { ok: false, error: 'Sem permissão para criar reservas.' };
      }
      const isResident = state.activeRole === 'RESIDENT_OWNER';
      if (isResident && !activeResident) return { ok: false, error: 'Unidade do morador não encontrada.' };

      if (dbMode === 'd1') {
        const res = await kondoApi.createReservation({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao criar reserva.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const rsv = res.data.reservation;
        setState((cur) => ({ ...cur, reservations: [rsv, ...cur.reservations] }));
        notify(
          rsv.status === 'Pendente'
            ? `Pedido de reserva de "${rsv.area}" enviado para aprovação do Síndico.`
            : `Reserva de "${rsv.area}" confirmada no Cloudflare D1.`
        );
        return { ok: true, reservation: rsv };
      }

      const rsv = {
        id: `rsv_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        area: payload.area,
        unit: isResident ? activeResident.unit : payload.unit.trim(),
        residentName: isResident ? activeResident.name : payload.residentName.trim(),
        date: payload.date || '2026-12-27',
        slot: payload.slot || '14:00 – 20:00',
        feeKz: Math.max(0, Number(payload.feeKz) || 0),
        status: isResident ? 'Pendente' : payload.status || 'Confirmada',
      };
      setState((cur) => ({ ...cur, reservations: [rsv, ...cur.reservations] }));
      notify(
        rsv.status === 'Pendente'
          ? `Pedido de reserva de "${rsv.area}" enviado para aprovação do Síndico.`
          : `Reserva de "${rsv.area}" confirmada para ${rsv.unit}.`
      );
      return { ok: true, reservation: rsv };
    },
    [dbMode, state.activeRole, activeResident, activeOrg.id, activeCondo, notify]
  );

  const updateReservationStatus = useCallback(
    async (rsvId, status) => {
      if (!canPerformAction(state.activeRole, 'approve_reservation')) return;

      if (dbMode === 'd1') {
        const res = await kondoApi.updateReservationStatus(rsvId, status);
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao atualizar reserva.', 'info');
          return;
        }
        const updated = res.data.reservation;
        setState((cur) => ({
          ...cur,
          reservations: cur.reservations.map((r) => (r.id === rsvId ? updated : r)),
        }));
        notify(`Reserva marcada como ${status} no Cloudflare D1.`);
        return;
      }

      setState((cur) => ({
        ...cur,
        reservations: cur.reservations.map((r) => (r.id === rsvId ? { ...r, status } : r)),
      }));
      notify(`Reserva marcada como ${status}.`);
    },
    [dbMode, state.activeRole, notify]
  );

  const addTicket = useCallback(
    async (payload) => {
      if (!activeCondo || !canPerformAction(state.activeRole, 'create_ticket')) {
        return { ok: false, error: 'Sem permissão para abrir ocorrências.' };
      }
      const isResident = state.activeRole === 'RESIDENT_OWNER';

      if (dbMode === 'd1') {
        const res = await kondoApi.createTicket({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao abrir ocorrência.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const tkt = res.data.ticket;
        setState((cur) => ({ ...cur, tickets: [tkt, ...cur.tickets] }));
        notify(`Ocorrência "${tkt.title}" gravada no Cloudflare D1.`);
        return { ok: true, ticket: tkt };
      }

      const tkt = {
        id: `tkt_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        title: payload.title.trim(),
        category: payload.category || 'Manutenção Predial',
        location: isResident && activeResident ? payload.location.trim() || activeResident.unit : payload.location.trim() || 'Áreas Comuns',
        priority: payload.priority || 'Média',
        assignee: isResident ? 'Equipa Técnica Interna' : payload.assignee || 'Equipa Técnica Interna',
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'Aberta',
      };
      setState((cur) => ({ ...cur, tickets: [tkt, ...cur.tickets] }));
      notify(`Ordem de serviço "${tkt.title}" aberta no KONDO Síndico.`);
      return { ok: true, ticket: tkt };
    },
    [dbMode, state.activeRole, activeResident, activeOrg.id, activeCondo, notify]
  );

  const deleteTicket = useCallback(
    async (ticketId) => {
      if (!['SUPER_ADMIN', 'TENANT_ADMIN', 'CONDO_MANAGER'].includes(state.activeRole)) {
        return { ok: false, error: 'Apenas o KONDO Admin ou Síndico pode eliminar ocorrências.' };
      }
      if (dbMode === 'd1') {
        const res = await kondoApi.deleteTicket(ticketId);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao eliminar ordem de manutenção.';
          notify(msg, 'error');
          return { ok: false, error: msg };
        }
        setState((cur) => ({
          ...cur,
          tickets: cur.tickets.filter((t) => t.id !== ticketId),
        }));
        notify('Ordem de manutenção eliminada do Cloudflare D1.', 'info');
        return { ok: true };
      }
      setState((cur) => ({
        ...cur,
        tickets: cur.tickets.filter((t) => t.id !== ticketId),
      }));
      notify('Ordem de manutenção eliminada.', 'info');
      return { ok: true };
    },
    [dbMode, state.activeRole, notify]
  );

  const cycleTicketStatus = useCallback(
    async (ticketId) => {
      if (!canPerformAction(state.activeRole, 'cycle_ticket')) return;

      if (dbMode === 'd1') {
        const res = await kondoApi.cycleTicket(ticketId);
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao avançar ocorrência.', 'info');
          return;
        }
        const updated = res.data.ticket;
        setState((cur) => ({
          ...cur,
          tickets: cur.tickets.map((t) => (t.id === ticketId ? updated : t)),
        }));
        notify(`Ocorrência atualizada para "${updated.status}" no Cloudflare D1.`);
        return;
      }

      const order = ['Aberta', 'Em andamento', 'Concluída'];
      setState((cur) => ({
        ...cur,
        tickets: cur.tickets.map((t) => {
          if (t.id !== ticketId) return t;
          const next = order[(order.indexOf(t.status) + 1) % order.length];
          return { ...t, status: next };
        }),
      }));
      notify('Estado da ocorrência avançado.');
    },
    [dbMode, state.activeRole, notify]
  );

  const addAnnouncement = useCallback(
    async (payload) => {
      if (!activeCondo || !canPerformAction(state.activeRole, 'create_announcement')) {
        return { ok: false, error: 'Sem permissão para publicar comunicados.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.createAnnouncement({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao enviar comunicado.';
          notify(msg, 'info');
          return { ok: false, error: msg };
        }
        const ann = res.data.announcement;
        setState((cur) => ({ ...cur, announcements: [ann, ...cur.announcements] }));
        notify(`Comunicado publicado no Cloudflare D1 para ${ann.audience}.`);
        return { ok: true, announcement: ann };
      }

      const ann = {
        id: `ann_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        title: payload.title.trim(),
        channel: payload.channel || 'KONDO Morador + WhatsApp',
        audience: payload.audience || 'Todos os moradores',
        date: new Date().toISOString().slice(0, 10),
        readRate: 18,
        body: payload.body.trim(),
      };
      setState((cur) => ({ ...cur, announcements: [ann, ...cur.announcements] }));
      notify(`Comunicado enviado para ${ann.audience}.`);
      return { ok: true, announcement: ann };
    },
    [dbMode, state.activeRole, activeOrg.id, activeCondo, notify]
  );

  const requestProviderOrder = useCallback(
    async (provider, details = {}) => {
      if (!activeCondo || !canPerformAction(state.activeRole, 'request_service')) {
        return { ok: false, error: 'Sem permissão para solicitar serviços.' };
      }

      if (dbMode === 'd1') {
        const res = await kondoApi.orderService({
          name: provider.name,
          category: provider.category,
          condominiumId: activeCondo.id,
          description: details.description || '',
          location: details.location || '',
          priority: details.priority || 'Média',
          preferredDate: details.preferredDate || '',
        });
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao solicitar serviço.', 'info');
          return { ok: false, error: res.data?.error || 'Erro ao solicitar serviço.' };
        }
        const tkt = res.data.ticket;
        setState((cur) => ({ ...cur, tickets: [tkt, ...cur.tickets] }));
        notify(`Pedido para ${provider.name} gravado em Manutenções no Cloudflare D1.`);
        return { ok: true, ticket: tkt };
      }

      const desc = String(details.description || '').trim();
      const loc = String(details.location || '').trim() || activeCondo.name;
      const tkt = {
        id: `tkt_srv_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        title: desc ? `${desc.slice(0, 120)} — ${provider.name}` : `Solicitação ${provider.category} — ${provider.name}`,
        category: provider.category,
        location: details.preferredDate ? `${loc} (${details.preferredDate})` : loc,
        priority: details.priority || 'Média',
        assignee: provider.name,
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'Aberta',
      };
      setState((cur) => ({ ...cur, tickets: [tkt, ...cur.tickets] }));
      notify(`Pedido enviado para ${provider.name} (KONDO Services) e registado em Manutenções.`);
      return { ok: true, ticket: tkt };
    },
    [dbMode, state.activeRole, activeOrg.id, activeCondo, notify]
  );

  const createServiceProvider = useCallback(
    async (payload) => {
      if (state.activeRole !== 'SUPER_ADMIN' && state.activeRole !== 'TENANT_ADMIN') {
        return { ok: false, error: 'Apenas o KONDO Admin pode adicionar fornecedores.' };
      }
      if (dbMode === 'd1') {
        const res = await kondoApi.createServiceProvider(payload);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao registar fornecedor.';
          notify(msg, 'error');
          return { ok: false, error: msg };
        }
        const created = res.data.provider;
        setState((cur) => ({
          ...cur,
          providers: [created, ...(cur.providers || SERVICE_PROVIDERS)],
        }));
        notify(`Fornecedor ${created.name} adicionado ao catálogo KONDO Services.`, 'success');
        return { ok: true, provider: created };
      }
      const created = {
        id: `srv_${Date.now()}`,
        name: String(payload.name || '').trim(),
        category: String(payload.category || '').trim(),
        city: String(payload.city || 'Luanda').trim(),
        responseSla: String(payload.responseSla || '24 horas').trim(),
        priceHint: String(payload.priceHint || 'Sob orçamento').trim(),
        phone: String(payload.phone || '').trim(),
        rating: Number(payload.rating) || 4.8,
        verified: payload.verified !== false,
      };
      setState((cur) => ({
        ...cur,
        providers: [created, ...(cur.providers || SERVICE_PROVIDERS)],
      }));
      notify(`Fornecedor ${created.name} adicionado.`, 'success');
      return { ok: true, provider: created };
    },
    [dbMode, state.activeRole, notify]
  );

  const deleteServiceProvider = useCallback(
    async (providerId) => {
      if (state.activeRole !== 'SUPER_ADMIN' && state.activeRole !== 'TENANT_ADMIN') {
        return { ok: false, error: 'Apenas o KONDO Admin pode remover fornecedores.' };
      }
      if (dbMode === 'd1') {
        const res = await kondoApi.deleteServiceProvider(providerId);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao remover fornecedor.';
          notify(msg, 'error');
          return { ok: false, error: msg };
        }
        setState((cur) => ({
          ...cur,
          providers: (cur.providers || SERVICE_PROVIDERS).filter((p) => p.id !== providerId),
        }));
        notify('Fornecedor removido do catálogo KONDO Services.', 'info');
        return { ok: true };
      }
      setState((cur) => ({
        ...cur,
        providers: (cur.providers || SERVICE_PROVIDERS).filter((p) => p.id !== providerId),
      }));
      notify('Fornecedor removido do catálogo.', 'info');
      return { ok: true };
    },
    [dbMode, state.activeRole, notify]
  );

  const updateServiceProvider = useCallback(
    async (providerId, payload) => {
      if (state.activeRole !== 'SUPER_ADMIN' && state.activeRole !== 'TENANT_ADMIN') {
        return { ok: false, error: 'Apenas o KONDO Admin pode editar fornecedores.' };
      }
      if (dbMode === 'd1') {
        const res = await kondoApi.updateServiceProvider(providerId, payload);
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao atualizar fornecedor.', 'error');
          return { ok: false, error: res.data?.error || 'Erro ao atualizar fornecedor.' };
        }
        const updated = res.data.provider;
        setState((cur) => ({
          ...cur,
          providers: (cur.providers || SERVICE_PROVIDERS).map((p) =>
            p.id === providerId ? updated : p
          ),
        }));
        notify(`Fornecedor ${updated.name} atualizado no Cloudflare D1.`, 'success');
        return { ok: true, provider: updated };
      }
      const next = {
        id: providerId,
        name: payload.name.trim(),
        category: payload.category.trim(),
        city: payload.city.trim(),
        responseSla: payload.responseSla.trim(),
        priceHint: payload.priceHint.trim(),
        phone: payload.phone.trim(),
        rating: Number(payload.rating) || 4.8,
        verified: Boolean(payload.verified),
      };
      setState((cur) => ({
        ...cur,
        providers: (cur.providers || SERVICE_PROVIDERS).map((p) =>
          p.id === providerId ? { ...p, ...next } : p
        ),
      }));
      notify(`Fornecedor ${next.name} atualizado.`, 'success');
      return { ok: true, provider: next };
    },
    [dbMode, state.activeRole, notify]
  );

  // Auth Actions (Cloudflare D1 real when connected, local fallback if static preview)
  const identifyAccount = useCallback(
    (identifier) =>
      identifyUser(identifier, {
        residents: state.residents,
        condominiums: state.condominiums,
        organizations: state.organizations,
      }),
    [state.residents, state.condominiums, state.organizations]
  );

  const loginWithCredentials = useCallback(
    async (identifier, password, rememberMe = true) => {
      if (dbMode === 'd1') {
        const res = await kondoApi.login(identifier, password, rememberMe);
        if (!res.ok) {
          return { ok: false, error: res.data?.error || 'Credenciais inválidas.' };
        }
        await hydrateFromServer();
        notify(`Bem-vindo, ${res.data.user.name} (${res.data.user.roleConfig.product}).`, 'success');
        return { ok: true, user: res.data.user };
      }

      const matched = identifyUser(identifier, {
        residents: state.residents,
        condominiums: state.condominiums,
        organizations: state.organizations,
      });
      if (!matched) {
        return {
          ok: false,
          error:
            'Utilizador não encontrado. Verifique o e-mail ou telemóvel (+244) registado pela gestão do seu condomínio.',
        };
      }

      const storedCredential =
        state.customPasswords?.[matched.email.toLowerCase()] ||
        matched.passwordHash ||
        hashPasswordSync(matched.email, DEMO_PASSWORD);

      if (!verifyPassword(matched.email, password, storedCredential)) {
        return {
          ok: false,
          error: 'Palavra-passe incorreta. Tente novamente ou clique em “Esqueceu-se da palavra-passe?”.',
        };
      }

      const sessionObj = {
        id: matched.id,
        name: matched.name,
        email: matched.email,
        phone: matched.phone,
        role: matched.role,
        title: matched.title,
        organization_id: matched.organization_id,
        condominium_id: matched.condominium_id,
        resident_id: matched.resident_id || null,
        unit: matched.unit || null,
        organizationName: matched.organizationName,
        condominiumName: matched.condominiumName,
        permissions: matched.permissions,
        loggedInAt: new Date().toISOString(),
      };

      setState((cur) => {
        const condoResidents = cur.residents.filter(
          (r) => r.organization_id === matched.organization_id && r.condominium_id === matched.condominium_id
        );
        return {
          ...cur,
          sessionUser: sessionObj,
          rememberSession: Boolean(rememberMe),
          activeRole: matched.role,
          activeOrgId: matched.organization_id,
          activeCondoId: matched.condominium_id,
          activeResidentId: matched.resident_id || condoResidents[0]?.id || cur.activeResidentId,
        };
      });

      notify(`Bem-vindo, ${matched.name} (${matched.roleConfig.product}).`, 'success');
      return { ok: true, user: sessionObj };
    },
    [dbMode, hydrateFromServer, state.residents, state.condominiums, state.organizations, state.customPasswords, notify]
  );

  const registerResidentAccount = useCallback(
    async (payload) => {
      if (dbMode === 'd1') {
        return {
          ok: false,
          error: 'O registo de contas é realizado exclusivamente pela administração do condomínio.',
        };
      }

      const targetCondo =
        state.condominiums.find((c) => c.id === payload.condominiumId) || state.condominiums[0];
      if (!targetCondo) return { ok: false, error: 'Selecione um condomínio válido.' };

      const validation = validateRegistrationInput(payload);
      if (!validation.ok) return validation;

      const { name, email, unit, password, phone } = validation.clean;
      const existing = identifyUser(email, {
        residents: state.residents,
        condominiums: state.condominiums,
        organizations: state.organizations,
      });
      if (existing) {
        return { ok: false, error: 'Já existe uma conta registada com este e-mail. Utilize a aba “Entrar”.' };
      }

      const newResId = `res_${Date.now()}`;
      const newRes = {
        id: newResId,
        organization_id: targetCondo.organization_id,
        condominium_id: targetCondo.id,
        unit,
        name,
        role: payload.residentType || 'Proprietário',
        bi: 'Em validação',
        phone: phone || '+244 923 000 000',
        email,
        vehicle: 'Sem viatura',
        biometricStatus: 'Pendente',
        financialStatus: 'Em dia',
      };

      const org = state.organizations.find((o) => o.id === targetCondo.organization_id);
      const sessionObj = {
        id: `usr_${newResId}`,
        name: newRes.name,
        email: newRes.email,
        phone: newRes.phone,
        role: 'RESIDENT_OWNER',
        title: `${newRes.role} • ${newRes.unit}`,
        organization_id: newRes.organization_id,
        condominium_id: newRes.condominium_id,
        resident_id: newResId,
        unit: newRes.unit,
        organizationName: org?.name || '',
        condominiumName: targetCondo.name,
        permissions: [
          'Acesso Privado à Sua Fracção',
          'Pagar Quotas (Multicaixa)',
          'Gerar Passes QR p/ Visitas',
          'Pedir Reservas & Ler Avisos',
        ],
        loggedInAt: new Date().toISOString(),
      };

      setState((cur) => ({
        ...cur,
        residents: [newRes, ...cur.residents],
        customPasswords: { ...(cur.customPasswords || {}), [email]: hashPasswordSync(email, password) },
        sessionUser: sessionObj,
        rememberSession: true,
        activeRole: 'RESIDENT_OWNER',
        activeOrgId: targetCondo.organization_id,
        activeCondoId: targetCondo.id,
        activeResidentId: newResId,
      }));
      notify(`Conta criada! Bem-vindo ao KONDO Morador (${newRes.unit}).`, 'success');
      return { ok: true, user: sessionObj };
    },
    [dbMode, state.condominiums, state.residents, state.organizations, notify]
  );

  const logout = useCallback(async () => {
    if (dbMode === 'd1') {
      await kondoApi.logout().catch(() => {});
    }
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setState((cur) => ({ ...cur, sessionUser: null }));
    notify('Sessão terminada com segurança.', 'info');
  }, [dbMode, notify]);

  const resetDemoData = useCallback(() => {
    if (!canPerformAction(state.activeRole, 'create_condo')) return;
    if (dbMode === 'd1') {
      hydrateFromServer();
      notify('Dados recarregados do Cloudflare D1.', 'info');
      return;
    }
    setState((cur) => ({ ...DEFAULT_PERSISTED, sessionUser: cur.sessionUser }));
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
    notify('Dados de demonstração restaurados.', 'info');
  }, [dbMode, hydrateFromServer, state.activeRole, notify]);

  const addParcel = useCallback(
    async (payload) => {
      if (!activeCondo) return { ok: false, error: 'Nenhum condomínio ativo.' };
      if (dbMode === 'd1') {
        const res = await kondoApi.createParcel({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao registar encomenda.', 'error');
          return { ok: false, error: res.data?.error };
        }
        setState((cur) => ({ ...cur, parcels: [res.data.parcel, ...(cur.parcels || [])] }));
        notify(
          res.data.whatsappAutoSent
            ? `Encomenda registada (PIN: ${res.data.parcel.pickupCode}) e enviada automaticamente via WhatsApp!`
            : `Encomenda registada! Código PIN: ${res.data.parcel.pickupCode}`,
          'success'
        );
        return { ok: true, parcel: res.data.parcel, whatsappAutoSent: Boolean(res.data.whatsappAutoSent) };
      }
      const localParcel = {
        id: `pcl_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        resident_id: payload.residentId || null,
        unit: payload.unit,
        recipientName: payload.recipientName,
        carrier: payload.carrier || 'Estafeta / Correios',
        description: payload.description,
        pickupCode: String(Math.floor(100000 + Math.random() * 900000)),
        status: 'Aguardando Levantamento',
        receivedBy: state.sessionUser?.name || 'Portaria',
        deliveredAt: null,
        createdAt: new Date().toISOString(),
      };
      setState((cur) => ({ ...cur, parcels: [localParcel, ...(cur.parcels || [])] }));
      notify(`Encomenda registada! Código PIN: ${localParcel.pickupCode}`, 'success');
      return { ok: true, parcel: localParcel };
    },
    [activeCondo, activeOrg.id, dbMode, notify, state.sessionUser]
  );

  const deliverParcel = useCallback(
    async (parcelId, pickupCode = '') => {
      if (dbMode === 'd1') {
        const res = await kondoApi.deliverParcel(parcelId, pickupCode);
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao confirmar entrega.', 'error');
          return { ok: false, error: res.data?.error };
        }
        setState((cur) => ({
          ...cur,
          parcels: (cur.parcels || []).map((p) => (p.id === parcelId ? res.data.parcel : p)),
        }));
        notify('Encomenda entregue com sucesso.', 'success');
        return { ok: true };
      }
      const targetParcel = (state.parcels || []).find((p) => p.id === parcelId);
      const isOrgAdmin = state.activeRole === 'SUPER_ADMIN' || state.activeRole === 'TENANT_ADMIN';
      const cleanPin = String(pickupCode || '').trim();
      if (
        targetParcel?.pickupCode &&
        cleanPin !== String(targetParcel.pickupCode).trim() &&
        !(isOrgAdmin && !cleanPin)
      ) {
        const msg = 'Código PIN obrigatório ou incorreto. Confirme o código com o morador.';
        notify(msg, 'error');
        return { ok: false, error: msg };
      }
      setState((cur) => ({
        ...cur,
        parcels: (cur.parcels || []).map((p) =>
          p.id === parcelId ? { ...p, status: 'Entregue', deliveredAt: new Date().toISOString() } : p
        ),
      }));
      notify('Encomenda entregue com sucesso.', 'success');
      return { ok: true };
    },
    [dbMode, notify, state.parcels, state.activeRole]
  );

  const addAssembly = useCallback(
    async (payload) => {
      if (!activeCondo) return { ok: false, error: 'Nenhum condomínio ativo.' };
      if (dbMode === 'd1') {
        const res = await kondoApi.createAssembly({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao criar assembleia.', 'error');
          return { ok: false, error: res.data?.error };
        }
        setState((cur) => ({ ...cur, assemblies: [res.data.assembly, ...(cur.assemblies || [])] }));
        notify('Assembleia digital publicada para votação.', 'success');
        return { ok: true, assembly: res.data.assembly };
      }
      const options = payload.options?.length >= 2 ? payload.options : ['A favor', 'Contra', 'Abstenção'];
      const counts = {};
      options.forEach((o) => { counts[o] = 0; });
      const localAsm = {
        id: `asm_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        title: payload.title,
        description: payload.description,
        meetingDate: payload.meetingDate || new Date().toISOString().slice(0, 10),
        options,
        status: 'Aberta',
        counts,
        totalVotes: 0,
        myVote: null,
      };
      setState((cur) => ({ ...cur, assemblies: [localAsm, ...(cur.assemblies || [])] }));
      notify('Assembleia digital publicada para votação.', 'success');
      return { ok: true, assembly: localAsm };
    },
    [activeCondo, activeOrg.id, dbMode, notify]
  );

  const voteAssembly = useCallback(
    async (assemblyId, choice) => {
      if (dbMode === 'd1') {
        const res = await kondoApi.voteAssembly(assemblyId, choice, activeResident?.unit || '');
        if (!res.ok) {
          notify(res.data?.error || 'Não foi possível registar o voto.', 'error');
          return { ok: false, error: res.data?.error };
        }
        setState((cur) => ({
          ...cur,
          assemblies: (cur.assemblies || []).map((a) => (a.id === assemblyId ? res.data.assembly : a)),
        }));
        notify(`Voto registado: "${choice}".`, 'success');
        return { ok: true };
      }
      setState((cur) => ({
        ...cur,
        assemblies: (cur.assemblies || []).map((a) => {
          if (a.id !== assemblyId || a.myVote) return a;
          const nextCounts = { ...a.counts, [choice]: (a.counts[choice] || 0) + 1 };
          return { ...a, counts: nextCounts, totalVotes: (a.totalVotes || 0) + 1, myVote: choice };
        }),
      }));
      notify(`Voto registado: "${choice}".`, 'success');
      return { ok: true };
    },
    [dbMode, activeResident, notify]
  );

  const closeAssembly = useCallback(
    async (assemblyId) => {
      if (dbMode === 'd1') {
        const res = await kondoApi.closeAssembly(assemblyId);
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao encerrar assembleia.', 'error');
          return { ok: false };
        }
        setState((cur) => ({
          ...cur,
          assemblies: (cur.assemblies || []).map((a) => (a.id === assemblyId ? res.data.assembly : a)),
        }));
        notify('Votação encerrada com sucesso.', 'info');
        return { ok: true };
      }
      setState((cur) => ({
        ...cur,
        assemblies: (cur.assemblies || []).map((a) => (a.id === assemblyId ? { ...a, status: 'Encerrada' } : a)),
      }));
      notify('Votação encerrada com sucesso.', 'info');
      return { ok: true };
    },
    [dbMode, notify]
  );

  const addDocument = useCallback(
    async (payload) => {
      if (!activeCondo) return { ok: false, error: 'Nenhum condomínio ativo.' };
      if (dbMode === 'd1') {
        const res = await kondoApi.createDocument({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          notify(res.data?.error || 'Erro ao publicar documento.', 'error');
          return { ok: false, error: res.data?.error };
        }
        setState((cur) => ({ ...cur, documents: [res.data.document, ...(cur.documents || [])] }));
        notify('Documento publicado na área de Transparência.', 'success');
        return { ok: true, document: res.data.document };
      }
      const localDoc = {
        id: `doc_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        title: payload.title,
        category: payload.category || 'Regulamento',
        referencePeriod: payload.referencePeriod || '2026',
        fileUrl: payload.fileUrl || '',
        summary: payload.summary || '',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((cur) => ({ ...cur, documents: [localDoc, ...(cur.documents || [])] }));
      notify('Documento publicado na área de Transparência.', 'success');
      return { ok: true, document: localDoc };
    },
    [activeCondo, activeOrg.id, dbMode, notify]
  );

  const deleteDocument = useCallback(
    async (docId) => {
      if (dbMode === 'd1') {
        const res = await kondoApi.deleteDocument(docId);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao remover documento.';
          notify(msg, 'error');
          return { ok: false, error: msg };
        }
      }
      setState((cur) => ({
        ...cur,
        documents: (cur.documents || []).filter((d) => d.id !== docId),
      }));
      notify('Documento removido.', 'info');
      return { ok: true };
    },
    [dbMode, notify]
  );

  const initiateGpoPayment = useCallback(
    async (payload) => {
      if (dbMode === 'd1') {
        const res = await kondoApi.initiateGpoPayment(payload);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao iniciar pagamento Multicaixa Express.';
          notify(msg, 'error');
          return { ok: false, error: msg };
        }
        const tx = res.data.transaction || null;
        if (tx) {
          setState((cur) => ({
            ...cur,
            invoices: cur.invoices.map((inv) =>
              inv.id === tx.invoice_id ? { ...inv, pendingTransaction: tx } : inv
            ),
          }));
        }
        notify(
          res.data.mode === 'emis_gpo'
            ? 'Pedido Multicaixa Express (EMIS GPO) iniciado com sucesso.'
            : 'Comprovativo submetido para validação da Administração/Síndico.',
          'success'
        );
        return { ok: true, ...res.data };
      }
      const localTx = {
        id: `tx_${Date.now()}`,
        invoice_id: payload.invoiceId,
        provider: 'MANUAL_PROOF',
        paymentMethod: payload.paymentMethod || 'Multicaixa Express',
        externalReference: `KND-LOCAL-${Date.now().toString().slice(-4)}`,
        phone: payload.phone || '',
        proofNote: payload.proofNote || '',
        status: 'Em validação',
        createdAt: new Date().toISOString(),
      };
      setState((cur) => ({
        ...cur,
        invoices: cur.invoices.map((inv) =>
          inv.id === payload.invoiceId ? { ...inv, pendingTransaction: localTx } : inv
        ),
      }));
      notify('Comprovativo submetido para validação da Administração.', 'success');
      return { ok: true, mode: 'manual_validation', transaction: localTx };
    },
    [dbMode, notify]
  );

  const reviewPaymentTransaction = useCallback(
    async (txId, decision) => {
      if (dbMode === 'd1') {
        const res = await kondoApi.reviewPaymentTransaction(txId, decision);
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao rever comprovativo.';
          notify(msg, 'error');
          return { ok: false, error: msg };
        }
        const updatedInv = res.data.invoice || null;
        if (updatedInv) {
          setState((cur) => {
            const nextInvoices = cur.invoices.map((inv) => (inv.id === updatedInv.id ? updatedInv : inv));
            return {
              ...cur,
              invoices: nextInvoices,
              residents: reconcileResidentsFinancialStatus(cur.residents, nextInvoices),
            };
          });
        }
        notify(
          decision === 'approve'
            ? 'Pagamento validado e reconciliado no Cloudflare D1!'
            : 'Comprovativo rejeitado — a fatura permanece em aberto.',
          decision === 'approve' ? 'success' : 'info'
        );
        return { ok: true, invoice: updatedInv };
      }
      return { ok: false };
    },
    [dbMode, notify]
  );

  const sendWhatsAppAuto = useCallback(
    async (payload) => {
      if (dbMode === 'd1') {
        const res = await kondoApi.sendWhatsAppAuto(payload);
        if (res.ok && res.data?.sent) {
          notify('Mensagem enviada automaticamente via WhatsApp Business API.', 'success');
          return { ok: true, ...res.data };
        }
        if (res.ok && res.data?.fallbackUrl) {
          return { ok: true, ...res.data };
        }
      }
      const fallbackUrl = `https://wa.me/?text=${encodeURIComponent(String(payload?.text || ''))}`;
      return { ok: true, sent: false, mode: 'fallback_link', fallbackUrl };
    },
    [dbMode, notify]
  );

  const addAccessTerminal = useCallback(
    async (payload) => {
      if (!activeCondo) return { ok: false, error: 'Nenhum condomínio ativo.' };
      if (dbMode === 'd1') {
        const res = await kondoApi.createAccessTerminal({ ...payload, condominiumId: activeCondo.id });
        if (!res.ok) {
          const msg = res.data?.error || 'Erro ao registar terminal.';
          notify(msg, 'error');
          return { ok: false, error: msg };
        }
        setState((cur) => ({
          ...cur,
          accessTerminals: [...(cur.accessTerminals || []), res.data.terminal],
        }));
        notify(`Terminal "${res.data.terminal.name}" registado no Cloudflare D1.`, 'success');
        return { ok: true, terminal: res.data.terminal };
      }
      return { ok: false };
    },
    [activeCondo, dbMode, notify]
  );

  const pingAccessTerminal = useCallback(
    async (termId) => {
      if (dbMode === 'd1') {
        const res = await kondoApi.pingAccessTerminal(termId);
        if (!res.ok) {
          notify(res.data?.error || 'Falha ao testar terminal.', 'error');
          return { ok: false };
        }
        setState((cur) => ({
          ...cur,
          accessTerminals: (cur.accessTerminals || []).map((t) =>
            t.id === termId ? res.data.terminal : t
          ),
        }));
        notify(`Sinal verificado: ${res.data.terminal.name} (${res.data.terminal.latencyMs} ms).`, 'success');
        return { ok: true, terminal: res.data.terminal };
      }
      return { ok: false };
    },
    [dbMode, notify]
  );

  const value = useMemo(
    () => ({
      dbMode,
      organizations: state.organizations,
      condominiums: state.condominiums,
      teamUsers: scopedTeamUsers,
      auditLogs: scopedAuditLogs,
      leads: state.leads || [],
      gundjaTechWebhookConfigured: Boolean(state.gundjaTechWebhookConfigured),
      integrationsStatus: state.integrationsStatus || {},
      allResidents: state.residents,
      sessionUser: state.sessionUser,
      activeOrg,
      orgCondominiums,
      activeOrgCondominiums,
      activeCondo,
      activeRole: state.activeRole,
      roleConfig,
      effectiveAllowedTabs,
      activeResident,
      residents: scopedResidents,
      invoices: scopedInvoices,
      accessLogs: scopedAccessLogs,
      accessTerminals: scopedAccessTerminals,
      reservations: scopedReservations,
      tickets: scopedTickets,
      announcements: scopedAnnouncements,
      parcels: scopedParcels,
      assemblies: scopedAssemblies,
      documents: scopedDocuments,
      providers: state.providers || SERVICE_PROVIDERS,
      toasts,
      dismissToast,
      notify,
      identifyAccount,
      loginWithCredentials,
      registerResidentAccount,
      logout,
      switchOrganization,
      switchCondominium,
      setActiveRole,
      switchResident,
      addCondominium,
      updateCondominium,
      toggleArchiveCondominium,
      deleteCondominium,
      toggleCondoModule,
      refreshAuditLogs,
      addOrganization,
      updateOrganization,
      refreshLeads,
      updateLeadStatus,
      deleteLead,
      addTeamUser,
      updateTeamUser,
      deleteTeamUser,
      toggleTeamUserActive,
      resetTeamUserPassword,
      addResident,
      updateResident,
      deleteResident,
      toggleResidentBiometric,
      addInvoice,
      emitMonthlyBatch,
      markInvoiceStatus,
      addAccessPass,
      updateAccessStatus,
      addReservation,
      updateReservationStatus,
      addTicket,
      cycleTicketStatus,
      deleteTicket,
      addAnnouncement,
      addParcel,
      deliverParcel,
      addAssembly,
      voteAssembly,
      closeAssembly,
      addDocument,
      deleteDocument,
      initiateGpoPayment,
      reviewPaymentTransaction,
      sendWhatsAppAuto,
      addAccessTerminal,
      pingAccessTerminal,
      requestProviderOrder,
      createServiceProvider,
      updateServiceProvider,
      deleteServiceProvider,
      resetDemoData,
    }),
    [
      dbMode,
      state.organizations,
      state.condominiums,
      scopedTeamUsers,
      scopedAuditLogs,
      state.leads,
      state.gundjaTechWebhookConfigured,
      state.integrationsStatus,
      state.residents,
      state.sessionUser,
      state.activeRole,
      state.providers,
      activeOrg,
      orgCondominiums,
      activeOrgCondominiums,
      activeCondo,
      roleConfig,
      effectiveAllowedTabs,
      activeResident,
      scopedResidents,
      scopedInvoices,
      scopedAccessLogs,
      scopedAccessTerminals,
      scopedReservations,
      scopedTickets,
      scopedAnnouncements,
      scopedParcels,
      scopedAssemblies,
      scopedDocuments,
      toasts,
      dismissToast,
      notify,
      identifyAccount,
      loginWithCredentials,
      registerResidentAccount,
      logout,
      switchOrganization,
      switchCondominium,
      setActiveRole,
      switchResident,
      addCondominium,
      updateCondominium,
      toggleArchiveCondominium,
      deleteCondominium,
      toggleCondoModule,
      refreshAuditLogs,
      addOrganization,
      updateOrganization,
      refreshLeads,
      updateLeadStatus,
      deleteLead,
      addTeamUser,
      updateTeamUser,
      deleteTeamUser,
      toggleTeamUserActive,
      resetTeamUserPassword,
      addResident,
      updateResident,
      deleteResident,
      toggleResidentBiometric,
      addInvoice,
      emitMonthlyBatch,
      markInvoiceStatus,
      addAccessPass,
      updateAccessStatus,
      addReservation,
      updateReservationStatus,
      addTicket,
      cycleTicketStatus,
      deleteTicket,
      addAnnouncement,
      addParcel,
      deliverParcel,
      addAssembly,
      voteAssembly,
      closeAssembly,
      addDocument,
      deleteDocument,
      initiateGpoPayment,
      reviewPaymentTransaction,
      sendWhatsAppAuto,
      addAccessTerminal,
      pingAccessTerminal,
      requestProviderOrder,
      createServiceProvider,
      updateServiceProvider,
      deleteServiceProvider,
      resetDemoData,
    ]
  );

  return React.createElement(KondoContext.Provider, { value }, children);
}

export function useKondoStore() {
  const ctx = useContext(KondoContext);
  if (!ctx) throw new Error('useKondoStore must be used inside KondoStoreProvider');
  return ctx;
}
