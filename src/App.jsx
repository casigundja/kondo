import React, { useCallback, useEffect, useState } from 'react';
import { KondoAdminApp } from './admin/KondoAdminApp';
import { KondoStoreProvider, useKondoStore } from './admin/store/useKondoStore';
import { KondoLoginPage } from './admin/views/KondoLoginPage';
import { GlobalClipPaths } from './components/BrandAssets';
import { DesktopView } from './components/DesktopView';
import { KondoAiChatWidget } from './components/KondoAiChatWidget';
import { ResponsiveView } from './components/ResponsiveView';
import { useLandingController, useLayoutMode, useScrollEngine } from './hooks/useScrollEngine';
import './styles/landing.css';

function detectRoute() {
  if (typeof window === 'undefined') return 'site';
  const path = window.location.pathname || '';
  const hash = window.location.hash || '';
  if (path.startsWith('/login') || hash.startsWith('#/login')) return 'login';
  if (path.startsWith('/admin') || hash.startsWith('#/admin')) return 'admin';
  return 'site';
}

function LandingPage({ onOpenLogin }) {
  const layout = useLayoutMode();
  const engine = useScrollEngine(layout);
  const v = useLandingController(engine, layout);
  const viewProps = { ...v, openAdmin: onOpenLogin };

  return (
    <main role="main">
      <GlobalClipPaths />
      <div id="lp" data-layout={layout}>
        {layout === 'desktop' ? <DesktopView v={viewProps} /> : <ResponsiveView v={viewProps} />}
      </div>
    </main>
  );
}

function AppRouter() {
  const { sessionUser, logout } = useKondoStore();
  const [route, setRoute] = useState(detectRoute);

  useEffect(() => {
    const sync = () => setRoute(detectRoute());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const navigate = useCallback((nextRoute, urlPath) => {
    try {
      window.history.pushState({}, '', urlPath);
    } catch {
      window.location.hash = urlPath === '/' ? '' : `#${urlPath}`;
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const openLogin = useCallback(
    (e) => {
      if (e && e.preventDefault) e.preventDefault();
      navigate('login', '/login');
    },
    [navigate]
  );

  const openAdmin = useCallback(
    (e) => {
      if (e && e.preventDefault) e.preventDefault();
      navigate('admin', '/admin');
    },
    [navigate]
  );

  const openSite = useCallback(
    (e) => {
      if (e && e.preventDefault) e.preventDefault();
      navigate('site', '/');
    },
    [navigate]
  );

  const handleLogout = useCallback(() => {
    logout();
    navigate('login', '/login');
  }, [logout, navigate]);

  const effectiveRoute = route === 'admin' && !sessionUser ? 'login' : route;

  return (
    <>
      {effectiveRoute === 'login' && (
        <KondoLoginPage onNavigateSite={openSite} onAuthenticated={openAdmin} />
      )}
      {effectiveRoute === 'admin' && (
        <KondoAdminApp onNavigateSite={openSite} onLogout={handleLogout} />
      )}
      {effectiveRoute === 'site' && <LandingPage onOpenLogin={openLogin} />}
      <KondoAiChatWidget
        route={effectiveRoute}
        onOpenAdmin={sessionUser ? openAdmin : openLogin}
        onOpenSite={openSite}
      />
    </>
  );
}

export default function App() {
  return (
    <KondoStoreProvider>
      <AppRouter />
    </KondoStoreProvider>
  );
}
