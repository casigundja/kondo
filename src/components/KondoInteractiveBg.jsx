import React, { useEffect, useRef } from 'react';

const KONDO_NODE_PALETTE = [
  { r: 66, g: 184, b: 165 },  // Mint #42B8A5
  { r: 126, g: 228, b: 212 }, // Mint Glow #7EE4D4
  { r: 255, g: 255, b: 255 }, // White #FFFFFF
  { r: 44, g: 168, b: 172 },  // Bright Teal
];

/**
 * Fundo interativo animado KONDO ("Rede Inteligente de Comunidades").
 * - Malha arquitetónica suave + auroras em movimento nas cores oficiais (Navy, Teal, Mint)
 * - Nós luminosos conectados que reagem ao cursor do rato/toque com ligações suaves
 * - Ondas de pulso ao clicar no fundo (efeito KONDO Access)
 * - Respeita prefers-reduced-motion e pausa quando a aba está inativa
 */
export function KondoInteractiveBg() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = null;

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      active: false,
      smoothX: width * 0.5,
      smoothY: height * 0.5,
    };

    const ripples = [];
    let nodes = [];

    const createNodes = () => {
      const area = width * height;
      const count = Math.max(24, Math.min(62, Math.floor(area / 26000)));
      nodes = Array.from({ length: count }, (_, idx) => {
        const color = KONDO_NODE_PALETTE[idx % KONDO_NODE_PALETTE.length];
        const speed = 0.22 + Math.random() * 0.36;
        const angle = Math.random() * Math.PI * 2;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.8 + Math.random() * 2.4,
          pulsePhase: Math.random() * Math.PI * 2,
          isHub: idx % 7 === 0,
          color,
        };
      });
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createNodes();
    };

    const handlePointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handlePointerDown = (e) => {
      // Only spawn ripple when clicking open canvas area (not form controls or chat)
      if (e.target.closest?.('.kl-card, .kc-root, button, input, a')) return;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 8,
        maxRadius: 210,
        alpha: 0.42,
      });

      // Gentle radial nudge to nearby community nodes
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const dx = n.x - e.clientX;
        const dy = n.y - e.clientY;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 190) {
          const push = (1 - dist / 190) * 1.65;
          n.vx += (dx / dist) * push;
          n.vy += (dy / dist) * push;
        }
      }
    };

    const drawFrame = (timeMs) => {
      const t = timeMs * 0.001;
      ctx.clearRect(0, 0, width, height);

      // Smooth pointer interpolation
      pointer.smoothX += (pointer.x - pointer.smoothX) * 0.1;
      pointer.smoothY += (pointer.y - pointer.smoothY) * 0.1;

      // Luminous cursor ambient glow (Mint -> Teal on deep Navy)
      if (pointer.active && !reducedMotion) {
        const glow = ctx.createRadialGradient(
          pointer.smoothX,
          pointer.smoothY,
          0,
          pointer.smoothX,
          pointer.smoothY,
          260
        );
        glow.addColorStop(0, 'rgba(66, 184, 165, 0.24)');
        glow.addColorStop(0.45, 'rgba(22, 124, 128, 0.12)');
        glow.addColorStop(1, 'rgba(22, 124, 128, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointer.smoothX, pointer.smoothY, 260, 0, Math.PI * 2);
        ctx.fill();
      }

      const maxLinkDist = Math.min(168, Math.max(122, width * 0.115));
      const pointerLinkDist = 195;

      // Update node positions
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        if (!reducedMotion) {
          // Gentle mouse attraction inside outer band, soft cushion near pointer
          if (pointer.active) {
            const dx = pointer.smoothX - n.x;
            const dy = pointer.smoothY - n.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 44 && dist < pointerLinkDist) {
              n.vx += (dx / dist) * 0.012;
              n.vy += (dy / dist) * 0.012;
            }
          }

          // Smooth speed cap & damping so motion always feels calm and refined
          const speed = Math.hypot(n.vx, n.vy);
          if (speed > 0.72) {
            n.vx *= 0.96;
            n.vy *= 0.96;
          }

          n.x += n.vx;
          n.y += n.vy;

          // Seamless wrap-around at viewport margins
          if (n.x < -24) n.x = width + 24;
          else if (n.x > width + 24) n.x = -24;
          if (n.y < -24) n.y = height + 24;
          else if (n.y > height + 24) n.y = -24;
        }
      }

      // Draw smart-community connecting lines between nearby nodes
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxLinkDist * maxLinkDist) {
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / maxLinkDist) * 0.3;
            ctx.strokeStyle = `rgba(66, 184, 165, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        // Interactive filaments toward the pointer
        if (pointer.active && !reducedMotion) {
          const dx = a.x - pointer.smoothX;
          const dy = a.y - pointer.smoothY;
          const dist = Math.hypot(dx, dy);
          if (dist < pointerLinkDist) {
            const alpha = (1 - dist / pointerLinkDist) * 0.56;
            ctx.strokeStyle = `rgba(126, 228, 212, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.smoothX, pointer.smoothY);
            ctx.stroke();
          }
        }
      }

      // Draw community nodes & subtle hub rings
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const pulse = reducedMotion ? 0 : Math.sin(t * 1.6 + n.pulsePhase) * 0.5 + 0.5;
        const { r, g, b } = n.color;

        if (n.isHub) {
          const ringRadius = n.radius + 4.5 + pulse * 4;
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.28 + pulse * 0.22).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(n.x, n.y, ringRadius, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.58 + pulse * 0.34).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw click sonar ripples
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const rp = ripples[i];
        rp.radius += 3.8;
        rp.alpha *= 0.955;
        if (rp.alpha < 0.015 || rp.radius >= rp.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(126, 228, 212, ${(rp.alpha * 1.35).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (!reducedMotion && !rafId) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    if (reducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('mouseleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <div className="kl-bg" aria-hidden="true">
      {/* Soft architectural grid */}
      <div className="kl-bg-grid" />

      {/* Slow breathing KONDO aurora blobs */}
      <div className="kl-bg-orb kl-bg-orb-1" />
      <div className="kl-bg-orb kl-bg-orb-2" />
      <div className="kl-bg-orb kl-bg-orb-3" />

      {/* Subtle architectural KONDO portal arches */}
      <svg className="kl-bg-arch kl-bg-arch-left" viewBox="0 0 180 220" fill="none">
        <path
          d="M20 210V92C20 45.6 51.3 14 90 14C128.7 14 160 45.6 160 92V210"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M46 210V98C46 66.5 65.7 42 90 42C114.3 42 134 66.5 134 98V210"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
      </svg>

      <svg className="kl-bg-arch kl-bg-arch-right" viewBox="0 0 180 220" fill="none">
        <path
          d="M20 210V92C20 45.6 51.3 14 90 14C128.7 14 160 45.6 160 92V210"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="90" cy="92" r="26" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" />
      </svg>

      {/* Interactive live community network canvas */}
      <canvas ref={canvasRef} className="kl-bg-canvas" />
    </div>
  );
}
