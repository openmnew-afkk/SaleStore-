import React, { useId } from 'react';
import { useTheme } from '../context/ThemeContext';

interface PrizmaLogoProps {
  size?: number;
  className?: string;
}

export const PrizmaLogo: React.FC<PrizmaLogoProps> = ({
  size = 42,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-2xl opacity-75 blur-md"
        style={{
          background: isLight
            ? 'linear-gradient(135deg, rgba(124,58,237,0.45), rgba(56,189,248,0.45))'
            : 'linear-gradient(135deg, rgba(56,189,248,0.42), rgba(232,196,162,0.38))',
        }}
      />
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className="relative drop-shadow-sm"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={isLight ? '#4F46E5' : '#2563EB'} />
            <stop offset="50%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor={isLight ? '#EC4899' : '#E8C4A2'} />
          </linearGradient>
          <linearGradient id={`top-${uid}`} x1="14" y1="8" x2="50" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id={`left-${uid}`} x1="14" y1="26" x2="32" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#5B21B6" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id={`right-${uid}`} x1="32" y1="26" x2="50" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#9333EA" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#bg-${uid})`} />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="17"
          stroke="white"
          strokeOpacity="0.42"
          strokeWidth="1.5"
        />
        <polygon points="32,10 50,27 32,33 14,27" fill={`url(#top-${uid})`} />
        <polygon points="14,27 32,33 32,54" fill={`url(#left-${uid})`} />
        <polygon points="50,27 32,33 32,54" fill={`url(#right-${uid})`} />
        <polygon points="32,17 40,27 32,40 24,27" fill="#FFFFFF" fillOpacity="0.52" />
      </svg>
    </div>
  );
};
