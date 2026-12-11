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
      <div className="liquid-dock relative flex items-center justify-between overflow-hidden rounded-[32px] px-2 py-2">
        {/* Ultra-Smooth Gliding Top Lamp & Feathered Elliptical Glow (Zero Corner Clipping) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-[3px] left-2 z-0 flex flex-col items-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            width: 'calc((100% - 16px) / 4)',
            transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
          }}
        >
          {/* Delicate Luminous Lamp Filament (inset away from dock corners) */}
          <div className="h-[3px] w-7 rounded-full bg-gradient-to-r from-[#60A5FA]/90 via-[#8B5CF6] to-[#C084FC]/90 shadow-[0_2px_14px_2px_rgba(139,92,246,0.45)]" />
          {/* Smooth Elliptical Downward Illumination */}
          <div
            className="-mt-1.5 h-11 w-[78%] rounded-full blur-[9px]"
            style={{
              background:
                'radial-gradient(ellipse 75% 75% at 50% 25%, rgba(139, 92, 246, 0.34) 0%, rgba(96, 165, 250, 0.14) 52%, transparent 100%)',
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
