import React from 'react';
import {
  ChevronRight,
  Gift,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserPlus,
} from 'lucide-react';
import { GiveawayCard } from '../components/GiveawayCard';
import { useApp } from '../context/AppContext';

export const HomeScreen: React.FC = () => {
  const {
    giveaways,
    totalTickets,
    joinedCount,
    openGiveaway,
    setActiveTab,
    setGiveawayFilter,
    copyReferralLink,
    isBackendSynced,
  } = useApp();

  const activeGiveaways = giveaways.filter((g) => g.status === 'active');

  const handleOpenMyGiveaways = () => {
    setGiveawayFilter('mine');
    setActiveTab('giveaways');
  };

  return (
    <div className="space-y-6 pb-28">
      {/* Header */}
      <header className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-2.5">
          <div className="accent-pill flex h-10 w-10 items-center justify-center rounded-2xl shadow-md">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight">SaleStore</h1>
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">
              Платформа честных розыгрышей
            </p>
          </div>
        </div>

        <span className="glass-card inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold">
          <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          {isBackendSynced ? 'TG Verified' : 'Честный рандом'}
        </span>
      </header>

      {/* Main Gradient Balance Card */}
      <section className="accent-card relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 left-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex items-start justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80">
              <Ticket className="h-3.5 w-3.5" />
              Ваш баланс билетов
            </span>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="text-5xl font-extrabold tabular-nums tracking-tight text-white">
                {totalTickets}
              </span>
              <span className="text-sm font-medium text-white/80">
                в {joinedCount} розыгрышах
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/15 px-3 py-1.5 text-right backdrop-blur-md">
            <p className="text-[10px] font-medium uppercase tracking-wider text-white/75">
              Шанс x{Math.max(1, totalTickets)}
            </p>
            <p className="text-xs font-bold text-white">Активен</p>
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void copyReferralLink()}
            className="glass-btn-on-accent flex items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2.5 text-center text-[11px] font-semibold leading-tight"
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span>Пригласить друзей (+1 билет)</span>
          </button>

          <button
            type="button"
            onClick={handleOpenMyGiveaways}
            className="glass-btn-on-accent flex items-center justify-center gap-1.5 rounded-2xl px-3 py-3 text-xs font-semibold"
          >
            <Gift className="h-4 w-4 shrink-0" />
            <span>Мои розыгрыши</span>
          </button>
        </div>
      </section>

      {/* Active Giveaways Carousel */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-bold tracking-tight">
              Активные розыгрыши
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Свайпайте, чтобы выбрать приз
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setGiveawayFilter('active');
              setActiveTab('giveaways');
            }}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#7C4DFF]"
          >
            Все ({activeGiveaways.length})
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 no-scrollbar">
          {activeGiveaways.map((giveaway) => (
            <GiveawayCard
              key={giveaway.id}
              giveaway={giveaway}
              variant="carousel"
              onClick={() => openGiveaway(giveaway.id)}
            />
          ))}
        </div>
      </section>

      {/* Trust & Blogger CTA */}
      <section className="glass-card flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#7C4DFF]/15 text-[#7C4DFF]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold">Прозрачный выбор победителя</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Криптографический рандом и проверка подписок в реальном времени
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('create')}
          className="shrink-0 rounded-xl bg-[#7C4DFF]/12 px-3 py-2 text-xs font-semibold text-[#7C4DFF] transition-colors hover:bg-[#7C4DFF]/20"
        >
          Создать
        </button>
      </section>
    </div>
  );
};
