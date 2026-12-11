import React from 'react';
import {
  AccessIconMark,
  AiBadgeLogo,
  AiChatAvatar,
  AngolanPartnerTile,
  AppIconMark,
  AppStoreBadge,
  AssistIconMark,
  BrandWordmark,
  EcoAppCardMockup,
  EcoPlusCardMockup,
  GooglePlayBadge,
  MarketplaceCardMockup,
  QuoteMarkSvg,
} from './BrandAssets';
import { ContactModal, EcoDetailModal, MobileNavDrawer } from './Modals';
import { ANGOLAN_PARTNERS } from './partnersData';

const ADM_FEATURES = [
  { name: 'Chat', dl: '-0.0s', hidden: true },
  { name: 'Assembleia', dl: '-2.2s', hidden: true },
  { name: 'Portaria', dl: '-4.4s' },
  { name: 'Comunicados', dl: '-6.6s' },
  { name: 'Reservas', dl: '-8.8s', on: true },
  { name: 'Chat', dl: '-11.0s' },
  { name: 'Assembleia', dl: '-13.2s' },
  { name: 'Portaria', dl: '-15.4s', hidden: true },
  { name: 'Comunicados', dl: '-17.6s', hidden: true },
  { name: 'Reservas', dl: '-19.8s', hidden: true },
];

const ChevronRight = () => (
  <svg className="ic" width="16" height="16" viewBox="0 0 24 24" style={{ strokeWidth: '2.5' }} aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const StarIcon = () => (
  <svg className="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />
  </svg>
);

const PlusIcon = () => (
  <svg className="ic" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

const ArrowUpRight = () => (
  <svg className="ic" width="18" height="18" viewBox="0 0 24 24" style={{ strokeWidth: '1.75' }} aria-hidden="true">
    <path d="M7 7h10v10" />
    <path d="M7 17 17 7" />
  </svg>
);

const AdminIcon = ({ size = 14 }) => (
  <svg className="ic" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M10 12h4" /><path d="M10 8h4" /><path d="M14 21v-3a2 2 0 0 0-4 0v3" />
    <path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />
    <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
  </svg>
);

const CondoIcon = ({ size = 14 }) => (
  <svg className="ic" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <rect width="16" height="20" x="4" y="2" rx="2" ry="2" /><path d="M9 22v-4h6v4" />
    <path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" /><path d="M12 10h.01" />
    <path d="M12 14h.01" /><path d="M16 10h.01" /><path d="M16 14h.01" /><path d="M8 10h.01" /><path d="M8 14h.01" />
  </svg>
);

const ResidentIcon = ({ size = 14 }) => (
  <svg className="ic" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" />
  </svg>
);

function FeatureIcon({ name }) {
  if (name === 'Chat') {
    return (
      <>
        <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
        <path d="M8.5 9h7" /><path d="M8 12h8" /><path d="M8.5 15h7" />
      </>
    );
  }
  if (name === 'Assembleia') {
    return (
      <>
        <path d="m9 12 2 2 4-4" /><path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z" /><path d="M22 19H2" />
      </>
    );
  }
  if (name === 'Portaria') {
    return (
      <>
        <path d="M11 20H2" /><path d="M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z" />
        <path d="M11 4H8a2 2 0 0 0-2 2v14" /><path d="M14 12h.01" /><path d="M22 20h-3" />
      </>
    );
  }
  if (name === 'Comunicados') {
    return (
      <>
        <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
        <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" /><path d="M8 6v8" />
      </>
    );
  }
  return (
    <>
      <path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" /><path d="m9 16 2 2 4-4" />
    </>
  );
}

export function ResponsiveView({ v }) {
  return (
    <>
      <div className="x-pg">
        {/* MOBILE HEADER */}
        <div className="x-hdr">
          <header className="m-bar">
            <a href="#topo" className="m-logo" aria-label="KONDO — Gestão Inteligente de Comunidades">
              <BrandWordmark color="#142B4A" height={26} />
            </a>
            <nav className="m-links" aria-label="Secções">
              <a href="#administradora">Gestão ligada</a>
              <a href="#perfis">Perfis</a>
              <a href="#desafios">Um só KONDO</a>
              <a href="#ecossistema">Soluções</a>
              <a href="#marketplace">Marketplace</a>
              <a href="#numeros">Resultados</a>
            </nav>
            <div className="m-bar-actions">
              <a
                href="/login"
                className="x-login-btn x-login-btn-sm"
                onClick={v.openAdmin}
                aria-label="Entrar na plataforma KONDO"
              >
                <svg className="ic" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="8" r="4.5" />
                  <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
                </svg>
                <span>Entrar</span>
              </a>
              <button type="button" className="m-menu" onClick={v.navOpen} aria-label="Abrir menu">
                <svg className="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <line x1="4" x2="20" y1="9" y2="9" />
                  <line x1="4" x2="20" y1="15" y2="15" />
                </svg>
              </button>
            </div>
          </header>
        </div>

        {/* M01: HERO */}
        <section className="m01 x-pin" id="topo" data-pin="" data-sm="">
          <div className="x-stk">
            <div className="h1-box">
              <div className="h1-fl">
                <div className="h1-fs">
                  <div className="h-rot h-rot2">
                    <svg className="h-cat" width="900" height="873" viewBox="0 0 900 873" aria-hidden="true">
                      <defs>
                        <clipPath id="gcat0">
                          <path d="M360.83 86.23C430.19 181.72 430.35 227.50 358.67 279.60C288.20 330.82 244.81 316.36 175.45 220.95C107.05 126.82 106.73 81.12 177.21 29.89C248.88 -22.12 292.43 -7.82 360.83 86.31V86.23Z" />
                        </clipPath>
                        <clipPath id="gcat1">
                          <path d="M538.23 87.51C607.59 -7.98 651.14 -22.28 722.81 29.82C793.29 81.04 792.97 126.75 723.61 222.23C655.21 316.36 611.82 330.83 541.35 279.61C469.67 227.59 469.83 181.72 538.23 87.59V87.51Z" />
                        </clipPath>
                        <clipPath id="gcat2">
                          <path d="M120.24 390.51C232.50 354.08 276.13 368.06 303.46 452.28C330.39 535.15 303.30 571.90 191.03 608.42C78.76 644.94 36.81 630.55 9.88 547.69C-17.44 463.47 9.56 426.47 120.24 390.51Z" />
                        </clipPath>
                        <clipPath id="gcat3">
                          <path d="M778.19 390.12C890.46 426.55 917.47 463.55 890.14 547.77C863.21 630.63 819.66 644.46 707.39 608.02C596.72 572.06 569.63 535.31 596.56 452.44C623.89 368.22 667.60 354.16 778.27 390.12H778.19Z" />
                        </clipPath>
                        <clipPath id="gcat4">
                          <path d="M564.68 711.90C564.68 829.92 537.83 867.08 449.30 867.08C362.20 867.08 335.59 829.92 335.59 711.90C335.59 593.88 362.20 558.40 449.30 558.40C537.83 558.40 564.68 595.55 564.68 711.90Z" />
                        </clipPath>
                      </defs>
                      <g>
                        <animateTransform attributeName="transform" type="rotate" from="0 450 403" to="360 450 403" dur="90s" repeatCount="indefinite" />
                        <g className="gc0">
                          <path d="M360.83 86.23C430.19 181.72 430.35 227.50 358.67 279.60C288.20 330.82 244.81 316.36 175.45 220.95C107.05 126.82 106.73 81.12 177.21 29.89C248.88 -22.12 292.43 -7.82 360.83 86.31V86.23Z" fill="#D6F1EC" />
                          <g>
                            <animateTransform attributeName="transform" type="rotate" from="0 268.5 154.3" to="-360 268.5 154.3" dur="90s" repeatCount="indefinite" />
                            <image href="/assets/hero-petal-1.jpg" x="-38.2" y="-29.3" width="652.6" height="427.0" preserveAspectRatio="xMidYMid slice" />
                          </g>
                        </g>
                        <g className="gc1">
                          <path d="M538.23 87.51C607.59 -7.98 651.14 -22.28 722.81 29.82C793.29 81.04 792.97 126.75 723.61 222.23C655.21 316.36 611.82 330.83 541.35 279.61C469.67 227.59 469.83 181.72 538.23 87.59V87.51Z" fill="#D7E6F3" />
                          <g>
                            <animateTransform attributeName="transform" type="rotate" from="0 631.5 154.3" to="-360 631.5 154.3" dur="90s" repeatCount="indefinite" />
                            <image href="/assets/hero-petal-2.jpg" x="281.4" y="-29.4" width="744.8" height="496.3" preserveAspectRatio="xMidYMid slice" />
                          </g>
                        </g>
                        <g className="gc2">
                          <path d="M120.24 390.51C232.50 354.08 276.13 368.06 303.46 452.28C330.39 535.15 303.30 571.90 191.03 608.42C78.76 644.94 36.81 630.55 9.88 547.69C-17.44 463.47 9.56 426.47 120.24 390.51Z" fill="#D7E6F3" />
                          <g>
                            <animateTransform attributeName="transform" type="rotate" from="0 156.5 499.5" to="-360 156.5 499.5" dur="90s" repeatCount="indefinite" />
                            <image href="/assets/hero-petal-3.jpg" x="-222.9" y="315.8" width="758.8" height="399.5" preserveAspectRatio="xMidYMid slice" />
                          </g>
                        </g>
                        <g className="gc3">
                          <path d="M778.19 390.12C890.46 426.55 917.47 463.55 890.14 547.77C863.21 630.63 819.66 644.46 707.39 608.02C596.72 572.06 569.63 535.31 596.56 452.44C623.89 368.22 667.60 354.16 778.27 390.12H778.19Z" fill="#D6F1EC" />
                          <g>
                            <animateTransform attributeName="transform" type="rotate" from="0 743.5 499.3" to="-360 743.5 499.3" dur="90s" repeatCount="indefinite" />
                            <image href="/assets/hero-petal-4.jpg" x="559.9" y="301.6" width="367.3" height="395.4" preserveAspectRatio="xMidYMid slice" />
                          </g>
                        </g>
                        <g className="gc4">
                          <path d="M564.68 711.90C564.68 829.92 537.83 867.08 449.30 867.08C362.20 867.08 335.59 829.92 335.59 711.90C335.59 593.88 362.20 558.40 449.30 558.40C537.83 558.40 564.68 595.55 564.68 711.90Z" fill="#D6F1EC" />
                          <g>
                            <animateTransform attributeName="transform" type="rotate" from="0 450.1 712.7" to="-360 450.1 712.7" dur="90s" repeatCount="indefinite" />
                            <image href="/assets/hero-petal-5.jpg" x="252.5" y="529.1" width="395.3" height="367.3" preserveAspectRatio="xMidYMid slice" />
                          </g>
                        </g>
                      </g>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <div className="h1-tx">
              <h1 className="t1">
                O ecossistema <br className="mbr" />
                completo <br className="tbr" />
                para o <span className="h1-pill">condomínio inteiro</span>
              </h1>
              <p className="h1-p">
                KONDO é a plataforma multiempresa e multi-condomínio que liga administradora, síndico, portaria e moradores em Angola com KONDO Pay e KONDO Access.
              </p>
              <a href="#" className="h1-cta" onClick={v.openModal}>
                Quero o KONDO agora
                <i><ChevronRight /></i>
              </a>
            </div>

            <svg className="h1-sq" width="560" height="416" viewBox="0 0 124 92" preserveAspectRatio="none" aria-hidden="true">
              <path
                d="M64.38 91.69C109.17 91.34 123.58 80.38 123.58 45.52C123.58 10.66 109.17 0.35 64.38 0H59.2C14.28 0.45 0 11.37 0 45.52C0 79.67 14.28 91.24 59.2 91.69H64.38Z"
                fill="#FFFFFF"
              />
            </svg>
          </div>
        </section>

        {/* M05: ADMINISTRADORA */}
        <section className="m05 sec" id="administradora">
          <div className="mw">
            <div className="hd" data-rv="">
              <div className="hd-l">
                <span className="ov">Administradora no controlo</span>
                <h2 className="t2 pu">Cada condomínio, uma gestão diferente</h2>
              </div>
            </div>

            <div className="adm-its">
              <div className="adm-it" data-rv="" data-d="1">
                <span className="nb">01</span>
                <b>Ative ou desative funcionalidades</b>
                <p>Comunicados, assembleias, reservas, chat e mais opções.</p>
              </div>
              <div className="adm-it" data-rv="" data-d="2">
                <span className="nb">02</span>
                <b>Crie uma experiência para cada perfil</b>
                <p>Avalia as necessidades de cada condomínio caso a caso.</p>
              </div>
              <div className="adm-it" data-rv="" data-d="3">
                <span className="nb">03</span>
                <b>Visualização em tempo real</b>
                <p>Acompanhe a adoção e o envolvimento por condomínio e por fracção.</p>
              </div>
            </div>

            <div className="adm-cd" data-rv="" data-d="2">
              <img
                className="adm-ph"
                src="/assets/administradora-gestao.jpg"
                width="1344"
                height="520"
                alt="Gestora e diretor angolanos a acompanhar o condomínio pelo portátil"
                draggable={false}
              />
              <span className="adm-sh" aria-hidden="true" />
              <div className="adm-l">
                {ADM_FEATURES.map((f, idx) => (
                  <div
                    key={idx}
                    className={`op${f.on ? ' on' : ''}`}
                    style={{ '--dl': f.dl }}
                    aria-hidden={f.hidden ? 'true' : undefined}
                  >
                    <span className="rm" aria-hidden="true" />
                    <span className="t">
                      <svg className="ic" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                        <FeatureIcon name={f.name} />
                      </svg>
                    </span>
                    <span className="n">{f.name}</span>
                    <span className="c">
                      <svg className="ic" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <p className="t3 adm-end" data-rv="" data-t=".92" aria-label="Personalize facilmente o acesso e a visualização dos utilizadores.">
              <span className="w" aria-hidden="true"><span style={{ '--i': '0' }}>Personalize</span></span>{' '}
              <span className="w" aria-hidden="true"><span style={{ '--i': '1' }}>facilmente</span></span>{' '}
              <em>
                <span className="w" aria-hidden="true"><span style={{ '--i': '2' }}>o</span></span>{' '}
                <span className="w" aria-hidden="true"><span style={{ '--i': '3' }}>acesso</span></span>{' '}
                <span className="w" aria-hidden="true"><span style={{ '--i': '4' }}>e</span></span>{' '}
                <span className="w" aria-hidden="true"><span style={{ '--i': '5' }}>a</span></span>{' '}
                <span className="w" aria-hidden="true"><span style={{ '--i': '6' }}>visualização</span></span>
              </em>{' '}
              <span className="w" aria-hidden="true"><span style={{ '--i': '7' }}>dos</span></span>{' '}
              <span className="w" aria-hidden="true"><span style={{ '--i': '8' }}>utilizadores.</span></span>
            </p>
          </div>
        </section>

        {/* M02H + M02: PERFIS */}
        <section className="m02h">
          <div className="mw hd-c">
            <span className="ov">Perfis</span>
            <h2 className="t2 pu">Todos os perfis num só KONDO</h2>
            <p className="bd">Jornada ligada entre administradora, síndico, equipa do condomínio e moradores</p>
          </div>
        </section>

        <section className="m02 v1 x-pin" id="perfis" data-pin="" data-sm="" data-in-at=".92" data-tabs=".3,.63">
          <div className="x-stk">
            <div className="pf-st">
              <div className="pf-hd2 hd-c">
                <span className="ov">Perfis</span>
                <h2 className="t2 pu">Todos os perfis num só KONDO</h2>
                <p className="bd">Jornada ligada entre administradora, síndico, equipa do condomínio e moradores</p>
              </div>
              <div className="pf-tabs" role="tablist" aria-label="Perfis">
                <button type="button" className="pf-tab k0" role="tab" aria-selected="true" onClick={v.pick0}>
                  <i><AdminIcon size={14} /></i>
                  Administradora
                </button>
                <button type="button" className="pf-tab k1" role="tab" aria-selected="false" onClick={v.pick1}>
                  <i><CondoIcon size={14} /></i>
                  Condomínio
                </button>
                <button type="button" className="pf-tab k2" role="tab" aria-selected="false" onClick={v.pick2}>
                  <i><ResidentIcon size={14} /></i>
                  Moradores
                </button>
              </div>

              <div className="pf-cd">
                <article className="pf-pn pf-c0" role="tabpanel" aria-label="Administradora">
                  <div className="pn-im">
                    <img src="/assets/perfis-administradora.jpg" alt="Gestor angolano no portátil" width="441" height="478" draggable={false} />
                  </div>
                  <div className="pn-tx">
                    <span className="pn-eb"><i><AdminIcon size={14} /></i><span>Administradora</span></span>
                    <h3 className="t3 pn-h">Gestão completa integrada com cobrança em Kwanzas e sistema ERP</h3>
                    <div className="pn-its">
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" />
                            <rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />
                          </svg>
                          <b>Controle a experiência do condomínio</b>
                        </span>
                        <p>Define os recursos e informações a que cada condomínio acede.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="4.5" r="2.5" /><path d="m10.2 6.3-3.9 3.9" /><circle cx="4.5" cy="12" r="2.5" />
                            <path d="M7 12h10" /><circle cx="19.5" cy="12" r="2.5" /><path d="m13.8 17.7 3.9-3.9" /><circle cx="12" cy="19.5" r="2.5" />
                          </svg>
                          <b>Fluxo financeiro integrado</b>
                        </span>
                        <p>Emita referências Multicaixa e partilhe a prestação de contas em poucos cliques.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                            <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" />
                          </svg>
                          <b>Atendimento centralizado</b>
                        </span>
                        <p>Comunicação e serviços num único canal com menos carga operacional.</p>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="pf-pn pf-c1" role="tabpanel" aria-label="Condomínio">
                  <div className="pn-im">
                    <img src="/assets/perfis-sindico.jpg" alt="Síndico angolano a usar o tablet" width="441" height="478" draggable={false} />
                  </div>
                  <div className="pn-tx">
                    <span className="pn-eb"><i><CondoIcon size={14} /></i><span>Condomínio</span></span>
                    <h3 className="t3 pn-h">Rotina de síndicos e colaboradores sem folhas de cálculo soltas</h3>
                    <div className="pn-its">
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="m3 15 2 2 4-4" />
                          </svg>
                          <b>Registo único de atividades</b>
                        </span>
                        <p>Funcionários e prestadores registam tudo num só lugar.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <rect x="16" y="16" width="6" height="6" rx="1" /><rect x="2" y="16" width="6" height="6" rx="1" />
                            <rect x="9" y="2" width="6" height="6" rx="1" /><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" /><path d="M12 12V8" />
                          </svg>
                          <b>Delegação com visibilidade</b>
                        </span>
                        <p>Acompanhe manutenções de geradores, piscinas e áreas comuns com autonomia.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />
                            <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
                          </svg>
                          <b>Resultados visíveis para todos</b>
                        </span>
                        <p>Partilhe registos de obras e projetos com moradores e comissão.</p>
                      </div>
                    </div>
                  </div>
                </article>

                <article className="pf-pn pf-c2" role="tabpanel" aria-label="Moradores">
                  <div className="pn-im">
                    <img src="/assets/perfis-morador.jpg" alt="Moradora angolana a usar a app no telemóvel" width="441" height="464" draggable={false} />
                  </div>
                  <div className="pn-tx">
                    <span className="pn-eb"><i><ResidentIcon size={14} /></i><span>Moradores</span></span>
                    <h3 className="t3 pn-h">O dia a dia no condomínio numa única aplicação</h3>
                    <div className="pn-its">
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M11 20H2" /><path d="M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z" />
                            <path d="M11 4H8a2 2 0 0 0-2 2v14" /><path d="M14 12h.01" /><path d="M22 20h-3" />
                          </svg>
                          <b>Fale diretamente com a portaria</b>
                        </span>
                        <p>Contacto com a guarita e avisos da administração no telemóvel.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                          </svg>
                          <b>Segurança e autonomia</b>
                        </span>
                        <p>Gestão total da unidade e autorizações de entrada da família.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <rect width="14" height="20" x="5" y="2" rx="2" ry="2" /><path d="M12 18h.01" />
                          </svg>
                          <b>Uma app para tudo</b>
                        </span>
                        <p>Quotas por Multicaixa Express, reservas e entregas no smartphone.</p>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* M03: FECHO */}
        <section className="m03 x-pin" id="fecho" data-pin="">
          <div className="x-stk">
            <div className="fe" data-rv="" data-t=".7" role="heading" aria-level={2} aria-label="Administradora, condomínio e moradores: Todos no mesmo ecossistema.">
              <p className="fav" aria-hidden="true">
                <span className="ff fa bw" style={{ '--i': '0', width: '64px', height: '64px' }}><img src="/assets/hero-petal-4.jpg" alt="" width="64" height="64" draggable={false} /></span>
                <span className="ff fa bw" style={{ '--i': '1', width: '64px', height: '64px' }}><img src="/assets/eco-assist.jpg" alt="" width="64" height="64" draggable={false} /></span>
                <span className="ff fa bw" style={{ '--i': '2', width: '86px', height: '65px' }}><img src="/assets/eco-assist-1.jpg" alt="" width="86" height="65" draggable={false} /></span>
              </p>
              <p className="fl" aria-hidden="true" style={{ margin: '0' }}>
                <span className="bw" style={{ '--i': '3' }}>Administradora,</span>{' '}
                <span className="bw" style={{ '--i': '4' }}>condomínio</span>{' '}
                <span className="bw" style={{ '--i': '5' }}>e</span>{' '}
                <span className="bw" style={{ '--i': '6' }}>moradores:</span>
              </p>
              <p className="fl pk" aria-hidden="true" style={{ margin: '0' }}>
                <span className="bw" style={{ '--i': '7' }}>Todos</span>{' '}
                <span className="bw" style={{ '--i': '8' }}>no</span>{' '}
                <span className="bw" style={{ '--i': '9' }}>mesmo</span>{' '}
                <span className="bw it" style={{ '--i': '10' }}>ecossistema</span>
              </p>
            </div>
          </div>
        </section>

        {/* M04: DESAFIOS (COM PALAVRA A PALAVRA + 5 FORMAS E ÍCONES EXATOS) */}
        <section className="m04 x-pin" id="desafios" data-pin="" data-sm="">
          <div className="x-stk">
            <div className="d4-hd" data-rv="" data-t=".85">
              <span className="ov">Vários desafios, um só KONDO</span>
              <h2 className="t3" aria-label="Sem um ecossistema, vive pelo menos uma destas situações:">
                {['Sem', 'um', 'ecossistema,', 'vive', 'pelo', 'menos', 'uma', 'destas', 'situações:'].map((word, idx) => (
                  <React.Fragment key={idx}>
                    <span className="w" aria-hidden="true">
                      <span style={{ '--i': String(idx) }}>{word}</span>
                    </span>
                    {idx < 8 ? ' ' : ''}
                  </React.Fragment>
                ))}
              </h2>
            </div>

            <article className="dk dk1">
              <div className="sh">
                <svg width="100%" height="100%" viewBox="0 0 112 112" aria-hidden="true">
                  <path d="M0 58.267C0.452888 97.6043 13.1841 110.903 53.159 111.531H58.3722C98.2968 111.077 111.078 97.8554 111.531 58.267V53.2642C110.958 13.5599 98.1056 0.453929 58.3722 0H53.159C13.3753 0.627774 0.573658 13.811 0.0100644 53.2642V58.267H0Z" fill="#167C80" />
                </svg>
                <svg className="ic" width="44" height="44" viewBox="0 0 24 24" style={{ color: '#FFFFFF' }} aria-hidden="true">
                  <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
                  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  <path d="m15 11-6 6" /><path d="m9 11 6 6" />
                </svg>
              </div>
              <div className="tx">
                <h3 className="t3">Dados conflitantes</h3>
                <p>Registo desatualizado em várias folhas de cálculo diferentes.</p>
              </div>
            </article>

            <article className="dk dk2">
              <div className="sh">
                <svg width="100%" height="100%" viewBox="0 0 124 124" aria-hidden="true">
                  <path d="M61.79 123.58C95.9157 123.58 123.58 95.9157 123.58 61.79C123.58 27.6643 95.9157 0 61.79 0C27.6643 0 0 27.6643 0 61.79C0 95.9157 27.6643 123.58 61.79 123.58Z" fill="#142B4A" />
                </svg>
                <svg className="ic" width="44" height="44" viewBox="0 0 24 24" style={{ color: '#FFFFFF' }} aria-hidden="true">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  <path d="M12 7v4" /><path d="M12 15h.01" />
                </svg>
              </div>
              <div className="tx">
                <h3 className="t3">Caos multicanal</h3>
                <p>Solicitações do síndico a chegar por WhatsApp, e-mail e telemóvel.</p>
              </div>
            </article>

            <article className="dk dk3">
              <div className="sh">
                <svg width="100%" height="100%" viewBox="0 0 124 92" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M64.38 91.69C109.17 91.34 123.58 80.38 123.58 45.52C123.58 10.66 109.17 0.35 64.38 0H59.2C14.28 0.45 0 11.37 0 45.52C0 79.67 14.28 91.24 59.2 91.69H64.38Z" fill="#42B8A5" />
                </svg>
                <svg className="ic" width="44" height="44" viewBox="0 0 24 24" style={{ color: '#142B4A' }} aria-hidden="true">
                  <rect width="7" height="7" x="3" y="3" rx="1.5" /><rect width="7" height="7" x="14" y="3" rx="1.5" />
                  <rect width="7" height="7" x="14" y="14" rx="1.5" /><rect width="7" height="7" x="3" y="14" rx="1.5" />
                </svg>
              </div>
              <div className="tx">
                <h3 className="t3">Uma app para cada coisa</h3>
                <p>Morador com uma app para quotas, outra para a portaria e outra para reservas.</p>
              </div>
            </article>

            <article className="dk dk4">
              <div className="sh">
                <svg width="100%" height="100%" viewBox="0 0 124 124" aria-hidden="true">
                  <path d="M61.79 123.58C95.9157 123.58 123.58 95.9157 123.58 61.79C123.58 27.6643 95.9157 0 61.79 0C27.6643 0 0 27.6643 0 61.79C0 95.9157 27.6643 123.58 61.79 123.58Z" fill="#D7E6F3" />
                </svg>
                <svg className="ic" width="44" height="44" viewBox="0 0 24 24" style={{ color: '#142B4A' }} aria-hidden="true">
                  <path d="m14.305 19.53.923-.382" /><path d="m15.228 16.852-.923-.383" /><path d="m16.852 15.228-.383-.923" />
                  <path d="m16.852 20.772-.383.924" /><path d="m19.148 15.228.383-.923" /><path d="m19.53 21.696-.382-.924" />
                  <path d="M2 21a8 8 0 0 1 10.434-7.62" /><path d="m20.772 16.852.924-.383" /><path d="m20.772 19.148.924.383" />
                  <circle cx="10" cy="8" r="5" /><circle cx="18" cy="18" r="3" />
                </svg>
              </div>
              <div className="tx">
                <h3 className="t3">Distorção de papel</h3>
                <p>Administradora vista apenas como “resolvedora de problemas”.</p>
              </div>
            </article>

            <article className="dk dk5">
              <div className="sh">
                <svg width="100%" height="100%" viewBox="0 0 112 112" aria-hidden="true">
                  <path d="M0 58.267C0.452888 97.6043 13.1841 110.903 53.159 111.531H58.3722C98.2968 111.077 111.078 97.8554 111.531 58.267V53.2642C110.958 13.5599 98.1056 0.453929 58.3722 0H53.159C13.3753 0.627774 0.573658 13.811 0.0100644 53.2642V58.267H0Z" fill="#D6F1EC" />
                </svg>
                <svg className="ic" width="44" height="44" viewBox="0 0 24 24" style={{ color: '#167C80' }} aria-hidden="true">
                  <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />
                  <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 16h5v5" />
                </svg>
              </div>
              <div className="tx">
                <h3 className="t3">Retrabalho sem fim</h3>
                <p>Muito tempo para o operacional e pouco tempo para uma atuação mais estratégica.</p>
              </div>
            </article>

            <div className="d4-end">
              <p className="t2">
                Todas as soluções estão <br className="mbr" />
                num só ecossistema.
              </p>
              <p className="t2 l2">
                <span>Venha para o</span>
                <AppIconMark className="g" />
              </p>
              <a href="#" className="btn btn-w" onClick={v.openModal}>
                Quero o KONDO agora
                <span className="ba"><ChevronRight /></span>
              </a>
            </div>
          </div>
        </section>

        {/* M06: CADASTRO INTEGRADO */}
        <section className="m06" id="como-funciona">
          <div className="cd-bg">
            <div className="cd-hd hd-c" data-rv="">
              <span className="ov">Registo integrado</span>
              <h2 className="t3">Dados da aplicação, ERP e portaria alimentam-se. O registo fica sempre atualizado.</h2>
            </div>

            <div className="cd-tl" data-prog="" data-o="0" style={{ '--h': '1242px', '--ht': '860px' }}>
              <svg className="cd-ln cd-svg lm" width="40" height="1242" viewBox="0 0 40 1242" aria-hidden="true">
                <path className="bgp" d="M20 0 Q30 30 20 60 Q10 90 20 120 Q30 150 20 180 Q10 210 20 240 Q30 270 20 300 Q10 330 20 360 Q30 390 20 420 Q10 450 20 480 Q30 510 20 540 Q10 570 20 600 Q30 630 20 660 Q10 690 20 720 Q30 750 20 780 Q10 810 20 840 Q30 870 20 900 Q10 930 20 960 Q30 990 20 1020 Q10 1050 20 1080 Q30 1110 20 1140 Q10 1170 20 1200 Q30 1230 20 1242" />
                <path className="fgp cd-trk" d="M20 0 Q30 30 20 60 Q10 90 20 120 Q30 150 20 180 Q10 210 20 240 Q30 270 20 300 Q10 330 20 360 Q30 390 20 420 Q10 450 20 480 Q30 510 20 540 Q10 570 20 600 Q30 630 20 660 Q10 690 20 720 Q30 750 20 780 Q10 810 20 840 Q30 870 20 900 Q10 930 20 960 Q30 990 20 1020 Q10 1050 20 1080 Q30 1110 20 1140 Q10 1170 20 1200 Q30 1230 20 1242" pathLength="1" />
              </svg>
              <svg className="cd-ln cd-svg lt" width="40" height="860" viewBox="0 0 40 860" aria-hidden="true">
                <path className="bgp" d="M20 0 Q30 30 20 60 Q10 90 20 120 Q30 150 20 180 Q10 210 20 240 Q30 270 20 300 Q10 330 20 360 Q30 390 20 420 Q10 450 20 480 Q30 510 20 540 Q10 570 20 600 Q30 630 20 660 Q10 690 20 720 Q30 750 20 780 Q10 810 20 840 Q30 870 20 860" />
                <path className="fgp cd-trk" d="M20 0 Q30 30 20 60 Q10 90 20 120 Q30 150 20 180 Q10 210 20 240 Q30 270 20 300 Q10 330 20 360 Q30 390 20 420 Q10 450 20 480 Q30 510 20 540 Q10 570 20 600 Q30 630 20 660 Q10 690 20 720 Q30 750 20 780 Q10 810 20 840 Q30 870 20 860" pathLength="1" />
              </svg>
              <span className="cd-dot"><span className="h" /><span className="d" /></span>

              <div className="cd-it i1" style={{ '--t': '0px', '--hh': '354px', '--tt': '0px', '--hht': '260px' }} data-rv="" data-t=".7">
                <div className="cd-t">
                  <span className="tag"><i style={{ background: '#D7E6F3' }}><AdminIcon size={14} /></i>Administradora</span>
                  <p>Recebe pedidos de atualização no ERP sem folhas de cálculo pelo meio.</p>
                </div>
                <div className="cd-ph p-adm">
                  <img src="/assets/cadastro-administradora.jpg" width="496" height="382" alt="Gestora angolana" draggable={false} />
                </div>
              </div>

              <div className="cd-it i2" style={{ '--t': '394px', '--hh': '404px', '--tt': '300px', '--hht': '260px' }} data-rv="" data-t=".7">
                <div className="cd-t">
                  <span className="tag"><i style={{ background: '#D6F1EC' }}><ResidentIcon size={14} /></i>Morador</span>
                  <p>Atualiza os próprios dados, a família, a viatura e visitantes pela app.</p>
                </div>
                <div className="cd-ph p-mor">
                  <img src="/assets/cadastro-morador.jpg" width="447" height="478" alt="Casal angolano de moradores" draggable={false} />
                </div>
              </div>

              <div className="cd-it i3" style={{ '--t': '838px', '--hh': '404px', '--tt': '600px', '--hht': '260px' }} data-rv="" data-t=".7">
                <div className="cd-t">
                  <span className="tag"><i style={{ background: '#CBE7E8' }}><CondoIcon size={14} /></i>Condomínio</span>
                  <p>Recebe os dados em tempo real pelo KONDO Síndico com controlo de acesso facial.</p>
                </div>
                <div className="cd-ph p-cond">
                  <img src="/assets/eco-access.jpg" width="460" height="483" alt="Controlo facial na portaria" draggable={false} />
                </div>
              </div>
            </div>

            <div className="cd-end" data-rv="">
              <span className="lk" aria-hidden="true">
                <svg width="64" height="64" viewBox="0 0 112 112">
                  <path d="M0 58.267C0.452888 97.6043 13.1841 110.903 53.159 111.531H58.3722C98.2968 111.077 111.078 97.8554 111.531 58.267V53.2642C110.958 13.5599 98.1056 0.453929 58.3722 0H53.159C13.3753 0.627774 0.573658 13.811 0.0100644 53.2642V58.267H0Z" fill="#142B4A" />
                </svg>
                <svg className="ic" width="26" height="26" viewBox="0 0 24 24">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <p className="t3">Agilidade e segurança</p>
              <span className="t3 pl">100% integradas</span>
              <a href="#" className="btn btn-w" onClick={v.openModal}>
                Quero o KONDO agora
                <span className="ba"><ChevronRight /></span>
              </a>
            </div>
          </div>
        </section>

        {/* N07: SEGURANÇA */}
        <section className="n07" id="seguranca">
          <div className="bx">
            <span className="ov" data-rv="">
              <svg className="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Segurança
            </span>
            <h2 className="t2" aria-label="Segurança bancária na validação de identidade">
              <span data-rv="" data-d="0">Segurança</span>
              <span data-rv="" data-d="1">de</span>
              <span data-rv="" data-d="2">banco</span>
              <span className="tile" data-rv="pop" data-d="7" aria-hidden="true">
                <svg width="36" height="36" viewBox="0 0 24 24" className="ic" style={{ strokeWidth: '2' }}>
                  <path className="cn cn1" d="M3 7V5a2 2 0 0 1 2-2h2" />
                  <path className="cn cn2" d="M17 3h2a2 2 0 0 1 2 2v2" />
                  <path className="cn cn3" d="M21 17v2a2 2 0 0 1-2 2h-2" />
                  <path className="cn cn4" d="M7 21H5a2 2 0 0 1-2-2v-2" />
                  <g className="fc">
                    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                    <path d="M9 9h.01" /><path d="M15 9h.01" />
                  </g>
                </svg>
                <span className="ok">
                  <svg className="ic" width="14" height="14" viewBox="0 0 24 24" style={{ strokeWidth: '3' }}>
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
              </span>
              <span data-rv="" data-d="3">na</span>
              <span data-rv="" data-d="4">validação</span>
              <span data-rv="" data-d="5">de</span>
              <span data-rv="" data-d="6">identidade</span>
            </h2>
            <p data-rv="" data-d="6">
              Autenticação com biometria facial como prova de vida e validação de Bilhete de Identidade garante registo único sempre em dia.
            </p>
          </div>
        </section>

        {/* M08: ECOSSISTEMA */}
        <section className="m08 sec" id="ecossistema">
          <div className="mw">
            <div className="hd-l" data-rv="">
              <span className="ov">Família de Produtos KONDO</span>
              <h2 className="t2 pu eco-t">
                Crie o conjunto <br className="mbr" />de funções <br className="mbr" />para cada condomínio
              </h2>
              <p className="bd gy">Soluções integradas à gestão financeira em Angola. A administradora escolhe.</p>
            </div>

            <div className="ec-cs">
              <article className="ec-c c-app" data-rv="" data-d="1" onClick={v.eco0}>
                <div className="txt">
                  <AppIconMark className="ai" />
                  <span className="ov2">Para o morador</span>
                  <h3 className="t3">KONDO Morador</h3>
                  <p>Aplicação gratuita para o morador: quotas em Kwanzas, Multicaixa, reservas, assembleias e portaria.</p>
                </div>
                <EcoAppCardMockup style={{ width: '220px', height: '340px' }} />
                <a href="#" className="plus" aria-label="Conhecer o KONDO Morador" onClick={v.eco0}><PlusIcon /></a>
              </article>

              <article className="ec-c c-plus" data-rv="" data-d="2" onClick={v.eco1}>
                <div className="txt">
                  <span className="ov2">Para os funcionários</span>
                  <h3 className="t3">KONDO Admin &amp; Síndico</h3>
                  <p>Portaria, encomendas e manutenções num só portal que liga síndico, porteiros e zelador.</p>
                </div>
                <EcoPlusCardMockup style={{ width: '100%', height: '215px' }} />
                <a href="#" className="plus" aria-label="Conhecer o KONDO Admin & Síndico" onClick={v.eco1}><PlusIcon /></a>
              </article>

              <article className="ec-c c-acc" data-rv="" data-d="1" onClick={v.eco2}>
                <div className="txt">
                  <span className="er"><AccessIconMark /><span className="ov2">Controlo de acesso</span></span>
                  <h3 className="t3">KONDO Access</h3>
                  <p>Equipamentos de acesso ligados ao sistema, sem necessidade de troca.</p>
                </div>
                <img className="im ang-sq-img" src="/assets/eco-access.jpg" alt="Reconhecimento facial" width="225" height="225" />
                <a href="#" className="plus" aria-label="Conhecer o KONDO Access" onClick={v.eco2}><PlusIcon /></a>
              </article>

              <article className="ec-c c-ast" data-rv="" data-d="2" onClick={v.eco3}>
                <div className="txt">
                  <span className="er"><AssistIconMark /><span className="ov2">Serviços, fornecedores & IA</span></span>
                  <h3 className="t3">KONDO Services</h3>
                  <p>WhatsApp com IA, responde ao morador com base nos documentos do condomínio.</p>
                </div>
                <img className="im ang-sq-img" src="/assets/eco-assist.jpg" alt="Serviços, fornecedores & IA" width="225" height="225" />
                <a href="#" className="plus" aria-label="Conhecer o KONDO Services" onClick={v.eco3}><PlusIcon /></a>
              </article>
            </div>
          </div>
        </section>

        {/* M10: KONDO AI (CHAT COMPLETO ANIMADO 14S) */}
        <section className="m10" id="kondo-ai">
          <div className="ai-bx">
            <div className="ai-glow" aria-hidden="true" />
            <div className="ai-tx" data-rv="">
              <AiBadgeLogo className="ai-lg" size={96} />
              <h2 className="t3">
                Deixe a <b>IA da KONDO</b> organizar os documentos do condomínio e atender o morador por si.
              </h2>
              <p>Menos perguntas repetidas, mais tempo para o que só a sua equipa resolve.</p>
            </div>

            <div className="ai-ph ai-g" data-rv="" data-t=".8">
              <div className="gc-scw">
                <div className="gc-scr">
                  <div className="gc-sb">
                    <span>12:30</span>
                    <span className="gc-ico" aria-hidden="true">
                      <svg width="18" height="12" viewBox="0 0 18 12">
                        <rect x="0" y="8" width="3" height="4" rx="1" />
                        <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                        <rect x="10" y="3" width="3" height="9" rx="1" />
                        <rect x="15" y="0" width="3" height="12" rx="1" />
                      </svg>
                      <svg width="16" height="12" viewBox="0 0 16 12">
                        <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.1-1.1C13.2 1.6 10.7.6 8 .6S2.8 1.6.9 3.5L2 4.6c1.6-1.5 3.7-2.4 6-2.4z" />
                        <path d="M8 5.4c1.4 0 2.7.5 3.7 1.4l1.1-1.1C11.5 4.5 9.8 3.8 8 3.8s-3.5.7-4.8 1.9l1.1 1.1c1-.9 2.3-1.4 3.7-1.4z" />
                        <path d="M8 8.6c.6 0 1.1.2 1.5.6L8 10.7 6.5 9.2c.4-.4.9-.6 1.5-.6z" />
                      </svg>
                      <svg width="27" height="13" viewBox="0 0 27 13">
                        <rect x=".5" y=".5" width="22" height="12" rx="3.5" fill="none" stroke="#000" opacity=".35" />
                        <rect x="2" y="2" width="16" height="9" rx="2" />
                        <path d="M24 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" opacity=".4" />
                      </svg>
                    </span>
                  </div>
                  <div className="gc-hdr">
                    <span className="gc-bk">
                      <svg className="ic" width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" style={{ strokeWidth: '1.6' }}>
                        <path d="m15 18-6-6 6-6" />
                      </svg>
                    </span>
                    <AiChatAvatar className="gc-av" />
                    <span className="gc-tt">
                      <span className="gc-cd"><i />KONDO • Gestão Inteligente</span>
                      <b>KONDO AI</b>
                    </span>
                  </div>
                  <div className="gc-chat">
                    <div className="gc-cv">
                      <div className="gc-msg gc-ia gc-m1">
                        <AiChatAvatar className="gc-av" />
                        <div className="gc-bl">
                          <span className="gc-nm">KONDO AI</span>
                          <p className="gc-tx">Olá! 👋</p>
                          <p className="gc-tx">
                            Esta conversa usa Inteligência Artificial da KONDO para esclarecer dúvidas sobre as normas do seu condomínio. Pergunte o que precisar!
                          </p>
                          <p className="gc-tx">
                            Todas as respostas são baseadas no regulamento interno oficial atualizado pela administração.
                          </p>
                          <span className="gc-hr">08:30</span>
                        </div>
                      </div>
                      <div className="gc-msg gc-eu gc-m2">
                        <div className="gc-bl">
                          <p className="gc-tx">Olá, queria saber o que o regulamento do condomínio diz sobre reservas aos domingos?</p>
                          <span className="gc-hr">
                            08:30
                            <span className="gc-ck">
                              <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ strokeWidth: '2' }}>
                                <path d="M18 6 7 17l-5-5" />
                                <path d="m22 10-7.5 7.5L13 16" />
                              </svg>
                            </span>
                          </span>
                        </div>
                      </div>
                      <div className="gc-msg gc-ia gc-m3">
                        <AiChatAvatar className="gc-av" />
                        <div className="gc-bl">
                          <span className="gc-nm">KONDO AI</span>
                          <div className="gc-qt">
                            <span>Nádia Tchissola</span>
                            <p>Olá, queria saber o que o regulamento do condomínio diz sobre reservas aos domingos?</p>
                          </div>
                          <p className="gc-tx">
                            Pelo regulamento interno, o salão de festas e a zona de lazer podem ser reservados aos domingos, das 10h às 22h, com pelo menos 48 horas de antecedência, diretamente pela app.
                          </p>
                          <p className="gc-tx">Posso ajudar com mais alguma dúvida?</p>
                          <span className="gc-hr">08:31</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="gc-bar">
                    <div className="gc-fld">
                      <span className="gc-pl">Enviar mensagem...</span>
                      <span className="gc-ty">Olá, queria saber o que o regulamento do condomínio diz sobre reservas aos domingos?</span>
                      <i className="gc-ca" />
                    </div>
                    <span className="gc-snd">
                      <svg className="ic" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" style={{ strokeWidth: '1.6' }}>
                        <path d="M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z" />
                        <path d="M6 12h16" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* M09: MARKETPLACE */}
        <section className="m09 sec" id="marketplace">
          <div className="mw">
            <div className="hd-c" data-rv="">
              <span className="ov">KONDO Services &amp; Marketplace</span>
              <h2 className="t2 pu">Vá além do básico</h2>
            </div>
          </div>
          <div className="inf mk6b" data-inf="44" data-inf-hover="0.25" data-rv="fade" data-d="2" role="region" aria-label="Parceiros do Marketplace">
            <div className="inf-t">
              <div className="inf-g">
                {ANGOLAN_PARTNERS.map((p) => <AngolanPartnerTile key={`ma-${p.name}`} partner={p} />)}
              </div>
              <div className="inf-g" aria-hidden="true">
                {ANGOLAN_PARTNERS.map((p) => <AngolanPartnerTile key={`mb-${p.name}`} partner={p} />)}
              </div>
            </div>
            <span className="inf-bl l" aria-hidden="true"><i /><i /><i /><i /></span>
            <span className="inf-bl r" aria-hidden="true"><i /><i /><i /><i /></span>
          </div>
          <div className="mw">
            <p className="bd mk-p" data-rv="">
              Ative parcerias com os maiores nomes de Angola em internet fibra, energia, entregas e serviços residenciais dentro da app.
            </p>
            <a href="#" className="btn btn-w mk-cta" onClick={v.openModal}>
              Quero o KONDO agora
              <span className="ba"><ChevronRight /></span>
            </a>
            <div className="mk-cs">
              {[
                { key: 'servicos', b: 'Parceiros verificados', s: 'Empresas angolanas já integradas, de acordo com a necessidade do condomínio.' },
                { key: 'parceiros', b: 'Integre os seus parceiros', s: 'Ligue prestadores de Luanda e personalize a vitrine de serviços.' },
                { key: 'pagina', b: 'Contratação simples', s: 'Poucos toques dentro da app do morador com segurança total.' },
              ].map((card, i) => (
                <div key={card.key} className="mk-c" data-rv="" data-d={String(i + 1)}>
                  <div className="mc" style={{ background: '#F4F7FA' }}>
                    <div className="mc-in">
                      <MarketplaceCardMockup variant={card.key} />
                    </div>
                  </div>
                  <p className="cap"><b>{card.b}</b><span>{card.s}</span></p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* M11: NÚMEROS */}
        <section className="m11 sec" id="numeros">
          <div className="mw">
            <div className="nm-hd" data-rv="">
              <div className="hd-l">
                <span className="ov">Resultados</span>
                <h2 className="t2 pu">Os números falam por si</h2>
              </div>
              <a href="#" className="btn btn-w" onClick={v.openModal}>
                Quero o KONDO agora
                <span className="ba"><ChevronRight /></span>
              </a>
            </div>
            <div className="nm-l">
              <div className="nm-s n1" data-rv="pop" data-d="1">
                <svg width="100%" height="100%" viewBox="0 0 124 124" aria-hidden="true"><path d="M61.79 123.58C95.9157 123.58 123.58 95.9157 123.58 61.79C123.58 27.6643 95.9157 0 61.79 0C27.6643 0 0 27.6643 0 61.79C0 95.9157 27.6643 123.58 61.79 123.58Z" fill="#42B8A5" /></svg>
                <b data-rv="fade" data-d="3" data-count="180" data-pre="+" data-suf="">+180</b>
                <span>condomínios e administradoras em Angola ligados</span>
              </div>
              <div className="nm-s n2" data-rv="pop" data-d="3">
                <svg width="100%" height="100%" viewBox="0 0 112 112" aria-hidden="true"><path d="M0 58.267C0.452888 97.6043 13.1841 110.903 53.159 111.531H58.3722C98.2968 111.077 111.078 97.8554 111.531 58.267V53.2642C110.958 13.5599 98.1056 0.453929 58.3722 0H53.159C13.3753 0.627774 0.573658 13.811 0.0100644 53.2642V58.267H0Z" fill="#167C80" /></svg>
                <b data-rv="fade" data-d="5" data-count="1200" data-pre="+" data-suf="">+1.200</b>
                <span>blocos e torres com gestão digital ativa</span>
              </div>
              <div className="nm-s n3" data-rv="pop" data-d="5">
                <svg width="100%" height="100%" viewBox="0 0 124 92" preserveAspectRatio="none" aria-hidden="true"><path d="M64.38 91.69C109.17 91.34 123.58 80.38 123.58 45.52C123.58 10.66 109.17 0.35 64.38 0H59.2C14.28 0.45 0 11.37 0 45.52C0 79.67 14.28 91.24 59.2 91.69H64.38Z" fill="#142B4A" /></svg>
                <b data-rv="fade" data-d="7" data-count="45" data-pre="+" data-suf=" mil">+45 mil</b>
                <span>famílias angolanas com rotina digitalizada</span>
              </div>
            </div>
          </div>
        </section>

        {/* M12: DEPOIMENTOS */}
        <section className="m12 sec" id="depoimentos">
          <div className="mw">
            <h2 className="t2 pu" data-rv="">Quem usa a KONDO recomenda</h2>
            <div className="dp-g">
              <div data-rv="" data-d="1" className="cd rt">
                <span className="n">4,8</span>
                <span className="st" role="img" aria-label="5 estrelas"><StarIcon /><StarIcon /><StarIcon /><StarIcon /><StarIcon /></span>
                <span className="lb">nota da app no Google Play</span>
                <span className="stores">
                  <a href="#" onClick={v.openModal}><AppStoreBadge /></a>
                  <a href="#" onClick={v.openModal}><GooglePlayBadge /></a>
                </span>
              </div>
              <div data-rv="" data-d="2" className="cd tm t1">
                <QuoteMarkSvg />
                <p className="q">“Migrar a nossa carteira para a KONDO foi a melhor decisão da nossa equipa.”</p>
                <p className="bd">“Hoje conciliamos quotas em Kwanzas via Multicaixa Express e controlo facial da portaria em segundos.”</p>
                <div className="who">
                  <span className="who-badge" style={{ background: '#142B4A', color: '#42B8A5' }}>LG</span>
                  <span><b>Mateus Cassule</b><span>Diretor Comercial • Luanda Gestão</span></span>
                </div>
              </div>
              <div data-rv="" data-d="1" className="cd tm t2">
                <QuoteMarkSvg />
                <p className="q">“O KONDO Morador e o KONDO Síndico transformaram a rotina em Luanda.”</p>
                <p className="bd">“Os moradores reservam espaços e autorizam visitas pelo telemóvel, poupando metade do tempo da equipa.”</p>
                <div className="who">
                  <span className="who-badge" style={{ background: '#167C80', color: '#FFFFFF' }}>KA</span>
                  <span><b>Celma Domingos</b><span>Gestora • Kilamba Assessoria</span></span>
                </div>
              </div>
              <div data-rv="" data-d="2" className="cd dp-ph">
                <img src="/assets/administradora-gestao.jpg" alt="Equipa angolana" style={{ objectPosition: '84% 25%' }} />
              </div>
            </div>
          </div>
        </section>

        {/* M13: CONTATO MOSAICO */}
        <section className="m13 x-pin" id="contato" data-pin="" data-sm="">
          <div className="x-stk">
            <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
              <defs>
                <clipPath id="mtc-w" clipPathUnits="objectBoundingBox">
                  <path d="M 0.52096 1.00000 C 0.88340 0.99618 1.00000 0.87665 1.00000 0.49646 C 1.00000 0.11626 0.88340 0.00382 0.52096 0.00000 H 0.47904 C 0.11555 0.00491 0.00000 0.12400 0.00000 0.49646 C 0.00000 0.86891 0.11555 0.99509 0.47904 1.00000 H 0.52096 Z" />
                </clipPath>
                <clipPath id="mtc-b" clipPathUnits="objectBoundingBox">
                  <path d="M 0.00000 0.52243 C 0.00406 0.87513 0.11821 0.99437 0.47663 1.00000 H 0.52337 C 0.88134 0.99593 0.99594 0.87738 1.00000 0.52243 V 0.47757 C 0.99486 0.12158 0.87963 0.00407 0.52337 0.00000 H 0.47663 C 0.11992 0.00563 0.00514 0.12383 0.00009 0.47757 V 0.52243 H 0.00000 Z" />
                </clipPath>
              </defs>
            </svg>

            {[
              { cls: 'w', src: '/assets/cadastro-administradora.jpg', st: { '--w': '96px', '--h': '72px', '--fx': '0.000', '--fy': '-1.000', '--fr': '-30deg', '--z': '0', '--tx': '-48px', '--ty': '-0.263' } },
              { cls: 'b', src: '/assets/hero-petal-1.jpg', st: { '--w': '78px', '--h': '78px', '--fx': '0.707', '--fy': '-0.707', '--fr': '24deg', '--z': '1', '--tx': '46px', '--ty': '-0.23' } },
              { cls: 'b', src: '/assets/perfis-sindico.jpg', st: { '--w': '78px', '--h': '78px', '--fx': '1.000', '--fy': '0.000', '--fr': '-18deg', '--z': '2', '--tx': '138px', '--ty': '-0.263' } },
              { cls: 'w', src: '/assets/eco-assist.jpg', st: { '--w': '96px', '--h': '72px', '--fx': '0.707', '--fy': '0.707', '--fr': '34deg', '--z': '3', '--tx': '136px', '--ty': '0.268' } },
              { cls: 'b', src: '/assets/hero-petal-5.jpg', st: { '--w': '78px', '--h': '78px', '--fx': '0.000', '--fy': '1.000', '--fr': '-26deg', '--z': '4', '--tx': '46px', '--ty': '0.235' } },
              { cls: 'w', src: '/assets/hero-petal-3.jpg', st: { '--w': '96px', '--h': '72px', '--fx': '-0.707', '--fy': '0.707', '--fr': '20deg', '--z': '5', '--tx': '-46px', '--ty': '0.27' } },
              { cls: 'b', src: '/assets/hero-petal-2.jpg', st: { '--w': '78px', '--h': '78px', '--fx': '-1.000', '--fy': '0.000', '--fr': '-34deg', '--z': '6', '--tx': '-134px', '--ty': '0.237' } },
              { cls: 'w', src: '/assets/cadastro-morador.jpg', st: { '--w': '96px', '--h': '72px', '--fx': '-0.707', '--fy': '-0.707', '--fr': '16deg', '--z': '7', '--tx': '-140px', '--ty': '-0.232' } },
            ].map((item, idx) => (
              <div key={idx} className={`ct-f ${item.cls}`} style={item.st}>
                <img src={item.src} alt="" style={{ objectPosition: '50% 20%' }} draggable={false} />
              </div>
            ))}

            <div className="ct-tx">
              <h2 className="t2">
                Fale com um <br className="mbr" />especialista e <br className="mbr" />venha para a{' '}
                <BrandWordmark
                  color="#142B4A"
                  className="lg"
                  style={{ height: '1em', width: 'auto', display: 'inline-block', verticalAlign: '-0.22em' }}
                />
              </h2>
              <a href="#" className="btn btn-w" onClick={v.openModal}>
                Quero o KONDO agora
                <span className="ba"><ChevronRight /></span>
              </a>
            </div>
          </div>
        </section>

        {/* M14: FOOTER */}
        <footer className="m14 f6m">
          <div className="mw">
            <BrandWordmark color="#FFFFFF" className="lg" height={38} />
            <div className="cols">
              <div className="c">
                <span className="lb">Nesta página</span>
                <nav className="nv" aria-label="Nesta página">
                  <a href="#administradora">Gestão ligada</a>
                  <a href="#ecossistema">Soluções</a>
                  <a href="#perfis">Perfis</a>
                  <a href="#marketplace">Marketplace</a>
                  <a href="#desafios">Um só KONDO</a>
                  <a href="#numeros">Resultados</a>
                  <a href="/demo">Ver apresentação</a>
                </nav>
              </div>
              <div className="c">
                <span className="lb">Ecossistema Angola</span>
                <p>Gestão financeira em Kwanzas, portaria biométrica e Multicaixa Express integrados.</p>
                <a href="#" onClick={v.openModal} className="lk">
                  Agendar demonstração <ArrowUpRight />
                </a>
                <span className="lb g2">Siga a KONDO</span>
                <span className="so">
                  <a href="#topo" aria-label="YouTube KONDO">
                    <svg className="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                      <path d="m10 15 5-3-5-3z" />
                    </svg>
                  </a>
                  <a href="#topo" aria-label="Instagram KONDO">
                    <svg className="ic" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  </a>
                </span>
              </div>
              <div className="c">
                <span className="lb">Fale connosco</span>
                <a href="#" onClick={v.openModal} className="lk">
                  Central de apoio Luanda <ArrowUpRight />
                </a>
                <a href="mailto:ola@kondo.co.ao" className="lk">ola@kondo.co.ao</a>
              </div>
              <div className="c">
                <span className="lb">Descarregue a app</span>
                <p>Disponível para Android e iOS em Angola.</p>
                <span className="bg">
                  <a href="#" onClick={v.openModal}><AppStoreBadge /></a>
                  <a href="#" onClick={v.openModal}><GooglePlayBadge /></a>
                </span>
              </div>
            </div>
            <span className="dv" aria-hidden="true" />
            <div className="ini">
              <span className="lb">Uma iniciativa</span>
              <span className="lgs" style={{ color: '#fff', fontWeight: 700, fontSize: '15px', gap: '20px' }}>
                <span>KONDO Pay</span>
                <span>KONDO Access</span>
                <span>KONDO Services</span>
              </span>
            </div>
          </div>
          <div className="bb">
            <div className="mw in">
              <span>Copyright © 2026 KONDO — Gestão Inteligente de Comunidades • Luanda, Angola. NIF nº 5417208914.</span>
              <nav aria-label="Documentos">
                <a href="#topo" onClick={v.openModal}>Políticas de privacidade</a>
                <span aria-hidden="true">•</span>
                <a href="#topo" onClick={v.openModal}>Termos de utilização</a>
              </nav>
            </div>
          </div>
        </footer>
      </div>

      <ContactModal v={v} isMobile />
      <EcoDetailModal v={v} isMobile />
      <MobileNavDrawer v={v} />
    </>
  );
}
