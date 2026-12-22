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

const ACCENT_STYLES: Record<ModalAccent, { border: string; glow: string; pill: string }> = {
  violet: {
    border: 'rgba(192, 132, 252, 0.72)',
    glow: '0 0 36px rgba(192, 132, 252, 0.3)',
    pill: 'border-fuchsia-300/70 bg-fuchsia-950/90',
  },
  amber: {
    border: 'rgba(250, 204, 21, 0.78)',
    glow: '0 0 38px rgba(250, 204, 21, 0.28)',
    pill: 'border-amber-300/80 bg-[#25153D]',
  },
  cyan: {
    border: 'rgba(34, 211, 238, 0.72)',
    glow: '0 0 36px rgba(34, 211, 238, 0.28)',
    pill: 'border-cyan-300/75 bg-slate-950/90',
  },
  emerald: {
    border: 'rgba(52, 211, 153, 0.72)',
    glow: '0 0 36px rgba(52, 211, 153, 0.28)',
    pill: 'border-emerald-300/75 bg-emerald-950/90',
  },
  crimson: {
    border: 'rgba(251, 113, 133, 0.78)',
    glow: '0 0 38px rgba(251, 113, 133, 0.3)',
    pill: 'border-rose-300/80 bg-rose-950/90',
  },
};

export const GameModalFrame: React.FC<GameModalFrameProps> = ({
  title,
  subtitle,
  accent = 'cyan',
  leaveDockVisible = true,
  onClose,
  children,
  maxWidthClass = 'max-w-[456px]',
}) => {
  const st = ACCENT_STYLES[accent];

  return (
    <div
      onClick={onClose}
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 28px)',
        paddingBottom: leaveDockVisible
          ? 'calc(var(--app-safe-bottom) + 90px)'
          : 'calc(var(--app-safe-bottom) + 14px)',
      }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#04020F]/80 px-3.5 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          borderColor: st.border,
          boxShadow: `${st.glow}, 0 24px 60px rgba(0,0,0,0.88), inset 0 1px 0 rgba(255,255,255,0.2)`,
        }}
        className={`nh-modal flex max-h-full w-full flex-col ${maxWidthClass}`}
      >
        {/* Top Neon Title Pill */}
        <div className="pointer-events-none absolute -top-4 inset-x-0 z-20 flex justify-center px-12">
          <div className={`rounded-full border-2 px-5 py-1 shadow-lg backdrop-blur-md ${st.pill}`}>
            <h2 className="nh-neon-text truncate text-[14px] font-black uppercase tracking-wider">
              {title}
            </h2>
          </div>
        </div>

        {/* Neon Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={`Закрыть: ${title}`}
          className="absolute -right-2 -top-2.5 z-30 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/40 bg-gradient-to-b from-rose-500 to-rose-700 text-white shadow-[0_6px_18px_rgba(244,63,94,0.55)] transition-transform active:scale-90"
        >
          <X className="h-4 w-4 stroke-[3]" />
        </button>

        {subtitle && (
          <p className="relative z-10 shrink-0 px-5 pt-6 text-center text-[10.5px] font-semibold text-cyan-100/80">
            {subtitle}
          </p>
        )}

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
      className="nh-glass flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-transform active:scale-[0.98]"
    >
      <div className="flex items-center gap-3 text-white">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
            checked
              ? 'border-cyan-300/60 bg-cyan-500/20 text-cyan-200'
              : 'border-white/10 bg-white/5 text-slate-400'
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

      <div
        className={`relative flex h-7 w-[64px] shrink-0 items-center rounded-full border-2 px-1.5 transition-all ${
          checked
            ? 'justify-start border-amber-200 bg-gradient-to-r from-cyan-500 to-fuchsia-500 shadow-[0_0_14px_rgba(34,211,238,0.55)]'
            : 'justify-end border-white/20 bg-[#0B071E]'
        }`}
      >
        <span
          className={`text-[8.5px] font-black uppercase tracking-wider ${
            checked ? 'text-white' : 'text-slate-400'
          }`}
        >
          {checked ? 'ВКЛ' : 'ВЫКЛ'}
        </span>
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full border border-white/80 bg-gradient-to-b from-amber-200 to-amber-500 shadow transition-all ${
            checked ? 'right-0.5' : 'left-0.5'
          }`}
        />
      </div>
    </button>
  );
};
