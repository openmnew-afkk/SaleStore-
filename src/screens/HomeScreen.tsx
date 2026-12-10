import React from 'react';
import {
  ChevronRight,
  Database,
  Gift,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Ticket,
  UserPlus,
} from 'lucide-react';
import { GiveawayCard } from '../components/GiveawayCard';
import { BalanceCardSkeleton, CarouselSkeleton } from '../components/Skeletons';
import { useApp } from '../context/AppContext';
import { APP_NAME, APP_TAGLINE } from '../lib/constants';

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
    isLoadingGiveaways,
    isAuthLoading,
    supabaseConfigured,
    loadError,
    refreshGiveaways,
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
          <div className="accent-pill relative flex h-10 w-10 items-center justify-center rounded-2xl shadow-md">
            <Gift className="h-5 w-5 text-white" />
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-extrabold text-slate-900 shadow">
              ❄
            </span>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">{APP_NAME}</h1>
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">
              {APP_TAGLINE}
            </p>
          </div>
        </div>

        <span className="glass-card festive-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold shadow-sm">
          <span
            className={`h-2 w-2 rounded-full ${
              isBackendSynced
                ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                : 'bg-sky-400'
            }`}
          />
          {isBackendSynced ? 'TG Verified' : 'Новый год 2027'}
        </span>
      </header>

      {/* Main Gradient Balance Card */}
      {isAuthLoading && isLoadingGiveaways ? (
        <BalanceCardSkeleton />
      ) : (
        <section className="accent-card relative overflow-hidden rounded-3xl p-5">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 left-8 h-32 w-32 rounded-full bg-sky-300/20 blur-2xl" />
          <Snowflake className="pointer-events-none absolute right-4 bottom-16 h-24 w-24 rotate-12 text-white/[0.08]" />

          <div className="relative flex items-start justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85">
                <Ticket className="h-3.5 w-3.5" />
                Ваш баланс билетов
              </span>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className="text-5xl font-extrabold tabular-nums tracking-tight text-white">
                  {totalTickets}
                </span>
                <span className="text-sm font-medium text-white/85">
                  в {joinedCount} розыгрышах
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/25 bg-white/15 px-3 py-1.5 text-right backdrop-blur-md">
              <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                <Sparkles className="h-2.5 w-2.5" />
                Зимний сезон
              </p>
              <p className="text-xs font-bold text-white">
                Шанс x{Math.max(1, totalTickets)}
              </p>
            </div>
          </div>

          <div className="relative mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void copyReferralLink()}
              className="glass-btn-on-accent flex items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2.5 text-center text-[11px] font-semibold leading-tight active:scale-95 transition-transform"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span>Пригласить друзей (+1 билет)</span>
            </button>

            <button
              type="button"
              onClick={handleOpenMyGiveaways}
              className="glass-btn-on-accent flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-semibold active:scale-95 transition-transform"
            >
              <Gift className="h-4 w-4 shrink-0" />
              <span>Мои розыгрыши</span>
            </button>
          </div>
        </section>
      )}

      {/* Setup / Error Notice */}
      {!supabaseConfigured && (
        <section className="glass-card flex items-start gap-3 rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold">Подключите переменные Supabase в Vercel</p>
            <p className="mt-0.5 text-[var(--text-secondary)]">
              Добавьте{' '}
              <code className="rounded bg-[var(--bg-input)] px-1 py-0.5">
                VITE_SUPABASE_URL
              </code>{' '}
              и{' '}
              <code className="rounded bg-[var(--bg-input)] px-1 py-0.5">
                VITE_SUPABASE_ANON_KEY
              </code>{' '}
              для отображения реальных розыгрышей.
            </p>
          </div>
        </section>
      )}

      {loadError && (
        <section className="glass-card flex items-center justify-between gap-3 rounded-3xl border border-rose-500/30 bg-rose-500/10 p-4">
          <p className="text-xs font-medium text-rose-500">{loadError}</p>
          <button
            type="button"
            onClick={() => void refreshGiveaways()}
            className="shrink-0 rounded-xl bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-500 active:scale-95 transition-transform"
          >
            Повторить
          </button>
        </section>
      )}

      {/* Active Giveaways Carousel */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-bold tracking-tight">
              Праздничные розыгрыши
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Свайпайте, чтобы выбрать новогодний приз
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshGiveaways()}
              aria-label="Обновить список"
              className="rounded-full p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-95 transition-transform"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoadingGiveaways ? 'animate-spin' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={() => {
                setGiveawayFilter('active');
                setActiveTab('giveaways');
              }}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#7C4DFF] active:scale-95 transition-transform"
            >
              Все ({activeGiveaways.length})
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {isLoadingGiveaways ? (
          <CarouselSkeleton />
        ) : activeGiveaways.length === 0 ? (
          <div className="glass-card frost-sheen flex flex-col items-center rounded-3xl p-7 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7C4DFF]/15 text-[#7C4DFF]">
              <Gift className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-bold tracking-tight">
              Новогодних розыгрышей пока нет
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Запустите первый праздничный розыгрыш во вкладке «Создать» и
              опубликуйте его в свой канал
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className="accent-pill mt-4 inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-md active:scale-95 transition-transform"
            >
              <PlusCircle className="h-4 w-4" />
              Создать розыгрыш
            </button>
          </div>
        ) : (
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
        )}
      </section>

      {/* Trust & Blogger CTA */}
      <section className="glass-card frost-sheen flex items-center justify-between gap-3 rounded-3xl border border-white/25 p-4 shadow-lg shadow-indigo-500/10 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#7C4DFF]/15 text-[#7C4DFF]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight">
              Честный выбор без накруток
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Telegram Bot API проверяет подписки в реальном времени
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('create')}
          className="shrink-0 rounded-xl bg-[#7C4DFF]/15 px-3 py-2 text-xs font-bold text-[#7C4DFF] active:scale-95 transition-transform"
        >
          Создать
        </button>
      </section>
    </div>
  );
};
