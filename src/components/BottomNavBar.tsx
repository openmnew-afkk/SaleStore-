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
  { id: 'slot', labelKey: 'nav_slot', icon: '/assets/bob/nav/slot.png' },
  { id: 'gear', labelKey: 'nav_gear', icon: '/assets/bob/nav/gear.png' },
  { id: 'pass', labelKey: 'nav_pass', icon: '/assets/bob/nav/pass.png' },
  { id: 'shop', labelKey: 'nav_shop', icon: '/assets/bob/nav/shop.png' },
];

export const BottomNavBar: React.FC<BottomNavBarProps> = ({ activeTab, onChangeTab }) => {
  const { passLevel, t } = useBobGame();

  return (
    <footer
      style={{ paddingBottom: 'max(6px, var(--app-safe-bottom))' }}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[468px] px-2"
    >
      <nav className="bob-panel grid grid-cols-5 items-end gap-0.5 bg-gradient-to-b from-[#2AD2FA] via-[#13A4E8] to-[#0A6CC2] p-1">
        {NAV_ITEMS.map((item) => {
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundFx.unlock();
                soundFx.play('click');
                onChangeTab(item.id);
              }}
              className={`relative flex flex-col items-center justify-center rounded-2xl transition-all active:scale-95 ${
                active
                  ? '-mt-3 h-[68px] border-[3px] border-[#101E42] bg-gradient-to-b from-[#FFF066] via-[#FFC926] to-[#FF6EB4] shadow-[0_4px_0_#101E42]'
                  : 'h-[56px] hover:bg-white/10'
              }`}
            >
              {item.id === 'pass' && (
                <span className="absolute -top-2 right-0.5 rounded-full border-2 border-[#101E42] bg-[#EF4444] px-1.5 py-[1px] text-[7.5px] font-black leading-none text-white">
                  {passLevel}/25
                </span>
              )}
              <img
                src={item.icon}
                alt={t(item.labelKey)}
                className={`object-contain drop-shadow-[0_3px_4px_rgba(16,30,66,0.5)] ${
                  active ? 'h-10 w-10' : 'h-8 w-8'
                }`}
              />
              <span
                className={`bob-font bob-outline-sm mt-0.5 text-[10px] font-black uppercase leading-none ${
                  active ? 'text-white' : 'text-[#E0F2FE]'
                }`}
              >
                {t(item.labelKey)}
              </span>
            </button>
          );
        })}
      </nav>
    </footer>
  );
};
