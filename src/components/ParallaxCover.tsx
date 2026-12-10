import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Layers } from 'lucide-react';
import { DEFAULT_COVER_URL, findParallaxPreset } from '../lib/constants';

interface ParallaxCoverProps {
  src: string;
  alt: string;
  className?: string;
  showBadge?: boolean;
  interactive?: boolean;
}

export const ParallaxCover: React.FC<ParallaxCoverProps> = ({
  src,
  alt,
  className = '',
  showBadge = false,
  interactive = true,
}) => {
  const preset = useMemo(() => findParallaxPreset(src), [src]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bgRef = useRef<HTMLImageElement | null>(null);
  const heroRef = useRef<HTMLImageElement | null>(null);
  const fgRef = useRef<HTMLImageElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const [fallbackSrc, setFallbackSrc] = useState(src || DEFAULT_COVER_URL);

  useEffect(() => {
    setFallbackSrc(src || DEFAULT_COVER_URL);
  }, [src]);

  useEffect(() => {
    if (!preset) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;
    let gyroX = 0;
    let gyroY = 0;
    let currentX = 0;
    let currentY = 0;
    let isPointerActive = false;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      gyroX = Math.max(-1, Math.min(1, e.gamma / 28));
      gyroY = Math.max(-1, Math.min(1, (e.beta - 35) / 28));
    };

    const el = containerRef.current;
    const onPointerMove = (e: PointerEvent) => {
      if (!interactive || !el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      isPointerActive = true;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onPointerLeave = () => {
      isPointerActive = false;
      pointerX = 0;
      pointerY = 0;
    };

    if (interactive && el) {
      el.addEventListener('pointermove', onPointerMove, { passive: true });
      el.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    if (interactive && typeof window !== 'undefined') {
      window.addEventListener('deviceorientation', handleOrientation, {
        passive: true,
      });
    }

    const startTime = performance.now();

    const tick = (now: number) => {
      const t = (now - startTime) / 1000;
      // Gentle continuous 2.5D breathing orbit
      const autoX = Math.sin(t * 0.85) * 0.42;
      const autoY = Math.cos(t * 0.65) * 0.34;
      const bobY = Math.sin(t * 1.45) * 3.5;

      const targetX = isPointerActive
        ? pointerX
        : Math.max(-1, Math.min(1, autoX + gyroX * 0.65));
      const targetY = isPointerActive
        ? pointerY
        : Math.max(-1, Math.min(1, autoY + gyroY * 0.65));

      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      if (bgRef.current) {
        bgRef.current.style.transform = `translate3d(${(-currentX * 8).toFixed(
          2
        )}px, ${(-currentY * 6).toFixed(2)}px, 0) scale(1.18)`;
      }

      if (heroRef.current) {
        const rotY = (currentX * 6.5).toFixed(2);
        const rotX = (-currentY * 4.5).toFixed(2);
        heroRef.current.style.transform = `perspective(720px) translate3d(${(
          currentX * 12
        ).toFixed(2)}px, ${(currentY * 8 + bobY).toFixed(
          2
        )}px, 0) rotateY(${rotY}deg) rotateX(${rotX}deg) scale(1.04)`;
      }

      if (fgRef.current) {
        fgRef.current.style.transform = `translate3d(${(
          currentX * 22
        ).toFixed(2)}px, ${(currentY * 14 - bobY * 0.4).toFixed(
          2
        )}px, 0) scale(1.14)`;
      }

      if (sheenRef.current) {
        const angle = 115 + currentX * 24;
        const pos = 50 + currentX * 22;
        sheenRef.current.style.background = `linear-gradient(${angle.toFixed(
          1
        )}deg, transparent ${Math.max(0, pos - 26).toFixed(
          1
        )}%, rgba(255,255,255,0.14) ${pos.toFixed(1)}%, transparent ${Math.min(
          100,
          pos + 26
        ).toFixed(1)}%)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (interactive && el) {
        el.removeEventListener('pointermove', onPointerMove);
        el.removeEventListener('pointerleave', onPointerLeave);
      }
      if (interactive && typeof window !== 'undefined') {
        window.removeEventListener('deviceorientation', handleOrientation);
      }
    };
  }, [interactive, preset]);

  if (!preset) {
    return (
      <div className={`relative overflow-hidden bg-[#0B1026] ${className}`}>
        <img
          src={fallbackSrc}
          alt={alt}
          onError={() => {
            if (fallbackSrc !== DEFAULT_COVER_URL) {
              setFallbackSrc(DEFAULT_COVER_URL);
            }
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#0B1026] select-none ${className}`}
    >
      {/* L1: Deep Studio Backdrop */}
      <img
        ref={bgRef}
        src={preset.bgLayer}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.18] object-cover will-change-transform"
      />

      {/* Subtle Preset Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${preset.accentGlow}, transparent 68%)`,
        }}
      />

      {/* L2: 3D Hero Subject */}
      <img
        ref={heroRef}
        src={preset.heroLayer}
        alt={alt}
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.04] object-cover drop-shadow-[0_14px_22px_rgba(4,8,24,0.65)] will-change-transform"
      />

      {/* L3: Foreground Orbital Rings & Snowflakes */}
      <img
        ref={fgRef}
        src={preset.fgLayer}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.14] object-cover will-change-transform"
      />

      {/* Prismatic Specular Sheen */}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-75"
      />

      {showBadge && (
        <span className="gold-chip pointer-events-none absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold text-amber-100 backdrop-blur-md">
          <Layers className="h-3 w-3 text-sky-300" />
          2.5D
        </span>
      )}
    </div>
  );
};
