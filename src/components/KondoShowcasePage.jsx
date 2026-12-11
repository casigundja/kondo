import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Eye,
  EyeOff,
  Maximize2,
  MessageCircle,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Video,
} from 'lucide-react';
import { BrandWordmark } from './BrandAssets';
import '../styles/kondo-showcase.css';

// Coreografia de 17s fiel ao ritmo e enquadramento do vídeo de referência
const SCENES = [
  { id: 'layers', short: 'Camadas 3D', duration: 3.2 },
  { id: 'triptych', short: 'Triptych Web', duration: 3.2 },
  { id: 'phones', short: '5 Telemóveis', duration: 3.2 },
  { id: 'laptop', short: 'Portátil 3D', duration: 3.4 },
  { id: 'mosaic', short: 'Mosaico', duration: 4.0 },
];

const TOTAL_DURATION = SCENES.reduce((acc, s) => acc + s.duration, 0);

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

function fmtSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/* ==========================================================================
   CENA 1 — Camadas 3D de Portáteis/Tablets (00:00 – 00:03.2)
   ========================================================================== */
function SceneLayers({ p }) {
  const e = easeInOutCubic(p);
  const backX = -10 + e * 6;
  const backY = -4 + e * 2;
  const frontX = 4 - e * 10;
  const frontY = 5 - e * 3;
  const rotY = -18 + e * 5;
  const rotX = 6 - e * 2;
  const scale = 1.04 + e * 0.05;

  const renderWebHero = (titleA, titleB, photo, subtitle) => (
    <div className="ks-web-hero">
      <div className="ks-wh-topbar">
        <span>Para Administradoras</span>
        <span>Para Síndicos</span>
        <span>Segurança</span>
        <span>Suporte Luanda</span>
      </div>
      <div className="ks-wh-nav">
        <BrandWordmark color="#FFFFFF" height={22} />
        <div className="ks-wh-links">
          <span>Produtos</span>
          <span>Condomínios</span>
          <span>KONDO Pay</span>
          <span>KONDO Access</span>
          <span className="ks-wh-pill">Planos &amp; Preços</span>
        </div>
      </div>
      <div className="ks-wh-banner">
        <img src={photo} alt="" className="ks-wh-photo" />
        <div className="ks-wh-slash" />
        <div className="ks-wh-accent" />
        <div className="ks-wh-copy">
          <h2>
            {titleA}
            <br />
            <em>{titleB}</em>
          </h2>
          <p>{subtitle}</p>
          <span className="ks-wh-cta">Conhecer a KONDO</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="ks-scene-layer">
      <div className="ks-s1-wrap">
        {/* Camada traseira */}
        <div
          className="ks-s1-frame"
          style={{
            transform: `translate3d(${backX}%, ${backY}%, -120px) rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${scale * 0.94})`,
            opacity: 0.96,
          }}
        >
          <div className="ks-s1-frame-inner">
            {renderWebHero(
              'GESTÃO INTELIGENTE',
              'PARA CONDOMÍNIOS',
              '/assets/perfis-administradora.jpg',
              'Multi-condomínio, finanças em Kwanzas e portaria num único painel.'
            )}
            <div className="ks-s1-glare" />
          </div>
        </div>

        {/* Camada frontal */}
        <div
          className="ks-s1-frame"
          style={{
            transform: `translate3d(${frontX}%, ${frontY}%, 40px) rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${scale})`,
          }}
        >
          <div className="ks-s1-frame-inner">
            {renderWebHero(
              'PRECISANDO DE',
              'CONTROLO TOTAL?',
              '/assets/hero-petal-1.jpg',
              'KONDO Admin, Síndico, Morador, Pay, Access e Services ligados em tempo real.'
            )}
            <div className="ks-s1-glare" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   CENA 2 — Triptych Web: 3 Páginas Verticais em Leque (00:03.2 – 00:06.4)
   ========================================================================== */
function SceneTriptych({ p }) {
  const centerRise = easeOutCubic(p / 0.42);
  const spread = easeInOutCubic((p - 0.3) / 0.5);
  const drift = p * 12;

  const centerY = (1 - centerRise) * 105;
  const sideOffset = spread * 96;
  const sideOpacity = clamp01((p - 0.25) / 0.22);

  return (
    <div className="ks-scene-layer">
      <div className="ks-s2-wrap">
        {/* Página Esquerda */}
        <div
          className="ks-s2-panel"
          style={{
            opacity: sideOpacity,
            transform: `translate3d(-${sideOffset}%, ${10 - spread * 6 - drift * 0.4}px, -110px) rotateY(15deg) scale(${0.86 + spread * 0.04})`,
          }}
        >
          <div className="ks-s2-page">
            <div className="ks-s2-hero">
              <img src="/assets/perfis-morador.jpg" alt="" />
              <div className="ks-s2-nav">
                <BrandWordmark color="#FFFFFF" height={16} />
                <span className="ks-s2-mini-btn">Área do Morador</span>
              </div>
              <div>
                <h3>Simples para cada morador</h3>
                <p>Quotas Kz, Passes QR e reservas na palma da mão.</p>
              </div>
            </div>
            <div className="ks-s2-body">
              <div className="ks-s2-section-title">
                <strong>ECOSSISTEMA KONDO</strong>
                <span>Uma única identidade para toda a comunidade</span>
              </div>
              <div className="ks-s2-cards">
                <div className="ks-s2-card">
                  <img src="/assets/hero-petal-2.jpg" alt="" />
                  <span>KONDO Morador</span>
                </div>
                <div className="ks-s2-card">
                  <img src="/assets/eco-access.jpg" alt="" />
                  <span>KONDO Access</span>
                </div>
                <div className="ks-s2-card">
                  <img src="/assets/perfis-sindico.jpg" alt="" />
                  <span>KONDO Síndico</span>
                </div>
              </div>
              <div className="ks-s2-kpi-strip">
                <div className="ks-s2-kpi">
                  <small>Quotas pagas</small>
                  <b>94%</b>
                </div>
                <div className="ks-s2-kpi">
                  <small>Tempo médio</small>
                  <b>12s QR</b>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Página Direita */}
        <div
          className="ks-s2-panel"
          style={{
            opacity: sideOpacity,
            transform: `translate3d(${sideOffset}%, ${12 - spread * 8 + drift * 0.4}px, -110px) rotateY(-15deg) scale(${0.86 + spread * 0.04})`,
          }}
        >
          <div className="ks-s2-page">
            <div className="ks-s2-hero" style={{ background: 'linear-gradient(135deg, #167c80, #142b4a)' }}>
              <img src="/assets/administradora-gestao.jpg" alt="" />
              <div className="ks-s2-nav">
                <BrandWordmark color="#FFFFFF" height={16} />
                <span className="ks-s2-mini-btn">Multicaixa Express</span>
              </div>
              <div>
                <h3>Gestão financeira transparente</h3>
                <p>Conciliação automática em Kwanzas (Kz).</p>
              </div>
            </div>
            <div className="ks-s2-body">
              <div className="ks-s2-section-title">
                <strong>COMO FUNCIONA A IMPLANTAÇÃO</strong>
                <span>Pronto para operar em 3 passos simples</span>
              </div>
              <div className="ks-s2-steps">
                <div className="ks-s2-step active">1</div>
                <div className="ks-s2-step">2</div>
                <div className="ks-s2-step">3</div>
              </div>
              <div className="ks-s2-kpi-strip">
                <div className="ks-s2-kpi">
                  <small>Receita Mensal</small>
                  <b>805 000 Kz</b>
                </div>
                <div className="ks-s2-kpi">
                  <small>Condomínios</small>
                  <b>Multi-Tenant</b>
                </div>
              </div>
              <div className="ks-s2-kpi-strip">
                <div className="ks-s2-kpi">
                  <small>Base de Dados</small>
                  <b>Cloudflare D1</b>
                </div>
                <div className="ks-s2-kpi">
                  <small>Segurança</small>
                  <b>Auditoria 100%</b>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Página Central (em destaque) */}
        <div
          className="ks-s2-panel"
          style={{
            zIndex: 4,
            transform: `translate3d(0, ${centerY}%, 60px) scale(${0.98 + spread * 0.03})`,
          }}
        >
          <div className="ks-s2-page">
            <div className="ks-s2-hero">
              <img src="/assets/hero-petal-4.jpg" alt="" />
              <div className="ks-s2-nav">
                <BrandWordmark color="#FFFFFF" height={17} />
                <span className="ks-s2-mini-btn">Entrar</span>
              </div>
              <div>
                <h3>É flexível, é prático, é KONDO Digital</h3>
                <p>A plataforma SaaS de condomínios feita para Angola.</p>
              </div>
            </div>
            <div className="ks-s2-body">
              <div className="ks-s2-section-title">
                <strong>CONHEÇA A FAMÍLIA DE PRODUTOS</strong>
                <span>6 módulos integrados para administradoras e moradores</span>
              </div>
              <div className="ks-s2-tabs">
                <span className="ks-s2-tab active">GESTÃO</span>
                <span className="ks-s2-tab">MORADOR</span>
              </div>
              <div className="ks-s2-cards">
                <div className="ks-s2-card">
                  <img src="/assets/hero-petal-1.jpg" alt="" />
                  <span>Admin</span>
                </div>
                <div className="ks-s2-card">
                  <img src="/assets/hero-petal-3.jpg" alt="" />
                  <span>Síndico</span>
                </div>
                <div className="ks-s2-card">
                  <img src="/assets/hero-petal-5.jpg" alt="" />
                  <span>Services</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   CENA 3 — Carrossel 3D de 5 Smartphones em Onda Flip (00:06.4 – 00:09.6)
   ========================================================================== */
function ScenePhones({ p }) {
  const panX = 16 - p * 30;

  const phones = [
    {
      id: 'p1',
      content: (
        <>
          <div className="ks-mp-topbar">
            <span>KONDO</span>
            <span>☰</span>
          </div>
          <div className="ks-mp-stack">
            <div className="ks-mp-strip">
              <img src="/assets/hero-petal-1.jpg" alt="" />
              <span>KONDO Admin</span>
            </div>
            <div className="ks-mp-strip">
              <img src="/assets/perfis-sindico.jpg" alt="" />
              <span>KONDO Síndico</span>
            </div>
            <div className="ks-mp-strip">
              <img src="/assets/eco-access.jpg" alt="" />
              <span>KONDO Access</span>
            </div>
            <div className="ks-mp-strip">
              <img src="/assets/perfis-morador.jpg" alt="" />
              <span>KONDO Morador</span>
            </div>
          </div>
        </>
      ),
    },
    {
      id: 'p2',
      content: (
        <>
          <div className="ks-mp-topbar">
            <span>KONDO</span>
            <span>PT-AO</span>
          </div>
          <div className="ks-mp-grad">
            <span style={{ fontSize: '8px', fontWeight: 800, color: '#A9EFE3', letterSpacing: '0.08em' }}>
              ANGOLA • PROPTECH
            </span>
            <h4>A nossa vontade de inovar é do tamanho de Angola</h4>
            <p>Digitalize portaria, cobranças em Kwanzas e comunicação do seu condomínio.</p>
            <span className="ks-mp-pill">Conhecer agora</span>
          </div>
        </>
      ),
    },
    {
      id: 'p3',
      content: (
        <>
          <div className="ks-mp-topbar">
            <span>KONDO</span>
            <span>App</span>
          </div>
          <div className="ks-mp-light">
            <div style={{ textAlign: 'center', marginTop: '4px' }}>
              <b style={{ fontSize: '11px', color: '#142B4A' }}>Jornada Inteligente</b>
            </div>
            <div className="ks-mp-step">
              <b>1. Registo da Fracção</b>
              <span>BI, NIF e contacto +244 validados.</span>
            </div>
            <div className="ks-mp-step">
              <b>2. Quotas Multicaixa</b>
              <span>Referência em Kz gerada em segundos.</span>
            </div>
            <div className="ks-mp-step">
              <b>3. Acesso Biométrico</b>
              <span>Passe QR instantâneo na portaria.</span>
            </div>
          </div>
        </>
      ),
    },
    {
      id: 'p4',
      content: (
        <>
          <div className="ks-mp-topbar">
            <span>KONDO Access</span>
            <span>● Live</span>
          </div>
          <div className="ks-mp-dark">
            <span style={{ fontSize: '8.5px', fontWeight: 800, color: '#42B8A5', letterSpacing: '0.1em' }}>
              PASSE QR AUTORIZADO
            </span>
            <div className="ks-mp-qr-frame">
              <svg viewBox="0 0 32 32" width="68" height="68" fill="#142B4A" aria-hidden="true">
                <rect x="2" y="2" width="10" height="10" rx="2" />
                <rect x="4" y="4" width="6" height="6" fill="#fff" />
                <rect x="5.5" y="5.5" width="3" height="3" fill="#142B4A" />
                <rect x="20" y="2" width="10" height="10" rx="2" />
                <rect x="22" y="4" width="6" height="6" fill="#fff" />
                <rect x="23.5" y="5.5" width="3" height="3" fill="#142B4A" />
                <rect x="2" y="20" width="10" height="10" rx="2" />
                <rect x="4" y="22" width="6" height="6" fill="#fff" />
                <rect x="5.5" y="23.5" width="3" height="3" fill="#142B4A" />
                <rect x="14" y="14" width="6" height="6" fill="#167C80" />
                <rect x="22" y="14" width="4" height="4" fill="#142B4A" />
                <rect x="14" y="22" width="4" height="4" fill="#42B8A5" />
                <rect x="21" y="21" width="9" height="9" rx="1.5" fill="#167C80" />
              </svg>
            </div>
            <b style={{ fontSize: '11px' }}>Visita • Portaria Principal</b>
            <span style={{ fontSize: '8.5px', color: '#B5D7E0' }}>Residencial Atlântico Sul</span>
          </div>
        </>
      ),
    },
    {
      id: 'p5',
      content: (
        <>
          <div className="ks-mp-topbar">
            <span>KONDO Pay</span>
            <span>Kz</span>
          </div>
          <div className="ks-mp-form">
            <b style={{ fontSize: '11px', color: '#142B4A' }}>Vamos começar!</b>
            <span style={{ fontSize: '8px', color: '#5c748c' }}>
              Preencha os dados para ativar a sua conta de condomínio.
            </span>
            <div className="ks-mp-input">Nome completo</div>
            <div className="ks-mp-input">nome@condominio.co.ao</div>
            <div className="ks-mp-input">+244 923 000 000</div>
            <div className="ks-mp-input">Luanda • Talatona</div>
            <div className="ks-mp-submit">Continuar</div>
          </div>
        </>
      ),
    },
  ];

  return (
    <div className="ks-scene-layer">
      <div
        className="ks-s3-wrap"
        style={{
          transform: `translate3d(${panX}px, 0, 0)`,
        }}
      >
        {phones.map((ph, idx) => {
          const delay = idx * 0.1;
          const localP = easeOutCubic((p - delay) / 0.42);
          const rotY = (1 - localP) * 86;
          const liftY = (1 - localP) * 28;
          const z = localP * 30 - idx * 8;
          return (
            <div
              key={ph.id}
              className="ks-s3-phone"
              style={{
                opacity: clamp01((p - delay * 0.6) / 0.16),
                transform: `translate3d(0, ${liftY}px, ${z}px) rotateY(${rotY}deg)`,
              }}
            >
              <div className="ks-s3-island" />
              <div className="ks-s3-screen">
                {ph.content}
                <div className="ks-s3-fab" aria-hidden="true">
                  <MessageCircle size={13} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ==========================================================================
   CENA 4 — Close-up Cinemático do Portátil em Ângulo Diagonal (00:09.6 – 00:13.0)
   ========================================================================== */
function SceneLaptopCloseup({ p }) {
  const e = easeInOutCubic(p);
  const scale = 1.06 + e * 0.16;
  const rotZ = -7 + e * 3.5;
  const rotY = -12 + e * 8;
  const rotX = 14 - e * 4;
  const tx = 4 - e * 7;
  const ty = 2 - e * 6;

  return (
    <div className="ks-scene-layer">
      <div
        className="ks-s4-wrap"
        style={{
          transform: `translate3d(${tx}%, ${ty}%, 0) scale(${scale}) rotateZ(${rotZ}deg) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
        }}
      >
        <div className="ks-s4-lid">
          <div className="ks-s4-cam" />
          <div className="ks-s4-screen">
            <div className="ks-admin-mock">
              <aside className="ks-am-side">
                <BrandWordmark color="#FFFFFF" height={20} />
                <div className="ks-am-item active" style={{ marginTop: '14px' }}>
                  Visão Geral
                </div>
                <div className="ks-am-item">Condomínios (3)</div>
                <div className="ks-am-item">Equipa &amp; Acessos</div>
                <div className="ks-am-item">Moradores</div>
                <div className="ks-am-item">KONDO Pay (Kz)</div>
                <div className="ks-am-item">KONDO Access</div>
                <div className="ks-am-item">Auditoria</div>
              </aside>
              <main className="ks-am-main">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '10px', fontWeight: 700, color: '#167c80' }}>
                      KONDO Admin • Residencial Atlântico Sul
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#142b4a' }}>
                      Visão Geral Executiva
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '5px 11px',
                      borderRadius: '999px',
                      background: '#e5f5f2',
                      color: '#0e8a5f',
                    }}
                  >
                    ● Cloudflare D1 Live
                  </span>
                </div>

                <div className="ks-am-kpis">
                  <div className="ks-am-kpi">
                    <small>Receita KONDO Pay</small>
                    <strong>805 000 Kz</strong>
                    <em>76% cobrado</em>
                  </div>
                  <div className="ks-am-kpi">
                    <small>Ocupação &amp; Fracções</small>
                    <strong>94%</strong>
                    <em>113 / 120 unidades</em>
                  </div>
                  <div className="ks-am-kpi">
                    <small>Portaria Agora</small>
                    <strong>12 no local</strong>
                    <em>Biometria ativa</em>
                  </div>
                  <div className="ks-am-kpi">
                    <small>Auditoria</small>
                    <strong>100%</strong>
                    <em>Rastreável</em>
                  </div>
                </div>

                <div className="ks-am-grid">
                  <div className="ks-am-card">
                    <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#142b4a' }}>
                      Cobranças Multicaixa Express (Kz)
                    </div>
                    <div className="ks-am-bars">
                      <i style={{ height: '42%' }} />
                      <i style={{ height: '58%' }} />
                      <i style={{ height: '50%' }} />
                      <i style={{ height: '74%' }} />
                      <i style={{ height: '66%' }} />
                      <i style={{ height: '94%' }} />
                    </div>
                  </div>
                  <div className="ks-am-card" style={{ gap: '10px' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#142b4a' }}>
                      Últimos Movimentos
                    </div>
                    {[
                      ['Bloco A • Apt 204', 'Pago', '#0e8a5f'],
                      ['Torre Sul • Apt 305', 'QR Ativo', '#167c80'],
                      ['Gerador 250 kVA', 'Em curso', '#b45309'],
                      ['Bloco B • Apt 108', 'Validada', '#0e8a5f'],
                    ].map(([label, st, col]) => (
                      <div
                        key={label}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '10.5px',
                          paddingBottom: '7px',
                          borderBottom: '1px solid #edf2f6',
                        }}
                      >
                        <span style={{ fontWeight: 700, color: '#27405d' }}>{label}</span>
                        <span style={{ fontWeight: 800, color: col }}>{st}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </main>
            </div>
          </div>
        </div>

        <div className="ks-s4-base" aria-hidden="true">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="ks-s4-keyrow">
              {Array.from({ length: 14 }).map((_, k) => (
                <div key={k} className="ks-s4-key" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   CENA 5 — Parede Diagonal de Ecrãs em Parallax (00:13.0 – 00:17.0)
   ========================================================================== */
function SceneMosaic({ p }) {
  const shift = easeInOutCubic(p) * 140;

  const tilesRow1 = [
    <div key="t1" className="ks-s5-tile ks-s5-tile-teal">
      <div className="ks-tile-inner">
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow">Ecossistema Completo</span>
          <h3 className="ks-tile-title">Não faltam motivos para escolher KONDO</h3>
        </div>
        <div className="ks-tile-grid">
          <div className="ks-tile-box">Admin</div>
          <div className="ks-tile-box">Síndico</div>
          <div className="ks-tile-box">Morador</div>
          <div className="ks-tile-box">Pay Kz</div>
        </div>
      </div>
    </div>,
    <div key="t2" className="ks-s5-tile ks-s5-tile-dark">
      <div className="ks-tile-inner">
        <img src="/assets/perfis-administradora.jpg" alt="" className="ks-tile-photo" />
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow">Multi-Condomínio</span>
          <h3 className="ks-tile-title">Gestão centralizada para administradoras</h3>
          <p className="ks-tile-sub">Isolamento total por Tenant e condomínio com RBAC rigoroso.</p>
        </div>
      </div>
    </div>,
    <div key="t3" className="ks-s5-tile">
      <div className="ks-tile-inner" style={{ background: '#f4f7fa', color: '#142b4a' }}>
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow" style={{ color: '#167c80' }}>KONDO Pay</span>
          <h3 className="ks-tile-title">Cobranças em Kwanzas &amp; Multicaixa Express</h3>
          <p className="ks-tile-sub">Baixa automática, recibos digitais e transparência para moradores.</p>
        </div>
      </div>
    </div>,
    <div key="t4" className="ks-s5-tile ks-s5-tile-dark">
      <div className="ks-tile-inner">
        <img src="/assets/eco-access.jpg" alt="" className="ks-tile-photo" />
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow">KONDO Access</span>
          <h3 className="ks-tile-title">Portaria com Passe QR &amp; Biometria Facial</h3>
        </div>
      </div>
    </div>,
  ];

  const tilesRow2 = [
    <div key="r1" className="ks-s5-tile">
      <div className="ks-tile-inner" style={{ background: '#ffffff', color: '#142b4a' }}>
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow" style={{ color: '#167c80' }}>Diferenciais</span>
          <h3 className="ks-tile-title">Segurança de nível bancário</h3>
          <p className="ks-tile-sub">Proteção contra força bruta, sessões revogáveis e auditoria total.</p>
        </div>
        <div className="ks-tile-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className="ks-tile-box" style={{ background: '#edf6f6' }}>Cloudflare D1</div>
          <div className="ks-tile-box" style={{ background: '#edf6f6' }}>Anti-IDOR</div>
          <div className="ks-tile-box" style={{ background: '#edf6f6' }}>HMAC-SHA256</div>
        </div>
      </div>
    </div>,
    <div key="r2" className="ks-s5-tile ks-s5-tile-dark">
      <div className="ks-tile-inner">
        <img src="/assets/hero-petal-3.jpg" alt="" className="ks-tile-photo" style={{ opacity: 0.56 }} />
        <div className="ks-tile-content" style={{ marginTop: 'auto' }}>
          <span className="ks-tile-eyebrow">Feito para Angola</span>
          <h3 className="ks-tile-title">Desenvolvido para comunidades modernas</h3>
        </div>
      </div>
    </div>,
    <div key="r3" className="ks-s5-tile ks-s5-tile-teal">
      <div className="ks-tile-inner">
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow">Indicadores em Tempo Real</span>
          <h3 className="ks-tile-title">Controlo executivo sem esforço</h3>
        </div>
        <div className="ks-tile-kpis">
          <div className="ks-tile-kpi">
            <small>Receita</small>
            <b>805k Kz</b>
          </div>
          <div className="ks-tile-kpi">
            <small>Ocupação</small>
            <b>94%</b>
          </div>
          <div className="ks-tile-kpi">
            <small>Uptime</small>
            <b>99.9%</b>
          </div>
        </div>
      </div>
    </div>,
    <div key="r4" className="ks-s5-tile">
      <div className="ks-tile-inner" style={{ background: '#f4f7fa', color: '#142b4a' }}>
        <img src="/assets/perfis-morador.jpg" alt="" className="ks-tile-photo" style={{ opacity: 0.2 }} />
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow" style={{ color: '#167c80' }}>KONDO Morador</span>
          <h3 className="ks-tile-title">Reservas, avisos e pagamentos no telemóvel</h3>
        </div>
      </div>
    </div>,
  ];

  const tilesRow3 = [
    <div key="b1" className="ks-s5-tile ks-s5-tile-dark">
      <div className="ks-tile-inner">
        <img src="/assets/administradora-gestao.jpg" alt="" className="ks-tile-photo" />
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow">KONDO Síndico</span>
          <h3 className="ks-tile-title">Manutenção, reservas e comunicados</h3>
        </div>
      </div>
    </div>,
    <div key="b2" className="ks-s5-tile ks-s5-tile-teal">
      <div className="ks-tile-inner">
        <BrandWordmark color="#FFFFFF" height={34} showTagline />
        <p className="ks-tile-sub" style={{ marginTop: 'auto', opacity: 0.9 }}>
          kondo.casimirogundja.workers.dev
        </p>
      </div>
    </div>,
    <div key="b3" className="ks-s5-tile">
      <div className="ks-tile-inner" style={{ background: '#f4f7fa', color: '#142b4a' }}>
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow" style={{ color: '#167c80' }}>KONDO Services</span>
          <h3 className="ks-tile-title">Rede homologada de fornecedores em Luanda</h3>
        </div>
      </div>
    </div>,
    <div key="b4" className="ks-s5-tile ks-s5-tile-dark">
      <div className="ks-tile-inner">
        <img src="/assets/hero-petal-5.jpg" alt="" className="ks-tile-photo" />
        <div className="ks-tile-content">
          <span className="ks-tile-eyebrow">Experiência Mobile</span>
          <h3 className="ks-tile-title">Rápido em Android e iOS</h3>
        </div>
      </div>
    </div>,
  ];

  return (
    <div className="ks-scene-layer">
      <div className="ks-s5-wall">
        <div className="ks-s5-row" style={{ transform: `translate3d(${-80 - shift}px, 0, 0)` }}>
          {tilesRow1}
        </div>
        <div className="ks-s5-row" style={{ transform: `translate3d(${-160 + shift}px, 0, 0)` }}>
          {tilesRow2}
        </div>
        <div className="ks-s5-row" style={{ transform: `translate3d(${-60 - shift * 0.85}px, 0, 0)` }}>
          {tilesRow3}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   Página Principal (/demo)
   ========================================================================== */
export function KondoShowcasePage({ onNavigateSite }) {
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [cleanUi, setCleanUi] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordMsg, setRecordMsg] = useState('');

  const stageRef = useRef(null);
  const recorderRef = useRef(null);

  // Progressão suave via requestAnimationFrame (60fps)
  useEffect(() => {
    if (!playing) return undefined;
    let rafId = 0;
    let last = performance.now();

    const tick = (now) => {
      const dt = ((now - last) / 1000) * speed;
      last = now;
      setElapsed((cur) => {
        const next = cur + dt;
        return next >= TOTAL_DURATION ? next - TOTAL_DURATION : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, speed]);

  const { scene, sceneIndex, sceneProgress, sceneStarts } = useMemo(() => {
    const starts = [];
    let acc = 0;
    let foundIdx = 0;
    for (let i = 0; i < SCENES.length; i += 1) {
      starts.push(acc);
      const end = acc + SCENES[i].duration;
      if (elapsed >= acc && elapsed < end) foundIdx = i;
      acc = end;
    }
    if (elapsed >= TOTAL_DURATION) foundIdx = SCENES.length - 1;
    const sc = SCENES[foundIdx];
    const localP = clamp01((elapsed - starts[foundIdx]) / sc.duration);
    return { scene: sc, sceneIndex: foundIdx, sceneProgress: localP, sceneStarts: starts };
  }, [elapsed]);

  const jumpToScene = useCallback(
    (idx) => {
      const safe = Math.min(Math.max(0, idx), SCENES.length - 1);
      setElapsed(sceneStarts[safe] + 0.005);
    },
    [sceneStarts]
  );

  // Atalhos de teclado
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((v) => !v);
      } else if (e.key === 'ArrowRight') {
        jumpToScene(sceneIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        jumpToScene(sceneIndex - 1);
      } else if (e.key === 'r' || e.key === 'R') {
        setElapsed(0);
        setPlaying(true);
      } else if (e.key === 'h' || e.key === 'H') {
        setCleanUi((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sceneIndex, jumpToScene]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await stageRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignorar se o navegador bloquear ecrã inteiro
    }
  };

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const handleToggleRecord = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      return;
    }
    setRecordMsg('');
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') {
      setRecordMsg('O seu navegador não suporta gravação direta de ecrã.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 60 },
        audio: false,
      });
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const chunks = [];
      const rec = new MediaRecorder(stream, { mimeType: mime });
      recorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setCleanUi(false);
        if (chunks.length > 0) {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `kondo-showcase-${new Date().toISOString().slice(0, 10)}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          setRecordMsg('Vídeo .webm transferido com sucesso!');
        }
      };
      setCleanUi(true);
      setElapsed(0);
      setPlaying(true);
      setRecording(true);
      rec.start();
    } catch {
      setRecording(false);
    }
  };

  return (
    <div ref={stageRef} className={`ks-stage${cleanUi ? ' clean-ui' : ''}`}>
      {/* Barra superior compacta */}
      <header className="ks-topbar">
        <div className="ks-top-left">
          <button type="button" className="ks-top-btn" onClick={onNavigateSite}>
            <ArrowLeft size={14} />
            <span>Site</span>
          </button>
          <BrandWordmark color="#FFFFFF" height={20} />
          <span className="ks-live-pill">
            <i className="ks-live-dot" />
            Showcase 17s
          </span>
        </div>

        <div className="ks-top-right">
          <button
            type="button"
            className="ks-top-btn"
            onClick={() => setCleanUi((v) => !v)}
            title="Ocultar ou mostrar controlos (tecla H)"
          >
            {cleanUi ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{cleanUi ? 'Mostrar Controlos' : 'Modo Cinema'}</span>
          </button>
          <button
            type="button"
            className={`ks-top-btn${recording ? ' rec' : ''}`}
            onClick={handleToggleRecord}
            title="Gravar esta apresentação como ficheiro .webm"
          >
            {recording ? <Square size={13} /> : <Video size={14} />}
            <span>{recording ? 'Parar & Guardar' : 'Gravar Vídeo'}</span>
          </button>
          <button
            type="button"
            className="ks-top-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Sair do ecrã inteiro' : 'Ecrã inteiro'}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </header>

      {/* Palco Motion Graphics (100% limpo, fiel ao vídeo de referência) */}
      <main className="ks-viewport">
        {recordMsg && (
          <div className="ks-toast">
            <Download size={14} color="#42B8A5" />
            {recordMsg}
          </div>
        )}

        {scene.id === 'layers' && <SceneLayers p={sceneProgress} />}
        {scene.id === 'triptych' && <SceneTriptych p={sceneProgress} />}
        {scene.id === 'phones' && <ScenePhones p={sceneProgress} />}
        {scene.id === 'laptop' && <SceneLaptopCloseup p={sceneProgress} />}
        {scene.id === 'mosaic' && <SceneMosaic p={sceneProgress} />}
      </main>

      {/* Linha do tempo e controlos */}
      <footer className="ks-player-bar">
        <div className="ks-timeline" role="tablist" aria-label="Cenas da apresentação">
          {SCENES.map((sc, idx) => {
            const pct =
              idx < sceneIndex ? 100 : idx === sceneIndex ? Math.round(sceneProgress * 100) : 0;
            return (
              <button
                key={sc.id}
                type="button"
                role="tab"
                aria-selected={idx === sceneIndex}
                className={`ks-seg${idx === sceneIndex ? ' active' : ''}`}
                onClick={() => jumpToScene(idx)}
              >
                <div className="ks-seg-track">
                  <div className="ks-seg-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="ks-seg-label">
                  {idx + 1}. {sc.short}
                </span>
              </button>
            );
          })}
        </div>

        <div className="ks-controls">
          <div className="ks-ctrl-left">
            <button
              type="button"
              className="ks-ctrl-btn play"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pausar apresentação' : 'Reproduzir apresentação'}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button
              type="button"
              className="ks-ctrl-btn"
              onClick={() => jumpToScene(sceneIndex - 1)}
              aria-label="Cena anterior"
            >
              <SkipBack size={14} />
            </button>
            <button
              type="button"
              className="ks-ctrl-btn"
              onClick={() => jumpToScene(sceneIndex + 1)}
              aria-label="Próxima cena"
            >
              <SkipForward size={14} />
            </button>
            <button
              type="button"
              className="ks-ctrl-btn"
              onClick={() => {
                setElapsed(0);
                setPlaying(true);
              }}
              aria-label="Recomeçar"
            >
              <RotateCcw size={13} />
            </button>
            <span className="ks-time">
              {fmtSec(elapsed)} / {fmtSec(TOTAL_DURATION)}
            </span>
          </div>

          <div className="ks-ctrl-right">
            <button
              type="button"
              className="ks-speed-btn"
              onClick={() => setSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1))}
              title="Alterar velocidade de reprodução"
            >
              {speed}x
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
