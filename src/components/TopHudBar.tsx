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
      className="fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-[468px] px-1.5 pb-1"
    >
      {/* Real studio PNG Header Bar (#46) */}
      <div className="relative h-[62px] w-full">
        <img
          src="/assets/bob/ult/chrome/header_bar.png"
          alt=""
          draggable={false}
          className="pointer-events-none h-full w-full object-fill drop-shadow-[0_4px_8px_rgba(6,21,51,0.55)]"
        />

        {/* Circular Avatar inside left golden ring */}
        <div className="absolute left-[1.6%] top-[6%] h-[86%] aspect-square overflow-hidden rounded-full border-[2px] border-[#101E42] bg-gradient-to-b from-[#FFE654] to-[#F59E0B]">
          <img src="/assets/bob/ult/heroes/bob_idle.png" alt="Bob" className="h-full w-full scale-125 object-cover object-top" />
        </div>
        <span className="absolute bottom-[3%] left-[9.2%] flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-[1.5px] border-[#101E42] bg-gradient-to-b from-[#C084FC] to-[#7E22CE] px-0.5 text-[8px] font-black leading-none text-white">
          {state.level}
        </span>

        {/* 3 Resource Capsules overlaid precisely inside #46 dark teal wells */}
        <div className="absolute inset-y-[26%] left-[19.5%] right-[12%] grid grid-cols-3 items-center gap-[5%]">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="flex h-full items-center justify-between px-0.5 active:scale-95"
          >
            <img src="/assets/bob/ult/currency/cur_coins.png" alt="" className="-ml-1.5 h-[22px] w-[22px] shrink-0 object-contain drop-shadow" />
            <span className="bob-font bob-outline-sm truncate text-[10px] font-black text-white tabular-nums">
              {formatCoins(state.coins)}
            </span>
            <img src="/assets/bob/ui/icon_plus.png" alt="+" className="-mr-1 h-[17px] w-[17px] shrink-0 object-contain" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="flex h-full items-center justify-between px-0.5 active:scale-95"
          >
            <img src="/assets/bob/ult/currency/cur_gem.png" alt="" className="-ml-1.5 h-[20px] w-[20px] shrink-0 object-contain drop-shadow" />
            <span className="bob-font bob-outline-sm truncate text-[10px] font-black text-cyan-100 tabular-nums">
              {state.gems >= 10000 ? `${(state.gems / 1000).toFixed(1)}K` : state.gems}
            </span>
            <img src="/assets/bob/ui/icon_plus.png" alt="+" className="-mr-1 h-[17px] w-[17px] shrink-0 object-contain" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('shop')}
            title={energyCountdown ? t('hud_regen', { time: energyCountdown }) : t('hud_max')}
            className="flex h-full items-center justify-between px-0.5 active:scale-95"
          >
            <img src="/assets/bob/ult/currency/cur_energy.png" alt="" className="-ml-1.5 h-[20px] w-[20px] shrink-0 object-contain drop-shadow" />
            <span className="bob-font bob-outline-sm truncate text-[9.5px] font-black text-amber-200 tabular-nums">
              {state.energy}/{state.maxEnergy}
            </span>
            <img src="/assets/bob/ui/icon_plus.png" alt="+" className="-mr-1 h-[17px] w-[17px] shrink-0 object-contain" />
          </button>
        </div>

        {/* Compact RU / EN Switcher on far right */}
        <button
          type="button"
          onClick={() => setLang(state.lang === 'ru' ? 'en' : 'ru')}
          className="bob-pill absolute right-[1.2%] top-1/2 flex h-[26px] -translate-y-1/2 items-center gap-0.5 bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] px-1.5 text-[8.5px] font-black text-[#3D1C02] active:scale-95"
        >
          <Globe className="h-2.5 w-2.5" />
          {state.lang.toUpperCase()}
        </button>
      </div>
    </header>
  );
};
