import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface SplashLoaderProps {
  onComplete: () => void;
}

export const SplashLoader: React.FC<SplashLoaderProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(12);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setProgress(62), 180);
    const t2 = window.setTimeout(() => setProgress(100), 650);
    const t3 = window.setTimeout(() => setFading(true), 1050);
    const t4 = window.setTimeout(() => onComplete(), 1380);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#0D0A1A] px-6 pb-12 pt-14 transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Background Art Poster (Ready slot for future Veo intro video) */}
      <img
        src="/assets/characters/squad_poster.jpg"
        alt="STAR NEST — Сола, Квинт и Брон"
        className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover object-center opacity-50"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0D0A1A]/75 via-[#0D0A1A]/35 to-[#0D0A1A]" />

      {/* Top Logo */}
      <div className="relative z-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F6D28B]/40 bg-black/50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#F6D28B] backdrop-blur-md">
          <Sparkles className="h-3 w-3" />
          Космическое приключение
        </span>
        <h1 className="mt-3 bg-gradient-to-r from-[#FFF3C4] via-[#F6D28B] to-[#C084FC] bg-clip-text text-4xl font-black tracking-tight text-transparent drop-shadow-[0_6px_24px_rgba(246,210,139,0.45)]">
          STAR NEST
        </h1>
        <p className="mt-1 text-xs font-semibold text-white/80">
          Сола, Квинт и Брон строят Космо-Дом
        </p>
      </div>

      {/* Bottom Progress Bar */}
      <div className="relative z-10 w-full max-w-[300px] space-y-2.5 text-center">
        <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#F6D28B]/30 bg-black/60 p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#F6D28B] to-[#C084FC] transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-[11px] font-bold tracking-wide text-white/75">
          Запускаем двигатели и загружаем каюту...
        </p>
      </div>
    </div>
  );
};
