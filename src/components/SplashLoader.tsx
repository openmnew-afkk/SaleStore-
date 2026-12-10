import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { PrizmaLogo } from './PrizmaLogo';

interface SplashLoaderProps {
  isReady: boolean;
}

export const SplashLoader: React.FC<SplashLoaderProps> = ({ isReady }) => {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [minElapsed, setMinElapsed] = useState(false);
  const [maxElapsed, setMaxElapsed] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setMinElapsed(true), 950);
    const t2 = window.setTimeout(() => setMaxElapsed(true), 2100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const shouldFadeOut = (isReady && minElapsed) || maxElapsed;

  useEffect(() => {
    if (!shouldFadeOut) return;
    const t = window.setTimeout(() => setHidden(true), 460);
    return () => window.clearTimeout(t);
  }, [shouldFadeOut]);

  useEffect(() => {
    if (hidden) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: 34 }, (_, i) => ({
      x: (Math.sin(i * 19.7) * 0.5 + 0.5),
      y: (Math.cos(i * 11.3) * 0.5 + 0.5),
      r: 1.4 + (i % 4) * 0.9,
      speed: 0.14 + (i % 5) * 0.05,
      phase: i * 0.9,
    }));

    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Soft ambient prism orbs moving smoothly
      const orbs = isLight
        ? [
            { x: 0.32 + Math.sin(t * 0.8) * 0.12, y: 0.36 + Math.cos(t * 0.6) * 0.08, r: 0.42, col: 'rgba(124, 93, 249, 0.22)' },
            { x: 0.68 + Math.cos(t * 0.7) * 0.12, y: 0.44 + Math.sin(t * 0.9) * 0.08, r: 0.38, col: 'rgba(78, 120, 248, 0.2)' },
            { x: 0.5, y: 0.25 + Math.sin(t * 0.5) * 0.06, r: 0.34, col: 'rgba(166, 90, 243, 0.18)' },
          ]
        : [
            { x: 0.34 + Math.sin(t * 0.8) * 0.12, y: 0.36 + Math.cos(t * 0.6) * 0.08, r: 0.42, col: 'rgba(124, 93, 249, 0.26)' },
            { x: 0.66 + Math.cos(t * 0.7) * 0.12, y: 0.44 + Math.sin(t * 0.9) * 0.08, r: 0.38, col: 'rgba(56, 189, 248, 0.18)' },
            { x: 0.5, y: 0.26 + Math.sin(t * 0.5) * 0.06, r: 0.32, col: 'rgba(232, 196, 162, 0.14)' },
          ];

      for (const orb of orbs) {
        const gx = orb.x * w;
        const gy = orb.y * h;
        const gr = orb.r * Math.min(w, h);
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        grad.addColorStop(0, orb.col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fluid luminous prism ribbons
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        const baseY = h * (0.42 + band * 0.08);
        for (let x = 0; x <= w; x += Math.max(12, w / 28)) {
          const nx = x / w;
          const wave =
            Math.sin(nx * 5 + t * (1.2 + band * 0.35) + band) * (18 * dpr) +
            Math.cos(nx * 3 - t * 0.9) * (10 * dpr);
          if (x === 0) ctx.moveTo(x, baseY + wave);
          else ctx.lineTo(x, baseY + wave);
        }
        ctx.strokeStyle = isLight
          ? `rgba(124, 93, 249, ${0.14 - band * 0.03})`
          : `rgba(167, 139, 250, ${0.22 - band * 0.05})`;
        ctx.lineWidth = (2.2 - band * 0.4) * dpr;
        ctx.stroke();
      }

      // Stipple floating crystalline micro-particles
      for (const p of particles) {
        const px = ((p.x + Math.sin(t * p.speed + p.phase) * 0.04) % 1) * w;
        const py = ((p.y - t * p.speed * 0.12 + 1) % 1) * h;
        const alpha = 0.25 + 0.45 * Math.sin(t * 2.2 + p.phase);
        ctx.fillStyle = isLight
          ? `rgba(91, 82, 243, ${Math.max(0.08, alpha * 0.45)})`
          : `rgba(224, 231, 255, ${Math.max(0.08, alpha * 0.55)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [hidden, isLight]);

  if (hidden) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden transition-all duration-500 ${
        shouldFadeOut ? 'pointer-events-none scale-105 opacity-0' : 'opacity-100'
      }`}
      style={{
        background: isLight
          ? 'linear-gradient(160deg, #F5F6FE 0%, #ECEEFF 55%, #E7E4FC 100%)'
          : 'linear-gradient(160deg, #0A0E1E 0%, #070A16 60%, #0D0B1E 100%)',
      }}
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <div className="hero-stipple-overlay pointer-events-none absolute inset-0" />

      <div className="splash-prism-float relative z-10 flex flex-col items-center">
        <PrizmaLogo size={88} />
      </div>

      <div className="relative z-10 mt-6 text-center">
        <h2
          className={`text-3xl font-black tracking-[0.22em] ${
            isLight ? 'text-[#253282]' : 'text-white'
          }`}
        >
          PRIZMA
        </h2>
        <p
          className={`mt-1.5 text-xs font-semibold tracking-wide ${
            isLight ? 'text-[#686F94]' : 'text-[#A5B4FC]/80'
          }`}
        >
          Кристально честные розыгрыши
        </p>
      </div>

      <div className="liquid-glass-surface relative z-10 mt-8 w-44 overflow-hidden rounded-full p-1">
        <div
          className={`accent-pill h-1.5 rounded-full transition-all duration-700 ${
            shouldFadeOut ? 'w-full' : minElapsed ? 'w-4/5' : 'w-1/2'
          }`}
        />
      </div>
    </div>
  );
};
