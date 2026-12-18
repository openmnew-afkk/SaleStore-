import React from 'react';
import { X } from 'lucide-react';

export type ModalAccent = 'violet' | 'amber' | 'cyan' | 'emerald';

interface GameModalFrameProps {
  title: string;
  subtitle?: string;
  accent?: ModalAccent;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

const ACCENT_AURA_BG: Record<ModalAccent, string> = {
  violet: 'rgba(139, 92, 246, 0.34)',
  amber: 'rgba(245, 158, 11, 0.30)',
  cyan: 'rgba(56, 189, 248, 0.30)',
  emerald: 'rgba(16, 185, 129, 0.28)',
};

export const GameModalFrame: React.FC<GameModalFrameProps> = ({
  title,
  subtitle,
  accent = 'violet',
  onClose,
  children,
  maxWidthClass = 'max-w-[480px]',
}) => {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#05030F]/72 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`neo-sheet-panel relative flex max-h-[88dvh] w-full flex-col ${maxWidthClass}`}
      >
        {/* Atmospheric Radial Aura matching sheet category */}
        <div
          className="pointer-events-none absolute -top-20 left-1/2 h-44 w-[82%] -translate-x-1/2 rounded-full blur-3xl"
          style={{ background: ACCENT_AURA_BG[accent] }}
        />

        {/* Drag Handle */}
        <div className="relative z-10 flex justify-center pt-2.5">
          <div className="h-1 w-10 rounded-full bg-white/22" />
        </div>

        {/* Spacious Editorial Header */}
        <div className="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 pb-3.5 pt-2.5">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold tracking-tight text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-[11.5px] font-medium text-violet-200/70">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Закрыть: ${title}`}
            className="neo-btn-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-violet-100"
          >
            <X className="h-4 w-4 stroke-[2.6]" />
          </button>
        </div>

        {/* Spacious Scrollable Body */}
        <div className="relative z-10 flex-1 overflow-y-auto px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-3.5 no-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
};

interface GameButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'violet' | 'green' | 'amber' | 'blue' | 'red' | 'glass';
  shimmer?: boolean;
}

export const GameButton: React.FC<GameButtonProps> = ({
  variant = 'violet',
  shimmer = false,
  className = '',
  children,
  ...rest
}) => {
  const variantClass =
    variant === 'glass' ? 'neo-btn-glass' : `playrix-btn-${variant}`;
  return (
    <button
      {...rest}
      className={`${variantClass} ${shimmer ? 'game-shimmer' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

interface GameSwitchProps {
  checked: boolean;
  label: string;
  icon: React.ReactNode;
  onToggle: () => void;
}

export const GameSwitch: React.FC<GameSwitchProps> = ({
  checked,
  label,
  icon,
  onToggle,
}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="playrix-card-inset flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-transform active:scale-[0.98]"
    >
      <div className="flex items-center gap-3 text-white">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
            checked
              ? 'border-violet-400/40 bg-violet-500/20 text-violet-200'
              : 'border-white/10 bg-white/5 text-violet-200/50'
          }`}
        >
          {icon}
        </div>
        <div>
          <p className="text-xs font-bold leading-tight text-white">{label}</p>
          <p className="text-[10.5px] font-medium text-violet-200/70">
            {checked ? 'Включено' : 'Отключено'}
          </p>
        </div>
      </div>

      {/* Modern Glowing Pill Switch */}
      <div
        className={`relative h-7 w-12 shrink-0 rounded-full border transition-all ${
          checked
            ? 'border-violet-300/60 bg-gradient-to-r from-violet-500 to-fuchsia-500 shadow-[0_0_16px_rgba(168,85,247,0.55)]'
            : 'border-white/15 bg-white/10'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </div>
    </button>
  );
};
