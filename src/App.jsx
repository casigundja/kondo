import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { KondoStoreProvider, useKondoStore } from './admin/store/useKondoStore';
import { GlobalClipPaths } from './components/BrandAssets';
import { DesktopView } from './components/DesktopView';
import { KondoAiChatWidget } from './components/KondoAiChatWidget';
import { ResponsiveView } from './components/ResponsiveView';
import { useLandingController, useLayoutMode, useScrollEngine } from './hooks/useScrollEngine';
import './styles/landing.css';

const KondoAdminApp = lazy(() =>
  import('./admin/KondoAdminApp').then((m) => ({ default: m.KondoAdminApp }))
);
const KondoLoginPage = lazy(() =>
  import('./admin/views/KondoLoginPage').then((m) => ({ default: m.KondoLoginPage }))
);
const KondoShowcasePage = lazy(() =>
  import('./components/KondoShowcasePage').then((m) => ({ default: m.KondoShowcasePage }))
);
const KondoPrivacyPage = lazy(() =>
  import('./components/KondoPrivacyPage').then((m) => ({ default: m.KondoPrivacyPage }))
);

function RouteLoadingScreen() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        background: '#F4F7FA',
        color: '#142B4A',
        fontFamily: '"Manrope", system-ui, sans-serif',
        fontSize: '14px',
        fontWeight: 700,
      }}
      role="status"
      aria-live="polite"
    >
      <div
        style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          border: '3px solid #DCE5EE',
          borderTopColor: '#167C80',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      <span>A carregar plataforma KONDO...</span>
      <style>{'@keyframes spin { to { transform: rotate(360deg); } }'}</style>
    </div>
  );
}

function detectRoute() {
  if (typeof window === 'undefined') return 'site';
  const path = window.location.pathname || '';
  const hash = window.location.hash || '';
  if (path.startsWith('/demo') || hash.startsWith('#/demo')) return 'demo';
  if (
    path.startsWith('/privacidade') ||
    path.startsWith('/transparencia') ||
    hash.startsWith('#/privacidade') ||
    hash.startsWith('#/transparencia')
  ) {
    return 'privacy';
  }
  if (path.startsWith('/termos') || hash.startsWith('#/termos')) return 'terms';
  if (path.startsWith('/login') || hash.startsWith('#/login')) return 'login';
  if (path.startsWith('/admin') || hash.startsWith('#/admin')) return 'admin';
  return 'site';
}

function isEmbedMode() {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('embed') === '1';
}

function LandingPage({ onOpenLogin, onOpenPrivacy, onOpenTerms }) {
  const layout = useLayoutMode();
  const engine = useScrollEngine(layout);
  const v = useLandingController(engine, layout);
  const viewProps = {
    ...v,
    openAdmin: onOpenLogin,
    openPrivacy: onOpenPrivacy,
    openTerms: onOpenTerms,
  };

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
  const { dbMode, sessionUser, activeCondo, logout } = useKondoStore();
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

  const openPrivacy = useCallback(
    (e) => {
      if (e && e.preventDefault) e.preventDefault();
      navigate('privacy', '/privacidade');
    },
    [navigate]
  );

  const openTerms = useCallback(
    (e) => {
      if (e && e.preventDefault) e.preventDefault();
      navigate('terms', '/termos');
    },
    [navigate]
  );

  const handleLogout = useCallback(() => {
    try {
      window.localStorage.removeItem('kondo_ai_live_chats_v2');
    } catch {
      // ignore storage errors
    }
    logout();
    navigate('login', '/login');
  }, [logout, navigate]);

  const awaitingSessionCheck = route === 'admin' && !sessionUser && dbMode === 'checking';
  const effectiveRoute = route === 'admin' && !sessionUser && !awaitingSessionCheck ? 'login' : route;
  const embedded = isEmbedMode();

  return (
    <>
      {awaitingSessionCheck ? (
        <RouteLoadingScreen />
      ) : (
        <Suspense fallback={<RouteLoadingScreen />}>
          {effectiveRoute === 'demo' && (
            <KondoShowcasePage onNavigateSite={openSite} onOpenLogin={openLogin} />
          )}
          {(effectiveRoute === 'privacy' || effectiveRoute === 'terms') && (
            <KondoPrivacyPage
              key={effectiveRoute}
              initialDocId={effectiveRoute === 'terms' ? 'termos-servico' : null}
              onNavigateSite={openSite}
              onOpenLogin={openLogin}
            />
          )}
          {effectiveRoute === 'login' && (
            <KondoLoginPage onNavigateSite={openSite} onAuthenticated={openAdmin} />
          )}
          {effectiveRoute === 'admin' && (
            <KondoAdminApp onNavigateSite={openSite} onLogout={handleLogout} />
          )}
          {effectiveRoute === 'site' && (
            <LandingPage
              onOpenLogin={openLogin}
              onOpenPrivacy={openPrivacy}
              onOpenTerms={openTerms}
            />
          )}
        </Suspense>
      )}
      {!embedded &&
        effectiveRoute !== 'demo' &&
        (effectiveRoute !== 'admin' || activeCondo?.modules?.aiAssist !== false) && (
        <KondoAiChatWidget
          key={sessionUser?.id || 'guest'}
          route={effectiveRoute}
          onOpenAdmin={sessionUser ? openAdmin : openLogin}
          onOpenSite={openSite}
        />
      )}
    </>
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err) {
    const msg = String(err?.message || '');
    const isChunkErr =
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      msg.includes('Loading chunk');
    if (isChunkErr && typeof window !== 'undefined') {
      try {
        const key = 'kondo_chunk_reload_once';
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {
        // ignore storage errors
      }
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '14px',
            padding: '24px',
            background: '#F4F7FA',
            color: '#142B4A',
            fontFamily: '"Manrope", system-ui, sans-serif',
            textAlign: 'center',
          }}
        >
          <strong style={{ fontSize: '18px' }}>A plataforma KONDO foi atualizada</strong>
          <p style={{ fontSize: '14px', color: '#536379', maxWidth: '380px', margin: 0 }}>
            Recarregue a página para carregar a versão mais recente com segurança.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              height: '42px',
              padding: '0 20px',
              borderRadius: '10px',
              border: 0,
              background: '#167C80',
              color: '#FFFFFF',
              fontFamily: 'inherit',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Recarregar KONDO
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  useEffect(() => {
    const onPreloadErr = (e) => {
      e.preventDefault();
      window.location.reload();
    };
    window.addEventListener('vite:preloadError', onPreloadErr);
    return () => window.removeEventListener('vite:preloadError', onPreloadErr);
  }, []);

  return (
    <AppErrorBoundary>
      <KondoStoreProvider>
        <AppRouter />
      </KondoStoreProvider>
    </AppErrorBoundary>
  );
}
