import React from 'react';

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
      d="M3.75 10.25L11.2 4.1C11.67 3.71 12.33 3.71 12.8 4.1L20.25 10.25C20.57 10.51 20.75 10.9 20.75 11.31V18.75C20.75 19.72 19.97 20.5 19 20.5H15.25C14.7 20.5 14.25 20.05 14.25 19.5V15.25C14.25 14.15 13.35 13.25 12.25 13.25H11.75C10.65 13.25 9.75 14.15 9.75 15.25V19.5C9.75 20.05 9.3 20.5 8.75 20.5H5C4.03 20.5 3.25 19.72 3.25 18.75V11.31C3.25 10.9 3.43 10.51 3.75 10.25Z"
      fill="currentColor"
      fillOpacity={active ? 0.24 : 0.08}
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.65}
      strokeLinejoin="round"
    />
    <path
      d="M9.5 8.5L12 6.5L14.5 8.5"
      stroke="currentColor"
      strokeOpacity={active ? 0.85 : 0.4}
      strokeWidth="1.4"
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
    <rect
      x="3.75"
      y="8.5"
      width="16.5"
      height="4"
      rx="1.6"
      fill="currentColor"
      fillOpacity={active ? 0.24 : 0.08}
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.65}
    />
    <path
      d="M5.25 12.5H18.75V18.75C18.75 19.72 17.97 20.5 17 20.5H7C6.03 20.5 5.25 19.72 5.25 18.75V12.5Z"
      fill="currentColor"
      fillOpacity={active ? 0.16 : 0.05}
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.65}
      strokeLinejoin="round"
    />
    <path
      d="M12 8.5V20.5"
      stroke="currentColor"
      strokeWidth={active ? 1.85 : 1.55}
      strokeLinecap="round"
    />
    <path
      d="M12 8.5C12 6.5 10.6 4.75 8.75 4.75C7.65 4.75 6.85 5.45 6.85 6.45C6.85 7.55 7.95 8.5 9.65 8.5H12ZM12 8.5C12 6.5 13.4 4.75 15.25 4.75C16.35 4.75 17.15 5.45 17.15 6.45C17.15 7.55 16.05 8.5 14.35 8.5H12Z"
      fill="currentColor"
      fillOpacity={active ? 0.2 : 0.06}
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
    />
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
      fillOpacity={active ? 0.24 : 0.08}
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.65}
    />
    <path
      d="M12 8.25V15.75M8.25 12H15.75"
      stroke="currentColor"
      strokeWidth={active ? 2 : 1.75}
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
      cy="8.25"
      r="3.75"
      fill="currentColor"
      fillOpacity={active ? 0.26 : 0.08}
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.65}
    />
    <path
      d="M5.25 19.5C5.25 16.32 8.27 14 12 14C15.73 14 18.75 16.32 18.75 19.5"
      fill="currentColor"
      fillOpacity={active ? 0.16 : 0.04}
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.65}
      strokeLinecap="round"
    />
  </svg>
);

export const TicketGlossIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <path
      d="M4 7.5C4 6.4 4.9 5.5 6 5.5H18C19.1 5.5 20 6.4 20 7.5V9.75C18.76 9.75 17.75 10.76 17.75 12C17.75 13.24 18.76 14.25 20 14.25V16.5C20 17.6 19.1 18.5 18 18.5H6C4.9 18.5 4 17.6 4 16.5V14.25C5.24 14.25 6.25 13.24 6.25 12C6.25 10.76 5.24 9.75 4 9.75V7.5Z"
      fill="currentColor"
      fillOpacity="0.22"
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
    <circle cx="14.25" cy="12" r="1.4" fill="currentColor" fillOpacity="0.8" />
  </svg>
);

export const GiftGlassIcon: React.FC<{ className?: string }> = ({
  className = 'h-5 w-5',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    <rect
      x="3.75"
      y="8.5"
      width="16.5"
      height="3.75"
      rx="1.5"
      fill="currentColor"
      fillOpacity="0.24"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    <path
      d="M5.5 12.25H18.5V18.5C18.5 19.47 17.72 20.25 16.75 20.25H7.25C6.28 20.25 5.5 19.47 5.5 18.5V12.25Z"
      fill="currentColor"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    <path d="M12 8.5V20.25" stroke="currentColor" strokeWidth="1.7" />
    <path
      d="M12 8.5C12 6.5 10.6 4.75 8.85 4.75C7.8 4.75 7.05 5.45 7.05 6.4C7.05 7.5 8.1 8.5 9.75 8.5H12ZM12 8.5C12 6.5 13.4 4.75 15.15 4.75C16.2 4.75 16.95 5.45 16.95 6.4C16.95 7.5 15.9 8.5 14.25 8.5H12Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.65"
    />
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
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.75"
    />
    <path
      d="M12 3.25V20.75M4.42 7.62L19.58 16.38M19.58 7.62L4.42 16.38"
      stroke="currentColor"
      strokeOpacity="0.55"
      strokeWidth="1.35"
    />
    <circle
      cx="12"
      cy="12"
      r="2.6"
      fill="currentColor"
      fillOpacity="0.35"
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
      fillOpacity="0.22"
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
    <circle cx="14.5" cy="9.2" r="1.5" fill="currentColor" fillOpacity="0.8" />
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
      fillOpacity="0.2"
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
