import React, { useCallback, useEffect, useState } from 'react';
import { KondoAdminApp } from './admin/KondoAdminApp';
import { GlobalClipPaths } from './components/BrandAssets';
import { DesktopView } from './components/DesktopView';
import { KondoAiChatWidget } from './components/KondoAiChatWidget';
import { ResponsiveView } from './components/ResponsiveView';
import { useLandingController, useLayoutMode, useScrollEngine } from './hooks/useScrollEngine';
import './styles/landing.css';

function isAdminRoute() {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname || '';
  const hash = window.location.hash || '';
  return path.startsWith('/admin') || hash.startsWith('#/admin');
}

function LandingPage({ onOpenAdmin }) {
  const layout = useLayoutMode();
  const engine = useScrollEngine(layout);
  const v = useLandingController(engine, layout);
  const viewProps = { ...v, openAdmin: onOpenAdmin };

  return (
    <main role="main">
      <GlobalClipPaths />
      <div id="lp" data-layout={layout}>
        {layout === 'desktop' ? <DesktopView v={viewProps} /> : <ResponsiveView v={viewProps} />}
      </div>
    </main>
  );
}

export default function App() {
  const [route, setRoute] = useState(() => (isAdminRoute() ? 'admin' : 'site'));

  useEffect(() => {
    const sync = () => setRoute(isAdminRoute() ? 'admin' : 'site');
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  const openAdmin = useCallback((e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      window.history.pushState({}, '', '/admin');
    } catch {
      window.location.hash = '#/admin';
    }
    setRoute('admin');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const openSite = useCallback((e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      window.history.pushState({}, '', '/');
    } catch {
      window.location.hash = '';
    }
    setRoute('site');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <>
      {route === 'admin' ? (
        <KondoAdminApp onNavigateSite={openSite} />
      ) : (
        <LandingPage onOpenAdmin={openAdmin} />
      )}
      <KondoAiChatWidget route={route} onOpenAdmin={openAdmin} onOpenSite={openSite} />
    </>
  );
}
