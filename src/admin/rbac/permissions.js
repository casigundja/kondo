import { getRoleConfig } from './roles.js';

/**
 * Calcula as abas efetivamente permitidas combinando:
 * 1) Permissões do perfil RBAC (role)
 * 2) Módulos contratados/ativados para o condomínio ativo (condo.modules)
 */
export function getEffectiveAllowedTabs(roleId, condoModules = null) {
  const cfg = getRoleConfig(roleId);
  if (!condoModules || typeof condoModules !== 'object') {
    return [...cfg.allowedTabs];
  }

  return cfg.allowedTabs.filter((tab) => {
    if (tab === 'finance' || tab === 'resident_pay') {
      return condoModules.pay !== false;
    }
    if (tab === 'access' || tab === 'resident_access') {
      return condoModules.access !== false;
    }
    if (tab === 'services') {
      return condoModules.services !== false;
    }
    return true;
  });
}

/**
 * Guarda de autorização a nível de domínio/store (Defesa em profundidade além da UI).
 * Garante que nenhum perfil consiga executar mutações fora do seu escopo RBAC ou fracção.
 */
export function canPerformAction(roleId, action, context = {}) {
  const cfg = getRoleConfig(roleId);

  switch (action) {
    case 'manage_tenants':
      return Boolean(cfg.canManageTenants);
    case 'switch_org':
      return cfg.canSwitchOrg;
    case 'switch_condo':
      return cfg.canSwitchCondo;
    case 'create_condo':
    case 'edit_condo':
    case 'archive_condo':
    case 'delete_condo':
      return cfg.canCreateCondo;
    case 'toggle_module':
      return cfg.canToggleModules;
    case 'view_audit':
      return Boolean(cfg.canViewAudit);
    case 'manage_team':
    case 'edit_team_user':
      return Boolean(cfg.canManageTeam);
    case 'delete_team_user':
      if (!cfg.canManageTeam) return false;
      if (context.targetUserId && context.sessionUserId && context.targetUserId === context.sessionUserId) {
        return false;
      }
      return true;
    case 'manage_residents':
    case 'edit_resident':
    case 'delete_resident':
      return cfg.canManageBiometrics;
    case 'emit_batch_billing':
      return cfg.canEmitBatchBilling;
    case 'create_invoice':
      return roleId === 'SUPER_ADMIN' || roleId === 'TENANT_ADMIN' || roleId === 'CONDO_MANAGER';
    case 'refund_invoice':
      return cfg.canRefundInvoice;
    case 'pay_invoice':
      // Apenas Admin/Síndico conciliam faturas diretamente; moradores submetem via EMIS GPO / comprovativo
      return roleId === 'SUPER_ADMIN' || roleId === 'TENANT_ADMIN' || roleId === 'CONDO_MANAGER';
    case 'submit_payment_proof': {
      if (roleId === 'SUPER_ADMIN' || roleId === 'TENANT_ADMIN' || roleId === 'CONDO_MANAGER') return true;
      if (roleId === 'RESIDENT_OWNER') {
        const { invoice, activeResident } = context;
        if (!invoice || !activeResident) return false;
        return (
          invoice.unit === activeResident.unit ||
          invoice.residentName === activeResident.name
        );
      }
      return false;
    }
    case 'operate_gate':
      return cfg.canOperateGate;
    case 'create_access_pass':
      return true; // Admin, Síndico, Portaria e Morador (forçado para a própria unidade)
    case 'approve_reservation':
      return cfg.canApproveReservations;
    case 'create_reservation':
      return roleId !== 'STAFF_CONCIERGE';
    case 'create_announcement':
      return cfg.canCreateAnnouncement;
    case 'request_service':
      return roleId === 'SUPER_ADMIN' || roleId === 'TENANT_ADMIN' || roleId === 'CONDO_MANAGER';
    case 'cycle_ticket':
      return roleId !== 'RESIDENT_OWNER';
    case 'create_ticket':
      return true;
    default:
      return false;
  }
}

export function getTodayAngolaIso() {
  const wat = new Date(Date.now() + 60 * 60 * 1000);
  return `${wat.getUTCFullYear()}-${String(wat.getUTCMonth() + 1).padStart(2, '0')}-${String(wat.getUTCDate()).padStart(2, '0')}`;
}

/**
 * Resolve o estado efetivo de uma fatura considerando a data atual de Angola (WAT).
 * Uma fatura 'Pendente' cuja data de vencimento já passou é promovida a 'Em atraso'.
 */
export function resolveEffectiveInvoiceStatus(invoice, todayIso = getTodayAngolaIso()) {
  if (!invoice) return 'Pendente';
  if (
    invoice.status === 'Pendente' &&
    typeof invoice.dueDate === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(invoice.dueDate) &&
    invoice.dueDate < todayIso
  ) {
    return 'Em atraso';
  }
  return invoice.status;
}

export function normalizeInvoicesStatus(invoices = [], todayIso = getTodayAngolaIso()) {
  return invoices.map((inv) => {
    const effective = resolveEffectiveInvoiceStatus(inv, todayIso);
    return effective === inv.status ? inv : { ...inv, status: effective };
  });
}

/**
 * Recalcula automaticamente o `financialStatus` de cada morador com base nas faturas reais
 * da sua fracção no respetivo condomínio/organização (incluindo vencimento em hora de Angola WAT).
 */
export function reconcileResidentsFinancialStatus(residents = [], invoices = [], todayIso = getTodayAngolaIso()) {
  return residents.map((res) => {
    const unitInvoices = invoices.filter(
      (inv) =>
        inv.status !== 'Cancelado' &&
        inv.organization_id === res.organization_id &&
        inv.condominium_id === res.condominium_id &&
        (inv.unit === res.unit || inv.residentName === res.name)
    );

    if (unitInvoices.length === 0) {
      if (res.financialStatus === 'Em dia') return res;
      return { ...res, financialStatus: 'Em dia' };
    }

    const isOverdue = (inv) => resolveEffectiveInvoiceStatus(inv, todayIso) === 'Em atraso';

    let nextStatus = 'Em dia';
    if (unitInvoices.some(isOverdue)) {
      nextStatus = 'Em atraso';
    } else if (unitInvoices.some((inv) => resolveEffectiveInvoiceStatus(inv, todayIso) === 'Pendente')) {
      nextStatus = 'A vencer';
    }

    if (nextStatus === res.financialStatus) return res;
    return { ...res, financialStatus: nextStatus };
  });
}
