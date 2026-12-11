import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_COVER_URL,
  SPARKLES_FG,
  findParallaxPreset,
} from '../lib/constants';
import { ParallaxBadgeIcon } from './AppIcons';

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
    if (!interactive) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let isVisible = true;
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
      if (!el) return;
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

    if (el) {
      el.addEventListener('pointermove', onPointerMove, { passive: true });
      el.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('deviceorientation', handleOrientation, {
        passive: true,
      });
    }

    const startTime = performance.now();
    const isCustom = !preset;

    const tick = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      const t = (now - startTime) / 1000;
      const autoX = Math.sin(t * 0.85) * 0.4;
      const autoY = Math.cos(t * 0.65) * 0.32;
      const bobY = Math.sin(t * 1.45) * (isCustom ? 2 : 3);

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
        )}px, ${(-currentY * 6).toFixed(2)}px, 0) scale(${
          isCustom ? 1.24 : 1.18
        })`;
      }

      if (heroRef.current) {
        const rotY = (currentX * (isCustom ? 4.8 : 6.2)).toFixed(2);
        const rotX = (-currentY * (isCustom ? 3.5 : 4.5)).toFixed(2);
        const panX = (currentX * (isCustom ? 9 : 12)).toFixed(2);
        const panY = (currentY * (isCustom ? 6 : 8) + bobY).toFixed(2);
        const baseScale = isCustom ? 1.11 : 1.04;
        heroRef.current.style.transform = `perspective(760px) translate3d(${panX}px, ${panY}px, 0) rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${baseScale})`;
      }

      if (fgRef.current) {
        fgRef.current.style.transform = `translate3d(${(
          currentX * 18
        ).toFixed(2)}px, ${(currentY * 12 - bobY * 0.4).toFixed(
          2
        )}px, 0) scale(1.14)`;
      }

      if (sheenRef.current) {
        sheenRef.current.style.transform = `translate3d(${(
          currentX * 26
        ).toFixed(1)}%, ${(currentY * 14).toFixed(1)}%, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isVisible = Boolean(entry?.isIntersecting);
          if (isVisible && rafId === 0) {
            rafId = window.requestAnimationFrame(tick);
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(el);
    }

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      if (el) {
        el.removeEventListener('pointermove', onPointerMove);
        el.removeEventListener('pointerleave', onPointerLeave);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('deviceorientation', handleOrientation);
      }
    };
  }, [interactive, preset]);

  const bgSrc = preset ? preset.bgLayer : fallbackSrc;
  const heroSrc = preset ? preset.heroLayer : fallbackSrc;
  const fgSrc = preset ? preset.fgLayer : SPARKLES_FG;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#0B1026] select-none ${className}`}
    >
      {/* L1: Deep Studio Backdrop */}
      <img
        ref={bgRef}
        src={bgSrc}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
          preset ? 'scale-[1.18]' : 'scale-[1.24] opacity-55 blur-sm'
        }`}
      />

      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${
            preset ? preset.accentGlow : 'rgba(56, 189, 248, 0.22)'
          }, transparent 70%)`,
        }}
      />

      {/* L2: 3D Hero Subject (GPU CSS Float when non-interactive, 60fps pointer/gyro when interactive) */}
      <img
        ref={heroRef}
        src={heroSrc}
        alt={alt}
        onError={() => {
          if (!preset && fallbackSrc !== DEFAULT_COVER_URL) {
            setFallbackSrc(DEFAULT_COVER_URL);
          }
        }}
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
          interactive
            ? 'will-change-transform'
            : preset
            ? 'parallax-css-float'
            : 'scale-[1.08]'
        } ${
          preset
            ? 'scale-[1.04] drop-shadow-[0_12px_20px_rgba(4,8,24,0.6)]'
            : 'scale-[1.1]'
        }`}
      />

      {/* L3: Perimeter Snowflakes & Starlight Glints */}
      <img
        ref={fgRef}
        src={fgSrc}
        alt=""
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full scale-[1.12] object-cover ${
          interactive ? 'will-change-transform' : ''
        } ${preset ? 'opacity-95' : 'opacity-65'}`}
      />

      {/* Static GPU-Translated Specular Sheen (Zero String Allocations) */}
      {interactive && (
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1/4 opacity-60 will-change-transform"
          style={{
            background:
              'linear-gradient(120deg, transparent 32%, rgba(255,255,255,0.14) 50%, transparent 68%)',
          }}
        />
      )}

      {showBadge && (
        <span className="gold-chip pointer-events-none absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold text-amber-100">
          <ParallaxBadgeIcon className="h-3 w-3 text-sky-300" />
          2.5D
        </span>
      )}
    </div>
  );
};
