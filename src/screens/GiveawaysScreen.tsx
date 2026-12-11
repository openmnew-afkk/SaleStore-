import React, { useMemo, useState } from 'react';
import { Lock, PlusCircle, Search } from 'lucide-react';
import {
  CrownGlassIcon,
  LuxuryGiftIcon,
  RefreshGlassIcon,
} from '../components/AppIcons';
import { GiveawayCard } from '../components/GiveawayCard';
import { GiveawayListSkeleton } from '../components/Skeletons';
import { useApp } from '../context/AppContext';
import { FREE_VISIBLE_GIVEAWAYS } from '../lib/constants';
import type { GiveawayFilter } from '../types';

const FILTERS: Array<{ id: GiveawayFilter; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'active', label: 'Активные' },
  { id: 'mine', label: 'Мои' },
  { id: 'ended', label: 'Завершённые' },
];

export const GiveawaysScreen: React.FC = () => {
  const {
    giveaways,
    giveawayFilter,
    setGiveawayFilter,
    openGiveaway,
    setActiveTab,
    isLoadingGiveaways,
    refreshGiveaways,
    isProActive,
    openPaymentModal,
    isOwnerOf,
  } = useApp();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return giveaways.filter((g) => {
      if (giveawayFilter === 'active' && g.status !== 'active') return false;
      if (giveawayFilter === 'ended' && g.status !== 'ended') return false;
      if (giveawayFilter === 'mine' && !g.userJoined && !isOwnerOf(g)) {
        return false;
      }

      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.creatorName.toLowerCase().includes(q) ||
        (g.creatorUsername || '').toLowerCase().includes(q)
      );
    });
  }, [giveaways, giveawayFilter, isOwnerOf, query]);

  const showFreeLimitBanner =
    !isProActive &&
    giveawayFilter !== 'mine' &&
    filtered.length > FREE_VISIBLE_GIVEAWAYS;

  return (
    <div className="space-y-4 pb-28">
      <header className="flex items-start justify-between pt-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#7B5CFF]/10">
            <LuxuryGiftIcon className="h-9 w-9" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Розыгрыши</h1>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Выбирайте призы, подписывайтесь и копите билеты
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refreshGiveaways()}
          aria-label="Обновить розыгрыши"
          className="liquid-btn rounded-full p-2.5 text-[var(--text-secondary)]"
        >
          <RefreshGlassIcon
            className={`h-4 w-4 ${isLoadingGiveaways ? 'animate-spin' : ''}`}
          />
        </button>
      </header>

      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по призам или авторам..."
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
                  ? 'liquid-btn-accent'
                  : 'liquid-btn text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Clear Participant Access Banner (3 free vs full PRO list) */}
      {showFreeLimitBanner && (
        <section className="prism-card flex items-center justify-between gap-3 rounded-2xl border border-violet-500/25 bg-violet-500/10 p-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="gold-chip flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-amber-500">
              <Lock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">
                Бесплатно открыты {FREE_VISIBLE_GIVEAWAYS} из {filtered.length}
              </p>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                Откройте весь список и PRO-призы за 200 ₽ / 149 ★
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openPaymentModal('pro_monthly')}
            className="liquid-btn-accent inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-[11px] font-bold"
          >
            <CrownGlassIcon className="h-3.5 w-3.5" />
            Открыть
          </button>
        </section>
      )}

      {/* Giveaways List */}
      {isLoadingGiveaways ? (
        <GiveawayListSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <div className="prism-card flex flex-col items-center justify-center px-6 py-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#7B5CFF]/10">
            <LuxuryGiftIcon className="h-12 w-12" />
          </div>
          <p className="mt-3 text-base font-extrabold tracking-tight">
            Подходящих розыгрышей нет
          </p>
          <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[var(--text-secondary)]">
            {giveaways.length === 0
              ? 'Список в базе пока пуст — создайте первый розыгрыш!'
              : 'Попробуйте изменить фильтр или поисковый запрос'}
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('create')}
            className="liquid-btn mt-4 inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold"
          >
            <PlusCircle className="h-4 w-4 text-[#7B5CFF]" />
            <span>Создать розыгрыш</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((giveaway, idx) => {
            const owner = isOwnerOf(giveaway);
            const locked =
              !isProActive &&
              giveawayFilter !== 'mine' &&
              idx >= FREE_VISIBLE_GIVEAWAYS &&
              !owner &&
              !giveaway.userJoined;

            return (
              <GiveawayCard
                key={giveaway.id}
                giveaway={giveaway}
                variant="list"
                locked={locked}
                isOwner={owner}
                onClick={() =>
                  locked
                    ? openPaymentModal('pro_monthly')
                    : openGiveaway(giveaway.id)
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
