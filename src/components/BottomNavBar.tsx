import React from 'react';
import { useBobGame } from '../context/BobGameContext';
import { soundFx } from '../game/soundFx';
import type { TabId } from '../types/bobGame';

interface BottomNavBarProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
}

const NAV_ITEMS: Array<{ id: TabId; labelKey: string; icon: string }> = [
  { id: 'battle', labelKey: 'nav_battle', icon: '/assets/bob/nav/battle.png' },
  { id: 'gear', labelKey: 'nav_gear', icon: '/assets/bob/nav/gear.png' },
  { id: 'slot', labelKey: 'nav_slot', icon: '/assets/bob/nav/slot.png' },
  { id: 'pass', labelKey: 'nav_pass', icon: '/assets/bob/nav/pass.png' },
  { id: 'shop', labelKey: 'nav_shop', icon: '/assets/bob/nav/shop.png' },
];

export const BottomNavBar: React.FC<BottomNavBarProps> = ({ activeTab, onChangeTab }) => {
  const { passLevel, hasClaimablePass, canAffordUpgrade, wheelFreeReady, t } = useBobGame();

  const hasAlert = (id: TabId) => {
    if (id === 'pass') return hasClaimablePass;
    if (id === 'gear') return canAffordUpgrade;
    if (id === 'shop') return wheelFreeReady;
    return false;
  };

  return (
    <footer
      style={{ paddingBottom: 'var(--app-safe-bottom)' }}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[468px] bg-[#07264A]"
    >
      {/* Full-width Studio PNG Bottom Nav Dock (#45) with zero transparent gap below */}
      <div className="relative h-[82px] w-full">
        <img
          src="/assets/bob/ult/chrome/bottom_nav.png"
          alt=""
          draggable={false}
          className="pointer-events-none h-full w-full object-fill"
        />

        <nav className="absolute inset-0 grid grid-cols-5 items-stretch">
          {NAV_ITEMS.map((item) => {
            const active = item.id === activeTab;
            const isCenter = item.id === 'slot';
            const alert = hasAlert(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundFx.unlock();
                  soundFx.play('click');
                  onChangeTab(item.id);
                }}
                className="relative flex flex-col items-center justify-end pb-[10px] transition-transform active:scale-90"
              >
                {item.id === 'pass' && (
                  <span className="pointer-events-none absolute left-1/2 top-[6px] z-20 -translate-x-1/2 rounded-full border-[1.5px] border-[#101E42] bg-gradient-to-b from-[#FDE047] to-[#EA580C] px-1.5 py-[1px] text-[7px] font-black leading-none text-white shadow">
                    {passLevel}/25
                  </span>
                )}
                {alert && (
                  <span className="pointer-events-none absolute right-[13%] top-[14%] z-20 flex h-[15px] w-[15px] animate-bounce items-center justify-center rounded-full border-[1.5px] border-white bg-[#EF4444] text-[9px] font-black leading-none text-white shadow">
                    !
                  </span>
                )}
                <img
                  src={item.icon}
                  alt={t(item.labelKey)}
                  className={`object-contain drop-shadow-[0_3px_4px_rgba(16,30,66,0.65)] transition-all ${
                    isCenter
                      ? active
                        ? 'mb-1 h-[48px] w-[48px] -translate-y-1 scale-105 brightness-110'
                        : 'mb-1.5 h-[44px] w-[44px] -translate-y-0.5'
                      : active
                      ? 'mb-0.5 h-[38px] w-[38px] -translate-y-1 brightness-110 drop-shadow-[0_0_8px_rgba(255,235,100,0.85)]'
                      : 'mb-0.5 h-[32px] w-[32px] opacity-90'
                  }`}
                />
                <span
                  className={`bob-font bob-outline-sm text-[9px] font-black uppercase leading-none ${
                    active ? 'text-[#FFF066]' : 'text-[#E0F2FE]'
                  }`}
                >
                  {t(item.labelKey)}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </footer>
  );
};
