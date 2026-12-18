import React from 'react';
import { X } from 'lucide-react';

interface GameModalFrameProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const GameModalFrame: React.FC<GameModalFrameProps> = ({
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-[420px]',
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070414]/72 p-3.5 backdrop-blur-lg">
      <div
        className={`playrix-frame relative flex max-h-[86dvh] w-full flex-col ${maxWidthClass}`}
      >
        {/* Sleek Modern Cosmic Glass Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5">
          <h2 className="truncate text-[15px] font-bold tracking-tight text-white">
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Закрыть: ${title}`}
            className="neo-btn-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-violet-100"
          >
            <X className="h-4 w-4 stroke-[2.6]" />
          </button>
        </div>

        {/* Transparent Frosted Content Area */}
        <div className="playrix-parchment flex-1 overflow-y-auto p-3.5 no-scrollbar">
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
      className="playrix-card-inset flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-transform active:scale-[0.98]"
    >
      <div className="flex items-center gap-2.5 text-white">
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
          <p className="text-[10px] font-medium text-violet-200/70">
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
