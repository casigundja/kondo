import React, { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CreditCard,
  Globe,
  Home,
  KeyRound,
  LayoutDashboard,
  Lock,
  Menu,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { BrandWordmark } from '../../components/BrandAssets';
import { KONDO_ROLES } from '../rbac/roles';
import { useKondoStore } from '../store/useKondoStore';

const VIEW_META = {
  dashboard: { title: 'Visão Geral Executiva', subtitle: 'Monitorização em tempo real' },
  condominiums: { title: 'Carteira de Condomínios', subtitle: 'KONDO Admin • Arquitetura Multiempresa' },
  residents: { title: 'Unidades & Moradores', subtitle: 'Cadastro sincronizado do condomínio' },
  finance: { title: 'Finanças & Cobranças (Kz)', subtitle: 'KONDO Pay • Multicaixa Express & Balancete' },
  access: { title: 'Portaria & Controlo de Acessos', subtitle: 'KONDO Access • Biometria Facial & Passe QR' },
  operations: { title: 'Gestão Operacional do Condomínio', subtitle: 'KONDO Síndico • Reservas, Manutenção e Comunicados' },
  services: { title: 'Serviços & Fornecedores em Angola', subtitle: 'KONDO Services • Rede homologada' },
  resident_home: { title: 'Minha Fracção', subtitle: 'KONDO Morador • Acesso privado da unidade' },
  resident_pay: { title: 'Minhas Quotas (Kz)', subtitle: 'KONDO Pay • Extrato exclusivo da unidade' },
  resident_access: { title: 'Meus Passes QR', subtitle: 'KONDO Access • Autorização de visitas' },
  resident_community: { title: 'Reservas, Avisos & Serviços', subtitle: 'KONDO Morador • Comunidade do condomínio' },
};

function getPrimaryAction(roleId, activeTab) {
  if (roleId === 'RESIDENT_OWNER') {
    if (activeTab === 'resident_community') {
      return { label: 'Pedir Reserva', modal: 'reservation' };
    }
    return { label: 'Gerar Passe QR', modal: 'access' };
  }

  if (roleId === 'STAFF_CONCIERGE') {
    if (activeTab === 'operations') {
      return { label: 'Registar Ocorrência', modal: 'ticket' };
    }
    return { label: 'Gerar Passe QR', modal: 'access' };
  }

  if (roleId === 'CONDO_MANAGER') {
    const syndicMap = {
      dashboard: { label: 'Novo Comunicado', modal: 'announcement' },
      residents: { label: 'Novo Morador', modal: 'resident' },
      finance: { label: 'Emitir Referência Kz', modal: 'invoice' },
      access: { label: 'Gerar Passe QR', modal: 'access' },
      operations: { label: 'Nova Manutenção', modal: 'ticket' },
      services: { label: 'Nova Ordem', modal: 'ticket' },
    };
    return syndicMap[activeTab] || syndicMap.dashboard;
  }

  const adminMap = {
    dashboard: { label: 'Nova Cobrança Kz', modal: 'invoice' },
    condominiums: { label: 'Novo Condomínio', modal: 'condo' },
    residents: { label: 'Novo Morador', modal: 'resident' },
    finance: { label: 'Emitir Referência Kz', modal: 'invoice' },
    access: { label: 'Gerar Passe QR', modal: 'access' },
    operations: { label: 'Nova Manutenção', modal: 'ticket' },
    services: { label: 'Nova Ordem', modal: 'ticket' },
  };
  return adminMap[activeTab] || adminMap.dashboard;
}

export function AdminShell({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  onOpenModal,
  onNavigateSite,
  children,
}) {
  const {
    organizations,
    activeOrg,
    orgCondominiums,
    activeCondo,
    activeRole,
    roleConfig,
    activeResident,
    invoices,
    accessLogs,
    tickets,
    toasts,
    dismissToast,
    switchOrganization,
    switchCondominium,
    setActiveRole,
    resetDemoData,
  } = useKondoStore();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const canSee = (tabId) => roleConfig.allowedTabs.includes(tabId);
  const isResident = activeRole === 'RESIDENT_OWNER';
  const isConcierge = activeRole === 'STAFF_CONCIERGE';

  const overdueCount = invoices.filter((i) => i.status === 'Em atraso').length;
  const insideCount = accessLogs.filter((a) => a.status === 'No condomínio').length;
  const openTicketsCount = tickets.filter((t) => t.status !== 'Concluída').length;

  const myUnpaidCount = activeResident
    ? invoices.filter(
        (i) => (i.unit === activeResident.unit || i.residentName === activeResident.name) && i.status !== 'Pago'
      ).length
    : 0;
  const myActivePassesCount = activeResident
    ? accessLogs.filter(
        (a) =>
          (a.unit === activeResident.unit || a.authorizedBy === activeResident.name) &&
          a.status !== 'Saída registada'
      ).length
    : 0;

  const meta = VIEW_META[activeTab] || VIEW_META[roleConfig.defaultTab] || VIEW_META.dashboard;
  const primaryAction = getPrimaryAction(activeRole, activeTab);

  const handleNav = (tabId) => {
    if (!canSee(tabId)) return;
    setActiveTab(tabId);
    setDrawerOpen(false);
  };

  const crumbScope = isResident
    ? `${roleConfig.product} • ${activeCondo?.name || ''} • ${activeResident?.unit || ''}`
    : roleConfig.canSwitchOrg
    ? `${roleConfig.product} • ${activeOrg.name}${activeCondo ? ` • ${activeCondo.name}` : ''}`
    : `${roleConfig.product} • ${activeCondo?.name || ''} (Acesso local)`;

  return (
    <div className="ka-app">
      <div
        className={`ka-drawer-mask${drawerOpen ? ' open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />

      <aside className={`ka-sidebar${drawerOpen ? ' open' : ''}`} aria-label="Navegação principal KONDO">
        <div className="ka-brand">
          <BrandWordmark color="#FFFFFF" height={26} />
          <span className="ka-brand-badge">{roleConfig.shortLabel}</span>
        </div>

        {/* Multi-Tenant Context Switcher (Enforced by RBAC) */}
        <div className="ka-switcher">
          <div className="ka-sw-group">
            <span className="ka-sw-label">
              {roleConfig.canSwitchOrg ? <Globe size={11} /> : <Lock size={11} />}
              {roleConfig.canSwitchOrg ? 'Administradora (Tenant)' : 'Administradora Vinculada'}
            </span>
            {roleConfig.canSwitchOrg ? (
              <select
                className="ka-sw-select"
                value={activeOrg.id}
                onChange={(e) => switchOrganization(e.target.value)}
                aria-label="Selecionar administradora"
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="ka-sw-locked" title="Apenas o KONDO Admin pode alternar de administradora">
                <span>{activeOrg.name}</span>
                <Lock size={12} />
              </div>
            )}
          </div>

          <div className="ka-sw-group">
            <span className="ka-sw-label">
              {roleConfig.canSwitchCondo ? <Building2 size={11} /> : <Lock size={11} />}
              {roleConfig.canSwitchCondo
                ? `Condomínio Ativo (${orgCondominiums.length})`
                : 'Condomínio Vinculado'}
            </span>
            {roleConfig.canSwitchCondo ? (
              <select
                className="ka-sw-select"
                value={activeCondo ? activeCondo.id : ''}
                onChange={(e) => switchCondominium(e.target.value)}
                aria-label="Selecionar condomínio"
              >
                {orgCondominiums.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <div className="ka-sw-locked" title="O seu perfil tem acesso exclusivo a este condomínio">
                <span>{activeCondo ? activeCondo.name : 'Sem condomínio'}</span>
                <Lock size={12} />
              </div>
            )}
          </div>

          {isResident && activeResident && (
            <div className="ka-sw-group">
              <span className="ka-sw-label">
                <Home size={11} />
                Minha Fracção (Privada)
              </span>
              <div className="ka-sw-locked ka-sw-locked-mint">
                <span>{activeResident.unit}</span>
                <ShieldCheck size={13} color="#42B8A5" />
              </div>
            </div>
          )}
        </div>

        {/* Navigation strictly filtered by RBAC roleConfig.allowedTabs */}
        <nav className="ka-nav">
          {isResident ? (
            <div className="ka-nav-sec">
              <span className="ka-nav-title">KONDO Morador</span>
              <button
                type="button"
                className={`ka-nav-btn${activeTab === 'resident_home' ? ' active' : ''}`}
                onClick={() => handleNav('resident_home')}
              >
                <Home size={17} />
                <span>Início da Unidade</span>
              </button>
              <button
                type="button"
                className={`ka-nav-btn${activeTab === 'resident_pay' ? ' active' : ''}`}
                onClick={() => handleNav('resident_pay')}
              >
                <CreditCard size={17} />
                <span>Minhas Quotas (Pay)</span>
                {myUnpaidCount > 0 && <span className="ka-nav-pill">{myUnpaidCount}</span>}
              </button>
              <button
                type="button"
                className={`ka-nav-btn${activeTab === 'resident_access' ? ' active' : ''}`}
                onClick={() => handleNav('resident_access')}
              >
                <QrCode size={17} />
                <span>Meus Passes QR</span>
                {myActivePassesCount > 0 && <span className="ka-nav-pill">{myActivePassesCount}</span>}
              </button>
              <button
                type="button"
                className={`ka-nav-btn${activeTab === 'resident_community' ? ' active' : ''}`}
                onClick={() => handleNav('resident_community')}
              >
                <Calendar size={17} />
                <span>Reservas &amp; Avisos</span>
              </button>
            </div>
          ) : (
            <>
              {(canSee('dashboard') || canSee('condominiums')) && (
                <div className="ka-nav-sec">
                  <span className="ka-nav-title">
                    {activeRole === 'TENANT_ADMIN' ? 'KONDO Admin' : 'KONDO Síndico'}
                  </span>
                  {canSee('dashboard') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'dashboard' ? ' active' : ''}`}
                      onClick={() => handleNav('dashboard')}
                    >
                      <LayoutDashboard size={17} />
                      <span>Visão Geral</span>
                    </button>
                  )}
                  {canSee('condominiums') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'condominiums' ? ' active' : ''}`}
                      onClick={() => handleNav('condominiums')}
                    >
                      <Building2 size={17} />
                      <span>Condomínios</span>
                      <span className="ka-nav-pill">{orgCondominiums.length}</span>
                    </button>
                  )}
                </div>
              )}

              {(canSee('residents') || canSee('finance')) && (
                <div className="ka-nav-sec">
                  <span className="ka-nav-title">
                    {canSee('finance') ? 'Morador & Finanças' : 'Consulta Guarita'}
                  </span>
                  {canSee('residents') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'residents' ? ' active' : ''}`}
                      onClick={() => handleNav('residents')}
                    >
                      <Users size={17} />
                      <span>{isConcierge ? 'Consulta de Moradores' : 'Unidades & Moradores'}</span>
                    </button>
                  )}
                  {canSee('finance') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'finance' ? ' active' : ''}`}
                      onClick={() => handleNav('finance')}
                    >
                      <CreditCard size={17} />
                      <span>KONDO Pay (Kz)</span>
                      {overdueCount > 0 && <span className="ka-nav-pill">{overdueCount}</span>}
                    </button>
                  )}
                </div>
              )}

              {(canSee('access') || canSee('operations') || canSee('services')) && (
                <div className="ka-nav-sec">
                  <span className="ka-nav-title">
                    {isConcierge ? 'Operação de Portaria' : 'Portaria, Síndico & Rede'}
                  </span>
                  {canSee('access') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'access' ? ' active' : ''}`}
                      onClick={() => handleNav('access')}
                    >
                      <KeyRound size={17} />
                      <span>KONDO Access</span>
                      {insideCount > 0 && <span className="ka-nav-pill">{insideCount}</span>}
                    </button>
                  )}
                  {canSee('operations') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'operations' ? ' active' : ''}`}
                      onClick={() => handleNav('operations')}
                    >
                      <Wrench size={17} />
                      <span>{isConcierge ? 'Ocorrências & Reservas' : 'KONDO Síndico'}</span>
                      {openTicketsCount > 0 && <span className="ka-nav-pill">{openTicketsCount}</span>}
                    </button>
                  )}
                  {canSee('services') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'services' ? ' active' : ''}`}
                      onClick={() => handleNav('services')}
                    >
                      <Briefcase size={17} />
                      <span>KONDO Services</span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </nav>

        <div className="ka-sidebar-foot">
          <div className="ka-role-summary-box">
            <div className="ka-role-summary-title">
              <ShieldCheck size={13} color="#42B8A5" />
              <span>{roleConfig.product}</span>
            </div>
            <p>{roleConfig.description}</p>
          </div>
          <button type="button" className="ka-back-site" onClick={resetDemoData}>
            <RotateCcw size={14} />
            <span>Restaurar Dados Demo</span>
          </button>
          <button type="button" className="ka-back-site" onClick={onNavigateSite}>
            <ArrowLeft size={14} />
            <span>Ver Site Institucional</span>
          </button>
        </div>
      </aside>

      <div className="ka-main">
        <header className="ka-topbar">
          <div className="ka-top-left">
            <button
              type="button"
              className="ka-menu-toggle"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu lateral"
            >
              <Menu size={19} />
            </button>
            <div className="ka-crumb">
              <span className="ka-crumb-sub">{crumbScope}</span>
              <span className="ka-crumb-title">{meta.title}</span>
            </div>
          </div>

          <div className="ka-top-right">
            {!isResident && (
              <label className="ka-search" aria-label="Pesquisar no condomínio ativo">
                <Search size={15} color="#637792" />
                <input
                  type="search"
                  placeholder="Pesquisar unidade, morador, ref..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </label>
            )}

            <div className="ka-role-switcher-wrap" title="Alterne o perfil para testar a separação de acessos RBAC">
              <ShieldCheck size={14} color="#167C80" />
              <select
                className="ka-role-pill"
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value)}
                aria-label="Alternar perfil de acesso RBAC"
              >
                {Object.values(KONDO_ROLES).map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.shortLabel} — {role.label}
                  </option>
                ))}
              </select>
            </div>

            {primaryAction && (
              <button
                type="button"
                className="ka-btn ka-btn-mint"
                onClick={() => onOpenModal(primaryAction.modal)}
              >
                <Plus size={16} />
                <span>{primaryAction.label}</span>
              </button>
            )}
          </div>
        </header>

        <main className="ka-content">
          {activeCondo ? (
            children
          ) : (
            <div className="ka-card">
              <div className="ka-card-body">
                <p>Nenhum condomínio registado para esta administradora. Crie o primeiro condomínio.</p>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Live Toast Feedback */}
      {toasts.length > 0 && (
        <div className="ka-toasts" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`ka-toast ${t.tone}`}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={16} color="#42B8A5" />
                {t.message}
              </span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Fechar aviso"
                style={{ background: 'none', border: 0, color: '#fff', opacity: 0.7, cursor: 'pointer' }}
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
