import React, { useEffect, useState } from 'react';
import { AdminModals } from './components/AdminModals';
import { AdminShell } from './components/AdminShell';
import { useKondoStore } from './store/useKondoStore';
import { AccessView } from './views/AccessView';
import { AuditLogView } from './views/AuditLogView';
import { CommunityHubView } from './views/CommunityHubView';
import { CondominiumsView } from './views/CondominiumsView';
import { DashboardView } from './views/DashboardView';
import { FinancePayView } from './views/FinancePayView';
import { LeadsRequestsView } from './views/LeadsRequestsView';
import { OperationsView } from './views/OperationsView';
import { OrganizationsView } from './views/OrganizationsView';
import { ResidentPortalView } from './views/ResidentPortalView';
import { ResidentsView } from './views/ResidentsView';
import { ServicesView } from './views/ServicesView';
import { TeamUsersView } from './views/TeamUsersView';
import './styles/admin.css';

const PANEL_THEME_STORAGE_KEY = 'kondo_panel_theme_v1';

function loadInitialPanelTheme() {
  try {
    const saved = window.localStorage.getItem(PANEL_THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function KondoAdminApp({ onLogout }) {
  const { activeRole, roleConfig, effectiveAllowedTabs } = useKondoStore();
  const [selectedTab, setSelectedTab] = useState(roleConfig.defaultTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalState, setModalState] = useState({ type: null, role: activeRole });
  const [panelTheme, setPanelTheme] = useState(loadInitialPanelTheme);

  useEffect(() => {
    document.documentElement.dataset.kondoTheme = panelTheme;
    try {
      window.localStorage.setItem(PANEL_THEME_STORAGE_KEY, panelTheme);
    } catch {
      // ignore storage errors
    }
    return () => {
      delete document.documentElement.dataset.kondoTheme;
    };
  }, [panelTheme]);

  const togglePanelTheme = () => {
    setPanelTheme((cur) => (cur === 'dark' ? 'light' : 'dark'));
  };

  // Derive active tab & modal synchronously against BOTH RBAC role & active condo modules
  const fallbackTab = effectiveAllowedTabs[0] || roleConfig.defaultTab;
  const activeTab = effectiveAllowedTabs.includes(selectedTab) ? selectedTab : fallbackTab;
  const modalType = modalState.role === activeRole ? modalState.type : null;

  const openModal = (type) => setModalState({ type, role: activeRole });
  const closeModal = () => setModalState({ type: null, role: activeRole });

  const isAllowed = effectiveAllowedTabs.includes(activeTab);

  const renderContent = () => {
    if (!isAllowed) {
      return (
        <section className="ka-card">
          <div className="ka-card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px' }}>
            <span className="ka-badge ka-badge-err">Acesso Restrito pelo Perfil RBAC</span>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--kondo-text-primary)' }}>
              O perfil {roleConfig.product} não tem permissão para aceder a este módulo.
            </h2>
            <p style={{ fontSize: '13.5px', color: 'var(--kondo-text-secondary)' }}>{roleConfig.description}</p>
            <button
              type="button"
              className="ka-btn ka-btn-teal"
              onClick={() => setSelectedTab(roleConfig.defaultTab)}
            >
              Voltar ao painel permitido
            </button>
          </div>
        </section>
      );
    }

    if (activeRole === 'RESIDENT_OWNER') {
      if (activeTab === 'community_hub') {
        return <CommunityHubView searchQuery={searchQuery} />;
      }
      return (
        <ResidentPortalView
          activeTab={activeTab}
          onNavigate={setSelectedTab}
          onOpenModal={openModal}
        />
      );
    }

    return (
      <>
        {activeTab === 'organizations' && (
          <OrganizationsView searchQuery={searchQuery} onNavigate={setSelectedTab} />
        )}
        {activeTab === 'dashboard' && (
          <DashboardView onNavigate={setSelectedTab} onOpenModal={openModal} />
        )}
        {activeTab === 'condominiums' && (
          <CondominiumsView searchQuery={searchQuery} onNavigate={setSelectedTab} onOpenModal={openModal} />
        )}
        {activeTab === 'team' && (
          <TeamUsersView searchQuery={searchQuery} onOpenModal={openModal} />
        )}
        {activeTab === 'residents' && (
          <ResidentsView searchQuery={searchQuery} onOpenModal={openModal} />
        )}
        {activeTab === 'finance' && (
          <FinancePayView searchQuery={searchQuery} onOpenModal={openModal} />
        )}
        {activeTab === 'access' && (
          <AccessView searchQuery={searchQuery} onOpenModal={openModal} />
        )}
        {activeTab === 'operations' && (
          <OperationsView searchQuery={searchQuery} onOpenModal={openModal} />
        )}
        {activeTab === 'community_hub' && (
          <CommunityHubView searchQuery={searchQuery} />
        )}
        {activeTab === 'services' && (
          <ServicesView searchQuery={searchQuery} onNavigate={setSelectedTab} />
        )}
        {activeTab === 'leads' && <LeadsRequestsView searchQuery={searchQuery} />}
        {activeTab === 'audit' && <AuditLogView searchQuery={searchQuery} />}
      </>
    );
  };

  return (
    <>
      <AdminShell
        activeTab={activeTab}
        setActiveTab={setSelectedTab}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onOpenModal={openModal}
        onLogout={onLogout}
        theme={panelTheme}
        onToggleTheme={togglePanelTheme}
      >
        {renderContent()}
      </AdminShell>

      <AdminModals modalType={modalType} onClose={closeModal} />
    </>
  );
}
