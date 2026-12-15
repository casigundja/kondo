import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Columns2,
  Download,
  ExternalLink,
  Laptop,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Smartphone,
  Sparkles,
  Square,
  Video,
} from 'lucide-react';
import { BrandWordmark } from './BrandAssets';
import '../styles/kondo-showcase.css';

const SCENES = [
  {
    id: 'intro',
    short: 'Abertura',
    duration: 4.5,
    mode: 'hero',
    eyebrow: 'Apresentação Oficial • Angola',
    headline: 'O ecossistema completo para',
    accent: 'condomínios modernos',
    subline: 'Administradora, síndico, portaria e moradores ligados numa única plataforma em Kwanzas (Kz).',
  },
  {
    id: 'site-laptop',
    short: 'Site • Portátil',
    duration: 9.5,
    mode: 'laptop',
    url: '/?embed=1',
    scrollTarget: 0.72,
    eyebrow: 'Experiência Desktop',
    headline: 'Um site moderno que',
    accent: 'encanta à primeira vista',
    subline: 'Animações sincronizadas com o scroll, apresentação clara da família de 6 produtos e parceiros em Angola.',
    badges: ['Animação fluida 60fps', 'Design System KONDO'],
  },
  {
    id: 'site-mobile',
    short: 'Site • Telemóvel',
    duration: 8.5,
    mode: 'mobile',
    url: '/?embed=1',
    scrollTarget: 0.78,
    eyebrow: 'Experiência Mobile',
    headline: '100% responsivo no',
    accent: 'bolso do morador',
    subline: 'Navegação rápida em smartphones Android e iOS com o mesmo padrão visual e foco na conversão.',
    badges: ['Mobile-first', 'Carregamento rápido'],
  },
  {
    id: 'login-duo',
    short: 'Login Seguro',
    duration: 7,
    mode: 'duo',
    url: '/login?embed=1',
    scrollTarget: 0,
    eyebrow: 'Autenticação Inteligente',
    headline: 'Portátil e telemóvel',
    accent: 'com acesso por perfil',
    subline: 'Fundo interativo KONDO, proteção contra força bruta, sessões revogáveis e banco Cloudflare D1.',
    badges: ['Cloudflare D1', 'Segurança bancária'],
  },
  {
    id: 'panel-duo',
    short: 'Painel & App',
    duration: 9.5,
    mode: 'panel-duo',
    eyebrow: 'KONDO Admin • Síndico • Morador',
    headline: 'Controlo total em',
    accent: 'tempo real',
    subline: 'Gestão multi-condomínio, quotas Multicaixa Express (Kz), Passes QR biométricos e registo de auditoria.',
    badges: ['Multicaixa Express (Kz)', 'Passe QR & Biometria'],
  },
  {
    id: 'outro',
    short: 'Encerramento',
    duration: 6,
    mode: 'outro',
    eyebrow: 'KONDO • Pronto para Produção',
    headline: 'Transforme a gestão dos',
    accent: 'seus condomínios hoje',
    subline: 'Solicite uma demonstração personalizada em Luanda ou entre diretamente na plataforma.',
  },
];

const TOTAL_DURATION = SCENES.reduce((acc, s) => acc + s.duration, 0);

function fmtSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function LiveIframeFrame({ src, logicalWidth, logicalHeight, progress, isActive, frameWidth }) {
  const iframeRef = useRef(null);
  const scale = frameWidth > 0 ? frameWidth / logicalWidth : 0.5;

  // Smoothly auto-scroll same-origin iframe like a real product walkthrough video
  useEffect(() => {
    if (!isActive) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    const applyScroll = () => {
      try {
        const win = iframe.contentWindow;
        const doc = iframe.contentDocument;
        if (!win || !doc) return;
        const maxScroll = Math.max(
          0,
          (doc.documentElement?.scrollHeight || doc.body?.scrollHeight || 0) - logicalHeight
        );
        if (maxScroll <= 10) return;
        const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        win.scrollTo({ top: maxScroll * eased, behavior: 'auto' });
      } catch {
        // Ignore cross-origin edge cases
      }
    };

    applyScroll();
  }, [progress, isActive, logicalHeight]);

  return (
    <iframe
      ref={iframeRef}
      title={`Pré-visualização KONDO (${logicalWidth}×${logicalHeight})`}
      src={src}
      className="ks-iframe-scaler"
      style={{
        width: `${logicalWidth}px`,
        height: `${logicalHeight}px`,
        transform: `scale(${scale})`,
      }}
    />
  );
}

function MockAdminPanel() {
  return (
    <div className="ks-mock-admin" aria-label="Demonstração KONDO Admin">
      <aside className="ks-mock-side">
        <div className="ks-mock-brand">
          <i />
          <span>KONDO</span>
        </div>
        <div className="ks-mock-nav">
          <span className="active">Visão Geral</span>
          <span>Condomínios (3)</span>
          <span>Equipa &amp; Acessos</span>
          <span>Moradores</span>
          <span>KONDO Pay (Kz)</span>
          <span>KONDO Access</span>
          <span>KONDO Síndico</span>
        </div>
        <div className="ks-mock-promo">
          <small>KONDO PRO ✦</small>
          <b>Ver Solicitações</b>
        </div>
      </aside>
      <div className="ks-mock-main">
        <div className="ks-mock-top">
          <span>Residencial Atlântico Sul • Luanda</span>
          <span className="ks-mock-pill">Cloudflare D1 • Live</span>
        </div>
        <div className="ks-mock-kpis">
          <div className="ks-mock-kpi">
            <span>Receita KONDO Pay</span>
            <strong>805 000 Kz</strong>
            <em>76% cobrado</em>
          </div>
          <div className="ks-mock-kpi">
            <span>Ocupação</span>
            <strong>94%</strong>
            <em>113 / 120 fracções</em>
          </div>
          <div className="ks-mock-kpi">
            <span>Portaria Agora</span>
            <strong>12 no local</strong>
            <em>Biometria ativa</em>
          </div>
          <div className="ks-mock-kpi">
            <span>Auditoria</span>
            <strong>100%</strong>
            <em>Rastro em tempo real</em>
          </div>
        </div>
        <div className="ks-mock-grid">
          <div className="ks-mock-card">
            <h4>Recebimentos Multicaixa Express (Kz)</h4>
            <div className="ks-mock-bars">
              <i style={{ height: '42%' }} />
              <i style={{ height: '58%' }} />
              <i style={{ height: '50%' }} />
              <i style={{ height: '76%' }} />
              <i style={{ height: '68%' }} />
              <i style={{ height: '94%' }} />
            </div>
          </div>
          <div className="ks-mock-card">
            <h4>Últimos Movimentos</h4>
            <div className="ks-mock-rows">
              <div className="ks-mock-row">
                <span>Bloco A • Apt 204</span>
                <span className="ok">Pago</span>
              </div>
              <div className="ks-mock-row">
                <span>Torre Sul • Apt 305</span>
                <span className="teal">QR Ativo</span>
              </div>
              <div className="ks-mock-row">
                <span>Gerador 250 kVA</span>
                <span className="warn">Em curso</span>
              </div>
              <div className="ks-mock-row">
                <span>Bloco B • Apt 108</span>
                <span className="ok">Validada</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MockMoradorPhone() {
  return (
    <div className="ks-mock-phone-ui" aria-label="Demonstração KONDO Morador">
      <div className="ks-mp-hero">
        <small>KONDO Morador</small>
        <h5>Olá, Nádia Tchissola</h5>
        <p>Bloco A • Apt 204 • Atlântico Sul</p>
      </div>
      <div className="ks-mp-card">
        <span>Quota Mensal • Multicaixa</span>
        <strong>85 000 Kz</strong>
        <div className="ks-mp-btn">Pagar Multicaixa Express</div>
      </div>
      <div className="ks-mp-qr">
        <div className="ks-mp-qr-box">
          <span className="ks-mp-laser" />
          <svg viewBox="0 0 32 32" width="30" height="30" fill="#142B4A" aria-hidden="true">
            <rect x="2" y="2" width="10" height="10" rx="2" />
            <rect x="4" y="4" width="6" height="6" fill="#fff" />
            <rect x="20" y="2" width="10" height="10" rx="2" />
            <rect x="22" y="4" width="6" height="6" fill="#fff" />
            <rect x="2" y="20" width="10" height="10" rx="2" />
            <rect x="4" y="22" width="6" height="6" fill="#fff" />
            <rect x="15" y="14" width="6" height="6" fill="#167C80" />
            <rect x="22" y="21" width="7" height="7" rx="1.5" fill="#42B8A5" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: '9px', fontWeight: 800, color: '#42B8A5' }}>PASSE QR ATIVO</div>
          <div style={{ fontSize: '10.5px', fontWeight: 800 }}>Visita Autorizada</div>
          <div style={{ fontSize: '8px', color: '#CBE7E8' }}>Portaria Principal</div>
        </div>
      </div>
    </div>
  );
}

export function KondoShowcasePage({ onNavigateSite, onOpenLogin }) {
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [deviceOverride, setDeviceOverride] = useState('auto'); // 'auto' | 'laptop' | 'mobile' | 'duo'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordMsg, setRecordMsg] = useState('');

  const stageRef = useRef(null);
  const laptopScreenRef = useRef(null);
  const phoneScreenRef = useRef(null);
  const recorderRef = useRef(null);
  const [laptopW, setLaptopW] = useState(640);
  const [phoneW, setPhoneW] = useState(218);

  // Compute current scene and normalized progress within scene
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
    const localP = Math.min(1, Math.max(0, (elapsed - starts[foundIdx]) / sc.duration));
    return { scene: sc, sceneIndex: foundIdx, sceneProgress: localP, sceneStarts: starts };
  }, [elapsed]);

  // Measure device screens dynamically for exact iframe scaling
  useEffect(() => {
    const measure = () => {
      if (laptopScreenRef.current) setLaptopW(laptopScreenRef.current.clientWidth || 640);
      if (phoneScreenRef.current) setPhoneW(phoneScreenRef.current.clientWidth || 218);
    };
    measure();
    window.addEventListener('resize', measure);
    const id = setInterval(measure, 400);
    return () => {
      window.removeEventListener('resize', measure);
      clearInterval(id);
    };
  }, [scene.id, deviceOverride]);

  // Real 60fps-style timer progression across the 45-second storyboard
  useEffect(() => {
    if (!playing) return undefined;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const dt = ((now - last) / 1000) * speed;
      last = now;
      setElapsed((cur) => {
        const next = cur + dt;
        return next >= TOTAL_DURATION ? 0 : next;
      });
    }, 50);
    return () => clearInterval(timer);
  }, [playing, speed]);

  const jumpToScene = useCallback((idx) => {
    const safe = Math.min(Math.max(0, idx), SCENES.length - 1);
    setElapsed(sceneStarts[safe] + 0.01);
  }, [sceneStarts]);

  // Keyboard shortcuts (Space play/pause, Arrows prev/next scene)
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        jumpToScene(sceneIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        jumpToScene(sceneIndex - 1);
      } else if (e.key === 'r' || e.key === 'R') {
        setElapsed(0);
        setPlaying(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sceneIndex, jumpToScene]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await stageRef.current?.requestFullscreen?.();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen?.();
        setIsFullscreen(false);
      }
    } catch {
      // ignore if browser blocks fullscreen
    }
  };

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Optional real WebM export via browser Screen Capture + MediaRecorder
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
        video: { frameRate: 30 },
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
        if (chunks.length > 0) {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `kondo-apresentacao-${new Date().toISOString().slice(0, 10)}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          setRecordMsg('Vídeo .webm transferido com sucesso!');
        }
      };
      setElapsed(0);
      setPlaying(true);
      setRecording(true);
      rec.start();
    } catch {
      setRecording(false);
    }
  };

  const effectiveMode =
    deviceOverride !== 'auto' && scene.mode !== 'hero' && scene.mode !== 'outro'
      ? deviceOverride
      : scene.mode === 'panel-duo'
      ? 'duo'
      : scene.mode;

  const isPanelScene = scene.id === 'panel-duo';
  const showLaptop = effectiveMode === 'laptop' || effectiveMode === 'duo';
  const showPhone = effectiveMode === 'mobile' || effectiveMode === 'duo';

  return (
    <div ref={stageRef} className="ks-stage">
      <div className="ks-ambient" aria-hidden="true">
        <div className="ks-grid-floor" />
        <div className="ks-orb ks-orb-a" />
        <div className="ks-orb ks-orb-b" />
      </div>

      {/* Top Broadcast Controls */}
      <header className="ks-topbar">
        <div className="ks-top-left">
          <button type="button" className="ks-top-btn" onClick={onNavigateSite}>
            <ArrowLeft size={14} />
            <span>Site</span>
          </button>
          <BrandWordmark color="#FFFFFF" height={24} />
          <span className="ks-live-pill">
            <i className="ks-live-dot" />
            Apresentação Publicitária
          </span>
        </div>

        <div className="ks-mode-pills" role="group" aria-label="Modo de exibição">
          {[
            { id: 'auto', label: 'Auto', Icon: Sparkles },
            { id: 'laptop', label: 'Portátil', Icon: Laptop },
            { id: 'mobile', label: 'Telemóvel', Icon: Smartphone },
            { id: 'duo', label: 'Lado a Lado', Icon: Columns2 },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`ks-mode-btn${deviceOverride === id ? ' active' : ''}`}
              onClick={() => setDeviceOverride(id)}
            >
              <Icon size={13} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="ks-top-right">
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

      {/* Main Cinematic Stage */}
      <main className="ks-viewport">
        {recordMsg && (
          <div
            style={{
              position: 'absolute',
              top: '12px',
              right: '24px',
              zIndex: 20,
              background: '#142B4A',
              border: '1px solid #42B8A5',
              color: '#FFFFFF',
              padding: '8px 14px',
              borderRadius: '10px',
              fontSize: '12px',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
            }}
          >
            <Download size={14} color="#42B8A5" />
            {recordMsg}
          </div>
        )}

        {/* INTRO SCENE */}
        {scene.mode === 'hero' && (
          <section key={scene.id} className="ks-hero-card">
            <span className="ks-eyebrow">
              <Sparkles size={12} /> {scene.eyebrow}
            </span>
            <BrandWordmark color="#FFFFFF" height={64} showTagline />
            <h1 className="ks-hero-title">
              {scene.headline} <span>{scene.accent}</span>
            </h1>
            <p className="ks-subline" style={{ fontSize: '16px' }}>{scene.subline}</p>
            <div className="ks-product-chips">
              {['KONDO Admin', 'KONDO Síndico', 'KONDO Morador', 'KONDO Pay', 'KONDO Access', 'KONDO Services'].map((p) => (
                <span key={p} className="ks-product-chip">{p}</span>
              ))}
            </div>
          </section>
        )}

        {/* OUTRO SCENE */}
        {scene.mode === 'outro' && (
          <section key={scene.id} className="ks-hero-card">
            <span className="ks-eyebrow">
              <Sparkles size={12} /> {scene.eyebrow}
            </span>
            <BrandWordmark color="#FFFFFF" height={58} showTagline />
            <h1 className="ks-hero-title">
              {scene.headline} <span>{scene.accent}</span>
            </h1>
            <p className="ks-subline" style={{ fontSize: '16px' }}>{scene.subline}</p>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#7EE4D4' }}>
              {typeof window !== 'undefined' ? window.location.host : 'kondo.co.ao'}
            </div>
            <div className="ks-outro-actions">
              <button type="button" className="ks-cta-primary" onClick={onOpenLogin}>
                Entrar na Plataforma <ExternalLink size={15} />
              </button>
              <button type="button" className="ks-cta-secondary" onClick={onNavigateSite}>
                Ver Site Institucional
              </button>
              <button
                type="button"
                className="ks-cta-secondary"
                onClick={() => {
                  setElapsed(0);
                  setPlaying(true);
                }}
              >
                <RotateCcw size={15} /> Rever Apresentação
              </button>
            </div>
          </section>
        )}

        {/* DEVICE WALKTHROUGH SCENES (Portátil / Telemóvel / Lado a Lado) */}
        {scene.mode !== 'hero' && scene.mode !== 'outro' && (
          <>
            <div key={`cap-${scene.id}`} className="ks-caption">
              <span className="ks-eyebrow">{scene.eyebrow}</span>
              <h1 className="ks-headline">
                {scene.headline} <em>{scene.accent}</em>
              </h1>
              <p className="ks-subline">{scene.subline}</p>
            </div>

            {scene.badges?.[0] && (
              <div className="ks-float-badge b1">
                <i /> {scene.badges[0]}
              </div>
            )}
            {scene.badges?.[1] && (
              <div className="ks-float-badge b2">
                <i /> {scene.badges[1]}
              </div>
            )}

            <div className={`ks-rig mode-${effectiveMode}`}>
              {showLaptop && (
                <div key={`lap-${scene.id}`} className="ks-laptop">
                  <div className="ks-laptop-lid">
                    <div className="ks-laptop-cam" />
                    <div ref={laptopScreenRef} className="ks-laptop-screen">
                      {isPanelScene ? (
                        <MockAdminPanel />
                      ) : (
                        <LiveIframeFrame
                          src={scene.url || '/?embed=1'}
                          logicalWidth={1440}
                          logicalHeight={900}
                          progress={sceneProgress}
                          isActive={showLaptop}
                          frameWidth={laptopW}
                        />
                      )}
                      <div className="ks-cursor" aria-hidden="true" />
                      <div className="ks-screen-glare" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="ks-laptop-base" />
                </div>
              )}

              {showPhone && (
                <div key={`ph-${scene.id}`} className="ks-phone">
                  <div className="ks-phone-body">
                    <div className="ks-phone-island" />
                    <div ref={phoneScreenRef} className="ks-phone-screen">
                      {isPanelScene ? (
                        <MockMoradorPhone />
                      ) : (
                        <LiveIframeFrame
                          src={scene.url || '/?embed=1'}
                          logicalWidth={390}
                          logicalHeight={832}
                          progress={sceneProgress}
                          isActive={showPhone}
                          frameWidth={phoneW}
                        />
                      )}
                      <div className="ks-screen-glare" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Bottom Interactive Video Timeline & Controls */}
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
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <button
              type="button"
              className="ks-ctrl-btn"
              onClick={() => jumpToScene(sceneIndex - 1)}
              aria-label="Cena anterior"
            >
              <SkipBack size={15} />
            </button>
            <button
              type="button"
              className="ks-ctrl-btn"
              onClick={() => jumpToScene(sceneIndex + 1)}
              aria-label="Próxima cena"
            >
              <SkipForward size={15} />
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
              <RotateCcw size={14} />
            </button>
            <span className="ks-time">
              {fmtSec(elapsed)} / {fmtSec(TOTAL_DURATION)}
            </span>
          </div>

          <div className="ks-ctrl-right">
            <span className="ks-scene-tag">
              Cena {sceneIndex + 1}/{SCENES.length} • {scene.short}
            </span>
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
