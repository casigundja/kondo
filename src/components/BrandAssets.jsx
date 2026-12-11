import React from 'react';

export function GlobalClipPaths() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
      <defs>
        <clipPath id="ang-sq" clipPathUnits="objectBoundingBox">
          <path d="M 0.00000 0.52243 C 0.00406 0.87513 0.11821 0.99437 0.47663 1.00000 H 0.52337 C 0.88134 0.99593 0.99594 0.87738 1.00000 0.52243 V 0.47757 C 0.99486 0.12158 0.87963 0.00407 0.52337 0.00000 H 0.47663 C 0.11992 0.00563 0.00514 0.12383 0.00009 0.47757 V 0.52243 H 0.00000 Z" />
        </clipPath>
        <clipPath id="ang-wide" clipPathUnits="objectBoundingBox">
          <path d="M 0.52096 1.00000 C 0.88340 0.99618 1.00000 0.87665 1.00000 0.49646 C 1.00000 0.11626 0.88340 0.00382 0.52096 0.00000 H 0.47904 C 0.11555 0.00491 0.00000 0.12400 0.00000 0.49646 C 0.00000 0.86891 0.11555 0.99509 0.47904 1.00000 H 0.52096 Z" />
        </clipPath>
      </defs>
    </svg>
  );
}

export function BrandWordmark({ color = '#142B4A', className = '', style = {}, height = 30, showTagline = false }) {
  const isLight = color === '#FFFFFF' || color.toLowerCase() === '#fff';
  return (
    <svg
      className={className}
      style={{ height: `${height}px`, width: 'auto', display: 'block', ...style }}
      viewBox={showTagline ? '0 0 280 72' : '0 0 232 64'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="KONDO — Gestão Inteligente de Comunidades"
    >
      <g transform={showTagline ? 'translate(2, 4)' : 'translate(0, 0)'}>
        <path
          d="M9 56V29C9 16.2975 19.2975 6 32 6C44.7025 6 55 16.2975 55 29V56H47.5V29C47.5 20.4396 40.5604 13.5 32 13.5C23.4396 13.5 16.5 20.4396 16.5 29V56H9Z"
          fill={isLight ? '#FFFFFF' : '#142B4A'}
        />
        <path d="M28.25 39H35.75V48.5H55V56H28.25V39Z" fill={isLight ? '#42B8A5' : '#167C80'} />
        <path d="M21.2 33.2L32 22.4L42.8 33.2L37.5 38.5L32 33L26.5 38.5L21.2 33.2Z" fill="#42B8A5" />
      </g>
      <text
        x={showTagline ? '76' : '70'}
        y={showTagline ? '42' : '44'}
        fill={isLight ? '#FFFFFF' : '#142B4A'}
        fontFamily="'Manrope', system-ui, sans-serif"
        fontWeight="800"
        fontSize={showTagline ? '34' : '36'}
        letterSpacing="2.4"
      >
        KONDO
      </text>
      {showTagline && (
        <text
          x="77"
          y="57"
          fill={isLight ? '#42B8A5' : '#167C80'}
          fontFamily="'Manrope', system-ui, sans-serif"
          fontWeight="700"
          fontSize="8.6"
          letterSpacing="1.45"
        >
          GESTÃO INTELIGENTE DE COMUNIDADES
        </text>
      )}
    </svg>
  );
}

export function AppIconMark({ className = '', style = {} }) {
  return (
    <svg
      className={className}
      style={style}
      width="112"
      height="112"
      viewBox="0 0 112 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Símbolo oficial KONDO"
    >
      <path
        d="M0 58.267C0.452888 97.6043 13.1841 110.903 53.159 111.531H58.3722C98.2968 111.077 111.078 97.8554 111.531 58.267V53.2642C110.958 13.5599 98.1056 0.453929 58.3722 0H53.159C13.3753 0.627774 0.573658 13.811 0.0100644 53.2642V58.267H0Z"
        fill="#142B4A"
      />
      <g transform="translate(18, 17) scale(1.18)">
        <path
          d="M9 56V29C9 16.2975 19.2975 6 32 6C44.7025 6 55 16.2975 55 29V56H47.5V29C47.5 20.4396 40.5604 13.5 32 13.5C23.4396 13.5 16.5 20.4396 16.5 29V56H9Z"
          fill="#FFFFFF"
        />
        <path d="M28.25 39H35.75V48.5H55V56H28.25V39Z" fill="#42B8A5" />
        <path d="M21.2 33.2L32 22.4L42.8 33.2L37.5 38.5L32 33L26.5 38.5L21.2 33.2Z" fill="#42B8A5" />
      </g>
    </svg>
  );
}

export function AccessIconMark({ className = '', style = {} }) {
  return (
    <svg className={className} style={style} viewBox="0 0 514 382" fill="none" aria-hidden="true">
      <path
        d="M255.393 0C451.706 0 513.514 44.6099 513.514 191.933C513.514 339.255 451.681 381.137 255.393 381.137C59.1044 381.137 0 336.877 0 191.933C0 46.9881 61.808 0 255.393 0Z"
        fill="#142B4A"
      />
      <path
        d="M159.289 119.736C159.289 52.4955 181.444 31.3171 254.542 31.3171C327.64 31.3171 348.443 52.4955 348.443 119.736C348.443 186.976 326.489 207.203 254.542 207.203C182.595 207.203 159.289 186.025 159.289 119.736Z"
        fill="#FFFFFF"
      />
      <path
        d="M82.686 292.017C82.686 253.315 122.765 241.124 255.093 241.124C387.42 241.124 425.046 253.315 425.046 292.017C425.046 330.168 385.292 349.794 255.093 349.794C122.765 349.794 82.686 330.168 82.686 292.017Z"
        fill="#42B8A5"
      />
    </svg>
  );
}

export function AssistIconMark({ className = '', style = {} }) {
  return (
    <svg className={className} style={style} viewBox="0 0 514 382" fill="none" aria-hidden="true">
      <path
        d="M255.393 0C451.706 0 513.514 44.61 513.514 191.933C513.514 339.256 451.681 381.137 255.393 381.137C59.1044 381.137 0 336.877 0 191.933C0 46.9882 61.833 0 255.393 0Z"
        fill="#167C80"
      />
      <path
        d="M380.386 304.459C356.88 304.459 342.335 301.806 334.6 296.123C327.816 291.116 324.787 281.904 324.787 266.208C324.787 264.731 324.812 263.279 324.887 261.877C325.237 253.741 321.232 246.056 314.398 241.675C310.668 239.297 306.412 238.095 302.131 238.095C298.551 238.095 294.946 238.946 291.642 240.648C273.192 250.211 244.879 254.467 199.844 254.467C103.289 254.467 76.8286 235.517 76.8286 166.299C76.8286 97.0807 103.264 76.6782 199.844 76.6782C250.912 76.6782 283.03 83.0367 300.904 96.6801C311.794 104.991 324.286 120.412 324.286 166.274C324.286 180.192 322.984 192.333 320.431 202.347C318.453 210.082 320.681 218.293 326.314 223.976C330.644 228.357 336.502 230.735 342.51 230.735C344.288 230.735 346.09 230.535 347.868 230.084C355.903 228.132 366.543 227.205 380.411 227.205C404.268 227.205 419.013 229.884 426.824 235.667C433.883 240.874 436.762 249.735 436.762 266.183C436.762 292.768 431.43 304.434 380.436 304.434L380.386 304.459Z"
        fill="#FFFFFF"
      />
      <circle cx="146" cy="204" r="16" fill="#42B8A5" />
      <circle cx="200" cy="204" r="16" fill="#42B8A5" />
      <circle cx="255" cy="204" r="16" fill="#42B8A5" />
    </svg>
  );
}

export function AiBadgeLogo({ className = 'ai-lg', size = 96 }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 114 114"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="KONDO AI"
    >
      <defs>
        <linearGradient id="kondoAiGrad" x1="10" y1="104" x2="112" y2="2" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="0.45" stopColor="#42B8A5" />
          <stop offset="1" stopColor="#A7EAE0" />
        </linearGradient>
      </defs>
      <circle cx="57" cy="57" r="52" stroke="url(#kondoAiGrad)" strokeWidth="4" fill="rgba(255,255,255,0.06)" />
      <g transform="translate(23, 24) scale(1.06)">
        <path d="M9 56V29C9 16.2975 19.2975 6 32 6C44.7025 6 55 16.2975 55 29V56H47.5V29C47.5 20.4396 40.5604 13.5 32 13.5C23.4396 13.5 16.5 20.4396 16.5 29V56H9Z" fill="url(#kondoAiGrad)" />
        <path d="M28.25 39H35.75V48.5H55V56H28.25V39Z" fill="#42B8A5" />
        <path d="M21.2 33.2L32 22.4L42.8 33.2L37.5 38.5L32 33L26.5 38.5L21.2 33.2Z" fill="#42B8A5" />
      </g>
      {/* Sparkles */}
      <path
        d="M96 6L99 17L110 20L99 23L96 34L93 23L82 20L93 17L96 6Z"
        fill="url(#kondoAiGrad)"
      />
      <path
        d="M84 3L85.5 8.5L91 10L85.5 11.5L84 17L82.5 11.5L77 10L82.5 8.5L84 3Z"
        fill="#42B8A5"
      />
    </svg>
  );
}

export function AiChatAvatar({ className = 'gc-av' }) {
  return (
    <svg className={className} viewBox="0 0 114 114" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="kondoAvGrad" x1="10" y1="104" x2="112" y2="2" gradientUnits="userSpaceOnUse">
          <stop stopColor="#42B8A5" />
          <stop offset="0.55" stopColor="#167C80" />
          <stop offset="1" stopColor="#142B4A" />
        </linearGradient>
      </defs>
      <circle cx="57" cy="57" r="54" fill="#FFFFFF" stroke="url(#kondoAvGrad)" strokeWidth="4" />
      <g transform="translate(23, 24) scale(1.06)">
        <path d="M9 56V29C9 16.2975 19.2975 6 32 6C44.7025 6 55 16.2975 55 29V56H47.5V29C47.5 20.4396 40.5604 13.5 32 13.5C23.4396 13.5 16.5 20.4396 16.5 29V56H9Z" fill="url(#kondoAvGrad)" />
        <path d="M28.25 39H35.75V48.5H55V56H28.25V39Z" fill="#42B8A5" />
        <path d="M21.2 33.2L32 22.4L42.8 33.2L37.5 38.5L32 33L26.5 38.5L21.2 33.2Z" fill="#42B8A5" />
      </g>
      <path d="M96 7L98.6 16.4L108 19L98.6 21.6L96 31L93.4 21.6L84 19L93.4 16.4L96 7Z" fill="url(#kondoAvGrad)" />
    </svg>
  );
}

export function QuoteMarkSvg({ className = 'qm' }) {
  return (
    <svg className={className} width="69" height="56" viewBox="0 0 69 56" fill="none" aria-hidden="true">
      <path
        d="M28.5 0C12.8 4.4 0 17.5 0 35.8C0 48.2 8.2 56 18.8 56C27.2 56 33.4 49.8 33.4 41.6C33.4 33.6 27.6 28 20.1 28C18.1 28 16.4 28.4 15.2 29C16.8 20.2 22.8 13.8 31.8 10.6L28.5 0ZM64.1 0C48.4 4.4 35.6 17.5 35.6 35.8C35.6 48.2 43.8 56 54.4 56C62.8 56 69 49.8 69 41.6C69 33.6 63.2 28 55.7 28C53.7 28 52 28.4 50.8 29C52.4 20.2 58.4 13.8 67.4 10.6L64.1 0Z"
        fill="#167C80"
        fillOpacity="0.16"
      />
    </svg>
  );
}

export function AppStoreBadge() {
  return (
    <svg className="store-badge-svg" width="153" height="51" viewBox="0 0 153 51" fill="none" role="img" aria-label="Descarregar na App Store">
      <rect x="0.75" y="0.75" width="151.5" height="49.5" rx="10" fill="#1C1F24" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      <path
        d="M27.6 25.4c0-3.1 2.5-4.6 2.6-4.7-1.4-2.1-3.7-2.4-4.5-2.4-1.9-.2-3.7 1.1-4.7 1.1-1 0-2.5-1.1-4.1-1.1-2.1 0-4 1.2-5.1 3.1-2.2 3.8-.6 9.4 1.5 12.5 1 1.5 2.3 3.2 3.9 3.1 1.6-.1 2.2-1 4.1-1 1.9 0 2.4 1 4.1 1 1.7 0 2.8-1.5 3.8-3 1.2-1.7 1.7-3.4 1.7-3.5-.1-.1-3.3-1.3-3.3-5zM24.5 16.3c.9-1.1 1.5-2.5 1.3-4-1.3.1-2.8.8-3.7 1.9-.8.9-1.5 2.4-1.3 3.8 1.4.1 2.9-.7 3.7-1.7z"
        fill="#FFFFFF"
      />
      <text x="42" y="20" fill="#D5D8DF" fontFamily="'Manrope', sans-serif" fontSize="9.5" fontWeight="500">
        Baixar na
      </text>
      <text x="42" y="36" fill="#FFFFFF" fontFamily="'Manrope', sans-serif" fontSize="16" fontWeight="700">
        App Store
      </text>
    </svg>
  );
}

export function GooglePlayBadge() {
  return (
    <svg className="store-badge-svg" width="172" height="51" viewBox="0 0 172 51" fill="none" role="img" aria-label="Disponível no Google Play">
      <rect x="0.75" y="0.75" width="170.5" height="49.5" rx="10" fill="#1C1F24" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
      <path d="M16 14.2c-.3.4-.5 1-.5 1.8v19c0 .8.2 1.4.5 1.8l.1.1 10.7-10.7v-.3L16.1 14.1l-.1.1z" fill="#32BBFF" />
      <path d="M30.4 29.5l-3.6-3.6v-.3l3.6-3.6.1.1 4.2 2.4c1.2.7 1.2 1.8 0 2.5l-4.2 2.4-.1.1z" fill="#FFCE00" />
      <path d="M30.5 29.4l-3.7-3.7-10.8 10.8c.4.4 1.1.5 1.8.1l12.7-7.2z" fill="#F04E51" />
      <path d="M30.5 22.1L17.8 14.9c-.7-.4-1.4-.3-1.8.1l10.8 10.8 3.7-3.7z" fill="#00E676" />
      <text x="44" y="20" fill="#D5D8DF" fontFamily="'Manrope', sans-serif" fontSize="9.5" fontWeight="500">
        DISPONÍVEL NO
      </text>
      <text x="44" y="36" fill="#FFFFFF" fontFamily="'Manrope', sans-serif" fontSize="16" fontWeight="700">
        Google Play
      </text>
    </svg>
  );
}

export const ANGOLAN_PARTNERS = [
  { name: 'Unitel', sub: 'Fibra & Móvel', bg: '#FFF3E8', fg: '#F37021', mono: 'UNITEL' },
  { name: 'ZAP Fibra', sub: 'Internet & TV', bg: '#EEF2FF', fg: '#1E3A8A', mono: 'ZAP' },
  { name: 'Multicaixa', sub: 'Express', bg: '#FEF3C7', fg: '#B45309', mono: 'MCX' },
  { name: 'Tupuca', sub: 'Entregas', bg: '#FEE2E2', fg: '#DC2626', mono: 'TUPUCA' },
  { name: 'Kero', sub: 'Supermercado', bg: '#FFF1F2', fg: '#E11D48', mono: 'KERO' },
  { name: 'ENDE', sub: 'Energia', bg: '#ECFDF5', fg: '#047857', mono: 'ENDE' },
  { name: 'LavExpress', sub: 'Lavandaria', bg: '#EFF6FF', fg: '#1D4ED8', mono: 'LAV' },
  { name: 'EPAL', sub: 'Água Luanda', bg: '#ECFEFF', fg: '#0E7490', mono: 'EPAL' },
  { name: 'BAI Directo', sub: 'Pagamentos', bg: '#EBF3F9', fg: '#142B4A', mono: 'BAI' },
];

export function AngolanPartnerTile({ partner }) {
  return (
    <span className="pt6" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <span className="pt6-ang">
        <span
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '14px',
            background: partner.bg,
            color: partner.fg,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-title)',
            fontWeight: 800,
            fontSize: partner.mono.length > 4 ? '10px' : '13px',
            letterSpacing: '-0.02em',
          }}
        >
          {partner.mono}
        </span>
        <span
          style={{
            fontFamily: 'var(--font-title)',
            fontWeight: 700,
            fontSize: '13px',
            color: '#1C1F24',
            lineHeight: 1.1,
          }}
        >
          {partner.name}
        </span>
        <span style={{ fontSize: '10px', color: '#6E7787', lineHeight: 1 }}>{partner.sub}</span>
      </span>
    </span>
  );
}

/* ==========================================================================
   Mockups Nativos Crisp (Ecossistema + Marketplace + Modal 12 Slides)
   100% localizados para KONDO — Gestão Inteligente de Comunidades (Angola)
   ========================================================================== */

export function EcoAppCardMockup({ className = 'im', style = {} }) {
  return (
    <div
      className={`${className} ui-mock-wrap`}
      style={{
        background: '#FFFFFF',
        borderRadius: '26px',
        border: '5px solid #142B4A',
        overflow: 'hidden',
        boxShadow: '0 14px 36px rgba(28,31,36,0.14)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--font-body)',
        ...style,
      }}
      aria-label="Ecrã inicial do KONDO Morador no telemóvel"
    >
      <div
        style={{
          background: 'linear-gradient(135deg, #142B4A 0%, #167C80 100%)',
          padding: '12px 14px 14px',
          color: '#FFFFFF',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', opacity: 0.9, marginBottom: '8px' }}>
          <span style={{ fontWeight: 700 }}>9:41</span>
          <span>5G • 100%</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, lineHeight: 1.2 }}>KONDO Morador ▾</div>
            <div style={{ fontSize: '9.5px', opacity: 0.85, marginTop: '2px' }}>402 • Bloco B</div>
          </div>
          <img
            src="/assets/hero-petal-4.jpg"
            alt=""
            style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #fff' }}
          />
        </div>
      </div>

      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '9px', background: '#F4F7FA', flex: 1 }}>
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#1C1F24' }}>Administração condominial</div>

        <div style={{ borderRadius: '11px', overflow: 'hidden', border: '1px solid #E6E9F0', background: '#fff' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, #142B4A 0%, #167C80 100%)',
              color: '#fff',
              padding: '14px 10px',
              textAlign: 'center',
              fontFamily: 'var(--font-title)',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.06em' }}>KONDO</div>
            <div style={{ fontSize: '7px', letterSpacing: '0.1em', color: '#42B8A5', fontWeight: 700, marginTop: '2px' }}>GESTÃO INTELIGENTE</div>
          </div>
          <div style={{ padding: '8px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '8.5px', color: '#6E7787' }}>Administrado com</div>
              <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#142B4A' }}>KONDO Admin</div>
            </div>
            <span style={{ color: '#6E7787', fontSize: '12px' }}>›</span>
          </div>
        </div>

        <div
          style={{
            borderRadius: '11px',
            border: '1px solid #E6E9F0',
            background: '#fff',
            padding: '8px 10px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <img
            src="/assets/hero-petal-1.jpg"
            alt=""
            style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
          />
          <div>
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#1C1F24' }}>Nádia Ferreira</div>
            <div style={{ fontSize: '8.5px', color: '#6E7787' }}>Síndica</div>
          </div>
        </div>

        <div style={{ fontSize: '11px', fontWeight: 700, color: '#1C1F24', marginTop: '2px' }}>Dia a dia</div>

        <div
          style={{
            borderRadius: '11px',
            border: '1px solid #E6E9F0',
            background: '#fff',
            padding: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '7.5px', fontWeight: 700, color: '#6E7787', letterSpacing: '0.04em' }}>
              QUOTA DE CONDOMÍNIO
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
              <span style={{ fontSize: '13.5px', fontWeight: 800, color: '#1C1F24' }}>85.000 Kz</span>
              <span
                style={{
                  fontSize: '7.5px',
                  fontWeight: 700,
                  background: '#FDE68A',
                  color: '#78350F',
                  padding: '2px 6px',
                  borderRadius: '99px',
                }}
              >
                Por pagar
              </span>
            </div>
            <div style={{ fontSize: '8.5px', color: '#6E7787', marginTop: '3px' }}>Multicaixa • 10 mai 2026</div>
          </div>
          <span style={{ color: '#6E7787', fontSize: '13px' }}>›</span>
        </div>
      </div>
    </div>
  );
}

export function EcoPlusCardMockup({ className = 'im', style = {} }) {
  return (
    <div
      className={`${className} ui-mock-wrap`}
      style={{
        background: '#FFFFFF',
        borderRadius: '16px',
        border: '4px solid #142B4A',
        overflow: 'hidden',
        boxShadow: '0 14px 36px rgba(28,31,36,0.14)',
        display: 'grid',
        gridTemplateColumns: '48px 1fr',
        fontFamily: 'var(--font-body)',
        ...style,
      }}
      aria-label="Painel do KONDO Admin com indicadores e manutenções"
    >
      {/* Sidebar */}
      <div
        style={{
          background: '#FFFFFF',
          borderRight: '1px solid #ECEEF3',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '10px 4px',
          gap: '12px',
        }}
      >
        <span
          style={{
            width: '24px',
            height: '24px',
            borderRadius: '7px',
            background: '#142B4A',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M9 56V29C9 16.2975 19.2975 6 32 6C44.7025 6 55 16.2975 55 29V56H47.5V29C47.5 20.4396 40.5604 13.5 32 13.5C23.4396 13.5 16.5 20.4396 16.5 29V56H9Z" fill="#FFFFFF" />
            <path d="M28.25 39H35.75V48.5H55V56H28.25V39Z" fill="#42B8A5" />
            <path d="M21.2 33.2L32 22.4L42.8 33.2L37.5 38.5L32 33L26.5 38.5L21.2 33.2Z" fill="#42B8A5" />
          </svg>
        </span>
        <span style={{ fontSize: '7px', color: '#6E7787', textAlign: 'center' }}>Reservas</span>
        <span style={{ fontSize: '7px', color: '#6E7787', textAlign: 'center' }}>Portaria</span>
        <span
          style={{
            background: '#142B4A',
            color: '#fff',
            borderRadius: '8px',
            padding: '5px 4px',
            fontSize: '6.5px',
            fontWeight: 700,
            textAlign: 'center',
            width: '38px',
          }}
        >
          Manut.
        </span>
        <span style={{ fontSize: '7px', color: '#6E7787', textAlign: 'center', marginTop: 'auto' }}>Config.</span>
      </div>

      {/* Main dashboard */}
      <div style={{ display: 'flex', flexDirection: 'column', background: '#F4F7FA' }}>
        <div
          style={{
            background: '#142B4A',
            padding: '7px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '99px',
              padding: '3px 10px',
              fontSize: '7.5px',
              fontWeight: 600,
              color: '#1C1F24',
            }}
          >
            KONDO Admin ▾ &nbsp;|&nbsp; Visão multi-condomínio ▾
          </div>
          <span
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              background: '#CBE7E8',
              color: '#142B4A',
              fontSize: '7.5px',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            NF
          </span>
        </div>

        <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#1C1F24' }}>Manutenções corretivas</span>
            <span
              style={{
                background: '#142B4A',
                color: '#fff',
                fontSize: '7.5px',
                fontWeight: 600,
                padding: '4px 8px',
                borderRadius: '6px',
              }}
            >
              + Nova manutenção
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '8px' }}>
            <div style={{ background: '#fff', border: '1px solid #ECEEF3', borderRadius: '8px', padding: '7px' }}>
              <div style={{ fontSize: '7.5px', fontWeight: 700, color: '#1C1F24', marginBottom: '5px' }}>Indicadores</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                {[
                  ['02', 'Em aberto'],
                  ['04', 'Em curso'],
                  ['02', 'Esta semana'],
                  ['22', 'Este mês'],
                ].map(([num, lbl]) => (
                  <div key={lbl} style={{ background: '#F4F7FA', borderRadius: '5px', padding: '4px', border: '1px solid #F4F7FA' }}>
                    <div style={{ fontSize: '10px', fontWeight: 800, color: '#142B4A' }}>{num}</div>
                    <div style={{ fontSize: '6px', color: '#6E7787' }}>{lbl}</div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: '#fff', border: '1px solid #ECEEF3', borderRadius: '8px', padding: '7px' }}>
              <div style={{ fontSize: '7.5px', fontWeight: 700, color: '#1C1F24', marginBottom: '4px' }}>Requer atenção</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#167C80' }}>02</div>
                  <div style={{ fontSize: '6px', color: '#6E7787' }}>Por aprovar</div>
                </div>
                <span style={{ background: '#142B4A', color: '#fff', fontSize: '6.5px', padding: '3px 6px', borderRadius: '5px' }}>
                  Rever
                </span>
              </div>
            </div>
          </div>

          <div style={{ background: '#fff', border: '1px solid #ECEEF3', borderRadius: '8px', padding: '6px 8px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '52px 1fr 56px 54px', fontSize: '6.5px', color: '#6E7787', fontWeight: 700, paddingBottom: '4px', borderBottom: '1px solid #F4F7FA' }}>
              <span>Código</span>
              <span>Título</span>
              <span>Prioridade</span>
              <span>Estado</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '52px 1fr 56px 54px', fontSize: '7px', color: '#1C1F24', paddingTop: '5px', alignItems: 'center' }}>
              <span style={{ color: '#6E7787' }}>MAN-408</span>
              <span style={{ fontWeight: 600 }}>Revisão gerador Bloco B</span>
              <span style={{ background: '#FEF3C7', color: '#92400E', padding: '1px 5px', borderRadius: '99px', textAlign: 'center', fontSize: '6px' }}>Média</span>
              <span style={{ background: '#E0E7FF', color: '#3730A3', padding: '1px 5px', borderRadius: '99px', textAlign: 'center', fontSize: '6px' }}>Em curso</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MarketplaceCardMockup({ variant }) {
  if (variant === 'servicos') {
    const items = [
      ['🏠', 'Serviços residenciais'],
      ['🚪', 'Portaria remota'],
      ['👁️', 'Vistorias'],
      ['📦', 'Encomendas'],
      ['⚡', 'Consumos'],
      ['🛒', 'Mercadinho'],
    ];
    return (
      <div
        className="ui-mock-wrap"
        style={{
          width: '100%',
          height: '100%',
          background: '#F4F7FA',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingTop: '22px',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: '62%',
            height: '100%',
            background: '#FFFFFF',
            borderRadius: '26px 26px 0 0',
            border: '5px solid #142B4A',
            borderBottom: 'none',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
          }}
        >
          <div style={{ background: 'linear-gradient(135deg,#142B4A,#167C80)', color: '#fff', padding: '12px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8.5px', opacity: 0.9, marginBottom: '6px' }}>
              <span>9:41</span>
              <span>5G</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 700 }}>KONDO Morador ▾</div>
                <div style={{ fontSize: '8.5px', opacity: 0.85 }}>402 • Bloco B</div>
              </div>
              <img src="/assets/hero-petal-3.jpg" alt="" style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #fff' }} />
            </div>
          </div>
          <div style={{ padding: '12px 14px', flex: 1 }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#1C1F24', marginBottom: '10px' }}>Serviços parceiros</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {items.map(([ic, label]) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      height: '44px',
                      borderRadius: '11px',
                      border: '1px solid #E5E7EB',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '17px',
                      background: '#F4F7FA',
                    }}
                  >
                    {ic}
                  </div>
                  <div style={{ fontSize: '7.5px', color: '#4B5563', marginTop: '4px', lineHeight: 1.15 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'parceiros') {
    return (
      <div
        className="ui-mock-wrap"
        style={{
          width: '100%',
          height: '100%',
          background: '#F4F7FA',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '14px',
          overflow: 'hidden',
          padding: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {['ZAP', 'UNITEL'].map((m) => (
            <div
              key={m}
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '22px',
                background: '#FFFFFF',
                boxShadow: '0 8px 20px rgba(28,31,36,0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-title)',
                fontWeight: 800,
                fontSize: '12px',
                color: '#4B5563',
              }}
            >
              {m}
            </div>
          ))}
          <div
            style={{
              width: '108px',
              height: '108px',
              borderRadius: '32px',
              background: '#167C80',
              boxShadow: '0 14px 28px rgba(66,184,165,0.34)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
            }}
          >
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l1.5-4.5A2 2 0 0 1 6.4 3h11.2a2 2 0 0 1 1.9 1.5L21 9" />
              <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
              <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
              <path d="m12 14 .9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" />
            </svg>
          </div>
          {['TUPUCA', 'KERO'].map((m) => (
            <div
              key={m}
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '22px',
                background: '#FFFFFF',
                boxShadow: '0 8px 20px rgba(28,31,36,0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-title)',
                fontWeight: 800,
                fontSize: '11px',
                color: '#4B5563',
              }}
            >
              {m}
            </div>
          ))}
        </div>
        <span style={{ fontFamily: 'var(--font-title)', fontWeight: 700, fontSize: '15px', color: '#323B49' }}>
          Seu parceiro em destaque
        </span>
      </div>
    );
  }

  // 'pagina'
  return (
    <div
      className="ui-mock-wrap"
      style={{
        width: '100%',
        height: '100%',
        background: '#F4F7FA',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        paddingTop: '22px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: '62%',
          height: '100%',
          background: '#FFFFFF',
          borderRadius: '26px 26px 0 0',
          border: '5px solid #142B4A',
          borderBottom: 'none',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
        }}
      >
        <div style={{ padding: '10px 14px 8px', borderBottom: '1px solid #ECEEF3', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', fontWeight: 700, color: '#1C1F24' }}>
          <span>‹</span>
          <span>KasaFix Luanda</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '72px', position: 'relative' }}>
          <div style={{ background: '#F97316', color: '#1C1F24', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '11px' }}>
            KASAFIX
          </div>
          <img src="/assets/eco-assist.jpg" alt="" style={{ width: '100%', height: '72px', objectFit: 'cover', objectPosition: 'center 20%' }} />
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: '-18px',
              transform: 'translateX(-50%)',
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              background: '#16252B',
              border: '2.5px solid #fff',
              color: '#FB923C',
              fontSize: '8.5px',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            KF
          </div>
        </div>
        <div style={{ padding: '22px 14px 10px' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, color: '#1C1F24' }}>KasaFix Angola</div>
          <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#323B49', marginTop: '2px' }}>Sua casa em boas mãos</div>
          <div style={{ fontSize: '8px', color: '#6E7787', marginTop: '4px', lineHeight: 1.35 }}>
            Contrate técnicos certificados em Angola via KONDO Services: climatização, geradores, pintura e canalização.
          </div>
          <div
            style={{
              marginTop: '10px',
              border: '1px solid #E5E7EB',
              borderRadius: '8px',
              padding: '6px 10px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '9px',
              fontWeight: 600,
              color: '#323B49',
            }}
          >
            <span>Contratar em 1 toque</span>
            <span>▾</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   12 Visuais Ricos para o Modal de Detalhes do Ecossistema (EcoModalVisual)
   ========================================================================== */
export function EcoModalVisual({ visualId }) {
  const gradBg = 'linear-gradient(135deg, #42B8A5 0%, #D7E6F3 48%, #CBE7E8 100%)';

  if (visualId === 'app-1') {
    return (
      <div className="ui-mock-fill" style={{ background: gradBg, padding: '24px 20px 0', alignItems: 'flex-end' }}>
        <EcoAppCardMockup style={{ width: '275px', height: '94%', borderRadius: '28px 28px 0 0', borderBottom: 'none' }} />
      </div>
    );
  }

  if (visualId === 'app-2') {
    const rows = [
      ['Adicionar reconhecimento facial', 'Validar', '#FDE68A', '#78350F'],
      ['Telemóvel (+244 923 XXX 812)', 'Validado', '#BBF7D0', '#166534'],
      ['Validar Bilhete de Identidade (BI)', 'Validar', '#FDE68A', '#78350F'],
      ['Validar e-mail', 'Validado', '#BBF7D0', '#166534'],
    ];
    return (
      <div className="ui-mock-fill" style={{ background: gradBg, padding: '24px 20px 0', alignItems: 'flex-end' }}>
        <div
          style={{
            width: '285px',
            height: '92%',
            background: '#fff',
            borderRadius: '28px 28px 0 0',
            border: '5px solid #142B4A',
            borderBottom: 'none',
            padding: '16px',
            boxShadow: '0 14px 36px rgba(28,31,36,0.14)',
          }}
        >
          <div style={{ fontSize: '10px', fontWeight: 700, color: '#1C1F24', marginBottom: '12px' }}>9:41 &nbsp;&nbsp;&nbsp; ‹ &nbsp; Perfil e segurança</div>
          <div style={{ background: '#F4F7FA', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '12px', marginBottom: '14px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#1C1F24' }}>Atualizar cadastro</div>
            <div style={{ fontSize: '10px', color: '#6E7787', marginTop: '3px' }}>
              Mantenha os seus dados sempre em dia com a sua administradora na KONDO.
            </div>
          </div>
          {rows.map(([label, badge, bg, fg]) => (
            <div
              key={label}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '11px 4px',
                borderBottom: '1px solid #F4F7FA',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#323B49' }}>{label}</span>
              <span style={{ fontSize: '9.5px', fontWeight: 700, background: bg, color: fg, padding: '3px 8px', borderRadius: '99px', flexShrink: 0 }}>
                {badge}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (visualId === 'app-3') {
    return (
      <div className="ui-mock-fill" style={{ background: gradBg, padding: '24px 20px 0', alignItems: 'flex-end' }}>
        <div
          style={{
            width: '285px',
            height: '92%',
            background: '#fff',
            borderRadius: '28px 28px 0 0',
            border: '5px solid #142B4A',
            borderBottom: 'none',
            padding: '16px',
            boxShadow: '0 14px 36px rgba(28,31,36,0.14)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <img src="/assets/perfis-sindico.jpg" alt="" style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
            <div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#142B4A' }}>KONDO Síndico</div>
              <div style={{ fontSize: '10px', color: '#6E7787' }}>Gestão Inteligente • Luanda</div>
            </div>
          </div>
          {[
            ['📢 Comunicados enviados', '14 este mês', '#EBF3F9'],
            ['📅 Reservas aprovadas', 'Salão de Festas • Dom', '#F4F7FA'],
            ['🗳️ Assembleia virtual', '89% quórum atingido', '#ECFDF5'],
            ['💧 Consumo água & gerador', 'Relatório atualizado', '#FEF3C7'],
          ].map(([title, sub, bg]) => (
            <div key={title} style={{ background: bg, borderRadius: '12px', padding: '11px 12px', marginBottom: '9px' }}>
              <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#1C1F24' }}>{title}</div>
              <div style={{ fontSize: '10px', color: '#4B5563', marginTop: '2px' }}>{sub}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (visualId === 'plus-1') {
    return (
      <div className="ui-mock-fill" style={{ background: gradBg, padding: '24px 0 0 24px', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
        <div
          style={{
            width: '96%',
            height: '88%',
            background: '#fff',
            borderRadius: '18px 0 0 0',
            border: '4px solid #142B4A',
            borderRight: 'none',
            borderBottom: 'none',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ background: '#142B4A', color: '#fff', padding: '10px 14px', fontSize: '11px', fontWeight: 700 }}>
            Portaria › Encomendas › Entregar encomenda
          </div>
          <div style={{ padding: '16px', flex: 1 }}>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#1C1F24', marginBottom: '4px' }}>Entregar encomenda</div>
            <div style={{ fontSize: '10.5px', color: '#6E7787', marginBottom: '12px' }}>Encomendas prontas para Bloco A • 101</div>
            {[
              ['Entrega Tupuca Mercado', 'Pequeno • AO-88241 • Portaria Principal', true],
              ['Caixa BayQi Express', 'Médio • AO-88290 • Recebida 09:14', false],
              ['Envelope DHL Luanda', 'Documento • AO-88302 • Recebido 10:05', false],
            ].map(([title, meta, checked]) => (
              <div
                key={title}
                style={{
                  border: checked ? '1.5px solid #2563EB' : '1px solid #E5E7EB',
                  background: checked ? '#EFF6FF' : '#fff',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  marginBottom: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span
                  style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '4px',
                    background: checked ? '#2563EB' : '#fff',
                    border: '1.5px solid #9CA3AF',
                    color: '#fff',
                    fontSize: '11px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {checked ? '✓' : ''}
                </span>
                <div>
                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#1C1F24' }}>{title}</div>
                  <div style={{ fontSize: '9.5px', color: '#6E7787' }}>{meta}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (visualId === 'plus-2') {
    return (
      <div className="ui-mock-fill" style={{ background: gradBg, padding: '24px 16px' }}>
        <EcoPlusCardMockup style={{ width: '100%', height: '275px' }} />
      </div>
    );
  }

  if (visualId === 'plus-3') {
    const bars = [
      ['Jan', 62],
      ['Fev', 74],
      ['Mar', 68],
      ['Abr', 86],
      ['Mai', 92],
    ];
    return (
      <div className="ui-mock-fill" style={{ background: gradBg, padding: '26px' }}>
        <div
          style={{
            width: '100%',
            background: '#fff',
            borderRadius: '20px',
            padding: '20px',
            boxShadow: '0 14px 36px rgba(28,31,36,0.12)',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#167C80', textTransform: 'uppercase' }}>Prestação de contas</div>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#142B4A', marginTop: '2px' }}>Balancete em Kwanzas</div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '14px' }}>
            <div style={{ flex: 1, background: '#F4F7FA', borderRadius: '12px', padding: '10px', border: '1px solid #ECEEF3' }}>
              <div style={{ fontSize: '9.5px', color: '#6E7787' }}>Receitas (Abril)</div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#047857' }}>14.850.000 Kz</div>
            </div>
            <div style={{ flex: 1, background: '#F4F7FA', borderRadius: '12px', padding: '10px', border: '1px solid #ECEEF3' }}>
              <div style={{ fontSize: '9.5px', color: '#6E7787' }}>Fundo de Reserva</div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#142B4A' }}>4.320.000 Kz</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '120px', marginTop: '18px', padding: '0 8px' }}>
            {bars.map(([m, pct]) => (
              <div key={m} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', height: '100%', justifyContent: 'flex-end' }}>
                <div
                  style={{
                    width: '100%',
                    height: `${pct}%`,
                    borderRadius: '8px 8px 4px 4px',
                    background: m === 'Mai' ? '#167C80' : '#CBE7E8',
                  }}
                />
                <span style={{ fontSize: '10px', fontWeight: 600, color: '#6E7787' }}>{m}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (visualId === 'acc-1') {
    const brands = [
      { name: 'HIKVISION', top: '16%', left: '10%' },
      { name: 'dahua', top: '10%', right: '8%' },
      { name: 'intelbras', bottom: '12%', left: '10%' },
      { name: 'Control iD', bottom: '18%', right: '10%' },
    ];
    return (
      <div className="ui-mock-fill" style={{ background: gradBg, position: 'relative', overflow: 'hidden' }}>
        <svg viewBox="0 0 400 420" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
          <line x1="200" y1="210" x2="105" y2="115" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.8" />
          <line x1="200" y1="210" x2="295" y2="95" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.8" />
          <line x1="200" y1="210" x2="115" y2="335" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.8" />
          <line x1="200" y1="210" x2="295" y2="310" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.8" />
        </svg>
        <div
          style={{
            width: '96px',
            height: '96px',
            borderRadius: '30px',
            background: '#142B4A',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 16px 34px rgba(20,43,74,0.35)',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 4h3a2 2 0 0 1 2 2v14" />
            <path d="M2 20h3" />
            <path d="M13 20h9" />
            <path d="M10 12v.01" />
            <path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z" />
          </svg>
        </div>
        {brands.map((b) => (
          <div
            key={b.name}
            style={{
              position: 'absolute',
              top: b.top,
              bottom: b.bottom,
              left: b.left,
              right: b.right,
              background: '#FFFFFF',
              borderRadius: '26px',
              padding: '18px 22px',
              boxShadow: '0 10px 26px rgba(28,31,36,0.08)',
              fontFamily: 'var(--font-title)',
              fontWeight: 800,
              fontSize: '15px',
              color: '#475569',
              zIndex: 2,
            }}
          >
            {b.name}
          </div>
        ))}
      </div>
    );
  }

  if (visualId === 'acc-2') {
    return (
      <div className="ui-mock-fill" style={{ position: 'relative', overflow: 'hidden', background: '#1C1F24' }}>
        <img
          src="/assets/eco-access.jpg"
          alt="Reconhecimento facial no condomínio"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '20px',
            left: '20px',
            right: '20px',
            background: 'rgba(28,31,36,0.82)',
            backdropFilter: 'blur(10px)',
            borderRadius: '16px',
            padding: '12px 16px',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            border: '1px solid rgba(255,255,255,0.16)',
          }}
        >
          <span
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: '#16A34A',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
            }}
          >
            ✓
          </span>
          <div>
            <div style={{ fontSize: '12.5px', fontWeight: 700 }}>Acesso liberado • Prova de vida</div>
            <div style={{ fontSize: '10.5px', color: '#D1D5DB' }}>BI validado • KONDO Access • Luanda</div>
          </div>
        </div>
      </div>
    );
  }

  if (visualId === 'acc-3') {
    return (
      <div className="ui-mock-fill" style={{ position: 'relative', overflow: 'hidden', background: '#0F172A' }}>
        <img
          src="/assets/perfis-sindico.jpg"
          alt="Portaria atualizada 24h por dia"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }}
        />
        <div
          style={{
            position: 'absolute',
            top: '18px',
            left: '18px',
            background: 'rgba(20,43,74,0.92)',
            backdropFilter: 'blur(8px)',
            color: '#fff',
            borderRadius: '99px',
            padding: '7px 14px',
            fontSize: '11px',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
          }}
        >
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ADE80' }} />
          Nuvem + Servidor Local 24h
        </div>
      </div>
    );
  }

  if (visualId === 'ast-1') {
    return (
      <div className="ui-mock-fill" style={{ position: 'relative', overflow: 'hidden' }}>
        <img
          src="/assets/eco-assist-1.jpg"
          alt="Moradora usando atendimento WhatsApp"
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }}
        />
        <svg viewBox="0 0 400 440" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden="true">
          <circle cx="200" cy="220" r="168" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="5 6" strokeOpacity="0.85" />
          <circle cx="200" cy="220" r="122" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="4 6" strokeOpacity="0.6" />
        </svg>
        <div
          style={{
            position: 'absolute',
            top: '20%',
            left: '10%',
            width: '58px',
            height: '58px',
            borderRadius: '50%',
            background: '#22C55E',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '26px',
            boxShadow: '0 10px 24px rgba(0,0,0,0.2)',
          }}
        >
          💬
        </div>
        <div
          style={{
            position: 'absolute',
            top: '12%',
            right: '10%',
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: '#FFFFFF',
            color: '#167C80',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '24px',
            boxShadow: '0 10px 24px rgba(0,0,0,0.16)',
          }}
        >
          🏢
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: '16%',
            right: '14%',
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: '#FFFFFF',
            color: '#167C80',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            boxShadow: '0 10px 24px rgba(0,0,0,0.16)',
          }}
        >
          ✨
        </div>
      </div>
    );
  }

  if (visualId === 'ast-2') {
    return (
      <div className="ui-mock-fill" style={{ background: gradBg, padding: '24px 20px 0', alignItems: 'flex-end' }}>
        <div
          style={{
            width: '290px',
            height: '92%',
            background: '#EFEAE2',
            borderRadius: '28px 28px 0 0',
            border: '5px solid #142B4A',
            borderBottom: 'none',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 14px 36px rgba(28,31,36,0.14)',
          }}
        >
          <div style={{ background: '#FFFFFF', padding: '12px 14px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ color: '#2563EB', fontWeight: 700 }}>‹</span>
            <span style={{ width: '26px', height: '26px', borderRadius: '50%', background: '#142B4A', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <path d="M9 56V29C9 16.2975 19.2975 6 32 6C44.7025 6 55 16.2975 55 29V56H47.5V29C47.5 20.4396 40.5604 13.5 32 13.5C23.4396 13.5 16.5 20.4396 16.5 29V56H9Z" fill="#FFFFFF" />
                <path d="M28.25 39H35.75V48.5H55V56H28.25V39Z" fill="#42B8A5" />
                <path d="M21.2 33.2L32 22.4L42.8 33.2L37.5 38.5L32 33L26.5 38.5L21.2 33.2Z" fill="#42B8A5" />
              </svg>
            </span>
            <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#142B4A' }}>KONDO Services ✓</span>
          </div>
          <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '9px' }}>
            <div style={{ alignSelf: 'flex-end', background: '#D9FDD3', borderRadius: '12px', padding: '8px 10px', fontSize: '10px', color: '#111827', maxWidth: '85%' }}>
              🎤 Áudio • 0:22 &nbsp; ✓✓
            </div>
            <div style={{ alignSelf: 'flex-start', background: '#FFFFFF', borderRadius: '12px', padding: '9px 11px', fontSize: '10.5px', color: '#1F2937', maxWidth: '90%', lineHeight: 1.35 }}>
              Entendi! Quer saber as regras de reserva do salão de festas. Vou verificar no regulamento interno e já respondo!
            </div>
            <div style={{ alignSelf: 'flex-start', background: '#FFFFFF', borderRadius: '12px', padding: '9px 11px', fontSize: '10.5px', color: '#1F2937', maxWidth: '92%', lineHeight: 1.38 }}>
              <strong>• Uso Exclusivo:</strong> As reservas do salão de festas e churrasqueira são exclusivas para moradores ativos, com 48h de antecedência direto pelo app.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 'ast-3'
  return (
    <div className="ui-mock-fill" style={{ position: 'relative', overflow: 'hidden', display: 'grid', gridTemplateRows: '1fr 1fr' }}>
      <div style={{ position: 'relative', overflow: 'hidden', borderBottom: '4px solid #142B4A' }}>
        <img src="/assets/hero-petal-4.jpg" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }} />
      </div>
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <img src="/assets/hero-petal-2.jpg" alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%' }} />
      </div>
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '16%',
          transform: 'translateY(-50%)',
          width: '54px',
          height: '54px',
          borderRadius: '50%',
          background: '#FFFFFF',
          boxShadow: '0 10px 24px rgba(0,0,0,0.18)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '22px',
        }}
      >
        ✨
      </div>
      <div
        style={{
          position: 'absolute',
          top: '50%',
          right: '14%',
          transform: 'translateY(-50%)',
          width: '58px',
          height: '58px',
          borderRadius: '50%',
          background: '#22C55E',
          color: '#fff',
          boxShadow: '0 10px 24px rgba(0,0,0,0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '24px',
        }}
      >
        💬
      </div>
    </div>
  );
}
