import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  CreditCard,
  Globe,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  ScrollText,
  Search,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { BrandWordmark } from '../../components/BrandAssets';
import { getInitials } from '../auth/accounts';
import { useKondoStore } from '../store/useKondoStore';

const VIEW_META = {
  dashboard: { title: 'Visão Geral Executiva', subtitle: 'Monitorização em tempo real' },
  condominiums: { title: 'Carteira de Condomínios', subtitle: 'KONDO Admin • Arquitetura Multiempresa' },
  team: { title: 'Equipa & Acessos', subtitle: 'KONDO Admin • Síndicos, Portaria & Perfis' },
  audit: { title: 'Registo de Auditoria', subtitle: 'KONDO Admin • Rastreabilidade & Segurança' },
  residents: { title: 'Unidades & Moradores', subtitle: 'Registo sincronizado do condomínio' },
  finance: { title: 'Finanças & Cobranças (Kz)', subtitle: 'KONDO Pay • Multicaixa Express & Balancete' },
  access: { title: 'Portaria & Controlo de Acessos', subtitle: 'KONDO Access • Biometria Facial & Passe QR' },
  operations: { title: 'Gestão Operacional do Condomínio', subtitle: 'KONDO Síndico • Reservas, Manutenção e Comunicados' },
  community_hub: { title: 'Encomendas, Assembleias & Docs', subtitle: 'Entregas com PIN, votações auditáveis e transparência' },
  services: { title: 'Serviços & Fornecedores em Angola', subtitle: 'KONDO Services • Rede homologada' },
  resident_home: { title: 'Minha Fracção', subtitle: 'KONDO Morador • Acesso privado da unidade' },
  resident_pay: { title: 'Minhas Quotas (Kz)', subtitle: 'KONDO Pay • Extrato exclusivo da unidade' },
  resident_access: { title: 'Meus Passes QR', subtitle: 'KONDO Access • Autorização de visitas' },
  resident_community: { title: 'Reservas, Avisos & Serviços', subtitle: 'KONDO Morador • Comunidade do condomínio' },
};

function getPrimaryAction(roleId, activeTab) {
  if (roleId === 'RESIDENT_OWNER') {
    if (activeTab === 'community_hub') return null;
    if (activeTab === 'resident_community') {
      return { label: 'Pedir Reserva', modal: 'reservation' };
    }
    return { label: 'Gerar Passe QR', modal: 'access' };
  }

  if (roleId === 'STAFF_CONCIERGE') {
    if (activeTab === 'community_hub') return null;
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
      community_hub: null,
      services: { label: 'Nova Ordem', modal: 'ticket' },
    };
    return activeTab in syndicMap ? syndicMap[activeTab] : syndicMap.dashboard;
  }

  const adminMap = {
    dashboard: { label: 'Nova Cobrança Kz', modal: 'invoice' },
    condominiums: { label: 'Novo Condomínio', modal: 'condo' },
    team: { label: 'Novo Síndico / Equipa', modal: 'team_user' },
    residents: { label: 'Novo Morador', modal: 'resident' },
    finance: { label: 'Emitir Referência Kz', modal: 'invoice' },
    access: { label: 'Gerar Passe QR', modal: 'access' },
    operations: { label: 'Nova Manutenção', modal: 'ticket' },
    community_hub: null,
    services: { label: 'Nova Ordem', modal: 'ticket' },
    audit: null,
  };
  return activeTab in adminMap ? adminMap[activeTab] : adminMap.dashboard;
}

export function AdminShell({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  onOpenModal,
  onLogout,
  children,
}) {
  const {
    organizations,
    activeOrg,
    orgCondominiums,
    activeOrgCondominiums,
    teamUsers,
    auditLogs,
    activeCondo,
    activeRole,
    roleConfig,
    effectiveAllowedTabs,
    activeResident,
    sessionUser,
    invoices,
    accessLogs,
    tickets,
    toasts,
    dismissToast,
    switchOrganization,
    switchCondominium,
  } = useKondoStore();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('kondo_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((cur) => {
      const next = !cur;
      try {
        window.localStorage.setItem('kondo_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const canSee = (tabId) => effectiveAllowedTabs.includes(tabId);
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
    ? `${roleConfig.product} • ${activeResident?.unit || ''}${activeCondo ? ` • ${activeCondo.name}` : ''}`
    : roleConfig.canSwitchOrg
    ? `${roleConfig.product} • ${activeOrg.name}${activeCondo ? ` • ${activeCondo.name}` : ''}`
    : `${roleConfig.product}${activeCondo ? ` • ${activeCondo.name}` : ''}`;

  const promoCard = isResident
    ? {
        eyebrow: 'ÁREA DO MORADOR',
        brand: 'KONDO MORADOR',
      }
    : isConcierge
    ? {
        eyebrow: 'CONTROLO DA GUARITA',
        brand: 'KONDO ACCESS',
      }
    : {
        eyebrow: 'GESTÃO OPERACIONAL',
        brand: 'KONDO PRO',
      };

  return (
    <div className={`ka-app${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      <div
        className={`ka-drawer-mask${drawerOpen ? ' open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={`ka-sidebar${drawerOpen ? ' open' : ''}${sidebarCollapsed ? ' collapsed' : ''}`}
        aria-label="Navegação principal KONDO"
      >
        <div className="ka-brand">
          {sidebarCollapsed ? (
            <img
              src="/brand/kondo-symbol.svg"
              alt="KONDO"
              className="ka-brand-symbol"
              width="30"
              height="30"
            />
          ) : (
            <>
              <BrandWordmark color="#FFFFFF" height={26} />
              <span className="ka-brand-badge">{roleConfig.shortLabel}</span>
            </>
          )}
        </div>

        {/* Context Area: Only render switchers the active profile actually has permission to use */}
        <div className="ka-switcher">
          {roleConfig.canSwitchOrg && roleConfig.canSwitchCondo ? (
            <>
              <div className="ka-sw-group">
                <span className="ka-sw-label">
                  <Globe size={11} />
                  Administradora (Tenant)
                </span>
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
              </div>

              <div className="ka-sw-group">
                <span className="ka-sw-label">
                  <Building2 size={11} />
                  Condomínio Ativo ({activeOrgCondominiums.length})
                </span>
                <select
                  className="ka-sw-select"
                  value={activeCondo ? activeCondo.id : ''}
                  onChange={(e) => switchCondominium(e.target.value)}
                  aria-label="Selecionar condomínio"
                >
                  {(activeOrgCondominiums.length > 0 ? activeOrgCondominiums : orgCondominiums).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : isResident && activeResident ? (
            <div className="ka-context-card ka-context-card-mint">
              <span className="ka-context-eyebrow">
                <Home size={11} />
                Minha Fracção
              </span>
              <div className="ka-context-title">{activeResident.unit}</div>
              <div className="ka-context-sub">
                {activeResident.name} • {activeCondo?.name}
              </div>
            </div>
          ) : (
            <div className="ka-context-card">
              <span className="ka-context-eyebrow">
                <Building2 size={11} />
                {isConcierge ? 'Portaria Ativa' : 'Meu Condomínio'}
              </span>
              <div className="ka-context-title">{activeCondo ? activeCondo.name : 'Sem condomínio'}</div>
              {activeCondo?.location && <div className="ka-context-sub">{activeCondo.location}</div>}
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
              {canSee('resident_pay') && (
                <button
                  type="button"
                  className={`ka-nav-btn${activeTab === 'resident_pay' ? ' active' : ''}`}
                  onClick={() => handleNav('resident_pay')}
                >
                  <CreditCard size={17} />
                  <span>Minhas Quotas (Pay)</span>
                  {myUnpaidCount > 0 && <span className="ka-nav-pill">{myUnpaidCount}</span>}
                </button>
              )}
              {canSee('resident_access') && (
                <button
                  type="button"
                  className={`ka-nav-btn${activeTab === 'resident_access' ? ' active' : ''}`}
                  onClick={() => handleNav('resident_access')}
                >
                  <QrCode size={17} />
                  <span>Meus Passes QR</span>
                  {myActivePassesCount > 0 && <span className="ka-nav-pill">{myActivePassesCount}</span>}
                </button>
              )}
              <button
                type="button"
                className={`ka-nav-btn${activeTab === 'resident_community' ? ' active' : ''}`}
                onClick={() => handleNav('resident_community')}
              >
                <Calendar size={17} />
                <span>Reservas &amp; Avisos</span>
              </button>
              {canSee('community_hub') && (
                <button
                  type="button"
                  className={`ka-nav-btn${activeTab === 'community_hub' ? ' active' : ''}`}
                  onClick={() => handleNav('community_hub')}
                >
                  <Package size={17} />
                  <span>Encomendas &amp; Docs</span>
                </button>
              )}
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
                  {canSee('team') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'team' ? ' active' : ''}`}
                      onClick={() => handleNav('team')}
                    >
                      <UserCog size={17} />
                      <span>Equipa &amp; Acessos</span>
                      {teamUsers.length > 0 && <span className="ka-nav-pill">{teamUsers.length}</span>}
                    </button>
                  )}
                  {canSee('audit') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'audit' ? ' active' : ''}`}
                      onClick={() => handleNav('audit')}
                    >
                      <ScrollText size={17} />
                      <span>Auditoria</span>
                      {auditLogs.length > 0 && <span className="ka-nav-pill">{auditLogs.length}</span>}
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
                  {canSee('community_hub') && (
                    <button
                      type="button"
                      className={`ka-nav-btn${activeTab === 'community_hub' ? ' active' : ''}`}
                      onClick={() => handleNav('community_hub')}
                    >
                      <Package size={17} />
                      <span>Encomendas &amp; Docs</span>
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
          <button
            type="button"
            className="ka-collapse-btn"
            onClick={toggleSidebarCollapsed}
            title={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
            aria-label={sidebarCollapsed ? 'Expandir menu' : 'Recolher menu'}
            aria-pressed={sidebarCollapsed}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            <span>Recolher menu</span>
          </button>

          {!sidebarCollapsed && (
            <div className="ka-promo-card">
              <div className="ka-promo-eyebrow">{promoCard.eyebrow}</div>
              <div className="ka-promo-brand">
                <span>{promoCard.brand}</span>
                <Sparkles size={13} aria-hidden="true" />
              </div>
            </div>
          )}

          <button
            type="button"
            className="ka-back-site ka-logout-side"
            onClick={onLogout}
            title="Terminar Sessão (Sair)"
          >
            <LogOut size={14} />
            <span>Terminar Sessão (Sair)</span>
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

            <div className="ka-user-chip" title={sessionUser ? `${sessionUser.name} (${sessionUser.email})` : roleConfig.product}>
              <span className="ka-user-avatar">
                {getInitials(sessionUser?.name || activeResident?.name || roleConfig.shortLabel)}
              </span>
              <div className="ka-user-meta">
                <span className="ka-user-name">{sessionUser?.name || activeResident?.name || 'Utilizador KONDO'}</span>
                <span className="ka-user-role">{roleConfig.shortLabel}</span>
              </div>
              <button
                type="button"
                className="ka-user-logout"
                onClick={onLogout}
                title="Terminar sessão e trocar de utilizador"
                aria-label="Sair da conta"
              >
                <LogOut size={14} />
                <span>Sair</span>
              </button>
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
            <div key={`${activeTab}-${activeCondo.id}`} className="ka-view-stage">
              {children}
            </div>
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
