import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
} from '../data/mockTenants';

import { getRoleConfig } from '../rbac/roles';

const STORAGE_KEY = 'kondo_admin_state_v2';

const DEFAULT_PERSISTED = {
  organizations: INITIAL_ORGANIZATIONS,
  condominiums: INITIAL_CONDOMINIUMS,
  residents: INITIAL_RESIDENTS,
  invoices: INITIAL_INVOICES,
  accessLogs: INITIAL_ACCESS_LOGS,
  reservations: INITIAL_RESERVATIONS,
  tickets: INITIAL_TICKETS,
  announcements: INITIAL_ANNOUNCEMENTS,
  activeOrgId: INITIAL_ORGANIZATIONS[0].id,
  activeCondoId: INITIAL_CONDOMINIUMS[0].id,
  activeRole: 'TENANT_ADMIN',
  activeResidentId: INITIAL_RESIDENTS[0].id,
};

function loadInitialState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.organizations) || !Array.isArray(parsed.condominiums)) {
      return DEFAULT_PERSISTED;
    }
    return { ...DEFAULT_PERSISTED, ...parsed };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

const KondoContext = createContext(null);

export function KondoStoreProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota/storage errors
    }
  }, [state]);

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

  // Tenant & Condo context isolation
  const activeOrg = useMemo(
    () => state.organizations.find((o) => o.id === state.activeOrgId) || state.organizations[0],
    [state.organizations, state.activeOrgId]
  );

  const orgCondominiums = useMemo(
    () => state.condominiums.filter((c) => c.organization_id === activeOrg.id),
    [state.condominiums, activeOrg.id]
  );

  const activeCondo = useMemo(
    () => orgCondominiums.find((c) => c.id === state.activeCondoId) || orgCondominiums[0] || null,
    [orgCondominiums, state.activeCondoId]
  );

  const roleConfig = useMemo(() => getRoleConfig(state.activeRole), [state.activeRole]);

  // Scoped datasets (strict isolation by organization_id + condominium_id)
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
        ? state.invoices.filter(
            (i) => i.organization_id === activeOrg.id && i.condominium_id === activeCondo.id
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

  // Actions
  const switchOrganization = useCallback(
    (orgId) => {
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
    [state.organizations, notify]
  );

  const switchCondominium = useCallback(
    (condoId) => {
      setState((cur) => ({ ...cur, activeCondoId: condoId }));
      const targetCondo = state.condominiums.find((c) => c.id === condoId);
      if (targetCondo) notify(`Condomínio ativo: ${targetCondo.name}`, 'info');
    },
    [state.condominiums, notify]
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

  const addCondominium = useCallback(
    (payload) => {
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
    },
    [activeOrg, notify]
  );

  const toggleCondoModule = useCallback(
    (condoId, moduleKey) => {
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
    [notify]
  );

  const addResident = useCallback(
    (payload) => {
      if (!activeCondo) return;
      const newRes = {
        id: `res_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        unit: payload.unit.trim(),
        name: payload.name.trim(),
        role: payload.role || 'Proprietário',
        bi: payload.bi.trim() || '005812940LA045',
        phone: payload.phone.trim() || '+244 923 000 000',
        email: payload.email.trim() || 'morador@kondo.co.ao',
        vehicle: payload.vehicle.trim() || 'Sem viatura',
        biometricStatus: payload.biometricStatus || 'Pendente',
        financialStatus: 'Em dia',
      };
      setState((cur) => ({
        ...cur,
        residents: [newRes, ...cur.residents],
      }));
      notify(`Morador ${newRes.name} registado na unidade ${newRes.unit}.`);
    },
    [activeOrg.id, activeCondo, notify]
  );

  const toggleResidentBiometric = useCallback(
    (resId) => {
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
    [notify]
  );

  const addInvoice = useCallback(
    (payload) => {
      if (!activeCondo) return;
      const newInv = {
        id: `inv_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        unit: payload.unit.trim(),
        residentName: payload.residentName.trim(),
        description: payload.description.trim() || 'Quota Ordinária Mensal',
        amountKz: Number(payload.amountKz) || activeCondo.monthlyFeeKz,
        dueDate: payload.dueDate || '2026-12-28',
        paidAt: null,
        status: 'Pendente',
        method: 'Referência Multicaixa',
        entity: activeCondo.multicaixaEntity,
        reference: generateMulticaixaRef(),
      };
      setState((cur) => ({
        ...cur,
        invoices: [newInv, ...cur.invoices],
      }));
      notify(`Referência Multicaixa ${newInv.reference} emitida via KONDO Pay.`);
    },
    [activeOrg.id, activeCondo, notify]
  );

  const emitMonthlyBatch = useCallback(() => {
    if (!activeCondo || scopedResidents.length === 0) return;
    const batch = scopedResidents.map((res, idx) => ({
      id: `inv_batch_${Date.now()}_${idx}`,
      organization_id: activeOrg.id,
      condominium_id: activeCondo.id,
      unit: res.unit,
      residentName: res.name,
      description: 'Quota Ordinária • Janeiro 2027',
      amountKz: activeCondo.monthlyFeeKz,
      dueDate: '2027-01-10',
      paidAt: null,
      status: 'Pendente',
      method: 'Referência Multicaixa',
      entity: activeCondo.multicaixaEntity,
      reference: generateMulticaixaRef(),
    }));
    setState((cur) => ({
      ...cur,
      invoices: [...batch, ...cur.invoices],
    }));
    notify(`${batch.length} cobranças emitidas em lote via KONDO Pay (${activeCondo.name}).`);
  }, [activeOrg.id, activeCondo, scopedResidents, notify]);

  const markInvoiceStatus = useCallback(
    (invoiceId, status) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((cur) => ({
        ...cur,
        invoices: cur.invoices.map((inv) =>
          inv.id === invoiceId
            ? {
                ...inv,
                status,
                paidAt: status === 'Pago' ? today : null,
                method: status === 'Pago' ? 'Multicaixa Express' : inv.method,
              }
            : inv
        ),
      }));
      notify(
        status === 'Pago'
          ? 'Pagamento reconciliado no KONDO Pay.'
          : `Estado da cobrança atualizado para ${status}.`
      );
    },
    [notify]
  );

  const addAccessPass = useCallback(
    (payload) => {
      if (!activeCondo) return;
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const entry = {
        id: `acc_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        visitorName: payload.visitorName.trim(),
        documentBi: payload.documentBi.trim() || 'BI pendente na guarita',
        type: payload.type || 'Visitante',
        unit: payload.unit.trim(),
        authorizedBy: payload.authorizedBy.trim() || activeCondo.syndicName,
        gate: payload.gate || 'Portaria Principal (QR)',
        qrCode: generateQrCode(activeCondo.code),
        time,
        status: 'Autorizado',
      };
      setState((cur) => ({
        ...cur,
        accessLogs: [entry, ...cur.accessLogs],
      }));
      notify(`Passe QR ${entry.qrCode} gerado para ${entry.visitorName}.`);
    },
    [activeOrg.id, activeCondo, notify]
  );

  const updateAccessStatus = useCallback(
    (accessId, nextStatus) => {
      setState((cur) => ({
        ...cur,
        accessLogs: cur.accessLogs.map((a) => (a.id === accessId ? { ...a, status: nextStatus } : a)),
      }));
      notify(`Portaria atualizada: ${nextStatus}.`);
    },
    [notify]
  );

  const addReservation = useCallback(
    (payload) => {
      if (!activeCondo) return;
      const rsv = {
        id: `rsv_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        area: payload.area,
        unit: payload.unit.trim(),
        residentName: payload.residentName.trim(),
        date: payload.date || '2026-12-27',
        slot: payload.slot || '14:00 – 20:00',
        feeKz: Number(payload.feeKz) || 0,
        status: payload.status || 'Confirmada',
      };
      setState((cur) => ({
        ...cur,
        reservations: [rsv, ...cur.reservations],
      }));
      notify(
        rsv.status === 'Pendente'
          ? `Pedido de reserva de "${rsv.area}" enviado para aprovação do Síndico.`
          : `Reserva de "${rsv.area}" confirmada para ${rsv.unit}.`
      );
    },
    [activeOrg.id, activeCondo, notify]
  );

  const updateReservationStatus = useCallback(
    (rsvId, status) => {
      setState((cur) => ({
        ...cur,
        reservations: cur.reservations.map((r) => (r.id === rsvId ? { ...r, status } : r)),
      }));
      notify(`Reserva marcada como ${status}.`);
    },
    [notify]
  );

  const addTicket = useCallback(
    (payload) => {
      if (!activeCondo) return;
      const tkt = {
        id: `tkt_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        title: payload.title.trim(),
        category: payload.category || 'Manutenção Predial',
        location: payload.location.trim() || 'Áreas Comuns',
        priority: payload.priority || 'Média',
        assignee: payload.assignee || 'Equipa Técnica Interna',
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'Aberta',
      };
      setState((cur) => ({
        ...cur,
        tickets: [tkt, ...cur.tickets],
      }));
      notify(`Ordem de serviço "${tkt.title}" aberta no KONDO Síndico.`);
    },
    [activeOrg.id, activeCondo, notify]
  );

  const cycleTicketStatus = useCallback(
    (ticketId) => {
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
    [notify]
  );

  const addAnnouncement = useCallback(
    (payload) => {
      if (!activeCondo) return;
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
      setState((cur) => ({
        ...cur,
        announcements: [ann, ...cur.announcements],
      }));
      notify(`Comunicado enviado para ${ann.audience}.`);
    },
    [activeOrg.id, activeCondo, notify]
  );

  const requestProviderOrder = useCallback(
    (provider) => {
      if (!activeCondo) return;
      const tkt = {
        id: `tkt_srv_${Date.now()}`,
        organization_id: activeOrg.id,
        condominium_id: activeCondo.id,
        title: `Solicitação ${provider.category} — ${provider.name}`,
        category: provider.category,
        location: activeCondo.name,
        priority: 'Média',
        assignee: provider.name,
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'Aberta',
      };
      setState((cur) => ({
        ...cur,
        tickets: [tkt, ...cur.tickets],
      }));
      notify(`Pedido enviado para ${provider.name} (KONDO Services) e registado em Manutenções.`);
    },
    [activeOrg.id, activeCondo, notify]
  );

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_PERSISTED);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
    notify('Dados de demonstração restaurados.', 'info');
  }, [notify]);

  const value = useMemo(
    () => ({
      organizations: state.organizations,
      condominiums: state.condominiums,
      activeOrg,
      orgCondominiums,
      activeCondo,
      activeRole: state.activeRole,
      roleConfig,
      activeResident,
      residents: scopedResidents,
      invoices: scopedInvoices,
      accessLogs: scopedAccessLogs,
      reservations: scopedReservations,
      tickets: scopedTickets,
      announcements: scopedAnnouncements,
      providers: SERVICE_PROVIDERS,
      toasts,
      dismissToast,
      notify,
      switchOrganization,
      switchCondominium,
      setActiveRole,
      switchResident,
      addCondominium,
      toggleCondoModule,
      addResident,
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
      addAnnouncement,
      requestProviderOrder,
      resetDemoData,
    }),
    [
      state.organizations,
      state.condominiums,
      state.activeRole,
      activeOrg,
      orgCondominiums,
      activeCondo,
      roleConfig,
      activeResident,
      scopedResidents,
      scopedInvoices,
      scopedAccessLogs,
      scopedReservations,
      scopedTickets,
      scopedAnnouncements,
      toasts,
      dismissToast,
      notify,
      switchOrganization,
      switchCondominium,
      setActiveRole,
      switchResident,
      addCondominium,
      toggleCondoModule,
      addResident,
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
      addAnnouncement,
      requestProviderOrder,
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
