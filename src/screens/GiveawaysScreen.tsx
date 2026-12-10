import React, { useMemo, useState } from 'react';
import { Gift, Search } from 'lucide-react';
import { GiveawayCard } from '../components/GiveawayCard';
import { useApp } from '../context/AppContext';
import type { GiveawayFilter } from '../types';

const FILTERS: Array<{ id: GiveawayFilter; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'active', label: 'Активные' },
  { id: 'mine', label: 'Мои' },
  { id: 'ended', label: 'Завершённые' },
];

export const GiveawaysScreen: React.FC = () => {
  const { giveaways, giveawayFilter, setGiveawayFilter, openGiveaway } = useApp();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return giveaways.filter((g) => {
      if (giveawayFilter === 'active' && g.status !== 'active') return false;
      if (giveawayFilter === 'ended' && g.status !== 'ended') return false;
      if (giveawayFilter === 'mine' && !g.userJoined) return false;

      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.creatorName.toLowerCase().includes(q) ||
        g.creatorUsername.toLowerCase().includes(q)
      );
    });
  }, [giveaways, giveawayFilter, query]);

  return (
    <div className="space-y-4 pb-28">
      <header className="pt-2">
        <h1 className="text-xl font-extrabold tracking-tight">Розыгрыши</h1>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Выбирайте призы, выполняйте подписки и копите билеты
        </p>
      </header>

      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по призам или блогерам..."
          className="glass-input w-full rounded-2xl py-3 pl-10 pr-4 text-sm font-medium placeholder:text-[var(--text-secondary)]"
        />
      </div>

      {/* Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {FILTERS.map((f) => {
          const active = giveawayFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setGiveawayFilter(f.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                active
                  ? 'accent-pill shadow-sm'
                  : 'glass-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Giveaways List */}
      {filtered.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7C4DFF]/15 text-[#7C4DFF]">
            <Gift className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-bold">Подходящих розыгрышей нет</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Попробуйте изменить фильтр или поисковый запрос
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((giveaway) => (
            <GiveawayCard
              key={giveaway.id}
              giveaway={giveaway}
              variant="list"
              onClick={() => openGiveaway(giveaway.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
