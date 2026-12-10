import React from 'react';
import {
  ChevronRight,
  Crown,
  Database,
  Disc3,
  Gift,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserPlus,
} from 'lucide-react';
import { GiveawayCard } from '../components/GiveawayCard';
import { PrizmaLogo } from '../components/PrizmaLogo';
import { BalanceCardSkeleton, CarouselSkeleton } from '../components/Skeletons';
import { useApp } from '../context/AppContext';
import {
  APP_NAME,
  APP_TAGLINE,
  FREE_VISIBLE_GIVEAWAYS,
} from '../lib/constants';

export const HomeScreen: React.FC = () => {
  const {
    giveaways,
    totalTickets,
    bonusTickets,
    isProActive,
    totalWins,
    joinedCount,
    openGiveaway,
    setActiveTab,
    setGiveawayFilter,
    copyReferralLink,
    openWheelModal,
    openPaymentModal,
    isBackendSynced,
    isLoadingGiveaways,
    isAuthLoading,
    supabaseConfigured,
    loadError,
    refreshGiveaways,
    isOwnerOf,
  } = useApp();

  const activeGiveaways = giveaways.filter((g) => g.status === 'active');

  const handleOpenMyGiveaways = () => {
    setGiveawayFilter('mine');
    setActiveTab('giveaways');
  };

  return (
    <div className="space-y-5 pb-28">
      {/* Clean Minimalist Header (No repeated image) */}
      <header className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-2.5">
          <PrizmaLogo size={42} />
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-[19px] font-extrabold tracking-tight">
                {APP_NAME}
              </h1>
              <span className="gold-chip rounded-full px-2 py-0.5 text-[10px] font-bold text-[#B45309] dark:text-[#E8C4A2]">
                2027
              </span>
            </div>
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">
              {APP_TAGLINE}
            </p>
          </div>
        </div>

        <span className="prism-card festive-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold">
          <span
            className={`h-2 w-2 rounded-full ${
              isBackendSynced
                ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.85)]'
                : 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.85)]'
            }`}
          />
          {isProActive ? 'PRO' : isBackendSynced ? 'Подтверждён' : 'Новый год'}
        </span>
      </header>

      {/* Theme-Adaptive Hero Balance Card */}
      {isAuthLoading && isLoadingGiveaways ? (
        <BalanceCardSkeleton />
      ) : (
        <section className="hero-prism-card overflow-hidden p-5">
          <div className="relative flex items-start justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85">
                <Ticket className="h-3.5 w-3.5 text-sky-200" />
                Ваш баланс билетов
              </span>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className="text-5xl font-extrabold tabular-nums tracking-tight text-white drop-shadow-sm">
                  {totalTickets}
                </span>
                <span className="text-xs font-medium text-white/85">
                  в {joinedCount} розыгрышах
                  {bonusTickets > 0 ? ` (+${bonusTickets} рулетка)` : ''}
                </span>
              </div>
            </div>

            <div className="gold-chip shrink-0 rounded-2xl px-3 py-1.5 text-right backdrop-blur-md">
              <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#FDE68A]">
                <Sparkles className="h-2.5 w-2.5" />
                Зимний сезон PRIZMA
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
              className="glass-btn-on-accent flex items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2.5 text-center text-[11px] font-semibold leading-tight"
            >
              <UserPlus className="h-4 w-4 shrink-0 text-sky-200" />
              <span>Пригласить друзей (+1 билет)</span>
            </button>

            <button
              type="button"
              onClick={handleOpenMyGiveaways}
              className="glass-btn-on-accent flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-semibold"
            >
              <Gift className="h-4 w-4 shrink-0 text-[#FDE68A]" />
              <span>Мои розыгрыши</span>
            </button>
          </div>
        </section>
      )}

      {/* Action Strip: Lucky Wheel & PRIZMA PRO */}
      <section className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={openWheelModal}
          className="prism-card flex min-w-0 items-center gap-2.5 rounded-2xl p-3 text-left active:scale-95 transition-transform"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#7C4DFF]/15 text-[#7C4DFF]">
            <Disc3 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold tracking-tight">
              Рулетка удачи
            </p>
            <p className="truncate text-[11px] font-medium text-[var(--text-secondary)]">
              1 друг = 1 спин (+1..+5)
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openPaymentModal('pro_monthly')}
          className="prism-card flex min-w-0 items-center gap-2.5 rounded-2xl p-3 text-left active:scale-95 transition-transform"
        >
          <div className="gold-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#B45309] dark:text-[#E8C4A2]">
            <Crown className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold tracking-tight">
              {isProActive ? 'PRO активен' : 'PRIZMA PRO'}
            </p>
            <p className="truncate text-[11px] font-medium text-[var(--text-secondary)]">
              {isProActive ? 'Вся сетка открыта' : '149 ★ / 200 ₽ · вся сетка'}
            </p>
          </div>
        </button>
      </section>

      {/* Frosted Mini Stats Ribbon */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="prism-card flex items-center justify-between rounded-2xl px-3 py-2.5">
          <div>
            <p className="text-[10px] font-medium text-[var(--text-secondary)]">
              Активных
            </p>
            <p className="text-sm font-extrabold tabular-nums">
              {activeGiveaways.length}
            </p>
          </div>
          <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.85)]" />
        </div>

        <div className="prism-card flex items-center justify-between rounded-2xl px-3 py-2.5">
          <div>
            <p className="text-[10px] font-medium text-[var(--text-secondary)]">
              Участий
            </p>
            <p className="text-sm font-extrabold tabular-nums">{joinedCount}</p>
          </div>
          <span className="h-2 w-2 rounded-full bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.85)]" />
        </div>

        <div className="prism-card flex items-center justify-between rounded-2xl px-3 py-2.5">
          <div>
            <p className="text-[10px] font-medium text-[var(--text-secondary)]">
              Побед
            </p>
            <p className="text-sm font-extrabold tabular-nums">{totalWins}</p>
          </div>
          <span className="h-2 w-2 rounded-full bg-[#E8C4A2] shadow-[0_0_8px_rgba(232,196,162,0.85)]" />
        </div>
      </section>

      {/* Setup / Error Notice */}
      {!supabaseConfigured && (
        <section className="prism-card flex items-start gap-3 rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4">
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
        <section className="prism-card flex items-center justify-between gap-3 rounded-3xl border border-rose-500/30 bg-rose-500/10 p-4">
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
          <div className="prism-card flex flex-col items-center rounded-3xl p-7 text-center">
            <div className="glow-cta flex h-12 w-12 items-center justify-center rounded-2xl">
              <Gift className="h-6 w-6 text-white" />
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
              className="glow-cta mt-4 inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold active:scale-95 transition-transform"
            >
              <PlusCircle className="h-4 w-4" />
              Создать розыгрыш
            </button>
          </div>
        ) : (
          <div className="-mx-4 flex touch-pan-x snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 no-scrollbar">
            {activeGiveaways.map((giveaway, idx) => {
              const owner = isOwnerOf(giveaway);
              const locked =
                !isProActive &&
                idx >= FREE_VISIBLE_GIVEAWAYS &&
                !owner &&
                !giveaway.userJoined;
              return (
                <GiveawayCard
                  key={giveaway.id}
                  giveaway={giveaway}
                  variant="carousel"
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
      </section>

      {/* Trust & Blogger CTA */}
      <section className="prism-card flex items-center justify-between gap-3 rounded-3xl p-4">
        <div className="flex items-center gap-3">
          <div className="gold-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#B45309] dark:text-[#E8C4A2]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight">
              Для авторов и каналов
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Рост подписчиков через 2.5D-витрину, рулетку и автопроверку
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
