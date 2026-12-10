import React, { useId } from 'react';
import { useTheme } from '../context/ThemeContext';

interface PrizmaLogoProps {
  size?: number;
  className?: string;
}

export const PrizmaLogo: React.FC<PrizmaLogoProps> = ({
  size = 40,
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
        className="pointer-events-none absolute -inset-1 rounded-[22%] opacity-65 blur-md"
        style={{
          background: isLight
            ? 'linear-gradient(135deg, rgba(78,120,248,0.42), rgba(166,90,243,0.4))'
            : 'linear-gradient(135deg, rgba(78,120,248,0.35), rgba(131,56,236,0.45))',
        }}
      />
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        className="relative"
      >
        <defs>
          <linearGradient
            id={`bg-${uid}`}
            x1="6"
            y1="4"
            x2="58"
            y2="60"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={isLight ? '#5B7FFF' : '#2D48B8'} />
            <stop offset="52%" stopColor={isLight ? '#7C5DF9' : '#5E38C8'} />
            <stop offset="100%" stopColor={isLight ? '#B06BF8' : '#8A42E6'} />
          </linearGradient>
          <linearGradient
            id={`top-${uid}`}
            x1="16"
            y1="12"
            x2="48"
            y2="34"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#E0E7FF" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient
            id={`left-${uid}`}
            x1="15"
            y1="26"
            x2="32"
            y2="52"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.74" />
            <stop offset="100%" stopColor="#C4B5FD" stopOpacity="0.48" />
          </linearGradient>
          <linearGradient
            id={`right-${uid}`}
            x1="32"
            y1="26"
            x2="49"
            y2="52"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#7C5DF9" stopOpacity="0.4" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="58" height="58" rx="19" fill={`url(#bg-${uid})`} />
        <rect
          x="4"
          y="4"
          width="56"
          height="56"
          rx="18"
          stroke="#FFFFFF"
          strokeOpacity={isLight ? 0.62 : 0.34}
          strokeWidth="1.5"
        />
        <polygon points="32,12 49,28 32,33 15,28" fill={`url(#top-${uid})`} />
        <polygon points="15,28 32,33 32,52" fill={`url(#left-${uid})`} />
        <polygon points="49,28 32,33 32,52" fill={`url(#right-${uid})`} />
        <path
          d="M32 21L35.2 28.8L43 32L35.2 35.2L32 43L28.8 35.2L21 32L28.8 28.8L32 21Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
      </svg>
    </div>
  );
};
