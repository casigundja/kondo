import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const prefersReducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

export const ECO_PRODUCTS = [
  {
    k: 'app',
    n: 'KONDO Morador',
    t: 'Aplicativo dos residentes',
    r: 'Aplicativo completo para residentes: quotas via KONDO Pay (Multicaixa), reservas, assembleias e autorizações de portaria.',
    h: 'coloca a comunidade inteira no bolso do morador',
    hl: 'KONDO Morador',
    its: [
      {
        i: 'smartphone',
        t: 'KONDO Pay, reservas e assembleias num toque',
        d: 'O morador paga a quota mensal por referência Multicaixa Express, reserva áreas comuns e vota nas assembleias virtuais pelo telemóvel.',
        v: 'app-1',
      },
      {
        i: 'lock',
        t: 'Dados sensíveis 100% seguros',
        d: 'A validação do Bilhete de Identidade e a biometria facial seguem autorização explícita do residente, mantendo a privacidade protegida.',
        v: 'app-2',
      },
      {
        i: 'contact-round',
        t: 'Experiência unificada para cada unidade',
        d: 'Comunicados, ocorrências, documentos, consumos, encomendas e notificações em tempo real num só aplicativo moderno.',
        v: 'app-3',
      },
    ],
  },
  {
    k: 'plus',
    n: 'KONDO Admin & Síndico',
    t: 'Administração central & gestão',
    r: 'Plataforma multiempresa e multi-condomínio que une administradora, síndico, portaria e manutenção.',
    h: 'digitaliza toda a operação multi-condomínio',
    hl: 'KONDO Admin & Síndico',
    its: [
      {
        i: 'door-open',
        t: 'Gestão multiempresa com isolamento de dados',
        d: 'Cada administradora gere a sua carteira de condomínios, equipas, permissões e portarias sincronizadas em tempo real.',
        v: 'plus-1',
      },
      {
        i: 'wrench',
        t: 'KONDO Síndico com controlo total da rotina',
        d: 'Manutenções preventivas de geradores, elevadores e áreas comuns integradas com o aplicativo do morador e a equipa técnica.',
        v: 'plus-2',
      },
      {
        i: 'chart-column',
        t: 'KONDO Pay e prestação de contas em Kwanzas',
        d: 'Balancete interativo, reconciliação Multicaixa Express, alerta de despesas e relatórios transparentes para o conselho.',
        v: 'plus-3',
      },
    ],
  },
  {
    k: 'acc',
    n: 'KONDO Access',
    t: 'Controle de acessos',
    r: 'Biometria facial, QR Code e equipamentos de portaria conectados sem precisar trocar hardware.',
    h: 'transforma hardware e software em segurança contínua',
    hl: 'KONDO Access',
    its: [
      {
        i: 'network',
        t: 'Compatível com os principais fabricantes',
        d: 'Hikvision, Dahua, Intelbras, Control iD, ZKTeco e mais: reconhecimento facial, biometria, TAGs, cancelas e leitura de matrículas.',
        v: 'acc-1',
      },
      {
        i: 'shield-check',
        t: 'Segurança de nível bancário',
        d: 'Documento (BI) validado e biometria com prova de vida. Só entra no condomínio quem tem autorização ativa e auditável.',
        v: 'acc-2',
      },
      {
        i: 'wifi',
        t: 'Portaria operacional 24h por dia',
        d: 'Nuvem e servidor local sincronizados: o controlo de acessos continua a operar mesmo em oscilações de internet.',
        v: 'acc-3',
      },
    ],
  },
  {
    k: 'ast',
    n: 'KONDO Services & IA',
    t: 'Serviços, fornecedores & IA',
    r: 'Atendimento inteligente no WhatsApp + rede verificada de serviços e fornecedores para o condomínio.',
    h: 'conecta inteligência artificial e prestadores verificados',
    hl: 'KONDO Services',
    its: [
      {
        i: 'messages-square',
        t: 'Atendimento inteligente num único canal',
        d: 'Um número de WhatsApp profissional (+244) integrado à portaria, ao síndico e à administradora na mesma plataforma.',
        v: 'ast-1',
      },
      {
        i: 'sparkles',
        t: 'Respostas imediatas com base nos documentos',
        d: 'Regimento interno e normas do condomínio viram respostas instantâneas, reduzindo até 55% do volume operacional diário.',
        v: 'ast-2',
      },
      {
        i: 'users',
        t: 'Fornecedores e serviços homologados em Angola',
        d: 'Contratação e acompanhamento de prestadores técnicos e conveniências para moradores diretamente pelo ecossistema KONDO.',
        v: 'ast-3',
      },
    ],
  },
];

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function useLayoutMode() {
  const [mode, setMode] = useState('desktop');

  useIsoLayoutEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setMode(mq.matches ? 'desktop' : 'responsive');
    update();
    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return mode;
}

function createScrollEngine(initialLayout = 'desktop') {
  let resizeTimer;
  let infTimer;
  let layout = initialLayout;
  let mounted = false;
  let rafId = 0;
  let lastTs = 0;
  let needsTick = false;
  let lock = null;
  let marquees = [];
  let bootTimers = [];
  let lastUserInput = 0;
  let activeTab = -1;
  let prevTab = null;
  let lastHeaderY = null;
  let heroP = null;
  let heroCoverP = null;
  let cachedSize = '';
  let wasStatic = false;
  let mobileHcov = null;
  let mobileHcovTs = 0;
  let prevM05Top = null;
  let anchorClickTs = 0;

  const setTab = (idx) => {
    const el = document.getElementById('perfis');
    if (!el) return;
    const old = prevTab;
    el.setAttribute('data-tab', String(idx));
    const tabs = el.querySelectorAll('.pf-tab');
    for (let i = 0; i < tabs.length; i += 1) {
      tabs[i].setAttribute('aria-selected', i === idx ? 'true' : 'false');
    }
    if (el.classList.contains('v1')) {
      const switched = old != null && old !== idx;
      if (switched) el.style.setProperty('--dir', idx > old ? '1' : '-1');
      const panels = el.querySelectorAll('.pf-pn');
      for (let i = 0; i < panels.length; i += 1) {
        const st = i === idx ? 'in' : switched && i === old ? 'out' : '';
        if ((panels[i].getAttribute('data-st') || '') !== st) {
          if (st) panels[i].setAttribute('data-st', st);
          else panels[i].removeAttribute('data-st');
        }
        if (switched && i === idx) panels[i].setAttribute('data-sw', '');
      }
    }
    prevTab = idx;
  };

  const onLockInput = (e) => {
    if (!lock) return;
    if (performance.now() > lock.until) {
      releaseLock();
    } else if (e.type === 'wheel' && e.deltaY < -4) {
      releaseLock();
    } else {
      if (e.type === 'keydown') {
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
          return;
        }
        if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) {
          releaseLock();
          return;
        }
        if (!['ArrowDown', 'PageDown', 'End', ' ', 'Spacebar'].includes(e.key)) {
          return;
        }
      }
      if (e.cancelable) e.preventDefault();
    }
  };

  function releaseLock() {
    if (!lock) return;
    clearTimeout(lock.tm);
    lock = null;
    ['wheel', 'touchmove', 'keydown'].forEach((ev) =>
      window.removeEventListener(ev, onLockInput, { capture: true })
    );
  }

  const animateCount = (el) => {
    const target = parseFloat(el.getAttribute('data-count') || '');
    if (!(target > 0)) return;
    const pre = el.getAttribute('data-pre') || '';
    const suf = el.getAttribute('data-suf') || '';
    const format = (val) => pre + Math.round(val).toLocaleString('pt-PT') + suf;
    const delay = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
    el.textContent = format(0);
    setTimeout(() => {
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / 1400);
        el.textContent = format(target * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, 1000 * delay);
  };

  const tick = () => {
    const root = document.getElementById('lp');
    if (!root) return;

    const findScrollParent = (node) => {
      let cur = node.parentElement;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        const ov = getComputedStyle(cur).overflowY;
        if ((ov === 'auto' || ov === 'scroll') && cur.scrollHeight > cur.clientHeight + 2) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const sp = findScrollParent(root);
    const vw = root.clientWidth || window.innerWidth;
    const vh = sp ? sp.clientHeight : window.innerHeight;
    const zoomScale = layout === 'desktop' ? Math.min(1, vw / 1440) : 1;
    const pg = root.querySelector('.x-pg');
    if (pg) {
      pg.style.setProperty('zoom', zoomScale < 1 ? String(zoomScale) : '');
      pg.style.width = zoomScale < 1 ? `${vw / zoomScale}px` : '';
    }

    const reduced = prefersReducedMotion();
    const qsAll = (sel) => Array.prototype.slice.call(root.querySelectorAll(sel));
    const now = performance.now();
    let dt = (now - (lastTs || 0)) / 1000;
    if (!(dt > 0 && dt < 0.1)) dt = 1 / 60;
    lastTs = now;
    const alpha = 1 - Math.exp(-dt / 0.3);
    needsTick = false;

    const smooth = (el, key, target) => {
      let val = el[key];
      if (val == null) {
        val = target;
      } else {
        val += (target - val) * alpha;
        if (Math.abs(target - val) < 6e-4) val = target;
        else needsTick = true;
      }
      el[key] = val;
      return val;
    };

    const setStep = (el, p) => {
      const steps = parseInt(el.getAttribute('data-steps') || '0', 10);
      if (steps > 1) {
        const s = String(Math.min(steps - 1, Math.floor(p * steps)));
        if (el.getAttribute('data-step') !== s) el.setAttribute('data-step', s);
      }
    };

    if (reduced || vh > 2400 || vh < 240) {
      root.setAttribute('data-static', '');
      root.removeAttribute('data-anim');
      root.style.removeProperty('--vh');
      qsAll('[data-rv]').forEach((el) => el.setAttribute('data-on', ''));
      wasStatic = true;
      qsAll('[data-pin],[data-prog],[data-q]').forEach((el) => {
        el.style.removeProperty('--p');
        el.style.removeProperty('--q');
        el.removeAttribute('data-step');
        el.removeAttribute('data-st');
        el.__p = null;
        el.__q = null;
        el.__ss = null;
        el.__sq = null;
      });
      releaseLock();
      const dot = root.querySelector('.cd-dot');
      if (dot) dot.style.transform = '';
      const cov = root.querySelector('[data-cover]');
      if (cov) cov.style.removeProperty('margin-top');
      const hdr = root.querySelector('.x-hdr');
      if (hdr) {
        hdr.removeAttribute('data-hide');
        hdr.removeAttribute('data-mid');
      }
      return;
    }

    root.setAttribute('data-anim', '');
    root.removeAttribute('data-static');
    root.style.setProperty('--vh', (vh / zoomScale).toFixed(2));

    if (layout === 'responsive') {
      const m01 = root.querySelector('.m01');
      const tx = m01 && m01.querySelector('.h1-tx');
      const cta = tx && tx.querySelector('.h1-cta');
      if (m01 && tx && cta) {
        const flT = tx.offsetTop + cta.offsetTop + cta.offsetHeight + 32;
        if (m01.__flT !== flT) {
          m01.__flT = flT;
          m01.style.setProperty('--flT', `${flT}px`);
          m01.style.setProperty('--flTn', String(flT));
        }
      }
    }

    const spTop = sp ? sp.getBoundingClientRect().top : 0;
    const scroller = sp || document.scrollingElement || document.documentElement;
    const atBottom = scroller.scrollTop + vh >= scroller.scrollHeight - 8;

    const hdr = root.querySelector('.x-hdr');
    if (hdr) {
      const st = scroller.scrollTop;
      if ((st > 4) !== hdr.hasAttribute('data-sc')) {
        if (st > 4) hdr.setAttribute('data-sc', '');
        else hdr.removeAttribute('data-sc');
      }
      const threshold = 0.2 * vh;
      if (lastHeaderY == null) lastHeaderY = st;
      if (Math.abs(st - lastHeaderY) >= 5) {
        const hide = st > threshold && st > lastHeaderY;
        if (hide !== hdr.hasAttribute('data-hide')) {
          if (hide) hdr.setAttribute('data-hide', '');
          else hdr.removeAttribute('data-hide');
        }
        lastHeaderY = st;
      }
      if (st <= threshold && hdr.hasAttribute('data-hide')) {
        hdr.removeAttribute('data-hide');
      }
      const mid = st > threshold && !(heroP != null && heroCoverP != null && heroP < heroCoverP);
      if (mid !== hdr.hasAttribute('data-mid')) {
        if (mid) hdr.setAttribute('data-mid', '');
        else hdr.removeAttribute('data-mid');
      }
      if (layout === 'responsive') {
        const ctc = root.querySelector('#contato');
        const end = !!ctc && ctc.getBoundingClientRect().top - spTop < 0.9 * vh;
        if (end !== hdr.hasAttribute('data-end')) {
          if (end) hdr.setAttribute('data-end', '');
          else hdr.removeAttribute('data-end');
        }
      }
    }

    const s01 = root.querySelector('.s01.v1');
    const cover = root.querySelector('[data-cover]');
    if (s01 && cover) {
      const szKey = `${vw}x${vh}`;
      if (cachedSize !== szKey) {
        cachedSize = szKey;
        heroCoverP = ((heroEl, viewH, viewW) => {
          const path = heroEl.querySelector('.h-sq path');
          if (!path || !path.isPointInFill) return 0.5;
          const pad = Math.max(64, Math.min(120, 0.1 * viewH));
          const cx = viewW / 2;
          const pts = [
            [16, 16],
            [viewW - 16, 16],
            [16, viewH - 1],
            [viewW - 16, viewH - 1],
            [16, viewH / 2],
            [viewW - 16, viewH / 2],
            [cx, 16],
          ];
          const svg = path.ownerSVGElement;
          const coversAll = (val) => {
            const sc = 1 + 1.7 * val;
            const topY = viewH - pad + val * (pad - 0.5 * viewH - 1346);
            const leftX = cx - 672 * sc;
            return pts.every(([px, py]) => {
              const lx = ((px - leftX) / (1344 * sc)) * 124;
              const ly = ((py - topY) / (997 * sc)) * 92;
              if (lx < 0 || lx > 124 || ly < 0 || ly > 92) return false;
              let pt;
              try {
                pt = new DOMPoint(lx, ly);
              } catch {
                pt = svg.createSVGPoint();
                pt.x = lx;
                pt.y = ly;
              }
              return path.isPointInFill(pt);
            });
          };
          let lo = 0;
          let hi = 1;
          for (let k = 0; k < 16; k += 1) {
            const mid = (lo + hi) / 2;
            if (coversAll(mid)) hi = mid;
            else lo = mid;
          }
          const ec = Math.min(1, 1.06 * hi);
          heroEl.style.setProperty('--ec', ec.toFixed(4));
          lo = 0;
          hi = 1;
          for (let k = 0; k < 16; k += 1) {
            const mid = (lo + hi) / 2;
            const u = Math.min(1, mid / 0.92);
            if (coversAll(ec * u * u * u * (u * (6 * u - 15) + 10))) hi = mid;
            else lo = mid;
          }
          return hi;
        })(s01, vh / zoomScale, vw / zoomScale);
      }
      const len = parseFloat(getComputedStyle(s01).getPropertyValue('--len')) || 1100;
      const t = Math.min(1, (heroCoverP || 0.5) + 0.015);
      const mt = `${(-(vh / zoomScale + len * (1 - t))).toFixed(1)}px`;
      if (cover.style.marginTop !== mt) cover.style.marginTop = mt;
    }

    if (wasStatic) {
      wasStatic = false;
      qsAll('[data-rv][data-on]').forEach((el) => {
        if (el.getBoundingClientRect().top - spTop > 0.9 * vh) {
          el.removeAttribute('data-on');
        }
      });
    }

    qsAll('[data-rv]:not([data-on])').forEach((el) => {
      const rect = el.getBoundingClientRect();
      const th = parseFloat(el.getAttribute('data-t') || '0.88');
      if (rect.top - spTop < vh * th || (atBottom && rect.top - spTop < vh)) {
        el.setAttribute('data-on', '');
        if (el.hasAttribute('data-count')) animateCount(el);
      }
    });

    qsAll('[data-pin]').forEach((el) => {
      const rect = el.getBoundingClientRect();
      const range = rect.height - vh;
      const rawP = range > 1 ? clamp01(-(rect.top - spTop) / range) : 0;
      const p = el.hasAttribute('data-sm') ? smooth(el, '__ss', rawP) : rawP;
      const pStr = p.toFixed(4);
      if (el.__p !== pStr) {
        el.__p = pStr;
        el.style.setProperty('--p', pStr);
      }
      setStep(el, p);

      if (el.id === 'topo') {
        heroP = p;
        if (layout === 'responsive') {
          const m05 = root.querySelector('.m05');
          const u = Math.min(1, p / 0.9);
          const eased = u * u * u * (u * (6 * u - 15) + 10);
          const sqY = vh - 44 - eased * (vh + (vw >= 700 ? 80 : 60));
          const m05Top = m05 ? m05.getBoundingClientRect().top - spTop + 80 : vh;
          const cov = eased >= 0.999 || sqY <= m05Top - 4 || rect.bottom - spTop <= 0;
          if (cov !== mobileHcov) {
            mobileHcov = cov;
            if (cov) {
              root.setAttribute('data-hcov', '');
              mobileHcovTs = performance.now();
            } else {
              root.removeAttribute('data-hcov');
            }
          }
          if (m05) {
            const topRel = m05.getBoundingClientRect().top - spTop;
            const fromAnchor = !!anchorClickTs && lastUserInput < anchorClickTs && performance.now() - anchorClickTs < 2500;
            if (topRel <= 0 && prevM05Top > 0 && !lock && !fromAnchor && (!mobileHcov || performance.now() - mobileHcovTs < 900)) {
              const targetY = Math.round(scroller.scrollTop + topRel);
              lock = {
                y: targetY,
                se: scroller,
                until: performance.now() + 700,
                tm: setTimeout(() => releaseLock(), 700),
              };
              ['wheel', 'touchmove', 'keydown'].forEach((ev) =>
                window.addEventListener(ev, onLockInput, { passive: false, capture: true })
              );
              if (scroller.scrollTop > targetY + 0.5) {
                scroller.scrollTo({ top: targetY, behavior: 'instant' });
              }
              lastHeaderY = targetY;
            }
            prevM05Top = topRel;
          }
        }
        const off = rect.bottom - spTop <= 0 || p >= 0.999;
        if (off !== el.hasAttribute('data-off')) {
          if (off) el.setAttribute('data-off', '');
          else el.removeAttribute('data-off');
          const catSvg = el.querySelector('.h-cat');
          if (catSvg) {
            try {
              if (off && catSvg.pauseAnimations) catSvg.pauseAnimations();
              else if (!off && catSvg.unpauseAnimations) catSvg.unpauseAnimations();
            } catch {}
          }
        }
      }

      const resetIn = () => {
        el.removeAttribute('data-in');
        el.style.removeProperty('--dir');
        const sw = el.querySelectorAll('[data-sw]');
        for (let i = 0; i < sw.length; i += 1) sw[i].removeAttribute('data-sw');
      };

      if (el.hasAttribute('data-cover')) {
        const isIn = rect.top - spTop <= 1 && (heroCoverP == null || heroP == null || heroP >= heroCoverP);
        if (isIn !== el.hasAttribute('data-in')) {
          if (isIn) el.setAttribute('data-in', '');
          else resetIn();
        }
      }

      const fromAnchorLock = !!anchorClickTs && performance.now() - anchorClickTs < 2500;
      if (
        el.hasAttribute('data-lock') &&
        !el.hasAttribute('data-show') &&
        !lock &&
        !fromAnchorLock &&
        rect.top - spTop <= 0 &&
        rawP < 0.35 &&
        performance.now() - lastUserInput < 450
      ) {
        const curY = scroller.scrollTop;
        const lockY = Math.round(Math.min(curY, curY + (rect.top - spTop) + 0.05 * range));
        const dur = parseFloat(el.getAttribute('data-lock') || '') || 2400;
        el.setAttribute('data-show', '');
        lock = {
          y: lockY,
          se: scroller,
          until: performance.now() + dur,
          tm: setTimeout(() => releaseLock(), dur),
        };
        ['wheel', 'touchmove', 'keydown'].forEach((ev) =>
          window.addEventListener(ev, onLockInput, { passive: false, capture: true })
        );
        if (curY > lockY + 0.5) scroller.scrollTo({ top: lockY, behavior: 'instant' });
      }

      if (el.hasAttribute('data-in-at')) {
        const relTop = rect.top - spTop;
        const th = parseFloat(el.getAttribute('data-in-at') || '0');
        const isIn = (el.id !== 'perfis' || mobileHcov !== false) && (el.hasAttribute('data-in') ? relTop < vh : relTop < vh * th);
        if (isIn !== el.hasAttribute('data-in')) {
          if (isIn) el.setAttribute('data-in', '');
          else resetIn();
        }
      }

      if (el.hasAttribute('data-show-at')) {
        let show = p >= parseFloat(el.getAttribute('data-show-at') || '0');
        if (!show && el.hasAttribute('data-keep') && el.hasAttribute('data-show')) {
          show = rect.top - spTop < vh;
        }
        if (show !== el.hasAttribute('data-show')) {
          if (show) el.setAttribute('data-show', '');
          else el.removeAttribute('data-show');
        }
      }

      if (el.id === 'perfis') {
        const splits = (el.getAttribute('data-tabs') || '.34,.67').split(',').map(parseFloat);
        const tabIdx = p < splits[0] ? 0 : p < splits[1] ? 1 : 2;
        if (tabIdx !== activeTab) {
          activeTab = tabIdx;
          setTab(tabIdx);
        }
      }
    });

    qsAll('[data-cover]:not([data-pin])').forEach((el) => {
      const rect = el.getBoundingClientRect();
      const isIn = rect.top - spTop <= 1 && (heroCoverP == null || heroP == null || heroP >= heroCoverP);
      if (isIn !== el.hasAttribute('data-in')) {
        if (isIn) {
          el.setAttribute('data-in', '');
          const fromAnchorCov = !!anchorClickTs && performance.now() - anchorClickTs < 2500;
          if (!lock && !fromAnchorCov && performance.now() - lastUserInput < 450) {
            const targetY = Math.round(scroller.scrollTop + rect.top - spTop);
            lock = {
              y: targetY,
              se: scroller,
              until: performance.now() + 700,
              tm: setTimeout(() => releaseLock(), 700),
            };
            ['wheel', 'touchmove', 'keydown'].forEach((ev) =>
              window.addEventListener(ev, onLockInput, { passive: false, capture: true })
            );
            if (scroller.scrollTop > targetY + 0.5) {
              scroller.scrollTo({ top: targetY, behavior: 'instant' });
            }
          }
        } else {
          el.removeAttribute('data-in');
        }
      }
    });

    qsAll('[data-prog]').forEach((el) => {
      const rect = el.getBoundingClientRect();
      const offset = parseFloat(el.getAttribute('data-o') || '0') * zoomScale;
      const len = parseFloat(el.getAttribute('data-l') || String(rect.height / zoomScale)) * zoomScale;
      const p = clamp01((0.55 * vh - (rect.top - spTop + offset)) / len);
      el.style.setProperty('--p', p.toFixed(4));
      el.setAttribute('data-st', String(p > 0.76 ? 3 : p > 0.4 ? 2 : p > 0.05 ? 1 : 0));
      setStep(el, p);

      const trk =
        (layout === 'responsive' &&
          Array.prototype.slice
            .call(el.querySelectorAll('.cd-trk'))
            .find((pEl) => pEl.getBoundingClientRect().height > 0)) ||
        el.querySelector('.cd-trk');
      const dot = el.querySelector('.cd-dot');
      if (trk && dot && trk.getTotalLength) {
        const total = trk.getTotalLength();
        const pt = trk.getPointAtLength(total * p);
        dot.style.transform = `translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px)`;
      }
    });

    qsAll('[data-q]').forEach((el) => {
      const rect = el.getBoundingClientRect();
      const rawQ = clamp01((vh - (rect.top - spTop)) / (0.9 * vh));
      const q = (el.hasAttribute('data-sm') ? smooth(el, '__sq', rawQ) : rawQ).toFixed(4);
      if (el.__q !== q) {
        el.__q = q;
        el.style.setProperty('--q', q);
      }
    });

    if (needsTick) schedule();
  };

  function schedule() {
    if (!mounted) return;
    if (!rafId) {
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        if (mounted) tick();
      });
    }
  }

  const onScrollClamp = () => {
    if (!lock) return;
    if (performance.now() > lock.until) releaseLock();
    else if (lock.se.scrollTop > lock.y + 0.5) lock.se.scrollTo({ top: lock.y, behavior: 'instant' });
    else if (lock.se.scrollTop < lock.y - 40) releaseLock();
  };

  const onUserInput = () => {
    lastUserInput = performance.now();
  };

  const onDocClick = (e) => {
    const link = e.target && e.target.closest && e.target.closest('a[href^="#"]');
    if (link && (link.getAttribute('href') || '').length > 1) {
      anchorClickTs = performance.now();
    }
  };

  const setupMarquees = () => {
    marquees.forEach((m) => {
      try {
        m.a.cancel();
      } catch {}
      if (m.raf) cancelAnimationFrame(m.raf);
      m.off();
    });
    marquees = [];
    if (prefersReducedMotion()) return;

    document.querySelectorAll('[data-inf]').forEach((el) => {
      const track = el.querySelector('.inf-t');
      const first = track && track.firstElementChild;
      if (!first || !track || !track.animate) return;
      const w = first.offsetWidth;
      if (!w) return;
      const speed = parseFloat(el.getAttribute('data-inf') || '') || 40;
      const anim = track.animate(
        [{ transform: 'translate3d(0px,0,0)' }, { transform: `translate3d(${-w}px,0,0)` }],
        { duration: (w / speed) * 1000, iterations: Infinity, easing: 'linear' }
      );
      const hoverRate = parseFloat(el.getAttribute('data-inf-hover') || '0.25');
      const state = { a: anim, rate: 1, target: 1, raf: 0, off: () => {} };
      const lerpRate = () => {
        state.rate += 0.07 * (state.target - state.rate);
        if (Math.abs(state.target - state.rate) < 0.004) state.rate = state.target;
        if (anim.updatePlaybackRate) anim.updatePlaybackRate(state.rate);
        else anim.playbackRate = state.rate;
        state.raf = state.rate !== state.target ? requestAnimationFrame(lerpRate) : 0;
      };
      const setTarget = (val) => () => {
        state.target = val;
        if (!state.raf) state.raf = requestAnimationFrame(lerpRate);
      };
      const slow = setTarget(hoverRate);
      const fast = setTarget(1);
      el.addEventListener('pointerenter', slow);
      el.addEventListener('pointerleave', fast);
      el.addEventListener('touchstart', slow, { passive: true });
      el.addEventListener('touchend', fast);
      el.addEventListener('touchcancel', fast);
      state.off = () => {
        el.removeEventListener('pointerenter', slow);
        el.removeEventListener('pointerleave', fast);
        el.removeEventListener('touchstart', slow);
        el.removeEventListener('touchend', fast);
        el.removeEventListener('touchcancel', fast);
      };
      marquees.push(state);
    });
  };

  const onResizeMarquee = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(setupMarquees, 220);
  };

  return {
    schedule,
    setTab,
    setLayout: (next) => {
      if (next !== layout) {
        layout = next;
        cachedSize = '';
        heroCoverP = null;
        heroP = null;
        lastHeaderY = null;
        prevTab = null;
        activeTab = -1;
        lastTs = 0;
        mobileHcov = null;
        prevM05Top = null;
        if (next === 'desktop') {
          const root = document.getElementById('lp');
          if (root) root.removeAttribute('data-hcov');
        }
        if (mounted) {
          onResizeMarquee();
          schedule();
        }
      }
    },
    mount: () => {
      mounted = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      document.addEventListener('scroll', onScrollClamp, { passive: true, capture: true });
      document.addEventListener('scroll', schedule, { passive: true, capture: true });
      window.addEventListener('scroll', schedule, { passive: true });
      ['wheel', 'touchmove', 'keydown'].forEach((ev) =>
        window.addEventListener(ev, onUserInput, { passive: true, capture: true })
      );
      document.addEventListener('click', onDocClick, true);
      window.addEventListener('resize', schedule);
      window.addEventListener('resize', onResizeMarquee);
      infTimer = setTimeout(() => {
        if (mounted) setupMarquees();
      }, 80);
      try {
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => {
            if (!mounted) return;
            setupMarquees();
            schedule();
          });
        }
      } catch {}
      tick();
      bootTimers = [100, 400, 1200, 2600].map((ms) => setTimeout(schedule, ms));
    },
    unmount: () => {
      mounted = false;
      document.removeEventListener('scroll', schedule, { capture: true });
      document.removeEventListener('scroll', onScrollClamp, { capture: true });
      window.removeEventListener('scroll', schedule);
      ['wheel', 'touchmove', 'keydown'].forEach((ev) =>
        window.removeEventListener(ev, onUserInput, { capture: true })
      );
      releaseLock();
      document.removeEventListener('click', onDocClick, true);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('resize', onResizeMarquee);
      clearTimeout(resizeTimer);
      clearTimeout(infTimer);
      marquees.forEach((m) => {
        try {
          m.a.cancel();
        } catch {}
        if (m.raf) cancelAnimationFrame(m.raf);
        m.off();
      });
      marquees = [];
      bootTimers.forEach((id) => clearTimeout(id));
      bootTimers = [];
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      needsTick = false;
      lastTs = 0;
      cachedSize = '';
      heroCoverP = null;
      heroP = null;
      lastHeaderY = null;
      prevTab = null;
      activeTab = -1;
      wasStatic = false;
      mobileHcov = null;
      prevM05Top = null;
    },
  };
}

export function useScrollEngine(layout) {
  const engine = useMemo(() => createScrollEngine(layout), []);
  useEffect(() => {
    engine.setLayout(layout);
  }, [engine, layout]);
  useEffect(() => {
    engine.mount();
    return () => engine.unmount();
  }, [engine]);
  return engine;
}

const INITIAL_STATE = {
  modal: 0,
  eco: -1,
  ecoI: 0,
  nav: 0,
  fNm: '',
  fEm: '',
  fPh: '',
  fCg: '',
  fAc: false,
  tNm: 0,
  tEm: 0,
  tPh: 0,
  sending: 0,
  sendErr: '',
  ask: 0,
  mOut: 0,
  eOut: 0,
  mFx: 0,
  mFy: 24,
  eFx: 0,
  eFy: 24,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}(\.[a-z]{2,})?$/i;

const stop = (e) => {
  if (e && e.stopPropagation) e.stopPropagation();
};
const prevent = (e) => {
  if (e && e.preventDefault) e.preventDefault();
};
const originFromEvent = (e) => {
  const el = e && e.currentTarget && e.currentTarget.getBoundingClientRect ? e.currentTarget : null;
  if (!el) return { x: 0, y: 24 };
  const r = el.getBoundingClientRect();
  return {
    x: Math.round(r.left + r.width / 2 - window.innerWidth / 2),
    y: Math.round(r.top + r.height / 2 - window.innerHeight / 2),
  };
};

// Máscara angolana: +244 9XX XXX XXX
function formatAngolaPhone(rawDigits) {
  let d = rawDigits.replace(/\D/g, '');
  if (d.startsWith('244')) d = d.slice(3);
  d = d.slice(0, 9);
  if (!d) return '';
  if (d.length <= 3) return `+244 ${d}`;
  if (d.length <= 6) return `+244 ${d.slice(0, 3)} ${d.slice(3)}`;
  return `+244 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

export function useLandingController(engine, layout) {
  const [st, setSt] = useState(INITIAL_STATE);
  const stRef = useRef(st);
  stRef.current = st;

  const prevModalRef = useRef(0);
  const ecoIntervalRef = useRef(null);
  const autoCloseRef = useRef(null);

  const patch = useCallback((p) => {
    setSt((cur) => ({ ...cur, ...p }));
  }, []);

  const validate = useCallback(() => {
    const s = stRef.current;
    let digits = (s.fPh || '').replace(/\D/g, '');
    if (digits.startsWith('244')) digits = digits.slice(3);
    return {
      nm: (s.fNm || '').trim().length >= 2,
      em: EMAIL_RE.test(s.fEm || ''),
      ph: digits.length === 9,
      cg: !!s.fCg,
    };
  }, []);

  const closeModalImmediate = useCallback(() => {
    if (stRef.current.mOut) return;
    patch({ mOut: 1, ask: 0 });
    setTimeout(() => patch({ modal: 0, mOut: 0 }), 210);
  }, [patch]);

  const stopEcoTimer = useCallback(() => {
    if (ecoIntervalRef.current) {
      clearInterval(ecoIntervalRef.current);
      ecoIntervalRef.current = null;
    }
  }, []);

  const openModal = useCallback(
    (e) => {
      prevent(e);
      const pos = originFromEvent(e);
      patch({ modal: 1, eco: -1, mFx: pos.x, mFy: pos.y });
    },
    [patch]
  );

  const closeModal = useCallback(
    (e) => {
      prevent(e);
      const s = stRef.current;
      if (s.modal === 1 && !!(s.fNm || s.fEm || s.fPh || s.fCg) && !s.ask && !s.sending) {
        patch({ ask: 1 });
      } else {
        closeModalImmediate();
      }
    },
    [patch, closeModalImmediate]
  );

  const scheduleAutoClose = useCallback(() => {
    if (layout === 'responsive') {
      if (autoCloseRef.current) clearTimeout(autoCloseRef.current);
      autoCloseRef.current = setTimeout(() => {
        if (stRef.current.modal === 2) {
          closeModalImmediate();
          setTimeout(
            () =>
              patch({
                fNm: '',
                fEm: '',
                fPh: '',
                fCg: '',
                fAc: false,
                tNm: 0,
                tEm: 0,
                tPh: 0,
              }),
            260
          );
        }
      }, 2600);
    }
  }, [layout, patch, closeModalImmediate]);

  const send = useCallback(
    (e) => {
      prevent(e);
      const v = validate();
      const s = stRef.current;
      if (v.nm && v.em && v.ph && v.cg && s.fAc && !s.sending) {
        patch({ sending: 1, sendErr: '' });
        // Simulação local instantânea de envio de lead (sem envio externo)
        setTimeout(() => {
          patch({ modal: 2, sending: 0 });
          scheduleAutoClose();
        }, 650);
      } else {
        patch({ tNm: 1, tEm: 1, tPh: 1 });
      }
    },
    [validate, patch, scheduleAutoClose]
  );

  const ecoOpeners = useMemo(
    () =>
      [0, 1, 2, 3].map((idx) => (e) => {
        prevent(e);
        stop(e);
        const pos = originFromEvent(e);
        stopEcoTimer();
        patch({ eco: idx, ecoI: 0, eOut: 0, eFx: pos.x, eFy: pos.y });
      }),
    [stopEcoTimer, patch]
  );

  const ecoItemPickers = useMemo(
    () =>
      [0, 1, 2, 3].map((idx) => (e) => {
        prevent(e);
        stopEcoTimer();
        patch({ ecoI: idx });
      }),
    [stopEcoTimer, patch]
  );

  const tabPickers = useMemo(
    () =>
      [0, 1, 2].map((idx) => (e) => {
        prevent(e);
        engine.setTab(idx);
      }),
    [engine]
  );

  const ecoClose = useCallback(
    (e) => {
      prevent(e);
      if (stRef.current.eOut) return;
      stopEcoTimer();
      patch({ eOut: 1 });
      setTimeout(() => patch({ eco: -1, eOut: 0 }), 210);
    },
    [stopEcoTimer, patch]
  );

  const onPhoneInput = useCallback(
    (e) => {
      const input = e.target;
      let digits = input.value.replace(/\D/g, '');
      if (digits.startsWith('244')) digits = digits.slice(3);
      digits = digits.slice(0, 9);
      const nativeEv = e.nativeEvent || e;
      let prevDigits = (stRef.current.fPh || '').replace(/\D/g, '');
      if (prevDigits.startsWith('244')) prevDigits = prevDigits.slice(3);
      if (nativeEv && nativeEv.inputType === 'deleteContentBackward' && digits === prevDigits) {
        digits = digits.slice(0, -1);
      }
      const formatted = formatAngolaPhone(digits);
      input.value = formatted;
      patch({ fPh: formatted });
    },
    [patch]
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const s = stRef.current;
      if (s.modal > 0) {
        if (s.ask) patch({ ask: 0 });
        else closeModal();
      } else if (s.eco >= 0) {
        ecoClose();
      } else if (s.nav) {
        patch({ nav: 0 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeModal, ecoClose, patch]);

  useEffect(() => {
    engine.schedule();
  });

  useEffect(() => {
    if (prevModalRef.current === 0 && st.modal === 1) {
      patch({
        fNm: '',
        fEm: '',
        fPh: '',
        fCg: '',
        fAc: false,
        tNm: 0,
        tEm: 0,
        tPh: 0,
        sending: 0,
        sendErr: '',
        ask: 0,
        mOut: 0,
        eOut: 0,
      });
      setTimeout(() => {
        const inp = document.querySelector('.x-md input[name=nome]');
        if (inp) inp.focus({ preventScroll: true });
      }, 80);
    }
    prevModalRef.current = st.modal || 0;
  }, [st.modal, patch]);

  useEffect(() => {
    if (st.eco < 0) {
      stopEcoTimer();
    } else if (!ecoIntervalRef.current) {
      ecoIntervalRef.current = setInterval(() => {
        setSt((cur) =>
          cur.eco >= 0
            ? { ...cur, ecoI: (cur.ecoI + 1) % ECO_PRODUCTS[cur.eco].its.length }
            : cur
        );
      }, 5000);
    }
  }, [st.eco, stopEcoTimer]);

  useEffect(
    () => () => {
      stopEcoTimer();
      if (autoCloseRef.current) clearTimeout(autoCloseRef.current);
    },
    [stopEcoTimer]
  );

  const v = validate();
  const activeEco = st.eco >= 0 ? ECO_PRODUCTS[st.eco] : null;
  const ecoItems = activeEco
    ? activeEco.its.map((item, idx) => ({
        t: item.t,
        d: item.d,
        ik: item.i,
        visualId: item.v,
        fr: `f${idx}`,
        ax: idx === st.ecoI ? 'true' : 'false',
        cls: idx === st.ecoI ? 'on' : '',
        pick: ecoItemPickers[idx],
      }))
    : [];

  const emVal = st.fEm || '';
  const nmErr = st.tNm && !v.nm ? 'Digite o seu nome completo.' : '';
  const emErr =
    st.tEm && !v.em
      ? emVal.indexOf('@') < 0
        ? 'Confira o e-mail — falta o @.'
        : 'Confira o e-mail — falta o domínio (ex.: .co.ao ou .com)'
      : '';
  const phErr =
    st.tPh && !v.ph ? 'Confira o número — formato Angola, ex.: +244 923 456 789.' : '';

  return {
    pv: 'cor',
    menuOpen: st.nav === 1,
    navOpen: (e) => {
      prevent(e);
      patch({ nav: 1 });
    },
    navClose: (e) => {
      prevent(e);
      patch({ nav: 0 });
    },
    navGo: () => patch({ nav: 0 }),
    navCta: (e) => {
      prevent(e);
      patch({ nav: 0, modal: 1 });
    },
    pick0: tabPickers[0],
    pick1: tabPickers[1],
    pick2: tabPickers[2],
    modalOpen: st.modal > 0,
    modalForm: st.modal === 1,
    modalOk: st.modal === 2,
    openModal,
    closeModal,
    send,
    stop,
    mOutCls: st.mOut ? 'out' : '',
    mFx: st.mFx,
    mFy: st.mFy,
    ecoOutCls: st.eOut ? 'out' : '',
    eFx: st.eFx,
    eFy: st.eFy,
    inNm: (e) => patch({ fNm: e.target.value }),
    inEm: (e) => patch({ fEm: e.target.value.trim() }),
    inPh: onPhoneInput,
    inAc: (e) => patch({ fAc: !!e.target.checked }),
    inCg: (e) => patch({ fCg: e.target.value || '' }),
    formKey: (e) => {
      const t = e.target;
      if (e.key === 'Enter' && t && t.tagName === 'INPUT' && t.type !== 'checkbox') {
        send(e);
      }
    },
    blNm: () => {
      if (stRef.current.fNm) patch({ tNm: 1 });
    },
    blEm: () => {
      if (stRef.current.fEm) patch({ tEm: 1 });
    },
    blPh: () => {
      if (stRef.current.fPh) patch({ tPh: 1 });
    },
    fcNm: nmErr ? 'err' : v.nm ? 'ok' : '',
    fcEm: emErr ? 'err' : v.em ? 'ok' : '',
    fcPh: phErr ? 'err' : v.ph ? 'ok' : '',
    fcCg: v.cg ? 'ok' : '',
    hasNmErr: !!nmErr,
    NmErr: nmErr,
    hasEmErr: !!emErr,
    EmErr: emErr,
    hasPhErr: !!phErr,
    PhErr: phErr,
    sendOff: !(v.nm && v.em && v.ph && v.cg && st.fAc && !st.sending),
    sending: !!st.sending,
    sendTxt: st.sending ? 'A enviar…' : 'Enviar',
    hasSendErr: !!st.sendErr,
    SendErr: st.sendErr,
    askOpen: !!st.ask,
    askStay: (e) => {
      prevent(e);
      patch({ ask: 0 });
      const inp = document.querySelector('.x-md input[name=nome]');
      if (inp) setTimeout(() => inp.focus(), 30);
    },
    askLeave: (e) => {
      prevent(e);
      closeModalImmediate();
    },
    eco0: ecoOpeners[0],
    eco1: ecoOpeners[1],
    eco2: ecoOpeners[2],
    eco3: ecoOpeners[3],
    ecoOpen: !!activeEco,
    ecoClose,
    ecoKey: activeEco ? activeEco.k : 'app',
    ecoName: activeEco ? activeEco.n : '',
    ecoEb: activeEco ? activeEco.t : '',
    ecoH: activeEco ? activeEco.h : '',
    ecoHl: activeEco ? activeEco.hl : '',
    ecoH2: (activeEco && activeEco.h2) || '',
    ecoItems,
  };
}
