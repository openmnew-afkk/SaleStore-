import React from 'react';
import { soundEngine } from '../game/soundEngine';

export type NeonTab = 'location' | 'heroes' | 'slot' | 'shop' | 'league';

interface NeonBottomNavProps {
  activeView: 'slot' | 'location' | 'heroes';
  activeModal: string;
  upgradeBadge: boolean;
  onSelectSlot: () => void;
  onSelectLocation: () => void;
  onSelectHeroes: () => void;
  onOpenShop: () => void;
  onOpenLeague: () => void;
}

export const NeonBottomNav: React.FC<NeonBottomNavProps> = ({
  activeView,
  activeModal,
  upgradeBadge,
  onSelectSlot,
  onSelectLocation,
  onSelectHeroes,
  onOpenShop,
  onOpenLeague,
}) => {
  const isLoc = activeModal === 'none' && activeView === 'location';
  const isHeroes = activeModal === 'none' && activeView === 'heroes';
  const isSlot = activeModal === 'none' && activeView === 'slot';
  const isShop = activeModal === 'shop';
  const isLeague = activeModal === 'league';

  const tap = (cb: () => void) => {
    soundEngine.unlock();
    soundEngine.play('ui_click');
    cb();
  };

  return (
    <footer
      style={{ paddingBottom: 'max(10px, var(--app-safe-bottom))' }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[468px] px-3"
    >
      <nav className="nh-glass pointer-events-auto relative grid grid-cols-5 items-stretch rounded-[22px] border-2 border-amber-300/75 shadow-[0_14px_34px_rgba(0,0,0,0.92)]">
        <button
          type="button"
          onClick={() => tap(onSelectLocation)}
          className={`relative flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-l-[20px] transition-all active:scale-95 ${
            isLoc ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-300'
          }`}
        >
          <img src="/assets/neon/slot/sym_safe.png" alt="Локация" className="h-7 w-7 object-contain" />
          <span className="text-[8.5px] font-black uppercase">ЛОКАЦИЯ</span>
          {upgradeBadge && (
            <span className="absolute right-2.5 top-1.5 h-2.5 w-2.5 animate-pulse rounded-full bg-amber-300 ring-2 ring-[#070516]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => tap(onSelectHeroes)}
          className={`relative flex h-[58px] flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
            isHeroes ? 'bg-fuchsia-500/20 text-fuchsia-200' : 'text-slate-300'
          }`}
        >
          <img src="/assets/neon/slot/sym_shard.png" alt="Банда" className="h-7 w-7 object-contain" />
          <span className="text-[8.5px] font-black uppercase">БАНДА</span>
        </button>

        {/* Elevated Center Slot Button */}
        <button
          type="button"
          onClick={() => tap(onSelectSlot)}
          className={`relative -mt-3 flex h-[70px] flex-col items-center justify-end overflow-visible rounded-t-[20px] border-t-2 border-amber-200 pb-1.5 transition-transform active:scale-95 ${
            isSlot
              ? 'bg-gradient-to-b from-fuchsia-600/80 to-indigo-950/95 shadow-[0_-4px_24px_rgba(232,121,249,0.55)]'
              : 'bg-gradient-to-b from-[#2B1554] to-[#0D0722]'
          }`}
        >
          <img
            src="/assets/neon/slot/sym_jackpot.png"
            alt="Слот"
            className="pointer-events-none absolute -top-6 left-1/2 h-14 w-14 -translate-x-1/2 object-contain drop-shadow-[0_0_16px_rgba(250,204,21,0.85)]"
          />
          <span className="nh-neon-text text-[9.5px] font-black uppercase leading-none">
            СЛОТ
          </span>
        </button>

        <button
          type="button"
          onClick={() => tap(onOpenShop)}
          className={`relative flex h-[58px] flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
            isShop ? 'bg-amber-500/20 text-amber-200' : 'text-slate-300'
          }`}
        >
          <img src="/assets/neon/slot/sym_gold.png" alt="Магазин" className="h-7 w-7 object-contain" />
          <span className="text-[8.5px] font-black uppercase">МАГАЗИН</span>
        </button>

        <button
          type="button"
          onClick={() => tap(onOpenLeague)}
          className={`relative flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-r-[20px] transition-all active:scale-95 ${
            isLeague ? 'bg-emerald-500/20 text-emerald-200' : 'text-slate-300'
          }`}
        >
          <img src="/assets/neon/slot/sym_crystal.png" alt="Топ" className="h-7 w-7 object-contain" />
          <span className="text-[8.5px] font-black uppercase">ТОП</span>
        </button>
      </nav>
    </footer>
  );
};
