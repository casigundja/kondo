import React from 'react';
import {
  ANGOLAN_PARTNERS,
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
import { ContactModal, EcoDetailModal } from './Modals';

const ADM_FEATURES = [
  {
    name: 'Chat',
    dl: '-0.0s',
    hidden: true,
    icon: (
      <>
        <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
        <path d="M8.5 9h7" />
        <path d="M8 12h8" />
        <path d="M8.5 15h7" />
      </>
    ),
  },
  {
    name: 'Assembleia',
    dl: '-2.2s',
    hidden: true,
    icon: (
      <>
        <path d="m9 12 2 2 4-4" />
        <path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z" />
        <path d="M22 19H2" />
      </>
    ),
  },
  {
    name: 'Portaria',
    dl: '-4.4s',
    icon: (
      <>
        <path d="M11 20H2" />
        <path d="M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z" />
        <path d="M11 4H8a2 2 0 0 0-2 2v14" />
        <path d="M14 12h.01" />
        <path d="M22 20h-3" />
      </>
    ),
  },
  {
    name: 'Comunicados',
    dl: '-6.6s',
    icon: (
      <>
        <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
        <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" />
        <path d="M8 6v8" />
      </>
    ),
  },
  {
    name: 'Reservas',
    dl: '-8.8s',
    on: true,
    icon: (
      <>
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M3 10h18" />
        <path d="m9 16 2 2 4-4" />
      </>
    ),
  },
  {
    name: 'Chat',
    dl: '-11.0s',
    icon: (
      <>
        <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
        <path d="M8.5 9h7" />
        <path d="M8 12h8" />
        <path d="M8.5 15h7" />
      </>
    ),
  },
  {
    name: 'Assembleia',
    dl: '-13.2s',
    icon: (
      <>
        <path d="m9 12 2 2 4-4" />
        <path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z" />
        <path d="M22 19H2" />
      </>
    ),
  },
  {
    name: 'Portaria',
    dl: '-15.4s',
    hidden: true,
    icon: (
      <>
        <path d="M11 20H2" />
        <path d="M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z" />
        <path d="M11 4H8a2 2 0 0 0-2 2v14" />
        <path d="M14 12h.01" />
        <path d="M22 20h-3" />
      </>
    ),
  },
  {
    name: 'Comunicados',
    dl: '-17.6s',
    hidden: true,
    icon: (
      <>
        <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
        <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" />
        <path d="M8 6v8" />
      </>
    ),
  },
  {
    name: 'Reservas',
    dl: '-19.8s',
    hidden: true,
    icon: (
      <>
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <rect width="18" height="18" x="3" y="4" rx="2" />
        <path d="M3 10h18" />
        <path d="m9 16 2 2 4-4" />
      </>
    ),
  },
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
  <svg className="ic" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

export function DesktopView({ v }) {
  return (
    <>
      <div className="x-pg">
        {/* HEADER FLUTUANTE */}
        <div className="x-hdr">
          <header className="x-bar">
            <a href="#topo" aria-label="KONDO — Gestão Inteligente de Comunidades" style={{ display: 'inline-flex', alignItems: 'center' }}>
              <BrandWordmark color="#142B4A" height={30} />
            </a>
            <nav className="x-nav" aria-label="Secções">
              <a href="#administradora">Gestão conectada</a>
              <a href="#perfis">Perfis</a>
              <a href="#desafios">Um só KONDO</a>
              <a href="#ecossistema">Soluções</a>
              <a href="#marketplace">Marketplace</a>
              <a href="#numeros">Resultados</a>
            </nav>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <a
                href="/admin"
                onClick={v.openAdmin}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  height: '36px',
                  padding: '0 14px',
                  borderRadius: '9999px',
                  border: '1.5px solid #DCE5EE',
                  color: '#142B4A',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  background: '#FFFFFF',
                  whiteSpace: 'nowrap',
                }}
              >
                Entrar no Painel
              </a>
              <a href="#" className="x-hcta" onClick={v.openModal}>
                Quero o KONDO agora
              </a>
            </div>
          </header>
        </div>

        {/* S01: HERO COM FLOR GIRATÓRIA DE 5 PÉTALAS ANGOLANAS */}
        <section className="s01 v1 x-pin" id="topo" data-pin="" data-sm="">
          <div className="x-stk">
            <div className="h-box">
              <div className="h-bw">
                <div className="h-fl">
                  <div className="h-fs">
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
            </div>

            <div className="x-w h-w">
              <div className="h-tx">
                <h1 className="d1" style={{ color: '#FFFFFF' }}>
                  O ecossistema <br />
                  completo para o <span className="h-pill">condomínio inteiro</span>
                </h1>
                <p className="p6 h-sub" style={{ width: '540px', color: '#FFFFFF' }}>
                  KONDO é a plataforma multiempresa e multi-condomínio que conecta administradora, síndico, portaria, fornecedores e moradores em Angola. Tudo integrado ao KONDO Pay (Multicaixa) e KONDO Access. Com você no controle.
                </p>
                <a href="#" className="x-cta x-cta-w h-cta" onClick={v.openModal}>
                  Quero o KONDO agora
                  <span className="x-cta-a">
                    <ChevronRight />
                  </span>
                </a>
              </div>
            </div>

            <svg className="h-sq" width="1344" height="997" viewBox="0 0 124 92" preserveAspectRatio="none" aria-hidden="true">
              <path
                d="M64.38 91.69C109.17 91.34 123.58 80.38 123.58 45.52C123.58 10.66 109.17 0.35 64.38 0H59.2C14.28 0.45 0 11.37 0 45.52C0 79.67 14.28 91.24 59.2 91.69H64.38Z"
                fill="#FFFFFF"
              />
            </svg>
          </div>
        </section>

        {/* S05: ADMINISTRADORA NO CONTROLE */}
        <section className="s05 v1" id="administradora" data-cover="">
          <div className="x-w" style={{ height: '1233px' }}>
            <div className="adm-hd" data-rv="">
              <div className="adm-ht">
                <span className="ov1">Administradora no controle</span>
                <h2 className="d3">Cada condomínio, uma gestão diferente</h2>
              </div>
            </div>

            <div className="adm-cols">
              <div className="col" data-rv="" data-d="1">
                <span className="nb">01</span>
                <b>Ative ou desative funcionalidades</b>
                <p>Comunicados, assembleias, reservas, chat e mais opções.</p>
              </div>
              <div className="col" data-rv="" data-d="2">
                <span className="nb">02</span>
                <b>Monte uma experiência para cada perfil</b>
                <p>Você avalia as necessidades de cada condomínio caso a caso.</p>
              </div>
              <div className="col" data-rv="" data-d="3">
                <span className="nb">03</span>
                <b>Visualização em tempo real</b>
                <p>Acompanhe a adoção e o engajamento por condomínio e por fracção.</p>
              </div>
            </div>

            <div className="adm-box" data-rv="" data-d="2">
              <img
                className="adm-ph"
                src="/assets/administradora-gestao.jpg"
                width="1344"
                height="520"
                alt="Gestora e diretor angolanos acompanhando condomínios na plataforma KONDO pelo portátil"
                draggable={false}
              />
              <div className="adm-cl">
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
                          {f.icon}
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
            </div>

            <p className="d4 adm-end" data-rv="" data-t=".92" aria-label="Você customiza o acesso e a visualização dos usuários.">
              <span className="w" aria-hidden="true"><span style={{ '--i': '0' }}>Você</span></span>{' '}
              <span className="w" aria-hidden="true"><span style={{ '--i': '1' }}>customiza</span></span>{' '}
              <em>
                <span className="w" aria-hidden="true"><span style={{ '--i': '2' }}>o</span></span>{' '}
                <span className="w" aria-hidden="true"><span style={{ '--i': '3' }}>acesso</span></span>{' '}
                <span className="w" aria-hidden="true"><span style={{ '--i': '4' }}>e</span></span>{' '}
                <span className="w" aria-hidden="true"><span style={{ '--i': '5' }}>a</span></span>{' '}
                <span className="w" aria-hidden="true"><span style={{ '--i': '6' }}>visualização</span></span>
              </em>{' '}
              <span className="w" aria-hidden="true"><span style={{ '--i': '7' }}>dos</span></span>{' '}
              <span className="w" aria-hidden="true"><span style={{ '--i': '8' }}>usuários.</span></span>
            </p>
          </div>
        </section>

        {/* S02: PERFIS COM ABAS PINADAS */}
        <section className={`s02 v1 x-pin pv-${v.pv}`} id="perfis" data-pin="" data-sm="" data-in-at=".7" data-tabs=".24,.6">
          <div className="x-stk">
            <div className="x-w pf-fit">
              <div className="pf-hd">
                <span className="ov1 t-e">Perfis</span>
                <h2 className="d3" aria-label="Todos os perfis num só KONDO">
                  {['Todos', 'os', 'perfis', 'num', 'só', 'ecossistema', 'KONDO'].map((word, idx) => (
                    <React.Fragment key={idx}>
                      <span className="w" aria-hidden="true"><span>{word}</span></span>
                      {idx < 6 ? ' ' : ''}
                    </React.Fragment>
                  ))}
                </h2>
                <p className="p6 t-s">Jornada conectada entre administradora, síndico, equipa do condomínio e moradores</p>
              </div>

              <div className="pf-tabs">
                <div className="pf-tl" role="tablist" aria-label="Perfis">
                  <a href="#" role="tab" className="pf-tab k0" onClick={v.pick0}>
                    <i>
                      <svg className="ic" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M10 12h4" /><path d="M10 8h4" /><path d="M14 21v-3a2 2 0 0 0-4 0v3" />
                        <path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />
                        <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
                      </svg>
                    </i>
                    Administradora
                  </a>
                  <a href="#" role="tab" className="pf-tab k1" onClick={v.pick1}>
                    <i>
                      <svg className="ic" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <rect width="16" height="20" x="4" y="2" rx="2" ry="2" /><path d="M9 22v-4h6v4" />
                        <path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" /><path d="M12 10h.01" />
                        <path d="M12 14h.01" /><path d="M16 10h.01" /><path d="M16 14h.01" /><path d="M8 10h.01" /><path d="M8 14h.01" />
                      </svg>
                    </i>
                    Condomínio
                  </a>
                  <a href="#" role="tab" className="pf-tab k2" onClick={v.pick2}>
                    <i>
                      <svg className="ic" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" />
                      </svg>
                    </i>
                    Moradores
                  </a>
                </div>
              </div>

              <div className="pf-cd">
                <article className="pf-pn pf-c0" role="tabpanel" aria-label="Administradora">
                  <div className="pn-tx">
                    <span className="pn-eb">
                      <i>
                        <svg className="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M10 12h4" /><path d="M10 8h4" /><path d="M14 21v-3a2 2 0 0 0-4 0v3" />
                          <path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />
                          <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
                        </svg>
                      </i>
                      <span>Administradora</span>
                    </span>
                    <h3 className="d4 pn-h">Gestão completa e integrada com cobrança em Kwanzas e sistema ERP</h3>
                    <div className="pn-its">
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" />
                            <rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />
                          </svg>
                          <b>Controle a experiência do condomínio</b>
                        </span>
                        <p>Você define a visibilidade dos recursos e informações que cada condomínio precisa acessar.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="4.5" r="2.5" /><path d="m10.2 6.3-3.9 3.9" /><circle cx="4.5" cy="12" r="2.5" />
                            <path d="M7 12h10" /><circle cx="19.5" cy="12" r="2.5" /><path d="m13.8 17.7 3.9-3.9" /><circle cx="12" cy="19.5" r="2.5" />
                          </svg>
                          <b>Fluxo financeiro integrado</b>
                        </span>
                        <p>Receba despesas, emita referências Multicaixa e partilhe a prestação de contas em poucos cliques.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                            <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" />
                          </svg>
                          <b>Atendimento centralizado</b>
                        </span>
                        <p>Comunicação e serviços num único canal. Mais autonomia para o morador, menos carga para a sua equipa.</p>
                      </div>
                    </div>
                  </div>
                  <div className="pn-im">
                    <div className="pn-ph">
                      <img src="/assets/perfis-administradora.jpg" alt="Gestor angolano da administradora trabalhando no portátil" width="441" height="478" draggable={false} />
                    </div>
                  </div>
                </article>

                <article className="pf-pn pf-c1" role="tabpanel" aria-label="Condomínio">
                  <div className="pn-tx">
                    <span className="pn-eb">
                      <i>
                        <svg className="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                          <rect width="16" height="20" x="4" y="2" rx="2" ry="2" /><path d="M9 22v-4h6v4" />
                          <path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" /><path d="M12 10h.01" />
                          <path d="M12 14h.01" /><path d="M16 10h.01" /><path d="M16 14h.01" /><path d="M8 10h.01" /><path d="M8 14h.01" />
                        </svg>
                      </i>
                      <span>Condomínio</span>
                    </span>
                    <h3 className="d4 pn-h">Rotina de síndicos e colaboradores sem planilhas soltas ou grupos informais</h3>
                    <div className="pn-its">
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="m3 15 2 2 4-4" />
                          </svg>
                          <b>Registo único de atividades</b>
                        </span>
                        <p>Funcionários e prestadores registam tudo num só lugar, sem papel nem cadernos avulsos na portaria.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <rect x="16" y="16" width="6" height="6" rx="1" /><rect x="2" y="16" width="6" height="6" rx="1" />
                            <rect x="9" y="2" width="6" height="6" rx="1" /><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" /><path d="M12 12V8" />
                          </svg>
                          <b>Delegação com visibilidade</b>
                        </span>
                        <p>Você delega manutenções de geradores, piscinas e áreas comuns acompanhando o progresso em tempo real.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />
                            <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
                          </svg>
                          <b>Resultados visíveis para todos</b>
                        </span>
                        <p>Partilhe registos do andamento de obras e projetos com moradores e comissão de gestão.</p>
                      </div>
                    </div>
                  </div>
                  <div className="pn-im">
                    <div className="pn-ph">
                      <img src="/assets/perfis-sindico.jpg" alt="Síndico angolano usando o tablet no condomínio" width="441" height="478" draggable={false} />
                    </div>
                  </div>
                </article>

                <article className="pf-pn pf-c2" role="tabpanel" aria-label="Moradores">
                  <div className="pn-tx">
                    <span className="pn-eb">
                      <i>
                        <svg className="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                          <circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" />
                        </svg>
                      </i>
                      <span>Moradores</span>
                    </span>
                    <h3 className="d4 pn-h">O dia a dia no condomínio num único aplicativo</h3>
                    <div className="pn-its">
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M11 20H2" /><path d="M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z" />
                            <path d="M11 4H8a2 2 0 0 0-2 2v14" /><path d="M14 12h.01" /><path d="M22 20h-3" />
                          </svg>
                          <b>Fale direto com a portaria</b>
                        </span>
                        <p>Contacto rápido com a guarita e acompanhamento de avisos da administração sem sair do telemóvel.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                          </svg>
                          <b>Segurança e autonomia</b>
                        </span>
                        <p>Gestão total da sua residência e das autorizações de entrada da família e visitas.</p>
                      </div>
                      <div className="pn-it">
                        <span className="hd">
                          <svg className="ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <rect width="14" height="20" x="5" y="2" rx="2" ry="2" /><path d="M12 18h.01" />
                          </svg>
                          <b>Um app para tudo</b>
                        </span>
                        <p>Pagamento de quotas por Multicaixa Express, reserva de espaços e aviso de encomendas no smartphone.</p>
                      </div>
                    </div>
                  </div>
                  <div className="pn-im">
                    <div className="pn-ph">
                      <img src="/assets/perfis-morador.jpg" alt="Moradora angolana usando o aplicativo no telemóvel" width="441" height="464" draggable={false} />
                    </div>
                  </div>
                </article>
              </div>

              <div className="pf-hint" aria-hidden="true">
                <i /><i /><i />
              </div>
            </div>
          </div>
        </section>

        {/* S03: FECHO COM MINI-RETRATOS ANGOLANOS */}
        <section className="s03 v1 x-pin" id="fecho" data-pin="">
          <div className="x-stk">
            <div className="x-w">
              <div className="fe">
                <div className="fe-in" data-rv="" data-t=".6" role="heading" aria-level={2} aria-label="Administradora, condomínio e moradores: Todos no mesmo ecossistema.">
                  <p className="fe-av" aria-hidden="true">
                    <span className="fe-f fe-a bw" style={{ '--i': '0', width: '88px', height: '88px' }}>
                      <img src="/assets/hero-petal-4.jpg" alt="" width="88" height="88" draggable={false} />
                    </span>
                    <span className="fe-f fe-a bw" style={{ '--i': '1', width: '88px', height: '88px' }}>
                      <img src="/assets/eco-assist.jpg" alt="" width="88" height="88" draggable={false} />
                    </span>
                    <span className="fe-f fe-a bw" style={{ '--i': '2', width: '118px', height: '89px' }}>
                      <img src="/assets/eco-assist-1.jpg" alt="" width="118" height="89" draggable={false} />
                    </span>
                  </p>
                  <p className="d1 fe-l" aria-hidden="true">
                    <span className="bw" style={{ '--i': '3' }}>Administradora,</span>
                    <span className="bw" style={{ '--i': '4' }}>condomínio</span>
                    <span className="bw" style={{ '--i': '5' }}>e</span>
                    <span className="bw" style={{ '--i': '6' }}>moradores:</span>
                  </p>
                  <p className="d1 fe-l fe-p" aria-hidden="true">
                    <span className="bw" style={{ '--i': '7' }}>Todos</span>
                    <span className="bw" style={{ '--i': '8' }}>no</span>
                    <span className="bw" style={{ '--i': '9' }}>mesmo</span>
                    <span className="bw it" style={{ '--i': '10' }}>ecossistema</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* S04: DESAFIOS */}
        <section className="s04 v1 x-pin" id="desafios" data-pin="" data-q="" data-sm="" data-lock="2400" data-show-at=".02" data-keep="">
          <div className="x-stk">
            <div className="x-w de-w">
              <div className="de-hd">
                <div className="de-hi" data-rv="" data-t=".82">
                  <span className="ov1">Vários desafios, um só KONDO</span>
                  <h2 className="d3" aria-label="Sem um ecossistema, você vive pelo menos uma dessas situações:">
                    {['Sem', 'um', 'ecossistema,', 'você', 'vive', 'pelo', 'menos', 'uma', 'dessas', 'situações:'].map((w, i) => (
                      <React.Fragment key={i}>
                        <span className="w" aria-hidden="true"><span>{w}</span></span>
                        {i < 9 ? ' ' : ''}
                      </React.Fragment>
                    ))}
                  </h2>
                </div>
              </div>

              <div className="de-s de-s1">
                <div className="de-i">
                  <svg width="120" height="120" viewBox="0 0 112 112" aria-hidden="true">
                    <path d="M0 58.267C0.452888 97.6043 13.1841 110.903 53.159 111.531H58.3722C98.2968 111.077 111.078 97.8554 111.531 58.267V53.2642C110.958 13.5599 98.1056 0.453929 58.3722 0H53.159C13.3753 0.627774 0.573658 13.811 0.0100644 53.2642V58.267H0Z" fill="#167C80" />
                  </svg>
                  <svg className="ic" width="70" height="70" viewBox="0 0 24 24" style={{ color: '#FFFFFF' }} aria-hidden="true">
                    <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                    <path d="m15 11-6 6" /><path d="m9 11 6 6" />
                  </svg>
                </div>
              </div>

              <div className="de-s de-s2">
                <div className="de-i">
                  <svg width="120" height="120" viewBox="0 0 124 124" aria-hidden="true">
                    <path d="M61.79 123.58C95.9157 123.58 123.58 95.9157 123.58 61.79C123.58 27.6643 95.9157 0 61.79 0C27.6643 0 0 27.6643 0 61.79C0 95.9157 27.6643 123.58 61.79 123.58Z" fill="#142B4A" />
                  </svg>
                  <svg className="ic" width="70" height="70" viewBox="0 0 24 24" style={{ color: '#FFFFFF' }} aria-hidden="true">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    <path d="M12 7v4" /><path d="M12 15h.01" />
                  </svg>
                </div>
              </div>

              <div className="de-s de-s3">
                <div className="de-i">
                  <svg width="162" height="120" viewBox="0 0 124 92" aria-hidden="true">
                    <path d="M64.38 91.69C109.17 91.34 123.58 80.38 123.58 45.52C123.58 10.66 109.17 0.35 64.38 0H59.2C14.28 0.45 0 11.37 0 45.52C0 79.67 14.28 91.24 59.2 91.69H64.38Z" fill="#42B8A5" />
                  </svg>
                  <svg className="ic" width="70" height="70" viewBox="0 0 24 24" style={{ color: '#142B4A' }} aria-hidden="true">
                    <rect width="7" height="7" x="3" y="3" rx="1.5" /><rect width="7" height="7" x="14" y="3" rx="1.5" />
                    <rect width="7" height="7" x="14" y="14" rx="1.5" /><rect width="7" height="7" x="3" y="14" rx="1.5" />
                  </svg>
                </div>
              </div>

              <div className="de-s de-s4">
                <div className="de-i">
                  <svg width="120" height="120" viewBox="0 0 124 124" aria-hidden="true">
                    <path d="M61.79 123.58C95.9157 123.58 123.58 95.9157 123.58 61.79C123.58 27.6643 95.9157 0 61.79 0C27.6643 0 0 27.6643 0 61.79C0 95.9157 27.6643 123.58 61.79 123.58Z" fill="#D7E6F3" />
                  </svg>
                  <svg className="ic" width="72" height="72" viewBox="0 0 24 24" style={{ color: '#142B4A' }} aria-hidden="true">
                    <path d="m14.305 19.53.923-.382" /><path d="m15.228 16.852-.923-.383" /><path d="m16.852 15.228-.383-.923" />
                    <path d="m16.852 20.772-.383.924" /><path d="m19.148 15.228.383-.923" /><path d="m19.53 21.696-.382-.924" />
                    <path d="M2 21a8 8 0 0 1 10.434-7.62" /><path d="m20.772 16.852.924-.383" /><path d="m20.772 19.148.924.383" />
                    <circle cx="10" cy="8" r="5" /><circle cx="18" cy="18" r="3" />
                  </svg>
                </div>
              </div>

              <div className="de-s de-s5">
                <div className="de-i">
                  <svg width="120" height="120" viewBox="0 0 112 112" aria-hidden="true">
                    <path d="M0 58.267C0.452888 97.6043 13.1841 110.903 53.159 111.531H58.3722C98.2968 111.077 111.078 97.8554 111.531 58.267V53.2642C110.958 13.5599 98.1056 0.453929 58.3722 0H53.159C13.3753 0.627774 0.573658 13.811 0.0100644 53.2642V58.267H0Z" fill="#D6F1EC" />
                  </svg>
                  <svg className="ic" width="72" height="72" viewBox="0 0 24 24" style={{ color: '#167C80' }} aria-hidden="true">
                    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />
                    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 16h5v5" />
                  </svg>
                </div>
              </div>

              {[
                { cls: 'r0', left: '420px', k: '0', title: 'Dados conflitantes', words: ['Cadastro', 'desatualizado', 'em', 'várias', 'planilhas', 'diferentes.'] },
                { cls: 'r0', left: '720px', k: '1', title: 'Caos multicanal', words: ['Solicitação', 'do', 'síndico', 'chegando', 'por', 'WhatsApp,', 'e-mail', 'e', 'telemóvel.'] },
                { cls: 'r0', left: '1020px', k: '2', title: 'Um app para cada coisa', words: ['Morador', 'com', 'um', 'app', 'para', 'quotas,', 'outro', 'para', 'portaria', 'e', 'outro', 'para', 'reservas.'] },
                { cls: 'r1', left: '570px', k: '3', title: 'Distorção de papel', words: ['Administradora', 'vista', 'apenas', 'como', '“resolvedora', 'de', 'problemas”.'] },
                { cls: 'r1', left: '870px', k: '4', title: 'Retrabalho sem fim', words: ['Muito', 'tempo', 'para', 'o', 'operacional', 'e', 'pouco', 'tempo', 'para', 'uma', 'atuação', 'mais', 'estratégica.'] },
              ].map((item) => (
                <div key={item.k} className={`de-lb ${item.cls}`} style={{ left: item.left, width: '240px', marginLeft: '-120px', '--k': item.k }}>
                  <b className="lt bw" style={{ '--i': '0' }}>{item.title}</b>
                  <p>
                    {item.words.map((w, idx) => (
                      <React.Fragment key={idx}>
                        <span className="bw" style={{ '--i': String(idx + 1) }}>{w}</span>
                        {idx < item.words.length - 1 ? ' ' : ''}
                      </React.Fragment>
                    ))}
                  </p>
                </div>
              ))}

              <div className="de-end">
                <p className="d1">Todas as soluções estão em um só ecossistema.</p>
                <p className="d1 de-l2">
                  <span>Vem pro</span>
                  <AppIconMark className="de-g" />
                  <span>KONDO</span>
                </p>
                <a href="#" className="x-cta x-cta-w de-cta" onClick={v.openModal}>
                  Quero o KONDO agora
                  <span className="x-cta-a">
                    <ChevronRight />
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* S06: CADASTRO INTEGRADO COM SPLINE ANIMADA */}
        <section className="s06 v1" id="como-funciona" data-prog="" data-o="294" data-l="1564">
          <div className="x-w" style={{ height: '2390px' }}>
            <div className="cd-hd" data-rv="">
              <span className="ov1">Cadastro integrado</span>
              <h2 className="d3">Dados de aplicativo, ERP e portaria se alimentam. O cadastro fica sempre atualizado.</h2>
            </div>

            <svg className="cd-wv" width="39" height="1572" viewBox="-4 -4 39 1572" aria-hidden="true">
              <path
                className="cd-trk"
                d="M0 0 C0 34 31 34 31 68 C31 102 0 102 0 136 C0 170 31 170 31 204 C31 238 0 238 0 272 C0 306 31 306 31 340 C31 374 0 374 0 408 C0 442 31 442 31 476 C31 510 0 510 0 544 C0 578 31 578 31 612 C31 646 0 646 0 680 C0 714 31 714 31 748 C31 782 0 782 0 816 C0 850 31 850 31 884 C31 918 0 918 0 952 C0 986 31 986 31 1020 C31 1054 0 1054 0 1088 C0 1122 31 1122 31 1156 C31 1190 0 1190 0 1224 C0 1258 31 1258 31 1292 C31 1326 0 1326 0 1360 C0 1394 31 1394 31 1428 C31 1462 0 1462 0 1496 C0 1530 31 1530 31 1564"
                fill="none"
                stroke="#D3DFE9"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                className="cd-tr"
                d="M0 0 C0 34 31 34 31 68 C31 102 0 102 0 136 C0 170 31 170 31 204 C31 238 0 238 0 272 C0 306 31 306 31 340 C31 374 0 374 0 408 C0 442 31 442 31 476 C31 510 0 510 0 544 C0 578 31 578 31 612 C31 646 0 646 0 680 C0 714 31 714 31 748 C31 782 0 782 0 816 C0 850 31 850 31 884 C31 918 0 918 0 952 C0 986 31 986 31 1020 C31 1054 0 1054 0 1088 C0 1122 31 1122 31 1156 C31 1190 0 1190 0 1224 C0 1258 31 1258 31 1292 C31 1326 0 1326 0 1360 C0 1394 31 1394 31 1428 C31 1462 0 1462 0 1496 C0 1530 31 1530 31 1564"
                pathLength="1"
                fill="none"
                stroke="#167C80"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            <div className="cd-dot" aria-hidden="true">
              <span className="h" />
              <span className="d" />
            </div>

            <img
              className="ph r1"
              src="/assets/cadastro-administradora.jpg"
              width="496"
              height="382"
              alt="Gestora angolana da administradora trabalhando no portátil"
              draggable={false}
              style={{ left: '852px', top: '366px', width: '496px', height: '382px' }}
            />
            <div className="row rw r1" style={{ left: '90px', top: '357px', width: '480px' }}>
              <span className="tag">
                <i style={{ background: '#D7E6F3' }}>
                  <svg className="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M10 12h4" /><path d="M10 8h4" /><path d="M14 21v-3a2 2 0 0 0-4 0v3" />
                    <path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />
                    <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
                  </svg>
                </i>
                Administradora
              </span>
              <p className="d4">Recebe pedidos de atualização diretamente no sistema sem planilhas pelo meio.</p>
            </div>

            <img
              className="ph r2"
              src="/assets/cadastro-morador.jpg"
              width="447"
              height="478"
              alt="Casal angolano de moradores atualizando o cadastro pelo telemóvel"
              draggable={false}
              style={{ left: '104px', top: '813px', width: '447px', height: '478px' }}
            />
            <div className="row rw r2" style={{ left: '852px', top: '852px', width: '540px' }}>
              <span className="tag">
                <i style={{ background: '#D6F1EC' }}>
                  <svg className="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" />
                  </svg>
                </i>
                Morador
              </span>
              <p className="d4">Atualiza os próprios dados, a família, a viatura e os visitantes autorizados pelo app.</p>
            </div>

            <img
              className="ph r3"
              src="/assets/eco-access.jpg"
              width="460"
              height="483"
              alt="Controlo de acesso facial em tempo real na portaria em Luanda"
              draggable={false}
              style={{ left: '869px', top: '1364px', width: '460px', height: '483px' }}
            />
            <div className="row rw r3" style={{ left: '90px', top: '1424px', width: '480px' }}>
              <span className="tag">
                <i style={{ background: '#CBE7E8' }}>
                  <svg className="ic" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                    <rect width="16" height="20" x="4" y="2" rx="2" ry="2" /><path d="M9 22v-4h6v4" />
                    <path d="M8 6h.01" /><path d="M16 6h.01" /><path d="M12 6h.01" /><path d="M12 10h.01" />
                    <path d="M12 14h.01" /><path d="M16 10h.01" /><path d="M16 14h.01" /><path d="M8 10h.01" /><path d="M8 14h.01" />
                  </svg>
                </i>
                Condomínio
              </span>
              <p className="d4">Recebe os dados em tempo real pelo KONDO Síndico e garante segurança total no controlo de acesso.</p>
            </div>

            <div className="cd-end" data-rv="">
              <span className="cd-lk" aria-hidden="true">
                <svg width="80" height="80" viewBox="0 0 112 112" aria-hidden="true">
                  <path d="M0 58.267C0.452888 97.6043 13.1841 110.903 53.159 111.531H58.3722C98.2968 111.077 111.078 97.8554 111.531 58.267V53.2642C110.958 13.5599 98.1056 0.453929 58.3722 0H53.159C13.3753 0.627774 0.573658 13.811 0.0100644 53.2642V58.267H0Z" fill="#142B4A" />
                </svg>
                <svg className="ic" width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </span>
              <h3 className="d4">Agilidade e segurança</h3>
              <span className="d4 cd-pl" data-rv="pop" data-d="4">100% integradas</span>
              <a href="#" className="x-cta x-cta-w cd-cta" onClick={v.openModal}>
                Quero o KONDO agora
                <span className="x-cta-a">
                  <ChevronRight />
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* SG4: SEGURANÇA DE BANCO */}
        <section className="sg4" id="seguranca">
          <div className="x-w">
            <div className="band">
              <div className="in">
                <span className="ov1" data-rv="" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#42B8A5' }}>
                  <svg className="ic" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  Segurança
                </span>
                <h2 className="d1">
                  <span data-rv="" data-d="0">Segurança</span>
                  <span data-rv="" data-d="1">de</span>
                  <span data-rv="" data-d="2">banco</span>
                  <span className="tile" data-rv="pop" data-d="8" aria-hidden="true">
                    <svg width="48" height="48" viewBox="0 0 24 24" className="ic" style={{ strokeWidth: '2' }}>
                      <path className="cn cn1" d="M3 7V5a2 2 0 0 1 2-2h2" />
                      <path className="cn cn2" d="M17 3h2a2 2 0 0 1 2 2v2" />
                      <path className="cn cn3" d="M21 17v2a2 2 0 0 1-2 2h-2" />
                      <path className="cn cn4" d="M7 21H5a2 2 0 0 1-2-2v-2" />
                      <g className="fc">
                        <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                        <path d="M9 9h.01" />
                        <path d="M15 9h.01" />
                      </g>
                    </svg>
                    <span className="ok">
                      <svg className="ic" width="18" height="18" viewBox="0 0 24 24" style={{ strokeWidth: '3' }} aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </span>
                  </span>
                  <span data-rv="" data-d="3">na</span>
                  <span data-rv="" data-d="4">validação</span>
                  <span data-rv="" data-d="5">de</span>
                  <span data-rv="" data-d="6">identidade</span>
                </h2>
                <p className="p6" data-rv="" data-d="6" style={{ width: '760px', color: '#CBE7E8' }}>
                  Autenticação com biometria facial como prova de vida e validação de Bilhete de Identidade garante cadastro único sempre em dia em todos os condomínios em que cada pessoa tem acesso.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* S08: ECOSSISTEMA (4 CARDS CLICÁVEIS) */}
        <section className="s08 v1" id="ecossistema">
          <div className="x-w">
            <div className="ec-hd" data-rv="">
              <span className="ov1">Família de Produtos KONDO</span>
              <h2 className="d3">6 módulos integrados numa plataforma multi-condomínio</h2>
              <p className="p6">
                KONDO Admin, Síndico, Morador, Pay, Access e Services ligados nativamente.
                <br />
                Cada administradora configura os seus condomínios com isolamento total.
              </p>
            </div>

            <article data-rv="" data-d="1" className="card" style={{ left: '48px', top: '300px', height: '400px' }} onClick={v.eco0}>
              <div className="txt" style={{ top: '40px', width: '280px' }}>
                <AppIconMark className="ai" />
                <span className="ov2">Para o morador</span>
                <h3 className="d4">KONDO Morador</h3>
                <p className="b1" style={{ width: '300px' }}>
                  Aplicativo dos residentes: quotas em Kwanzas via KONDO Pay, reservas, assembleias, encomendas e portaria.
                </p>
              </div>
              <EcoAppCardMockup style={{ left: '374px', top: '15px', width: '238px', height: '385px' }} />
              <a href="#" className="plus" aria-label="Conhecer o KONDO Morador" onClick={v.eco0}>
                <PlusIcon />
              </a>
            </article>

            <article data-rv="" data-d="3" className="card" style={{ left: '736px', top: '300px', height: '400px' }} onClick={v.eco1}>
              <div className="txt" style={{ top: '40px', width: '560px' }}>
                <span className="ov2">Para os funcionários</span>
                <h3 className="d4">KONDO Admin &amp; Síndico</h3>
                <p className="b1" style={{ width: '540px' }}>
                  Administração central multiempresa (KONDO Admin) e gestão operacional dos condomínios (KONDO Síndico) num só portal.
                </p>
              </div>
              <EcoPlusCardMockup style={{ left: '119px', bottom: '-66px', width: '496px', height: '268px' }} />
              <a href="#" className="plus" aria-label="Conhecer o KONDO Admin & Síndico" onClick={v.eco1}>
                <PlusIcon />
              </a>
            </article>

            <article data-rv="" data-d="1" className="card" style={{ left: '48px', top: '732px', height: '300px' }} onClick={v.eco2}>
              <div className="txt" style={{ top: '36px', width: '330px' }}>
                <span className="er">
                  <AccessIconMark />
                  <span className="ov2">Controlo de acesso</span>
                </span>
                <h3 className="d4">KONDO Access</h3>
                <p className="b1" style={{ width: '320px' }}>
                  Equipamentos de acesso conectados ao sistema, sem necessidade de troca de hardware.
                </p>
              </div>
              <img
                className="im ang-sq-img"
                src="/assets/eco-access.jpg"
                alt="Morador angolano a liberar a entrada pelo reconhecimento facial"
                width="225"
                height="225"
                style={{ left: '386px', top: '37px', width: '225px', height: '225px' }}
              />
              <a href="#" className="plus" aria-label="Conhecer o KONDO Access" onClick={v.eco2}>
                <PlusIcon />
              </a>
            </article>

            <article data-rv="" data-d="3" className="card" style={{ left: '736px', top: '732px', height: '300px' }} onClick={v.eco3}>
              <div className="txt" style={{ top: '36px', width: '330px' }}>
                <span className="er">
                  <AssistIconMark />
                  <span className="ov2">Serviços, fornecedores & IA</span>
                </span>
                <h3 className="d4">KONDO Services</h3>
                <p className="b1" style={{ width: '320px' }}>
                  Rede verificada de serviços e fornecedores em Angola + atendimento inteligente com IA no WhatsApp.
                </p>
              </div>
              <img
                className="im ang-sq-img"
                src="/assets/eco-assist.jpg"
                alt="Moradora angolana a conversar com o assistente do condomínio pelo telemóvel"
                width="225"
                height="225"
                style={{ left: '386px', top: '37px', width: '225px', height: '225px' }}
              />
              <a href="#" className="plus" aria-label="Conhecer o KONDO Services" onClick={v.eco3}>
                <PlusIcon />
              </a>
            </article>
          </div>
        </section>

        {/* S10: KONDO AI (CHAT ANIMADO) */}
        <section className="s10 v6" id="kondo-ai">
          <div className="x-w" />
          <div className="ai-box" data-rv="">
            <div className="ai-bg">
              <div className="ai-glow" />
            </div>
            <div className="ai-w">
              <div className="ai-tx">
                <AiBadgeLogo className="ai-lg" size={96} />
                <p className="d3 ai-t">
                  Deixe a <b>IA da KONDO</b> organizar
                  <br />
                  os documentos do condomínio
                  <br />
                  e atender o morador por você.
                </p>
                <p className="p6 ai-s">Menos perguntas repetidas, mais tempo para o que só você resolve.</p>
              </div>

              <div className="ai-g" data-rv="" data-d="3">
                <div className="ph2">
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
                          <span className="gc-cd">
                            <i />
                            KONDO • Gestão Inteligente
                          </span>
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
                                Esta conversa usa Inteligência Artificial da KONDO para esclarecer dúvidas sobre as normas e regulamentos do seu condomínio. Pergunte o que precisar!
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
                                Pelo regulamento interno, o salão de festas e a zona de lazer podem ser reservados aos domingos, das 10h às 22h, com pelo menos 48 horas de antecedência, direto pelo app.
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
            </div>
          </div>
        </section>

        {/* S09: MARKETPLACE ANGOLA */}
        <section className="s09 mk6" id="marketplace">
          <div className="x-w">
            <div className="hd" data-rv="">
              <span className="ov1">KONDO Services &amp; Marketplace</span>
              <h2 className="d3">Vá além do básico</h2>
            </div>

            <div className="band">
              <div className="inf mk6b" data-inf="44" data-inf-hover="0.25" data-rv="fade" data-d="2" role="region" aria-label="Parceiros do Marketplace em Angola">
                <div className="inf-t">
                  <div className="inf-g">
                    {ANGOLAN_PARTNERS.map((p) => (
                      <AngolanPartnerTile key={`a-${p.name}`} partner={p} />
                    ))}
                  </div>
                  <div className="inf-g" aria-hidden="true">
                    {ANGOLAN_PARTNERS.map((p) => (
                      <AngolanPartnerTile key={`b-${p.name}`} partner={p} />
                    ))}
                  </div>
                </div>
                <span className="inf-bl l" aria-hidden="true"><i /><i /><i /><i /></span>
                <span className="inf-bl r" aria-hidden="true"><i /><i /><i /><i /></span>
              </div>
            </div>

            <div className="mk-tx" data-rv="">
              <p className="p6 tx">
                A experiência do morador ganha ainda mais qualidade quando você ativa parcerias com os maiores nomes de Angola em soluções para a vida em condomínio: internet fibra, energia, entregas, serviços residenciais e facilidades no mesmo app onde já resolve quotas Multicaixa, reservas e portaria.
              </p>
              <a href="#" className="x-cta x-cta-w mk-cta" onClick={v.openModal}>
                Quero o KONDO agora
                <span className="x-cta-a">
                  <ChevronRight />
                </span>
              </a>
            </div>

            <div data-rv="" data-d="1" className="mc" style={{ left: '48px', background: '#F4F7FA' }}>
              <MarketplaceCardMockup variant="servicos" />
            </div>
            <div data-rv="" data-d="3" className="mc" style={{ left: '506.67px', background: '#F4F7FA' }}>
              <MarketplaceCardMockup variant="parceiros" />
            </div>
            <div data-rv="" data-d="5" className="mc" style={{ left: '965.33px', background: '#F4F7FA' }}>
              <MarketplaceCardMockup variant="pagina" />
            </div>

            <p data-rv="" data-d="1" className="cap" style={{ left: '48px', margin: '0' }}>
              <b>Parceiros verificados</b>
              <span>Empresas angolanas já integradas, de acordo com a necessidade de cada condomínio.</span>
            </p>
            <p data-rv="" data-d="3" className="cap" style={{ left: '506.67px', margin: '0' }}>
              <b>Integre os seus parceiros</b>
              <span>Conecte prestadores homologados em Angola e personalize a vitrine de serviços do KONDO Services.</span>
            </p>
            <p data-rv="" data-d="5" className="cap" style={{ left: '965.33px', margin: '0' }}>
              <b>Contratação simples</b>
              <span>Poucos toques, dentro do app do morador, com pagamento facilitado e segurança total.</span>
            </p>
          </div>
        </section>

        {/* S11: RESULTADOS / NÚMEROS */}
        <section className="s11 nm6" id="numeros">
          <div className="x-w">
            <div className="hd" data-rv="">
              <span className="ov1">Resultados</span>
              <h2 className="d3">Os números falam por si</h2>
              <a href="#" className="x-cta x-cta-w nm-cta" onClick={v.openModal}>
                Quero o KONDO agora
                <span className="x-cta-a">
                  <ChevronRight />
                </span>
              </a>
            </div>

            <svg data-rv="pop" data-d="1" width="380" height="380" viewBox="0 0 124 124" style={{ position: 'absolute', left: '69px', top: '350px' }} aria-hidden="true">
              <path d="M61.79 123.58C95.9157 123.58 123.58 95.9157 123.58 61.79C123.58 27.6643 95.9157 0 61.79 0C27.6643 0 0 27.6643 0 61.79C0 95.9157 27.6643 123.58 61.79 123.58Z" fill="#42B8A5" />
            </svg>
            <svg data-rv="pop" data-d="5" width="558" height="414" viewBox="0 0 124 92" style={{ position: 'absolute', left: '793px', top: '335px' }} aria-hidden="true">
              <path d="M64.38 91.69C109.17 91.34 123.58 80.38 123.58 45.52C123.58 10.66 109.17 0.35 64.38 0H59.2C14.28 0.45 0 11.37 0 45.52C0 79.67 14.28 91.24 59.2 91.69H64.38Z" fill="#142B4A" />
            </svg>
            <svg data-rv="pop" data-d="3" width="420" height="420" viewBox="0 0 112 112" style={{ position: 'absolute', left: '401px', top: '330px' }} aria-hidden="true">
              <path d="M0 58.267C0.452888 97.6043 13.1841 110.903 53.159 111.531H58.3722C98.2968 111.077 111.078 97.8554 111.531 58.267V53.2642C110.958 13.5599 98.1056 0.453929 58.3722 0H53.159C13.3753 0.627774 0.573658 13.811 0.0100644 53.2642V58.267H0Z" fill="#167C80" />
            </svg>

            <div data-rv="fade" data-d="4" className="num" style={{ left: '69px', top: '350px', width: '380px', height: '380px' }}>
              <b data-rv="fade" data-d="5" data-count="180" data-pre="+" data-suf="" style={{ color: '#142B4A' }}>+180</b>
              <span style={{ width: '240px', color: '#142B4A' }}>condomínios e administradoras em Angola conectados</span>
            </div>

            <div data-rv="fade" data-d="8" className="num" style={{ left: '793px', top: '335px', width: '558px', height: '414px' }}>
              <b data-rv="fade" data-d="8" data-count="45" data-pre="+" data-suf=" mil" style={{ color: '#FFFFFF' }}>+45 mil</b>
              <span style={{ width: '420px', color: '#F4F7FA' }}>famílias angolanas com rotina digitalizada</span>
            </div>

            <div data-rv="fade" data-d="6" className="num" style={{ left: '401px', top: '330px', width: '420px', height: '420px' }}>
              <b data-rv="fade" data-d="7" data-count="1200" data-pre="+" data-suf="" style={{ color: '#FFFFFF' }}>+1.200</b>
              <span style={{ width: '250px', color: '#F4F7FA' }}>blocos e torres com gestão digital ativa</span>
            </div>
          </div>
        </section>

        {/* S12: DEPOIMENTOS */}
        <section className="s12 dp6" id="depoimentos">
          <div className="x-w">
            <h2 data-rv="" className="d3">Quem usa a KONDO recomenda</h2>

            <div data-rv="" data-d="1" className="cd rt" style={{ left: '48px', top: '186px', width: '426.67px', height: '424px' }}>
              <span className="n">4,8</span>
              <span className="st" role="img" aria-label="5 estrelas">
                <StarIcon /><StarIcon /><StarIcon /><StarIcon /><StarIcon />
              </span>
              <span className="lb">nota do app no Google Play</span>
              <span className="stores">
                <a href="#contato" onClick={v.openModal}><AppStoreBadge /></a>
                <a href="#contato" onClick={v.openModal}><GooglePlayBadge /></a>
              </span>
            </div>

            <div data-rv="" data-d="2" className="cd tm" style={{ left: '506.67px', top: '186px', width: '885.33px', height: '424px' }}>
              <QuoteMarkSvg />
              <p className="d4 q">“Migrar a nossa carteira multi-condomínio para a KONDO foi a melhor decisão da nossa equipa.”</p>
              <p className="bd">
                “A experiência com o KONDO Admin e KONDO Pay é extraordinária. Antes perdíamos horas entre grupos de WhatsApp e folhas de cálculo para conciliar quotas em Kwanzas e autorizações da portaria — hoje tudo funciona em segundos com Multicaixa Express e reconhecimento facial.”
              </p>
              <div className="who">
                <span className="who-badge" style={{ background: '#142B4A', color: '#42B8A5' }}>LG</span>
                <span>
                  <b>Mateus Cassule</b>
                  <span>Diretor Comercial • Luanda Gestão Imobiliária</span>
                </span>
              </div>
            </div>

            <div data-rv="" data-d="1" className="cd tm" style={{ left: '48px', top: '642px', width: '885.33px', height: '392px' }}>
              <QuoteMarkSvg />
              <p className="d4 q">“O KONDO Morador e o KONDO Síndico transformaram a rotina dos nossos condomínios em Luanda.”</p>
              <p className="bd">
                “Os moradores adoram poder reservar o salão de festas, consultar a prestação de contas transparente e autorizar visitas pelo telemóvel. A nossa equipa poupou mais de metade do tempo no atendimento diário.”
              </p>
              <div className="who">
                <span className="who-badge" style={{ background: '#167C80', color: '#FFFFFF' }}>KA</span>
                <span>
                  <b>Celma Domingos</b>
                  <span>Gestora de Condomínios • Kilamba Assessoria Condominial</span>
                </span>
              </div>
            </div>

            <div data-rv="" data-d="2" className="cd ph" style={{ left: '965.33px', top: '642px', width: '426.67px', height: '392px' }}>
              <img
                src="/assets/administradora-gestao.jpg"
                alt="Equipa angolana de gestão condominial usando a plataforma KONDO no portátil"
                style={{ objectPosition: '84% 25%' }}
              />
            </div>
          </div>
        </section>

        {/* S13: MOSAICO FINAL DE 8 FOTOS ANGOLANAS */}
        <section className="s13 x-pin" id="contato" data-pin="">
          <div className="x-stk">
            <div className="stg">
              <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
                <defs>
                  <clipPath id="ctc-w" clipPathUnits="objectBoundingBox">
                    <path d="M 0.52096 1.00000 C 0.88340 0.99618 1.00000 0.87665 1.00000 0.49646 C 1.00000 0.11626 0.88340 0.00382 0.52096 0.00000 H 0.47904 C 0.11555 0.00491 0.00000 0.12400 0.00000 0.49646 C 0.00000 0.86891 0.11555 0.99509 0.47904 1.00000 H 0.52096 Z" />
                  </clipPath>
                  <clipPath id="ctc-b" clipPathUnits="objectBoundingBox">
                    <path d="M 0.00000 0.52243 C 0.00406 0.87513 0.11821 0.99437 0.47663 1.00000 H 0.52337 C 0.88134 0.99593 0.99594 0.87738 1.00000 0.52243 V 0.47757 C 0.99486 0.12158 0.87963 0.00407 0.52337 0.00000 H 0.47663 C 0.11992 0.00563 0.00514 0.12383 0.00009 0.47757 V 0.52243 H 0.00000 Z" />
                  </clipPath>
                </defs>
              </svg>

              <div className="cf w f1"><img src="/assets/cadastro-morador.jpg" alt="Casal angolano de moradores" style={{ objectPosition: '50% 25%' }} draggable={false} /></div>
              <div className="cf w f2"><img src="/assets/cadastro-administradora.jpg" alt="Gestora angolana trabalhando no portátil" style={{ objectPosition: '60% 25%' }} draggable={false} /></div>
              <div className="cf b f3"><img src="/assets/hero-petal-1.jpg" alt="Moradora angolana usando o app em casa" style={{ objectPosition: '50% 20%' }} draggable={false} /></div>
              <div className="cf b aL f4"><img src="/assets/hero-petal-2.jpg" alt="Gestor angolano sorridente no escritório" style={{ objectPosition: '50% 20%' }} draggable={false} /></div>
              <div className="cf b aR f5"><img src="/assets/perfis-sindico.jpg" alt="Síndico angolano com tablet" style={{ objectPosition: '50% 18%' }} draggable={false} /></div>
              <div className="cf w f6"><img src="/assets/hero-petal-3.jpg" alt="Moradora angolana usando o KONDO Morador" style={{ objectPosition: '50% 22%' }} draggable={false} /></div>
              <div className="cf b f7"><img src="/assets/hero-petal-5.jpg" alt="Morador angolano usando o telemóvel" style={{ objectPosition: '50% 20%' }} draggable={false} /></div>
              <div className="cf w f8"><img src="/assets/eco-assist.jpg" alt="Moradora angolana sorridente no sofá" style={{ objectPosition: '50% 20%' }} draggable={false} /></div>

              <div className="ct">
                <h2 className="d1">
                  Fale com um especialista e
                  <br />
                  vem para a{' '}
                  <BrandWordmark
                    color="#142B4A"
                    className="lg"
                    style={{ height: '1em', width: 'auto', display: 'inline-block', verticalAlign: '-0.22em' }}
                  />
                </h2>
                <a href="#" className="x-cta x-cta-w ct-cta" onClick={v.openModal}>
                  Quero o KONDO agora
                  <span className="x-cta-a">
                    <ChevronRight />
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>
        <div className="s13-sp" aria-hidden="true" />

        {/* FOOTER */}
        <footer className="ft6">
          <div className="x-w">
            <BrandWordmark color="#FFFFFF" className="lg" height={52} showTagline />

            <div className="col" style={{ left: '48px' }}>
              <span className="lb">Nesta página</span>
              <nav className="nv" aria-label="Nesta página">
                <a href="#administradora">Gestão conectada</a>
                <a href="#ecossistema">Soluções</a>
                <a href="#perfis">Perfis</a>
                <a href="#marketplace">Marketplace</a>
                <a href="#desafios">Um só KONDO</a>
                <a href="#numeros">Resultados</a>
              </nav>
            </div>

            <div className="col" style={{ left: '508px', width: '340px' }}>
              <span className="lb">Ecossistema Angola</span>
              <p style={{ marginTop: '21px' }}>
                KONDO — Gestão Inteligente de Comunidades. Plataforma multiempresa com Admin, Síndico, Morador, Pay, Access e Services.
              </p>
              <a href="#" onClick={v.openModal} className="lk" style={{ marginTop: '18px' }}>
                Agendar demonstração em Luanda
                <svg className="ic" width="18" height="18" viewBox="0 0 24 24" style={{ strokeWidth: '1.75' }} aria-hidden="true">
                  <path d="M7 7h10v10" /><path d="M7 17 17 7" />
                </svg>
              </a>

              <span className="lb" style={{ marginTop: '43px' }}>Siga a KONDO</span>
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

            <div className="col" style={{ left: '965px', width: '380px' }}>
              <span className="lb">Fale connosco</span>
              <a href="#" onClick={v.openModal} className="lk" style={{ marginTop: '21px' }}>
                Central de apoio Luanda
                <svg className="ic" width="18" height="18" viewBox="0 0 24 24" style={{ strokeWidth: '1.75' }} aria-hidden="true">
                  <path d="M7 7h10v10" /><path d="M7 17 17 7" />
                </svg>
              </a>
              <br />
              <a href="mailto:ola@kondo.co.ao" className="lk" style={{ marginTop: '21px' }}>
                ola@kondo.co.ao
              </a>

              <span className="lb" style={{ marginTop: '43px' }}>Baixe o app</span>
              <p style={{ marginTop: '18px' }}>
                O app do morador está disponível
                <br />
                para Android e iOS em Angola.
              </p>
              <span className="bg">
                <a href="#" onClick={v.openModal}><AppStoreBadge /></a>
                <a href="#" onClick={v.openModal}><GooglePlayBadge /></a>
              </span>
            </div>

            <span className="dv" aria-hidden="true" />

            <div className="ini">
              <span className="lb">Uma iniciativa</span>
              <span style={{ position: 'absolute', left: '145px', color: '#FFFFFF', fontFamily: 'var(--font-title)', fontWeight: 700, fontSize: '18px', letterSpacing: '-0.02em', opacity: 0.9 }}>
                KONDO Pay
              </span>
              <span style={{ position: 'absolute', left: '345px', color: '#FFFFFF', fontFamily: 'var(--font-title)', fontWeight: 700, fontSize: '18px', letterSpacing: '-0.02em', opacity: 0.9 }}>
                KONDO Access
              </span>
              <span style={{ position: 'absolute', left: '515px', color: '#FFFFFF', fontFamily: 'var(--font-title)', fontWeight: 700, fontSize: '18px', letterSpacing: '-0.02em', opacity: 0.9 }}>
                KONDO Services
              </span>
            </div>
          </div>

          <div className="bb">
            <div className="in">
              <span>
                Copyright © 2026 KONDO — Gestão Inteligente de Comunidades • Luanda, Angola. Todos os direitos reservados.
              </span>
              <nav aria-label="Documentos">
                <a href="#topo" onClick={v.openModal}>Políticas de privacidade</a>
                <span aria-hidden="true">•</span>
                <a href="#topo" onClick={v.openModal}>Termos de uso</a>
              </nav>
            </div>
          </div>
        </footer>
      </div>

      <ContactModal v={v} isMobile={false} />
      <EcoDetailModal v={v} isMobile={false} />
    </>
  );
}
