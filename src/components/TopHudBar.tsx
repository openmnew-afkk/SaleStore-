import React from 'react';
import { Globe } from 'lucide-react';
import { useBobGame } from '../context/BobGameContext';
import type { TabId } from '../types/bobGame';

interface TopHudBarProps {
  onNavigate: (tab: TabId) => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({ onNavigate }) => {
  const { state, energyCountdown, t, setLang } = useBobGame();

  const formatCoins = (n: number) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 100000) return `${Math.round(n / 1000)}K`;
    return n.toLocaleString();
  };

  return (
    <header
      style={{ paddingTop: 'var(--app-safe-top)' }}
      className="fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-[468px] bg-gradient-to-b from-[#07265E] via-[#0B3C82]/95 to-[#0B3C82]/0 px-1.5 pb-1"
    >
      <div className="flex items-center gap-1.5">
        {/* Studio PNG Header Bar (#46) — exact pixel spans for avatar ring + 3 capsules */}
        <div className="relative h-[58px] min-w-0 flex-1">
          <img
            src="/assets/bob/ult/chrome/header_bar.png"
            alt=""
            draggable={false}
            className="pointer-events-none h-full w-full object-fill drop-shadow-[0_3px_8px_rgba(6,21,51,0.55)]"
          />

          {/* Bob Avatar filling left circular ring (x: 3.3%..17.3%) */}
          <div className="absolute left-[2.8%] top-[10%] flex h-[80%] aspect-square items-center justify-center overflow-hidden rounded-full border-[2px] border-[#101E42] bg-gradient-to-b from-[#FFE654] to-[#F59E0B]">
            <img src="/assets/bob/ult/heroes/bob_idle.png" alt="Bob" className="h-full w-full scale-125 object-cover object-top" />
          </div>
          <span className="absolute bottom-[2%] left-[12.2%] flex h-[16px] min-w-[16px] items-center justify-center rounded-full border-[1.5px] border-[#101E42] bg-gradient-to-b from-[#C084FC] to-[#7E22CE] px-0.5 text-[8px] font-black leading-none text-white">
            {state.level}
          </span>

          {/* Capsule 1: Coins (x: 20.4%..44.7%) */}
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="absolute left-[20.6%] top-[30%] flex h-[40%] w-[24.2%] items-center justify-between pl-0.5 pr-[1px] active:scale-95"
          >
            <img src="/assets/bob/ult/currency/cur_coins.png" alt="" className="h-4 w-4 shrink-0 object-contain" />
            <span className="bob-font bob-outline-sm min-w-0 flex-1 truncate text-center text-[9px] font-black text-white tabular-nums">
              {formatCoins(state.coins)}
            </span>
            <img src="/assets/bob/ui/icon_plus.png" alt="+" className="h-4 w-4 shrink-0 object-contain" />
          </button>

          {/* Capsule 2: Gems (x: 46.2%..69.8%) */}
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="absolute left-[46.0%] top-[30%] flex h-[40%] w-[24.2%] items-center justify-between pl-0.5 pr-[1px] active:scale-95"
          >
            <img src="/assets/bob/ult/currency/cur_gem.png" alt="" className="h-4 w-4 shrink-0 object-contain" />
            <span className="bob-font bob-outline-sm min-w-0 flex-1 truncate text-center text-[9px] font-black text-cyan-100 tabular-nums">
              {state.gems >= 10000 ? `${(state.gems / 1000).toFixed(1)}K` : state.gems}
            </span>
            <img src="/assets/bob/ui/icon_plus.png" alt="+" className="h-4 w-4 shrink-0 object-contain" />
          </button>

          {/* Capsule 3: Energy (x: 71.2%..95.0%) */}
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            title={energyCountdown ? t('hud_regen', { time: energyCountdown }) : t('hud_max')}
            className="absolute left-[71.2%] top-[30%] flex h-[40%] w-[24.2%] items-center justify-between pl-0.5 pr-[1px] active:scale-95"
          >
            <img src="/assets/bob/ult/currency/cur_energy.png" alt="" className="h-4 w-4 shrink-0 object-contain" />
            <span className="bob-font bob-outline-sm min-w-0 flex-1 truncate text-center text-[8.5px] font-black text-amber-200 tabular-nums">
              {state.energy}/{state.maxEnergy}
            </span>
            <img src="/assets/bob/ui/icon_plus.png" alt="+" className="h-4 w-4 shrink-0 object-contain" />
          </button>
        </div>

        {/* Separate RU / EN Button — zero overlap with Energy capsule! */}
        <button
          type="button"
          onClick={() => setLang(state.lang === 'ru' ? 'en' : 'ru')}
          className="bob-pill flex h-[30px] w-[42px] shrink-0 items-center justify-center gap-0.5 bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] text-[9px] font-black text-[#3D1C02] active:scale-95"
        >
          <Globe className="h-3 w-3" />
          {state.lang.toUpperCase()}
        </button>
      </div>
    </header>
  );
};
