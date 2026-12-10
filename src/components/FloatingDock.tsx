import React from 'react';
import { Gift, Home, PlusCircle, User } from 'lucide-react';
import type { TabId } from '../types';

interface FloatingDockProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
}

const DOCK_ITEMS: Array<{
  id: TabId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Главная', Icon: Home },
  { id: 'giveaways', label: 'Розыгрыши', Icon: Gift },
  { id: 'create', label: 'Создать', Icon: PlusCircle },
  { id: 'profile', label: 'Профиль', Icon: User },
];

export const FloatingDock: React.FC<FloatingDockProps> = ({
  activeTab,
  onSelect,
}) => {
  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-28px)] max-w-[420px] -translate-x-1/2 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="glass-dock flex items-center justify-between gap-1 rounded-[28px] border border-white/20 p-1.5 dark:border-white/10">
        {DOCK_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-1 flex-col items-center justify-center gap-1 rounded-[22px] py-2 px-1 text-[11px] font-semibold transition-all duration-200 active:scale-95 ${
                isActive
                  ? 'accent-pill shadow-md'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-[19px] w-[19px] stroke-[2.1]" />
              <span className="leading-none tracking-tight">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
