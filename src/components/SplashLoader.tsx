import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../game/soundEngine';

interface SplashLoaderProps {
  onComplete: () => void;
}

export const SplashLoader: React.FC<SplashLoaderProps> = ({ onComplete }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);
  const fallbackTimerRef = useRef<number | null>(null);

  const [progress, setProgress] = useState(4);
  const [muted, setMuted] = useState(true);
  const [fading, setFading] = useState(false);

  const finishIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setProgress(100);
    setFading(true);
    window.setTimeout(() => {
      onComplete();
    }, 450);
  };

  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.muted = true;
      void vid.play().catch(() => {
        // Autoplay might be blocked only in strict environments; fallback timer protects startup
      });
    }

    // Safety fallback ONLY if video stalls or fails to fire onEnded
    fallbackTimerRef.current = window.setTimeout(() => {
      finishIntro();
    }, 12500);

    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const handleToggleSound = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    soundEngine.unlock();
    const vid = videoRef.current;
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (vid) {
      vid.muted = nextMuted;
      if (vid.paused) {
        void vid.play().catch(() => {});
      }
    }
  };

  const handleTapScreen = () => {
    soundEngine.unlock();
    const vid = videoRef.current;
    if (vid) {
      if (vid.paused) {
        void vid.play().catch(() => {});
      }
      if (muted) {
        vid.muted = false;
        setMuted(false);
      }
    }
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
    const pct = Math.min(99, Math.max(4, Math.round((vid.currentTime / vid.duration) * 100)));
    setProgress(pct);
    // Reset stall safety timer as long as video is actively progressing
    if (fallbackTimerRef.current !== null && vid.currentTime > 0.2) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = window.setTimeout(
        () => finishIntro(),
        Math.max(4000, (vid.duration - vid.currentTime + 2.5) * 1000)
      );
    }
  };

  return (
    <div
      onClick={handleTapScreen}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-end overflow-hidden bg-[#090516] transition-opacity duration-500 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Full-length Intro Video (always plays to completion) */}
      <video
        ref={videoRef}
        src="/assets/video/intro_loading.mp4"
        poster="/assets/characters/squad_poster.jpg"
        autoPlay
        muted
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={finishIntro}
        onError={finishIntro}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Subtle Bottom Scrim for Loading Bar Legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#090516]/90 via-[#090516]/35 to-transparent" />

      {/* Top-Right Unobtrusive Sound Toggle (no skip button!) */}
      <button
        type="button"
        onClick={handleToggleSound}
        aria-label={muted ? 'Включить звук интро' : 'Выключить звук интро'}
        className="playrix-hud-pill absolute right-3 top-[max(12px,env(safe-area-inset-top))] z-10 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-black text-white active:scale-95"
      >
        {muted ? (
          <>
            <VolumeX className="h-3.5 w-3.5 text-rose-300" />
            <span>Без звука</span>
          </>
        ) : (
          <>
            <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
            <span>Звук вкл</span>
          </>
        )}
      </button>

      {/* Bottom Real-Time Progress Bar synced to full video duration */}
      <div className="relative z-10 w-full max-w-[340px] space-y-1.5 px-5 pb-[max(26px,env(safe-area-inset-bottom))] text-center">
        <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[#F6D28B]/75 bg-[#120A2B]/80 p-0.5 shadow-lg">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#F6D28B] to-[#4ADE80] transition-all duration-150 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="playrix-text-outline text-[11px] font-extrabold tracking-wide text-white/95">
          {progress < 100
            ? `Загружаем STAR NEST... ${progress}%`
            : 'Добро пожаловать на борт!'}
        </p>
      </div>
    </div>
  );
};
