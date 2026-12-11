import React, { useId } from 'react';

interface DockIconProps {
  active?: boolean;
  className?: string;
}

export const DockHomeIcon: React.FC<DockIconProps> = ({
  active = false,
  className = 'h-[22px] w-[22px]',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M3.75 10.4L11.15 4.25C11.64 3.84 12.36 3.84 12.85 4.25L20.25 10.4C20.57 10.67 20.75 11.06 20.75 11.47V18.65C20.75 19.67 19.92 20.5 18.9 20.5H15.1C14.55 20.5 14.1 20.05 14.1 19.5V15.35C14.1 14.19 13.16 13.25 12 13.25C10.84 13.25 9.9 14.19 9.9 15.35V19.5C9.9 20.05 9.45 20.5 8.9 20.5H5.1C4.08 20.5 3.25 19.67 3.25 18.65V11.47C3.25 11.06 3.43 10.67 3.75 10.4Z"
      fill="currentColor"
      fillOpacity={active ? 0.28 : 0.08}
      stroke="currentColor"
      strokeWidth={active ? 1.95 : 1.65}
      strokeLinejoin="round"
    />
    <path
      d="M9.6 8.8L12 6.85L14.4 8.8"
      stroke="currentColor"
      strokeOpacity={active ? 0.9 : 0.45}
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const DockGiftIcon: React.FC<DockIconProps> = ({
  active = false,
  className = 'h-[22px] w-[22px]',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 8.2C11.9 6.05 10.35 4.35 8.55 4.35C7.35 4.35 6.45 5.12 6.45 6.18C6.45 7.36 7.62 8.2 9.5 8.2H12ZM12 8.2C12.1 6.05 13.65 4.35 15.45 4.35C16.65 4.35 17.55 5.12 17.55 6.18C17.55 7.36 16.38 8.2 14.5 8.2H12Z"
      fill="currentColor"
      fillOpacity={active ? 0.28 : 0.09}
      stroke="currentColor"
      strokeWidth={active ? 1.75 : 1.55}
      strokeLinejoin="round"
    />
    <rect
      x="3.5"
      y="8.2"
      width="17"
      height="4.1"
      rx="1.8"
      fill="currentColor"
      fillOpacity={active ? 0.3 : 0.1}
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.65}
    />
    <path
      d="M5.1 12.3H18.9V18.35C18.9 19.54 17.94 20.5 16.75 20.5H7.25C6.06 20.5 5.1 19.54 5.1 18.35V12.3Z"
      fill="currentColor"
      fillOpacity={active ? 0.2 : 0.06}
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.65}
      strokeLinejoin="round"
    />
    <path
      d="M12 8.2V20.5"
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.6}
      strokeLinecap="round"
    />
    {active && (
      <circle cx="17.2" cy="14.7" r="0.95" fill="currentColor" fillOpacity="0.85" />
    )}
  </svg>
);

export const DockPlusIcon: React.FC<DockIconProps> = ({
  active = false,
  className = 'h-[22px] w-[22px]',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <rect
      x="3.5"
      y="3.5"
      width="17"
      height="17"
      rx="6"
      fill="currentColor"
      fillOpacity={active ? 0.26 : 0.08}
      stroke="currentColor"
      strokeWidth={active ? 1.95 : 1.65}
    />
    <path
      d="M12 8.2V15.8M8.2 12H15.8"
      stroke="currentColor"
      strokeWidth={active ? 2.1 : 1.75}
      strokeLinecap="round"
    />
  </svg>
);

export const DockProfileIcon: React.FC<DockIconProps> = ({
  active = false,
  className = 'h-[22px] w-[22px]',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <circle
      cx="12"
      cy="8.35"
      r="3.7"
      fill="currentColor"
      fillOpacity={active ? 0.28 : 0.08}
      stroke="currentColor"
      strokeWidth={active ? 1.95 : 1.65}
    />
    <path
      d="M5.1 19.6C5.1 16.25 8.19 13.85 12 13.85C15.81 13.85 18.9 16.25 18.9 19.6"
      fill="currentColor"
      fillOpacity={active ? 0.18 : 0.05}
      stroke="currentColor"
      strokeWidth={active ? 1.95 : 1.65}
      strokeLinecap="round"
    />
  </svg>
);

export const LuxuryGiftIcon: React.FC<{ className?: string }> = ({
  className = 'h-8 w-8',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className}>
      <defs>
        <linearGradient id={`gbox-${uid}`} x1="8" y1="18" x2="40" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="48%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <linearGradient id={`glid-${uid}`} x1="6" y1="14" x2="42" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BFDBFE" />
          <stop offset="50%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#C084FC" />
        </linearGradient>
        <linearGradient id={`grib-${uid}`} x1="20" y1="7" x2="28" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="52%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Soft Aura Shadow */}
      <ellipse cx="24" cy="42.5" rx="14" ry="2.6" fill="#7C5DF9" fillOpacity="0.22" />

      {/* Satin Twin-Loop Bow */}
      <path
        d="M24 15.5C21.5 9.5 15.2 6.8 12.2 9.4C9.7 11.6 12.4 15.8 18.6 15.8H24Z"
        fill={`url(#grib-${uid})`}
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
      <path
        d="M24 15.5C26.5 9.5 32.8 6.8 35.8 9.4C38.3 11.6 35.6 15.8 29.4 15.8H24Z"
        fill={`url(#grib-${uid})`}
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
      <circle cx="24" cy="14.7" r="2.7" fill="#FDE68A" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="0.9" />

      {/* Box Body */}
      <rect
        x="9"
        y="22"
        width="30"
        height="19.5"
        rx="5.5"
        fill={`url(#gbox-${uid})`}
      />
      {/* Top Inner Shadow Under Lid */}
      <rect x="9" y="22.5" width="30" height="3.2" fill="#312E81" fillOpacity="0.24" />

      {/* Glossy Glass Highlight on Body */}
      <path
        d="M12.5 26.5C12.5 25.4 13.4 24.5 14.5 24.5H17.5V38.2C14.8 38.2 12.5 36.2 12.5 33.4V26.5Z"
        fill="#FFFFFF"
        fillOpacity="0.18"
      />

      {/* Sculpted Box Lid */}
      <rect
        x="7"
        y="15.2"
        width="34"
        height="8.4"
        rx="3.4"
        fill={`url(#glid-${uid})`}
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1"
      />
      {/* Lid Specular Sheen */}
      <path
        d="M10.5 17.2H27"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Vertical Golden Ribbon */}
      <rect
        x="21.2"
        y="15.2"
        width="5.6"
        height="26.3"
        rx="1.2"
        fill={`url(#grib-${uid})`}
      />
      <line
        x1="22.8"
        y1="16.4"
        x2="22.8"
        y2="40"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Floating Sparkles */}
      <path
        d="M40.5 7.5L41.4 10.1L44 11L41.4 11.9L40.5 14.5L39.6 11.9L37 11L39.6 10.1L40.5 7.5Z"
        fill="#FDE68A"
      />
      <path
        d="M7.5 27.5L8.1 29.2L9.8 29.8L8.1 30.4L7.5 32.1L6.9 30.4L5.2 29.8L6.9 29.2L7.5 27.5Z"
        fill="#93C5FD"
      />
    </svg>
  );
};

export const TicketGlossIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M4 7.5C4 6.4 4.9 5.5 6 5.5H18C19.1 5.5 20 6.4 20 7.5V9.75C18.76 9.75 17.75 10.76 17.75 12C17.75 13.24 18.76 14.25 20 14.25V16.5C20 17.6 19.1 18.5 18 18.5H6C4.9 18.5 4 17.6 4 16.5V14.25C5.24 14.25 6.25 13.24 6.25 12C6.25 10.76 5.24 9.75 4 9.75V7.5Z"
      fill="currentColor"
      fillOpacity="0.24"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 8.5V15.5"
      stroke="currentColor"
      strokeOpacity="0.65"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeDasharray="1.8 2.4"
    />
    <circle cx="14.25" cy="12" r="1.4" fill="currentColor" fillOpacity="0.85" />
  </svg>
);

export const GiftGlassIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 8.2C11.9 6.1 10.45 4.45 8.7 4.45C7.6 4.45 6.75 5.18 6.75 6.2C6.75 7.34 7.85 8.2 9.65 8.2H12ZM12 8.2C12.1 6.1 13.55 4.45 15.3 4.45C16.4 4.45 17.25 5.18 17.25 6.2C17.25 7.34 16.15 8.2 14.35 8.2H12Z"
      fill="currentColor"
      fillOpacity="0.26"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
    />
    <rect
      x="3.75"
      y="8.25"
      width="16.5"
      height="3.9"
      rx="1.6"
      fill="currentColor"
      fillOpacity="0.28"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    <path
      d="M5.4 12.15H18.6V18.4C18.6 19.45 17.75 20.3 16.7 20.3H7.3C6.25 20.3 5.4 19.45 5.4 18.4V12.15Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path d="M12 8.25V20.3" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

export const WheelGlassIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <circle
      cx="12"
      cy="12"
      r="8.75"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path
      d="M12 3.25V20.75M4.42 7.62L19.58 16.38M19.58 7.62L4.42 16.38"
      stroke="currentColor"
      strokeOpacity="0.58"
      strokeWidth="1.35"
    />
    <circle
      cx="12"
      cy="12"
      r="2.7"
      fill="currentColor"
      fillOpacity="0.38"
      stroke="currentColor"
      strokeWidth="1.6"
    />
  </svg>
);

export const CrownGlassIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M3.75 8.25L7.9 12.1L12 5.75L16.1 12.1L20.25 8.25L18.65 17.75C18.55 18.35 18.03 18.8 17.42 18.8H6.58C5.97 18.8 5.45 18.35 5.35 17.75L3.75 8.25Z"
      fill="currentColor"
      fillOpacity="0.24"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
  </svg>
);

export const RocketGlassIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M14.2 3.8C17.4 3.4 20.1 6.1 19.7 9.3C19.2 12.7 16.7 15.6 13.6 17.3L9.4 13.1C11.1 10 13.7 7.1 14.2 3.8Z"
      fill="currentColor"
      fillOpacity="0.24"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M9.4 13.1L6.2 13.5L4.4 11.7L7.5 8.8M13.6 17.3L13.2 20.5L15 22.3L17.9 19.2"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="14.5" cy="9.2" r="1.5" fill="currentColor" fillOpacity="0.85" />
    <path
      d="M5.5 18.5L8.2 15.8"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

export const SendChannelIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M20.3 4.6L3.9 11.1C3.1 11.4 3.15 12.55 3.98 12.82L8.4 14.25L16.4 8.7L10.3 15.1L10.1 19.4C10.1 20.15 11.02 20.5 11.55 19.95L14 17.3L17.6 19.85C18.28 20.32 19.22 19.95 19.4 19.14L21.5 5.8C21.64 4.96 21.08 4.28 20.3 4.6Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  </svg>
);

export const ShieldGlassIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 3.5L18.75 6.3V11.8C18.75 16.05 15.88 19.58 12 20.75C8.12 19.58 5.25 16.05 5.25 11.8V6.3L12 3.5Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M9.25 12.1L11.15 14L14.9 10.25"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SparkleStarIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 2.75L14.25 9.75L21.25 12L14.25 14.25L12 21.25L9.75 14.25L2.75 12L9.75 9.75L12 2.75Z"
      fill="currentColor"
      fillOpacity="0.72"
    />
  </svg>
);

export const ParallaxBadgeIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 3.6L20 7.8L12 12L4 7.8L12 3.6Z"
      fill="currentColor"
      fillOpacity="0.28"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M4.5 12.2L12 16.2L19.5 12.2"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M4.5 16.3L12 20.3L19.5 16.3"
      stroke="currentColor"
      strokeOpacity="0.7"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const PhotoFrameIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <rect
      x="3.75"
      y="4.5"
      width="16.5"
      height="15"
      rx="4"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    <circle cx="9" cy="9.75" r="1.4" fill="currentColor" fillOpacity="0.75" />
    <path
      d="M5.75 16.75L10.35 12.25C10.95 11.65 11.92 11.68 12.48 12.3L14.3 14.3L15.8 12.9C16.36 12.38 17.23 12.4 17.76 12.95L19.5 14.75"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const UploadCloudGlassIcon: React.FC<{ className?: string }> = ({
  className = 'h-6 w-6',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M7.5 18.25H17C19.2 18.25 20.75 16.72 20.75 14.65C20.75 12.75 19.35 11.28 17.5 11.08C16.92 7.98 14.3 5.75 11.15 5.75C7.6 5.75 4.75 8.55 4.75 12.05C4.75 12.38 4.78 12.7 4.84 13.02C3.75 13.68 3.25 14.75 3.25 15.85C3.25 17.25 4.4 18.25 6 18.25H7.5Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M12 16.5V10.5M12 10.5L9.5 13M12 10.5L14.5 13"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const AdminCrownShieldIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 3.25L19.25 6.2V11.8C19.25 16.3 16.16 19.95 12 21.1C7.84 19.95 4.75 16.3 4.75 11.8V6.2L12 3.25Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M7.6 10.1L9.8 11.9L12 8.7L14.2 11.9L16.4 10.1L15.6 14.9H8.4L7.6 10.1Z"
      fill="currentColor"
      fillOpacity="0.45"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
  </svg>
);

export const SupportChatIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M4.5 6.8C4.5 5.39 5.64 4.25 7.05 4.25H16.95C18.36 4.25 19.5 5.39 19.5 6.8V14.2C19.5 15.61 18.36 16.75 16.95 16.75H9.9L5.9 19.85C5.22 20.38 4.5 19.9 4.5 19.04V6.8Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M8.75 9.5H15.25M8.75 12.6H12.75"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

export const StarsGlowIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 3.3L14.65 8.67L20.58 9.53L16.29 13.71L17.3 19.62L12 16.83L6.7 19.62L7.71 13.71L3.42 9.53L9.35 8.67L12 3.3Z"
      fill="currentColor"
      fillOpacity="0.34"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  </svg>
);

export const SbpBankIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M12 3.5L19.5 7.5V16.5L12 20.5L4.5 16.5V7.5L12 3.5Z"
      fill="currentColor"
      fillOpacity="0.18"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M12 7.5V16.5M8.25 10.25L15.75 13.75M15.75 10.25L8.25 13.75"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
    />
  </svg>
);

export const DiceWheelIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <rect
      x="4"
      y="4"
      width="16"
      height="16"
      rx="4.8"
      fill="currentColor"
      fillOpacity="0.24"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <circle cx="9" cy="9" r="1.2" fill="currentColor" />
    <circle cx="15" cy="9" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    <circle cx="9" cy="15" r="1.2" fill="currentColor" />
    <circle cx="15" cy="15" r="1.2" fill="currentColor" />
  </svg>
);

export const TrophyGlossIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M7.5 4.5H16.5V10.4C16.5 12.88 14.48 14.9 12 14.9C9.52 14.9 7.5 12.88 7.5 10.4V4.5Z"
      fill="currentColor"
      fillOpacity="0.24"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M7.5 6.5H4.8C4.8 9.2 5.9 10.9 7.5 11.4M16.5 6.5H19.2C19.2 9.2 18.1 10.9 16.5 11.4M12 14.9V18.8M8.5 19.5H15.5"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const RefreshGlassIcon: React.FC<{ className?: string }> = ({
  className = 'h-4 w-4',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M19.25 10.2C18.45 6.95 15.5 4.5 12 4.5C8.55 4.5 5.65 6.85 4.8 10.05M4.75 13.8C5.55 17.05 8.5 19.5 12 19.5C15.45 19.5 18.35 17.15 19.2 13.95"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M16.2 10.4H19.6V7M7.8 13.6H4.4V17"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
