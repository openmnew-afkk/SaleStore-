import React from 'react';
import { X } from 'lucide-react';

export type ModalAccent = 'violet' | 'amber' | 'cyan' | 'emerald';

interface GameModalFrameProps {
  title: string;
  subtitle?: string;
  accent?: ModalAccent;
  leaveDockVisible?: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

const ACCENT_AURA_BG: Record<ModalAccent, string> = {
  violet: 'rgba(139, 92, 246, 0.36)',
  amber: 'rgba(245, 158, 11, 0.32)',
  cyan: 'rgba(56, 189, 248, 0.32)',
  emerald: 'rgba(16, 185, 129, 0.30)',
};

export const GameModalFrame: React.FC<GameModalFrameProps> = ({
  title,
  subtitle,
  accent = 'violet',
  leaveDockVisible = true,
  onClose,
  children,
  maxWidthClass = 'max-w-[460px]',
}) => {
  return (
    <div
      onClick={onClose}
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 6px)',
        paddingBottom: leaveDockVisible
          ? 'calc(var(--app-safe-bottom) + 92px)'
          : 'calc(var(--app-safe-bottom) + 12px)',
      }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060314]/58 px-3 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`game-console-panel relative flex max-h-full w-full flex-col ${maxWidthClass}`}
      >
        {/* Atmospheric Ambient Glow matching game section */}
        <div
          className="pointer-events-none absolute -top-20 left-1/2 h-40 w-[85%] -translate-x-1/2 rounded-full blur-3xl"
          style={{ background: ACCENT_AURA_BG[accent] }}
        />

        {/* Sculpted Game Console Header */}
        <div className="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b border-white/12 px-4 pb-3 pt-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-[17px] font-extrabold tracking-tight text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-[11px] font-medium text-violet-200/72">
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Закрыть: ${title}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/18 bg-white/10 text-white shadow-[0_3px_0_rgba(8,4,22,0.7)] transition-transform active:translate-y-[2px] active:scale-95"
          >
            <X className="h-4 w-4 stroke-[2.8]" />
          </button>
        </div>

        {/* Scrollable Game Content Body */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 pb-4 pt-3.5 no-scrollbar">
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
