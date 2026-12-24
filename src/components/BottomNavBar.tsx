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
      style={{ paddingBottom: 'max(2px, var(--app-safe-bottom))' }}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[468px] px-1"
    >
      {/* Real studio PNG Bottom Navigation Dock (#45) with raised golden center Slot well */}
      <div className="relative h-[80px] w-full">
        <img
          src="/assets/bob/ult/chrome/bottom_nav.png"
          alt=""
          draggable={false}
          className="pointer-events-none h-full w-full object-fill drop-shadow-[0_-4px_12px_rgba(6,21,51,0.55)]"
        />

        <nav className="absolute inset-0 grid grid-cols-5 items-end pb-[10px]">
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
                className={`relative flex flex-col items-center justify-end transition-transform active:scale-90 ${
                  isCenter ? 'pb-1.5' : ''
                }`}
              >
                {item.id === 'pass' && (
                  <span className="absolute -top-3 z-20 rounded-full border-[1.5px] border-[#101E42] bg-gradient-to-b from-[#FDE047] to-[#EA580C] px-1.5 py-[1px] text-[7px] font-black leading-none text-white shadow">
                    {passLevel}/25
                  </span>
                )}
                {alert && (
                  <span className="absolute right-[14%] top-[-2px] z-20 flex h-4 w-4 animate-bounce items-center justify-center rounded-full border-[1.5px] border-white bg-[#EF4444] text-[9px] font-black leading-none text-white shadow">
                    !
                  </span>
                )}
                <img
                  src={item.icon}
                  alt={t(item.labelKey)}
                  className={`object-contain drop-shadow-[0_3px_4px_rgba(16,30,66,0.65)] transition-all ${
                    isCenter
                      ? active
                        ? 'h-[46px] w-[46px] -translate-y-1.5 scale-110 brightness-110'
                        : 'h-[40px] w-[40px] -translate-y-1'
                      : active
                      ? 'h-[42px] w-[42px] -translate-y-1.5 scale-105 brightness-110 drop-shadow-[0_0_10px_rgba(255,235,100,0.9)]'
                      : 'h-[32px] w-[32px] opacity-90'
                  }`}
                />
                <span
                  className={`bob-font bob-outline-sm text-[9.5px] font-black uppercase leading-none ${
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
