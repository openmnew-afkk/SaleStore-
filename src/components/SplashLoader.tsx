import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface SplashLoaderProps {
  soundAllowed: boolean;
  onComplete: () => void;
  videoSrc?: string;
  closable?: boolean;
  title?: string;
}

export const SplashLoader: React.FC<SplashLoaderProps> = ({
  soundAllowed,
  onComplete,
  videoSrc = '/assets/video/intro_loading.mp4',
  closable = false,
  title,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);
  const fallbackTimerRef = useRef<number | null>(null);
  const [fading, setFading] = useState(false);

  const finishIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    const vid = videoRef.current;
    if (vid) {
      vid.pause();
    }
    setFading(true);
    window.setTimeout(() => {
      onComplete();
    }, 360);
  };

  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.muted = !soundAllowed;
      vid.play().catch(() => {
        // Strict autoplay policy fallback: start muted, unmute on first user tap if soundAllowed
        vid.muted = true;
        void vid.play().catch(() => {
          // Final fallback timer below covers environments where video cannot play at all
        });
      });
    }

    fallbackTimerRef.current = window.setTimeout(() => {
      finishIntro();
    }, 13500);

    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, [soundAllowed, videoSrc]);

  const handleTapScreen = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (soundAllowed && vid.muted) {
      vid.muted = false;
    }
    if (vid.paused) {
      void vid.play().catch(() => {});
    }
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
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
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#090516] transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Pure 100% fullscreen cinema intro/episode (uses video's own built-in loading bar & soundtrack) */}
      <video
        ref={videoRef}
        src={videoSrc}
        poster="/assets/rooms/living_room/base_v3_nebula.jpg"
        autoPlay
        muted={!soundAllowed}
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={finishIntro}
        onError={finishIntro}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {closable && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-between gap-3 px-4 pt-[max(14px,env(safe-area-inset-top))]">
          {title ? (
            <span className="playrix-hud-pill rounded-full px-3.5 py-1.5 text-xs font-semibold text-white">
              {title}
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              finishIntro();
            }}
            aria-label="Закрыть видео"
            className="neo-btn-glass pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full text-white"
          >
            <X className="h-[18px] w-[18px] stroke-[2.5]" />
          </button>
        </div>
      )}
    </div>
  );
};
