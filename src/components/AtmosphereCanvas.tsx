import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  speed: number;
  gold: boolean;
}

export function AtmosphereCanvas({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const particles: Particle[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(72, Math.max(28, Math.floor((width * height) / 24000)));
      particles.length = 0;
      for (let i = 0; i < targetCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -0.14 - Math.random() * 0.34,
          radius: 0.9 + Math.random() * 2.4,
          alpha: 0.12 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2,
          speed: 0.008 + Math.random() * 0.014,
          gold: Math.random() > 0.28,
        });
      }
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };

    const onLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);

    let tick = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 0.006;

      // Subtle rising emerald-gold incense glow
      const glowX = width * (0.28 + Math.sin(tick * 0.7) * 0.06);
      const glowY = height * (0.36 + Math.cos(tick * 0.5) * 0.05);
      const rad = Math.max(width, height) * 0.42;
      const bgGrad = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, rad);
      bgGrad.addColorStop(0, 'rgba(51, 83, 80, 0.22)');
      bgGrad.addColorStop(0.5, 'rgba(216, 181, 108, 0.05)');
      bgGrad.addColorStop(1, 'rgba(7, 17, 16, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      if (pointer.active) {
        const cursorGlow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          170
        );
        cursorGlow.addColorStop(0, 'rgba(216, 181, 108, 0.11)');
        cursorGlow.addColorStop(1, 'rgba(216, 181, 108, 0)');
        ctx.fillStyle = cursorGlow;
        ctx.fillRect(0, 0, width, height);
      }

      for (const p of particles) {
        if (!prefersReduced) {
          p.phase += p.speed;
          p.x += p.vx + Math.sin(p.phase) * 0.16;
          p.y += p.vy;

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 19000 && distSq > 1) {
              const force = (1 - Math.sqrt(distSq) / 138) * 0.55;
              p.x += (dx / Math.sqrt(distSq)) * force;
              p.y += (dy / Math.sqrt(distSq)) * force;
            }
          }

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        const twinkle = 0.65 + 0.35 * Math.sin(p.phase * 2.2);
        const alpha = p.alpha * twinkle;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? `rgba(232, 200, 126, ${alpha.toFixed(3)})`
          : `rgba(159, 181, 177, ${(alpha * 0.7).toFixed(3)})`;
        ctx.fill();

        if (p.radius > 2.0) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 3.1, 0, Math.PI * 2);
          ctx.fillStyle = p.gold
            ? `rgba(216, 181, 108, ${(alpha * 0.15).toFixed(3)})`
            : `rgba(51, 83, 80, ${(alpha * 0.18).toFixed(3)})`;
          ctx.fill();
        }
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
