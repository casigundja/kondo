import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { BrandWordmark } from '../../components/BrandAssets';
import { KondoInteractiveBg } from '../../components/KondoInteractiveBg';
import { getRoleConfig } from '../rbac/roles';
import { useKondoStore } from '../store/useKondoStore';
import '../../styles/kondo-login.css';

export function KondoLoginPage({ onNavigateSite, onAuthenticated }) {
  const { sessionUser, loginWithCredentials } = useKondoStore();

  const [mode, setMode] = useState('login'); // 'login' | 'forgot'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!identifier.trim()) {
      setErrorMsg('Indique o seu e-mail ou telemóvel registado na KONDO.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Introduza a sua palavra-passe para continuar.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginWithCredentials(identifier, password, true);
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      onAuthenticated(res.user);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const clean = forgotEmail.trim();
    if (!clean) {
      setErrorMsg('Indique o e-mail utilizado no seu registo KONDO.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}(\.[a-z]{2,})?$/i.test(clean)) {
      setErrorMsg('Indique um endereço de e-mail válido.');
      return;
    }
    setForgotSent(true);
  };

  const activeSessionRole = sessionUser ? getRoleConfig(sessionUser.role) : null;

  return (
    <div className="kl-page">
      <KondoInteractiveBg />

      <button type="button" className="kl-back-corner" onClick={onNavigateSite}>
        <ArrowLeft size={15} />
        <span>Voltar ao site</span>
      </button>

      <main className="kl-center">
        {/* Centered Official KONDO Logo Above Card */}
        <button
          type="button"
          className="kl-logo-top"
          onClick={onNavigateSite}
          aria-label="KONDO — Voltar ao site institucional"
        >
          <BrandWordmark color="#FFFFFF" height={54} />
        </button>

        {/* Single Centered White Card */}
        <section className="kl-card" aria-label="Acesso à conta KONDO">
          {sessionUser && activeSessionRole && mode === 'login' && (
            <div className="kl-session-banner">
              <div className="kl-session-info">
                <strong>{sessionUser.name}</strong>
                <span>{activeSessionRole.product}</span>
              </div>
              <button
                type="button"
                className="kl-session-go"
                onClick={() => onAuthenticated(sessionUser)}
              >
                Continuar →
              </button>
            </div>
          )}

          {/* MODE 1: LOGIN */}
          {mode === 'login' && (
            <>
              <div className="kl-heading">
                <h1>Bem-vindo!</h1>
                <p>Aceda à sua conta</p>
              </div>

              <form className="kl-form" onSubmit={handleLoginSubmit} noValidate>
                <div className="kl-float-field">
                  <input
                    id="kl-email"
                    type="text"
                    className="kl-float-input"
                    placeholder=" "
                    autoComplete="username"
                    autoFocus
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                  />
                  <label htmlFor="kl-email" className="kl-float-label">
                    E-mail ou telemóvel (+244)
                  </label>
                </div>

                <div className="kl-float-field">
                  <input
                    id="kl-password"
                    type={showPass ? 'text' : 'password'}
                    className="kl-float-input has-eye"
                    placeholder=" "
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                  />
                  <label htmlFor="kl-password" className="kl-float-label">
                    A sua palavra-passe
                  </label>
                  <button
                    type="button"
                    className="kl-eye-btn"
                    onClick={() => setShowPass((cur) => !cur)}
                    aria-label={showPass ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {errorMsg && (
                  <div className="kl-error" role="alert">
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '1px' }} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button type="submit" className="kl-submit" disabled={submitting}>
                  {submitting ? 'A validar...' : 'Entrar'}
                </button>
              </form>

              <div className="kl-forgot-row">
                <button
                  type="button"
                  className="kl-forgot-link"
                  onClick={() => {
                    setMode('forgot');
                    setForgotEmail(identifier.includes('@') ? identifier : '');
                    setForgotSent(false);
                    setErrorMsg('');
                  }}
                >
                  Esqueceu-se da palavra-passe?
                </button>
              </div>
            </>
          )}

          {/* MODE 2: FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <>
              <div className="kl-heading">
                <h1>Recuperar palavra-passe</h1>
                <p>Indique o e-mail da sua conta KONDO</p>
              </div>

              {forgotSent ? (
                <div className="kl-success" role="status">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 800 }}>
                    <CheckCircle2 size={17} />
                    Pedido de recuperação registado
                  </div>
                  <span>
                    Para redefinir a palavra-passe da conta <strong>{forgotEmail}</strong>, contacte a
                    administradora do seu condomínio ou o suporte KONDO em{' '}
                    <strong>ola@kondo.co.ao</strong>.
                  </span>
                  <button
                    type="button"
                    className="kl-submit"
                    style={{ marginTop: '6px' }}
                    onClick={() => {
                      setMode('login');
                      setForgotSent(false);
                    }}
                  >
                    Voltar ao início de sessão
                  </button>
                </div>
              ) : (
                <form className="kl-form" onSubmit={handleForgotSubmit} noValidate>
                  <div className="kl-float-field">
                    <input
                      id="kl-forgot-email"
                      type="email"
                      className="kl-float-input"
                      placeholder=" "
                      autoFocus
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                    />
                    <label htmlFor="kl-forgot-email" className="kl-float-label">
                      O seu e-mail
                    </label>
                  </div>

                  {errorMsg && (
                    <div className="kl-error" role="alert">
                      <AlertCircle size={15} style={{ flexShrink: 0 }} />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <button type="submit" className="kl-submit">
                    Enviar link
                  </button>

                  <div className="kl-register-row" style={{ marginTop: '12px' }}>
                    <button
                      type="button"
                      className="kl-register-link"
                      onClick={() => {
                        setMode('login');
                        setErrorMsg('');
                      }}
                    >
                      Voltar ao início de sessão
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
