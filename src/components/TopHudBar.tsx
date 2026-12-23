import React from 'react';
import { Globe, Zap } from 'lucide-react';
import { useBobGame } from '../context/BobGameContext';
import type { TabId } from '../types/bobGame';

interface TopHudBarProps {
  onNavigate: (tab: TabId) => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({ onNavigate }) => {
  const { state, xpReq, energyCountdown, t, setLang } = useBobGame();
  const xpPct = Math.min(100, Math.round((state.xp / Math.max(1, xpReq)) * 100));

  const formatCoins = (n: number) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 100000) return `${Math.round(n / 1000)}K`;
    return n.toLocaleString();
  };

  return (
    <header
      style={{ paddingTop: 'var(--app-safe-top)' }}
      className="fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-[468px] bg-gradient-to-b from-[#07265E]/95 via-[#0B3C82]/82 to-transparent px-2 pb-2"
    >
      <div className="flex items-center justify-between gap-1.5">
        {/* Framed Cartoon Avatar + Level Badge + XP Bar (matching input_file_8.png) */}
        <div className="flex min-w-0 shrink-0 items-center gap-1.5">
          <div className="relative h-9 w-9 shrink-0">
            <div className="h-9 w-9 overflow-hidden rounded-xl border-[2.5px] border-[#091533] bg-gradient-to-b from-[#FFE654] to-[#F59E0B] shadow-[0_2px_0_#091533]">
              <img src="/assets/bob/bob_base.png" alt="Bob" className="h-full w-full scale-125 object-cover object-top" />
            </div>
            <span className="absolute -bottom-1 -right-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-[1.5px] border-[#091533] bg-gradient-to-b from-[#C084FC] to-[#7E22CE] px-0.5 text-[8.5px] font-black leading-none text-white">
              {state.level}
            </span>
          </div>
          <div className="min-w-[54px] leading-none">
            <p className="bob-font bob-outline-sm text-[9.5px] font-black uppercase text-white">
              {t('hud_level', { lvl: state.level })}
            </p>
            <div className="mt-1 h-[9px] w-[54px] overflow-hidden rounded-full border-[2px] border-[#091533] bg-[#0B224B]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FDE047] via-[#FBBF24] to-[#F97316] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3 Separate Glossy Navy Resource Capsules with UI Kit green + icons */}
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
          {/* Coins */}
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="bob-hud-capsule relative flex h-[27px] items-center gap-0.5 pl-1 pr-0.5 text-[10px] font-black text-white active:scale-95"
          >
            <img src="/assets/bob/slot/coins.png" alt="" className="-ml-1 h-[22px] w-[22px] shrink-0 object-contain drop-shadow" />
            <span className="bob-font max-w-[48px] truncate tabular-nums">{formatCoins(state.coins)}</span>
            <img src="/assets/bob/ui/icon_plus.png" alt="+" className="ml-0.5 h-[22px] w-[22px] shrink-0 object-contain" />
          </button>

          {/* Gems */}
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="bob-hud-capsule relative flex h-[27px] items-center gap-0.5 pl-1 pr-0.5 text-[10px] font-black text-cyan-100 active:scale-95"
          >
            <img src="/assets/bob/slot/gem.png" alt="" className="-ml-1 h-[20px] w-[20px] shrink-0 object-contain drop-shadow" />
            <span className="bob-font tabular-nums">{state.gems >= 10000 ? `${(state.gems / 1000).toFixed(1)}K` : state.gems}</span>
            <img src="/assets/bob/ui/icon_plus.png" alt="+" className="ml-0.5 h-[22px] w-[22px] shrink-0 object-contain" />
          </button>

          {/* Energy */}
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            title={energyCountdown ? t('hud_regen', { time: energyCountdown }) : t('hud_max')}
            className="bob-hud-capsule relative flex h-[27px] items-center gap-0.5 pl-1.5 pr-0.5 text-[9.5px] font-black text-amber-200 active:scale-95"
          >
            <Zap className="h-3.5 w-3.5 shrink-0 fill-amber-300 text-amber-300" />
            <span className="bob-font tabular-nums">{state.energy}/{state.maxEnergy}</span>
            <img src="/assets/bob/ui/icon_plus.png" alt="+" className="ml-0.5 h-[22px] w-[22px] shrink-0 object-contain" />
          </button>

          {/* RU / EN Switcher */}
          <button
            type="button"
            onClick={() => setLang(state.lang === 'ru' ? 'en' : 'ru')}
            className="bob-pill flex h-[26px] shrink-0 items-center gap-0.5 bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] px-1.5 text-[9px] font-black text-[#3D1C02] active:scale-95"
          >
            <Globe className="h-3 w-3" />
            {state.lang.toUpperCase()}
          </button>
        </div>
      </div>
    </header>
  );
};
