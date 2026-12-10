import React, { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { PrizmaLogo } from './PrizmaLogo';

interface SplashLoaderProps {
  isReady: boolean;
}

export const SplashLoader: React.FC<SplashLoaderProps> = ({ isReady }) => {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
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
    const t = window.setTimeout(() => setHidden(true), 420);
    return () => window.clearTimeout(t);
  }, [shouldFadeOut]);

  if (hidden) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden transition-all duration-500 ${
        shouldFadeOut ? 'pointer-events-none scale-105 opacity-0' : 'opacity-100'
      }`}
      style={{
        background: isLight
          ? 'radial-gradient(circle at 50% 35%, #FFFFFF 0%, #EEF2FF 55%, #EDE9FE 100%)'
          : 'radial-gradient(circle at 50% 35%, #111936 0%, #070B14 68%, #04060D 100%)',
      }}
    >
      {/* Volumetric Veo-style Prism Dispersion Light Rays */}
      <div className="pointer-events-none relative flex items-center justify-center">
        <div
          className="splash-ray-spin absolute h-72 w-72 rounded-full opacity-60 blur-2xl"
          style={{
            background: isLight
              ? 'conic-gradient(from 0deg, rgba(124,58,237,0.35), rgba(56,189,248,0.28), rgba(236,72,153,0.28), rgba(124,58,237,0.35))'
              : 'conic-gradient(from 0deg, rgba(56,189,248,0.34), rgba(139,92,246,0.38), rgba(232,196,162,0.34), rgba(56,189,248,0.34))',
          }}
        />
        <div className="splash-prism-float relative z-10 flex flex-col items-center">
          <PrizmaLogo size={84} />
        </div>
      </div>

      {/* Sweeping Iridescent PRIZMA Wordmark */}
      <div className="relative z-10 mt-6 text-center">
        <h2
          className={`splash-title-sweep text-3xl font-black tracking-[0.22em] ${
            isLight ? 'text-[#1E1B4B]' : 'text-white'
          }`}
        >
          PRIZMA
        </h2>
        <p
          className={`mt-1.5 text-xs font-semibold tracking-wide ${
            isLight ? 'text-violet-700/80' : 'text-sky-200/75'
          }`}
        >
          Кристально честные розыгрыши
        </p>
      </div>

      {/* Frosted Cinematic Progress Bar */}
      <div className="relative z-10 mt-8 w-44 overflow-hidden rounded-full bg-slate-500/20 p-0.5 backdrop-blur-md">
        <div
          className={`accent-pill h-1.5 rounded-full transition-all duration-700 ${
            shouldFadeOut ? 'w-full' : minElapsed ? 'w-4/5' : 'w-1/2'
          }`}
        />
      </div>
    </div>
  );
};
