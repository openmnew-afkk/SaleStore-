import React from 'react';
import { Globe, Plus, Zap } from 'lucide-react';
import { useBobGame } from '../context/BobGameContext';
import type { TabId } from '../types/bobGame';

interface TopHudBarProps {
  onNavigate: (tab: TabId) => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({ onNavigate }) => {
  const { state, xpReq, energyCountdown, t, setLang } = useBobGame();
  const xpPct = Math.min(100, Math.round((state.xp / Math.max(1, xpReq)) * 100));

  return (
    <header
      style={{ paddingTop: 'var(--app-safe-top)' }}
      className="fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-[468px] px-2 pb-1"
    >
      <div className="bob-pill flex items-center justify-between gap-1 bg-gradient-to-b from-[#1D8FF2] to-[#0D5BB8] px-1.5 py-1">
        {/* Avatar + Level + XP */}
        <div className="flex min-w-0 items-center gap-1.5">
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-[#101E42] bg-[#FFE45C]">
            <img src="/assets/bob/bob_base.png" alt="Bob" className="h-full w-full scale-125 object-cover object-top" />
          </div>
          <div className="min-w-0 leading-none">
            <p className="bob-outline-sm truncate text-[10px] font-black text-white">
              {t('hud_level', { lvl: state.level })}
            </p>
            <div className="mt-1 h-2 w-12 overflow-hidden rounded-full border border-[#101E42] bg-[#0B2A5B]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFE654] to-[#FB923C] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Coins */}
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="bob-pill flex h-7 items-center gap-0.5 bg-[#0E3675] pl-1 pr-0.5 text-[10px] font-black text-white active:scale-95"
        >
          <img src="/assets/bob/slot/coins.png" alt="" className="h-4 w-4 object-contain" />
          <span>{state.coins >= 100000 ? `${(state.coins / 1000).toFixed(0)}K` : state.coins.toLocaleString()}</span>
          <span className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#101E42] bg-gradient-to-b from-[#86EFAC] to-[#16A34A]">
            <Plus className="h-3 w-3 stroke-[3] text-white" />
          </span>
        </button>

        {/* Gems */}
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="bob-pill flex h-7 items-center gap-0.5 bg-[#0E3675] pl-1 pr-0.5 text-[10px] font-black text-cyan-100 active:scale-95"
        >
          <img src="/assets/bob/slot/gem.png" alt="" className="h-4 w-4 object-contain" />
          <span>{state.gems.toLocaleString()}</span>
          <span className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#101E42] bg-gradient-to-b from-[#86EFAC] to-[#16A34A]">
            <Plus className="h-3 w-3 stroke-[3] text-white" />
          </span>
        </button>

        {/* Energy */}
        <button
          type="button"
          onClick={() => onNavigate('shop')}
          className="bob-pill flex h-7 items-center gap-0.5 bg-[#0E3675] pl-1.5 pr-1 text-[9.5px] font-black text-amber-200 active:scale-95"
          title={energyCountdown ? t('hud_regen', { time: energyCountdown }) : t('hud_max')}
        >
          <Zap className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
          <span>{state.energy}/{state.maxEnergy}</span>
        </button>

        {/* RU / EN Switcher */}
        <button
          type="button"
          onClick={() => setLang(state.lang === 'ru' ? 'en' : 'ru')}
          className="bob-pill flex h-7 shrink-0 items-center gap-0.5 bg-gradient-to-b from-[#FDE047] to-[#F59E0B] px-1.5 text-[9px] font-black text-[#3D1C02] active:scale-95"
        >
          <Globe className="h-3 w-3" />
          {state.lang.toUpperCase()}
        </button>
      </div>
    </header>
  );
};
