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
      style={{ paddingBottom: 'var(--app-safe-bottom)' }}
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[468px] border-t-[3px] border-[#101E42] bg-gradient-to-b from-[#35DEFF] via-[#13A6EA] to-[#0871C7] shadow-[0_-4px_14px_rgba(6,21,51,0.45)]"
    >
      <nav className="grid grid-cols-5 items-end">
        {NAV_ITEMS.map((item, idx) => {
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
              className={`relative flex flex-col items-center justify-end pb-1.5 transition-all active:scale-95 ${
                idx > 0 && !active ? 'border-l border-[#0A4F96]/60' : ''
              } ${
                active
                  ? 'z-10 -mt-3 h-[74px] rounded-t-2xl border-x-[3px] border-t-[3px] border-[#101E42] bg-gradient-to-b from-[#FFF685] via-[#FFCA22] to-[#F59E0B] shadow-[0_0_18px_rgba(253,224,71,0.65),inset_0_2px_0_rgba(255,255,255,0.8)]'
                  : 'h-[60px] hover:bg-white/10'
              }`}
            >
              {item.id === 'pass' && (
                <span className="absolute -top-2.5 z-20 rounded-full border-[2px] border-[#101E42] bg-gradient-to-b from-[#FDE047] to-[#EA580C] px-1.5 py-[1px] text-[7.5px] font-black leading-none text-white shadow-[0_2px_0_#101E42]">
                  LVL {passLevel}/25
                </span>
              )}
              <img
                src={item.icon}
                alt={t(item.labelKey)}
                className={`object-contain drop-shadow-[0_3px_4px_rgba(16,30,66,0.5)] transition-transform ${
                  active ? '-mt-1 h-[42px] w-[42px] scale-105' : 'h-[32px] w-[32px]'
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
