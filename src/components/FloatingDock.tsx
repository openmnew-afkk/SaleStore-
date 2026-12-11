import React from 'react';
import {
  DockGiftIcon,
  DockHomeIcon,
  DockPlusIcon,
  DockProfileIcon,
} from './AppIcons';
import type { TabId } from '../types';

interface FloatingDockProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
}

const DOCK_ITEMS: Array<{
  id: TabId;
  label: string;
  Icon: React.FC<{ active?: boolean; className?: string }>;
}> = [
  { id: 'home', label: 'Главная', Icon: DockHomeIcon },
  { id: 'giveaways', label: 'Розыгрыши', Icon: DockGiftIcon },
  { id: 'create', label: 'Создать', Icon: DockPlusIcon },
  { id: 'profile', label: 'Профиль', Icon: DockProfileIcon },
];

export const FloatingDock: React.FC<FloatingDockProps> = ({
  activeTab,
  onSelect,
}) => {
  const activeIndex = Math.max(
    0,
    DOCK_ITEMS.findIndex((item) => item.id === activeTab)
  );

  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-28px)] max-w-[420px] -translate-x-1/2 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="liquid-dock relative flex items-center justify-between overflow-hidden rounded-[30px] px-1.5 py-2">
        {/* Ultra-Soft Gliding Top Lamp & Gaussian Radial Glow (Zero Pixelation) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1.5 z-0 flex flex-col items-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            width: 'calc((100% - 12px) / 4)',
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
          }}
        >
          {/* Delicate Luminous Lamp Filament */}
          <div className="h-[2.5px] w-7 rounded-full bg-gradient-to-r from-[#5B8DEF] via-[#8B5CF6] to-[#C084FC] shadow-[0_1px_12px_2px_rgba(139,92,246,0.55)]" />
          {/* Soft Gaussian Downward Illumination */}
          <div
            className="h-full w-full -translate-y-1"
            style={{
              background:
                'radial-gradient(ellipse 68% 86% at 50% 0%, rgba(139, 92, 246, 0.28) 0%, rgba(124, 93, 249, 0.08) 54%, transparent 100%)',
            }}
          />
        </div>

        {DOCK_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative z-10 flex flex-1 flex-col items-center justify-center gap-1 rounded-[22px] py-1.5 px-1 text-[11px] font-semibold transition-all duration-200 active:scale-95 ${
                isActive
                  ? 'text-[#6255F6] dark:text-[#C4B5FD]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon
                active={isActive}
                className={`h-[21px] w-[21px] transition-transform duration-200 ${
                  isActive ? '-translate-y-0.5 scale-105' : ''
                }`}
              />
              <span className="leading-none tracking-tight">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
