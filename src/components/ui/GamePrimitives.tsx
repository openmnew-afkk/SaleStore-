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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090516]/75 p-3.5 pt-9 backdrop-blur-md">
      <div className={`playrix-frame relative flex max-h-[85dvh] w-full flex-col ${maxWidthClass}`}>
        {/* Arched Golden Ribbon Header */}
        <div className="pointer-events-none absolute inset-x-0 -top-6 z-20 flex justify-center">
          <div className="playrix-ribbon text-xs font-black uppercase tracking-wider">
            <span>{title}</span>
          </div>
        </div>

        {/* 3D Glossy Crimson Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={`Закрыть: ${title}`}
          className="playrix-btn-red absolute -right-2.5 -top-3.5 z-30 flex h-10 w-10 items-center justify-center rounded-full pb-0.5"
        >
          <X className="h-[18px] w-[18px] stroke-[3.4] drop-shadow" />
        </button>

        {/* Warm Cream Parchment Content Area */}
        <div className="playrix-parchment mt-2 flex-1 overflow-y-auto p-3.5 pt-4 no-scrollbar">
          {children}
        </div>
      </div>
    </div>
  );
};

interface GameButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'green' | 'amber' | 'blue' | 'violet' | 'red';
  shimmer?: boolean;
}

export const GameButton: React.FC<GameButtonProps> = ({
  variant = 'amber',
  shimmer = false,
  className = '',
  children,
  ...rest
}) => {
  const variantClass = `playrix-btn-${variant}`;
  return (
    <button
      {...rest}
      className={`${variantClass} ${shimmer ? 'game-shimmer' : ''} pb-1 ${className}`}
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
      <div className="flex items-center gap-2.5 text-[#2C1D48]">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
            checked
              ? 'border-emerald-300 bg-emerald-100 text-emerald-700'
              : 'border-stone-200 bg-stone-100 text-stone-500'
          }`}
        >
          {icon}
        </div>
        <div>
          <p className="text-xs font-black leading-tight">{label}</p>
          <p className="text-[10px] font-bold text-[#6E5C8A]">
            {checked ? 'Включено' : 'Отключено'}
          </p>
        </div>
      </div>

      {/* Tactile Pill Switch */}
      <div
        className={`relative h-7 w-12 shrink-0 rounded-full border-2 transition-colors ${
          checked
            ? 'border-emerald-600 bg-emerald-500'
            : 'border-stone-400 bg-stone-300'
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
