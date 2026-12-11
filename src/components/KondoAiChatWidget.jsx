import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  GripVertical,
  KeyRound,
  Maximize2,
  MessageSquarePlus,
  MessagesSquare,
  Minimize2,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getRuntimeApiKey,
  sendLiveMessageToKondoAi,
  setRuntimeApiKey,
} from './kondoAiEngine';
import '../styles/kondo-chat.css';

const CHAT_STORAGE_KEY = 'kondo_ai_live_chats_v2';
const CHAT_POS_STORAGE_KEY = 'kondo_ai_dock_pos_v1';
const IDLE_CHECKIN_MS = 45000;
const DEFAULT_DOCK_POS = { right: 22, bottom: 22 };
const DRAG_THRESHOLD_PX = 5;

function clampDockPos(pos, dockWidth = 108, dockHeight = 58) {
  if (typeof window === 'undefined') return DEFAULT_DOCK_POS;
  const margin = 12;
  const maxRight = Math.max(margin, window.innerWidth - dockWidth - margin);
  const maxBottom = Math.max(margin, window.innerHeight - dockHeight - margin);
  return {
    right: Math.round(Math.min(Math.max(margin, pos.right), maxRight)),
    bottom: Math.round(Math.min(Math.max(margin, pos.bottom), maxBottom)),
  };
}

function loadDockPos() {
  try {
    const raw = window.localStorage.getItem(CHAT_POS_STORAGE_KEY);
    if (!raw) return DEFAULT_DOCK_POS;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.right === 'number' && typeof parsed?.bottom === 'number') {
      return clampDockPos(parsed);
    }
    return DEFAULT_DOCK_POS;
  } catch {
    return DEFAULT_DOCK_POS;
  }
}

function KondoAvatarSvg({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path
        d="M9 56V29C9 16.2975 19.2975 6 32 6C44.7025 6 55 16.2975 55 29V56H47.5V29C47.5 20.4396 40.5604 13.5 32 13.5C23.4396 13.5 16.5 20.4396 16.5 29V56H9Z"
        fill="#FFFFFF"
      />
      <path d="M28.25 39H35.75V48.5H55V56H28.25V39Z" fill="#42B8A5" />
      <path d="M21.2 33.2L32 22.4L42.8 33.2L37.5 38.5L32 33L26.5 38.5L21.2 33.2Z" fill="#42B8A5" />
    </svg>
  );
}

function formatClock(ts) {
  try {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return 'agora';
  }
}

function formatRelativeTime(ts, nowMs) {
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 50) return 'há alguns segundos';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min.`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `há ${hrs}h`;
  return `há ${Math.floor(hrs / 24)}d`;
}

function renderRichText(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function createFreshThread() {
  const now = Date.now();
  return {
    id: `chat_${now}`,
    title: 'Atendimento KONDO',
    updatedAt: now,
    unread: 1,
    checkedIn: false,
    messages: [
      {
        id: `m_${now}`,
        sender: 'ai',
        ts: now,
        text: 'Olá! Sou a assistente ao vivo da KONDO. Indique o e-mail com que acede à KONDO ou escreva livremente como posso ajudar.',
      },
    ],
  };
}

function loadThreads() {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [createFreshThread()];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return [createFreshThread()];
  } catch {
    return [createFreshThread()];
  }
}

export function KondoAiChatWidget({ route = 'site', onOpenAdmin, onOpenSite }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [keyConfigOpen, setKeyConfigOpen] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getRuntimeApiKey());
  const [liveProvider, setLiveProvider] = useState(() => (getRuntimeApiKey() ? 'cloud' : 'live'));
  const [screen, setScreen] = useState('list'); // 'list' ("Seus chats") | 'chat'
  const [threads, setThreads] = useState(loadThreads);
  const [activeThreadId, setActiveThreadId] = useState(() => threads[0]?.id || '');
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [dockPos, setDockPos] = useState(loadDockPos);
  const [isDragging, setIsDragging] = useState(false);
  const [viewport, setViewport] = useState(() =>
    typeof window !== 'undefined'
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1280, height: 800 }
  );

  const rootRef = useRef(null);
  const dockRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    moved: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startRight: DEFAULT_DOCK_POS.right,
    startBottom: DEFAULT_DOCK_POS.bottom,
  });
  const suppressNextClickRef = useRef(false);
  const listEndRef = useRef(null);
  const inputRef = useRef(null);
  const idleTimerRef = useRef(null);
  const streamTimerRef = useRef(null);
  const openRef = useRef(open);
  const screenRef = useRef(screen);

  // Close shortcuts popover / chat window with Escape & close popover on outside click
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (shortcutsOpen) setShortcutsOpen(false);
      else if (keyConfigOpen) setKeyConfigOpen(false);
      else if (open) setOpen(false);
    };
    const onMouseDown = (e) => {
      if (shortcutsOpen && rootRef.current && !rootRef.current.contains(e.target)) {
        setShortcutsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [shortcutsOpen, keyConfigOpen, open]);

  // Cancel any pending streaming timer on unmount
  useEffect(() => () => {
    if (streamTimerRef.current) clearTimeout(streamTimerRef.current);
  }, []);

  // Persist dock position & keep it inside viewport on window resize
  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_POS_STORAGE_KEY, JSON.stringify(dockPos));
    } catch {
      // ignore storage errors
    }
  }, [dockPos]);

  useEffect(() => {
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const rect = dockRef.current?.getBoundingClientRect();
      setDockPos((cur) => clampDockPos(cur, rect?.width || 108, rect?.height || 58));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleDragPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    // Ignore interactive header buttons when dragging from the chat header bar
    if (e.currentTarget.classList.contains('kc-head') && e.target.closest('button')) return;

    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startRight: dockPos.right,
      startBottom: dockPos.bottom,
    };
  };

  const handleDragPointerMove = (e) => {
    const d = dragStateRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;

    if (!d.moved) {
      d.moved = true;
      setIsDragging(true);
      setShortcutsOpen(false);
    }

    const rect = dockRef.current?.getBoundingClientRect();
    const nextPos = clampDockPos(
      {
        right: d.startRight - dx,
        bottom: d.startBottom - dy,
      },
      rect?.width || 108,
      rect?.height || 58
    );
    setDockPos(nextPos);
  };

  const handleDragPointerEnd = (e) => {
    const d = dragStateRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    const didMove = d.moved;
    dragStateRef.current.active = false;
    dragStateRef.current.moved = false;
    dragStateRef.current.pointerId = null;

    if (didMove) {
      suppressNextClickRef.current = true;
      setIsDragging(false);
      setTimeout(() => {
        suppressNextClickRef.current = false;
      }, 80);
    }
  };

  const handleResetDockPos = () => {
    setDockPos(DEFAULT_DOCK_POS);
    setShortcutsOpen(false);
  };

  const isCustomPos =
    Math.abs(dockPos.right - DEFAULT_DOCK_POS.right) > 4 ||
    Math.abs(dockPos.bottom - DEFAULT_DOCK_POS.bottom) > 4;

  // Smart placement & dynamic max-height so open chat window & shortcuts NEVER clip off-screen
  const spaceAbove = Math.max(0, viewport.height - dockPos.bottom - 72);
  const spaceBelow = Math.max(0, dockPos.bottom - 14);
  const openDown = spaceBelow > spaceAbove;
  const maxWinHeight = Math.max(260, Math.min(expanded ? 740 : 580, (openDown ? spaceBelow : spaceAbove) - 14));

  const spaceToLeft = viewport.width - dockPos.right - 12;
  const spaceToRight = dockPos.right + 96;
  const alignLeft = spaceToLeft < 400 && spaceToRight > spaceToLeft;
  const placementClasses = `${alignLeft ? ' align-left' : ''}${openDown ? ' open-down' : ''}`;

  useEffect(() => {
    openRef.current = open;
    screenRef.current = screen;
  }, [open, screen]);

  // Live relative timestamps ("há alguns segundos", "há 1 min.")
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 12000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(threads));
    } catch {
      // ignore storage errors
    }
  }, [threads]);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];
  const totalUnread = threads.reduce((acc, t) => acc + (t.unread || 0), 0);

  // Scroll to bottom & focus composer on live chat updates
  useEffect(() => {
    if (open && screen === 'chat') {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      if (!typing && !streamingText) {
        setTimeout(() => inputRef.current?.focus(), 40);
      }
    }
  }, [open, screen, activeThread?.messages?.length, typing, streamingText]);

  // Live inactivity check-in ("Oi, você ainda está por aí?...")
  useEffect(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (!activeThread || typing || streamingText) return undefined;

    const msgs = activeThread.messages || [];
    const last = msgs[msgs.length - 1];
    // Fire check-in once after visitor interacted at least once OR opened the chat and went idle
    if (!last || last.sender !== 'ai' || activeThread.checkedIn) return undefined;
    if (!open && msgs.length <= 1) return undefined;

    const targetId = activeThread.id;
    idleTimerRef.current = setTimeout(() => {
      const ts = Date.now();
      const viewingThisChat = openRef.current && screenRef.current === 'chat';
      setThreads((cur) =>
        cur.map((t) => {
          if (t.id !== targetId || t.checkedIn) return t;
          const checkInMsg = {
            id: `chk_${ts}`,
            sender: 'ai',
            ts,
            text: 'Olá, ainda está por aí? Caso não responda em alguns minutos, continuo disponível assim que quiser retomar.',
          };
          return {
            ...t,
            checkedIn: true,
            updatedAt: ts,
            unread: viewingThisChat ? 0 : (t.unread || 0) + 1,
            messages: [...t.messages, checkInMsg],
          };
        })
      );
      setNowTick(ts);
    }, IDLE_CHECKIN_MS);

    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [activeThread, open, typing, streamingText]);

  const markThreadRead = (id) => {
    setThreads((cur) => cur.map((t) => (t.id === id ? { ...t, unread: 0 } : t)));
  };

  const openThread = (id) => {
    setActiveThreadId(id);
    markThreadRead(id);
    setScreen('chat');
    setShortcutsOpen(false);
  };

  const startNewChat = () => {
    const fresh = createFreshThread();
    fresh.unread = 0;
    setThreads((cur) => [fresh, ...cur].slice(0, 8));
    setActiveThreadId(fresh.id);
    setScreen('chat');
    setOpen(true);
    setShortcutsOpen(false);
  };

  const deleteThread = (id, e) => {
    e.stopPropagation();
    setThreads((cur) => {
      const remaining = cur.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createFreshThread();
        fresh.unread = 0;
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === id) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleToggleFab = () => {
    setShortcutsOpen(false);
    setOpen((prev) => {
      const next = !prev;
      if (next && screen === 'chat' && activeThread) {
        markThreadRead(activeThread.id);
      }
      return next;
    });
  };

  const streamIntoThread = (targetId, replyObj) =>
    new Promise((resolve) => {
      if (streamTimerRef.current) clearTimeout(streamTimerRef.current);
      const fullText = String(replyObj.text || '');
      const words = fullText.split(/(\s+)/);
      let idx = 0;
      setStreamingText('');

      const step = () => {
        idx += 2;
        if (idx < words.length) {
          setStreamingText(words.slice(0, idx).join(''));
          streamTimerRef.current = setTimeout(step, 26);
        } else {
          streamTimerRef.current = null;
          setStreamingText('');
          const replyTs = Date.now();
          const viewingThisChat = openRef.current && screenRef.current === 'chat';
          const aiMsg = {
            id: `a_${replyTs}`,
            sender: 'ai',
            ts: replyTs,
            text: fullText,
            action: replyObj.action || null,
          };
          setThreads((cur) =>
            cur.map((t) =>
              t.id === targetId
                ? {
                    ...t,
                    title: replyObj.detectedEmail
                      ? `Atendimento KONDO • ${replyObj.detectedEmail.split('@')[0]}`
                      : t.title,
                    updatedAt: replyTs,
                    checkedIn: false,
                    unread: viewingThisChat ? 0 : (t.unread || 0) + 1,
                    messages: [...t.messages, aiMsg],
                  }
                : t
            )
          );
          setNowTick(replyTs);
          resolve();
        }
      };

      streamTimerRef.current = setTimeout(step, 24);
    });

  const handleSend = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const text = draft.trim();
    if (!text || typing || streamingText || !activeThread) return;

    const now = Date.now();
    const userMsg = { id: `u_${now}`, sender: 'user', ts: now, text };
    const targetId = activeThread.id;
    const historySnapshot = activeThread.messages || [];

    setDraft('');
    setThreads((cur) =>
      cur.map((t) =>
        t.id === targetId
          ? {
              ...t,
              updatedAt: now,
              unread: 0,
              checkedIn: false,
              messages: [...t.messages, userMsg],
            }
          : t
      )
    );
    setNowTick(now);
    setTyping(true);

    const [reply] = await Promise.all([
      sendLiveMessageToKondoAi(text, historySnapshot, route),
      new Promise((resolve) => setTimeout(resolve, 420)),
    ]);

    if (reply.provider === 'gemini' || reply.provider === 'openai') {
      setLiveProvider(reply.provider);
    }

    setTyping(false);
    await streamIntoThread(targetId, reply);
  };

  const handleSaveApiKey = (e) => {
    e.preventDefault();
    setRuntimeApiKey(apiKeyDraft);
    setLiveProvider(apiKeyDraft.trim() ? (apiKeyDraft.trim().startsWith('sk-') ? 'openai' : 'gemini') : 'live');
    setKeyConfigOpen(false);
  };

  const handleBubbleAction = (action) => {
    if (!action) return;
    if (action.type === 'open_admin' && onOpenAdmin) {
      onOpenAdmin();
    } else if (action.type === 'open_site' && onOpenSite) {
      onOpenSite();
    }
  };

  const lastMessagePreview = (thread) => {
    const msgs = thread.messages || [];
    const last = msgs[msgs.length - 1];
    if (!last) return 'Iniciar conversa ao vivo';
    const clean = last.text.replace(/\*\*/g, '').replace(/\n+/g, ' ');
    return clean.length > 52 ? `${clean.slice(0, 52)}…` : clean;
  };

  return (
    <div
      ref={rootRef}
      className={`kc-root${isDragging ? ' dragging' : ''}${placementClasses}`}
      style={{ right: `${dockPos.right}px`, bottom: `${dockPos.bottom}px` }}
      aria-label="Atendimento ao vivo KONDO AI"
    >
      {/* Quick Shortcuts Popover (from 6-dot button next to FAB) */}
      {shortcutsOpen && (
        <div className={`kc-shortcuts${placementClasses}`} role="menu" aria-label="Atalhos rápidos KONDO">
          <button type="button" className="kc-shortcut-item" onClick={startNewChat}>
            <MessageSquarePlus size={16} color="#167C80" />
            <span>Nova conversa ao vivo</span>
          </button>
          <button
            type="button"
            className="kc-shortcut-item"
            onClick={() => {
              setShortcutsOpen(false);
              setOpen(true);
              setScreen('list');
            }}
          >
            <MessagesSquare size={16} color="#167C80" />
            <span>Seus chats</span>
          </button>
          {route === 'site' && onOpenAdmin && (
            <button
              type="button"
              className="kc-shortcut-item"
              onClick={() => {
                setShortcutsOpen(false);
                onOpenAdmin();
              }}
            >
              <Building2 size={16} color="#42B8A5" />
              <span>Entrar na KONDO</span>
            </button>
          )}
          {route !== 'site' && onOpenSite && (
            <button
              type="button"
              className="kc-shortcut-item"
              onClick={() => {
                setShortcutsOpen(false);
                onOpenSite();
              }}
            >
              <ArrowUpRight size={16} color="#42B8A5" />
              <span>Ver Site Institucional</span>
            </button>
          )}
          {isCustomPos && (
            <button type="button" className="kc-shortcut-item" onClick={handleResetDockPos}>
              <RotateCcw size={15} color="#637792" />
              <span>Repor posição predefinida</span>
            </button>
          )}
        </div>
      )}

      {/* Floating Chat Window */}
      {open && (
        <section
          className={`kc-win${expanded ? ' expanded' : ''}${placementClasses}`}
          style={{ maxHeight: `${maxWinHeight}px` }}
          role="dialog"
          aria-label={screen === 'list' ? 'Seus chats' : 'Atendimento KONDO'}
        >
          {/* Header Bar matching reference: Title + [New/Chats] [Expand] [Close] — also draggable */}
          <header
            className="kc-head"
            onPointerDown={handleDragPointerDown}
            onPointerMove={handleDragPointerMove}
            onPointerUp={handleDragPointerEnd}
            onPointerCancel={handleDragPointerEnd}
            title="Arraste para mover a janela do chat"
          >
            <div className="kc-head-left">
              {screen === 'chat' && (
                <button
                  type="button"
                  className="kc-icon-btn"
                  onClick={() => {
                    setKeyConfigOpen(false);
                    setScreen('list');
                  }}
                  aria-label="Voltar para Seus chats"
                  title="Seus chats"
                >
                  <ArrowLeft size={18} />
                </button>
              )}
              {screen === 'chat' && (
                <span className="kc-avatar kc-avatar-sm">
                  <KondoAvatarSvg size={18} />
                </span>
              )}
              <div style={{ minWidth: 0 }}>
                <div className="kc-head-title">
                  {screen === 'list' ? 'Seus chats' : activeThread?.title || 'Atendimento KONDO'}
                </div>
                {screen === 'chat' && (
                  <div className="kc-head-sub">
                    <i className="kc-online-dot" />
                    <span>
                      {liveProvider === 'gemini'
                        ? 'IA ao vivo • Gemini'
                        : liveProvider === 'openai'
                        ? 'IA ao vivo • OpenAI'
                        : 'IA ao vivo • Online'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="kc-head-actions">
              {screen === 'chat' && (
                <button
                  type="button"
                  className="kc-icon-btn"
                  onClick={() => setKeyConfigOpen((v) => !v)}
                  aria-label="Configurar chave de IA (Gemini / OpenAI)"
                  title="Ligar chave Gemini ou OpenAI"
                >
                  <KeyRound size={15} />
                </button>
              )}
              <button
                type="button"
                className="kc-icon-btn"
                onClick={startNewChat}
                aria-label="Iniciar nova conversa"
                title="Nova conversa"
              >
                <MessagesSquare size={17} />
              </button>
              <button
                type="button"
                className="kc-icon-btn"
                onClick={() => setExpanded((e) => !e)}
                aria-label={expanded ? 'Reduzir janela' : 'Expandir janela'}
                title={expanded ? 'Reduzir' : 'Expandir'}
              >
                {expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
              </button>
              <button
                type="button"
                className="kc-icon-btn"
                onClick={() => setOpen(false)}
                aria-label="Fechar chat"
                title="Fechar"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          {/* Optional Runtime Gemini / OpenAI Key Bar */}
          {screen === 'chat' && keyConfigOpen && (
            <form className="kc-key-bar" onSubmit={handleSaveApiKey}>
              <div className="kc-key-bar-title">
                <span>Ligar IA externa (Gemini ou OpenAI)</span>
                <button
                  type="button"
                  onClick={() => setKeyConfigOpen(false)}
                  style={{ border: 0, background: 'none', color: '#536379', cursor: 'pointer', fontSize: '11px', fontWeight: 700 }}
                >
                  Fechar
                </button>
              </div>
              <div className="kc-key-row">
                <input
                  type="password"
                  placeholder="Cole a chave Gemini (AIza...) ou OpenAI (sk-...)"
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                />
                <button type="submit">Ativar</button>
              </div>
            </form>
          )}

          {/* SCREEN 1: "Seus chats" — Clean white list with unread dot & live relative timestamp */}
          {screen === 'list' && (
            <div className="kc-list-wrap">
              {threads.map((t) => {
                const isUnread = (t.unread || 0) > 0;
                return (
                  <div
                    key={t.id}
                    role="button"
                    tabIndex={0}
                    className={`kc-thread${isUnread ? ' unread' : ''}`}
                    onClick={() => openThread(t.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openThread(t.id);
                      }
                    }}
                  >
                    {isUnread && <span className="kc-unread-dot" aria-label="Mensagem não lida" />}
                    <span className="kc-avatar">
                      <KondoAvatarSvg size={22} />
                    </span>
                    <div className="kc-thread-body">
                      <div className="kc-thread-top">
                        <span className="kc-thread-name">{t.title}</span>
                        <span className="kc-thread-time">{formatRelativeTime(t.updatedAt, nowTick)}</span>
                      </div>
                      <div className="kc-thread-preview">{lastMessagePreview(t)}</div>
                    </div>
                    <button
                      type="button"
                      className="kc-icon-btn"
                      onClick={(e) => deleteThread(t.id, e)}
                      aria-label={`Apagar conversa ${t.title}`}
                      title="Apagar conversa"
                      style={{ width: '28px', height: '28px', color: '#7D91A8', flexShrink: 0 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* SCREEN 2: Free-form Live Visitor <-> AI Conversation (ZERO canned SMS buttons) */}
          {screen === 'chat' && activeThread && (
            <>
              <div className="kc-messages">
                {activeThread.messages.map((msg) => (
                  <div key={msg.id} className={`kc-msg-row ${msg.sender}`}>
                    {msg.sender === 'ai' && (
                      <span className="kc-avatar kc-avatar-sm">
                        <KondoAvatarSvg size={17} />
                      </span>
                    )}
                    <div className="kc-bubble">
                      <div>{renderRichText(msg.text)}</div>
                      {msg.action && (
                        <button
                          type="button"
                          className="kc-action-btn"
                          onClick={() => handleBubbleAction(msg.action)}
                        >
                          <span>{msg.action.label}</span>
                          <ArrowUpRight size={14} />
                        </button>
                      )}
                      <span className="kc-msg-time">{formatClock(msg.ts)}</span>
                    </div>
                  </div>
                ))}

                {typing && (
                  <div className="kc-msg-row ai">
                    <span className="kc-avatar kc-avatar-sm">
                      <KondoAvatarSvg size={17} />
                    </span>
                    <div className="kc-typing" aria-label="KONDO AI está a escrever">
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                )}

                {streamingText && (
                  <div className="kc-msg-row ai">
                    <span className="kc-avatar kc-avatar-sm">
                      <KondoAvatarSvg size={17} />
                    </span>
                    <div className="kc-bubble">
                      <div>{renderRichText(streamingText)}</div>
                    </div>
                  </div>
                )}

                <div ref={listEndRef} />
              </div>

              <form className="kc-composer" onSubmit={handleSend}>
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Escreva a sua mensagem..."
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={typing || Boolean(streamingText)}
                  aria-label="Escreva a sua mensagem para a KONDO AI"
                />
                <button
                  type="submit"
                  className="kc-send"
                  disabled={typing || Boolean(streamingText) || !draft.trim()}
                  aria-label="Enviar mensagem"
                >
                  <Send size={17} />
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {/* Floating Dock: 6-dot Drag Handle / Quick Menu + Circular FAB */}
      <div ref={dockRef} className="kc-dock">
        <button
          type="button"
          className={`kc-grid-btn${isDragging ? ' grabbing' : ''}`}
          onPointerDown={handleDragPointerDown}
          onPointerMove={handleDragPointerMove}
          onPointerUp={handleDragPointerEnd}
          onPointerCancel={handleDragPointerEnd}
          onClick={() => {
            if (suppressNextClickRef.current) return;
            setShortcutsOpen((s) => !s);
          }}
          onDoubleClick={handleResetDockPos}
          aria-label="Arrastar posição do chat ou abrir atalhos rápidos"
          title="Arraste para mover • Clique para atalhos • Duplo clique para posição predefinida"
        >
          <GripVertical size={18} />
        </button>

        <button
          type="button"
          className="kc-fab"
          onClick={handleToggleFab}
          aria-label={open ? 'Fechar chat KONDO' : 'Abrir chat ao vivo KONDO'}
          title={open ? 'Fechar chat' : 'Atendimento KONDO'}
        >
          {open ? <X size={24} /> : <Sparkles size={24} />}
          {!open && totalUnread > 0 && <span className="kc-fab-badge">{totalUnread}</span>}
          {!open && totalUnread === 0 && <span className="kc-fab-dot" />}
        </button>
      </div>
    </div>
  );
}
