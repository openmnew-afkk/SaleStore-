import React from 'react';
import { X } from 'lucide-react';

export type ModalAccent = 'violet' | 'amber' | 'cyan' | 'emerald' | 'crimson';

interface GameModalFrameProps {
  title: string;
  subtitle?: string;
  accent?: ModalAccent;
  leaveDockVisible?: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

const ACCENT_GEM_COLOR: Record<ModalAccent, string> = {
  violet: '#C084FC',
  amber: '#FACC15',
  cyan: '#38E0F0',
  emerald: '#34D399',
  crimson: '#FB7185',
};

export const CornerDiamond: React.FC<{ className: string; color?: string }> = ({
  className,
  color = '#38E0F0',
}) => (
  <svg
    viewBox="0 0 20 20"
    className={`pointer-events-none absolute z-20 h-4 w-4 drop-shadow-[0_0_6px_rgba(56,224,240,0.7)] ${className}`}
  >
    <polygon
      points="10,1 19,10 10,19 1,10"
      fill={color}
      stroke="#F5D37B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <polygon points="10,4 14,10 10,10" fill="rgba(255,255,255,0.65)" />
  </svg>
);

export const GameModalFrame: React.FC<GameModalFrameProps> = ({
  title,
  subtitle,
  accent = 'cyan',
  leaveDockVisible = true,
  onClose,
  children,
  maxWidthClass = 'max-w-[460px]',
}) => {
  const isCrimson = accent === 'crimson';
  const gemColor = ACCENT_GEM_COLOR[accent];

  return (
    <div
      onClick={onClose}
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 30px)',
        paddingBottom: leaveDockVisible
          ? 'calc(var(--app-safe-bottom) + 92px)'
          : 'calc(var(--app-safe-bottom) + 14px)',
      }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#05081A]/78 px-3.5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`sn-window relative flex max-h-full w-full flex-col ${maxWidthClass}`}
      >
        {/* 4 Ornate Diamond Corner Jewels */}
        <CornerDiamond className="-left-2 -top-2" color={gemColor} />
        <CornerDiamond className="-right-2 -top-2" color={gemColor} />
        <CornerDiamond className="-bottom-2 -left-2" color="#E5B95C" />
        <CornerDiamond className="-bottom-2 -right-2" color="#E5B95C" />

        {/* Protruding Gold-Teal Header Banner */}
        <div className="pointer-events-none absolute -top-5 inset-x-0 z-20 flex justify-center px-12">
          <div className={isCrimson ? 'sn-header-plaque-crimson' : 'sn-header-plaque'}>
            <h2 className="sn-gold-text truncate text-[15px] font-black uppercase tracking-wide">
              {title}
            </h2>
          </div>
        </div>

        {/* Ornate Gold-Rimmed Close Circle */}
        <button
          type="button"
          onClick={onClose}
          aria-label={`Закрыть: ${title}`}
          className={`sn-circle-btn ${isCrimson ? 'sn-circle-red' : 'sn-circle-purple'} absolute -right-2.5 -top-3 z-30 h-9 w-9`}
        >
          <X className="h-4 w-4 stroke-[3]" />
        </button>

        {/* Subtle Subtitle */}
        {subtitle && (
          <p className="relative z-10 shrink-0 px-5 pt-6 text-center text-[10.5px] font-semibold text-cyan-100/75">
            {subtitle}
          </p>
        )}

        {/* Scrollable Gold-Teal Content Body */}
        <div
          className={`relative z-10 flex-1 overflow-y-auto px-3.5 pb-4 no-scrollbar ${
            subtitle ? 'pt-2.5' : 'pt-7'
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

interface GameButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'violet' | 'green' | 'amber' | 'blue' | 'cyan' | 'red' | 'glass';
  shimmer?: boolean;
}

export const GameButton: React.FC<GameButtonProps> = ({
  variant = 'blue',
  shimmer = false,
  className = '',
  children,
  ...rest
}) => {
  const variantClass =
    variant === 'glass'
      ? 'neo-btn-glass'
      : variant === 'green'
      ? 'sn-btn-green'
      : variant === 'amber'
      ? 'sn-btn-gold'
      : variant === 'cyan'
      ? 'sn-btn-cyan'
      : variant === 'red'
      ? 'sn-btn-red'
      : 'sn-btn-blue';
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
      className="sn-card-inset flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-transform active:scale-[0.98]"
    >
      <div className="flex items-center gap-3 text-white">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
            checked
              ? 'border-amber-300/50 bg-cyan-500/20 text-amber-200'
              : 'border-white/10 bg-white/5 text-cyan-100/50'
          }`}
        >
          {icon}
        </div>
        <div>
          <p className="text-xs font-bold leading-tight text-white">{label}</p>
          <p className="text-[10.5px] font-medium text-cyan-100/70">
            {checked ? 'Включено' : 'Отключено'}
          </p>
        </div>
      </div>

      {/* Photo 2 Window 1: Cyan-Gold ON/OFF Toggle Switch */}
      <div
        className={`relative flex h-7 w-[64px] shrink-0 items-center rounded-full border-2 px-1.5 transition-all ${
          checked
            ? 'justify-start border-[#F0C76B] bg-gradient-to-r from-[#0EA5C6] to-[#2DD4BF] shadow-[0_0_12px_rgba(45,212,191,0.45)]'
            : 'justify-end border-[#8D7D5C]/65 bg-[#121D33]'
        }`}
      >
        <span
          className={`text-[8.5px] font-black uppercase tracking-wider ${
            checked ? 'text-white' : 'text-slate-300'
          }`}
        >
          {checked ? 'ВКЛ' : 'ВЫКЛ'}
        </span>
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full border border-[#FFF4C2] bg-gradient-to-b from-[#FFE684] to-[#C98212] shadow transition-all ${
            checked ? 'right-0.5' : 'left-0.5'
          }`}
        />
      </div>
    </button>
  );
};
