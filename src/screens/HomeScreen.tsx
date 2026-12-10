import React from 'react';
import { ChevronRight, Database, Gift, PlusCircle, RefreshCw } from 'lucide-react';
import {
  GiftGlassIcon,
  SparkleStarIcon,
  TicketGlossIcon,
} from '../components/AppIcons';
import { GiveawayCard } from '../components/GiveawayCard';
import { PrizmaLogo } from '../components/PrizmaLogo';
import { BalanceCardSkeleton, CarouselSkeleton } from '../components/Skeletons';
import { useApp } from '../context/AppContext';
import { FREE_VISIBLE_GIVEAWAYS } from '../lib/constants';

export const HomeScreen: React.FC = () => {
  const {
    giveaways,
    totalTickets,
    bonusTickets,
    isProActive,
    openGiveaway,
    setActiveTab,
    setGiveawayFilter,
    openWheelModal,
    openPaymentModal,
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
    <div className="space-y-5 pb-32">
      {/* Block 1: Editorial Calm Header */}
      <header className="flex items-start justify-between gap-3 pt-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <h1 className="bg-gradient-to-r from-[#2D4BF0] to-[#7C5DF9] bg-clip-text text-[26px] font-black leading-none tracking-tight text-transparent dark:from-white dark:to-[#C4B5FD]">
              PRIZMA
            </h1>
            <span className="text-xs font-extrabold text-[#5B52F3] dark:text-[#A5B4FC]">
              &rsquo;27
            </span>
          </div>
          <p className="mt-0.5 text-[26px] font-black leading-none tracking-tight text-[#2D4BF0] dark:text-white">
            Розыгрыши
          </p>
        </div>

        <button
          type="button"
          onClick={() => openPaymentModal('pro_monthly')}
          className="liquid-btn mt-1 inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold"
        >
          <PrizmaLogo size={20} />
          <span>{isProActive ? 'PRO × 2027' : 'PRIZMA × 2027'}</span>
        </button>
      </header>

      {/* Block 2: Dreamy Stipple-Textured Hero Balance Card */}
      {isAuthLoading && isLoadingGiveaways ? (
        <BalanceCardSkeleton />
      ) : (
        <section className="hero-prism-card overflow-hidden p-5">
          {/* Calm Micro-Dot Stipple Film Texture */}
          <div className="hero-stipple-overlay absolute inset-0" />

          {/* Subtle Faint '27 Watermark & Vertical Strip */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-7 top-1 select-none text-[88px] font-black leading-none tracking-tighter text-white/10"
          >
            &rsquo;27
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rotate-90 select-none whitespace-nowrap text-[8px] font-semibold tracking-[0.26em] text-white/30"
          >
            PRIZMA · SEASON 2027 · FAIR
          </span>

          {/* Gentle 4-Point Glints */}
          <SparkleStarIcon className="pointer-events-none absolute right-14 top-12 h-5 w-5 text-white/40" />
          <SparkleStarIcon className="pointer-events-none absolute right-8 bottom-20 h-3.5 w-3.5 text-sky-200/55" />

          <div className="relative z-10 pr-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-white/85">Баланс</span>
              {!isProActive && (
                <button
                  type="button"
                  onClick={() => openPaymentModal('pro_monthly')}
                  className="rounded-full border border-white/35 bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white/95 backdrop-blur-md active:scale-95 transition-transform"
                >
                  👑 PRO · 200 ₽
                </button>
              )}
            </div>

            <div className="mt-1.5 flex items-center gap-3">
              <span className="text-[48px] font-black leading-none tabular-nums tracking-tight text-white drop-shadow-sm">
                {totalTickets}
              </span>
              <TicketGlossIcon className="h-8 w-8 text-white/95" />
              {bonusTickets > 0 && (
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white/95 backdrop-blur-sm">
                  +{bonusTickets} рулетка
                </span>
              )}
            </div>
          </div>

          {/* Stacked Full-Width Liquid Glass Pill Buttons */}
          <div className="relative z-10 mt-5 space-y-2.5">
            <button
              type="button"
              onClick={openWheelModal}
              className="liquid-btn-on-hero flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[13px] font-bold tracking-tight"
            >
              <GiftGlassIcon className="h-4 w-4 text-white" />
              <span>Получить билеты · Рулетка</span>
            </button>

            <button
              type="button"
              onClick={handleOpenMyGiveaways}
              className="liquid-btn-on-hero flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[13px] font-bold tracking-tight"
            >
              <TicketGlossIcon className="h-4 w-4 text-white" />
              <span>Мои розыгрыши</span>
            </button>
          </div>
        </section>
      )}

      {/* Setup / Error Notices */}
      {!supabaseConfigured && (
        <section className="prism-card flex items-start gap-3 p-4">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold">Подключите переменные Supabase в Vercel</p>
            <p className="mt-0.5 text-[var(--text-secondary)]">
              Добавьте <code>VITE_SUPABASE_URL</code> и{' '}
              <code>VITE_SUPABASE_ANON_KEY</code>.
            </p>
          </div>
        </section>
      )}

      {loadError && (
        <section className="prism-card flex items-center justify-between gap-3 p-4">
          <p className="text-xs font-medium text-rose-500">{loadError}</p>
          <button
            type="button"
            onClick={() => void refreshGiveaways()}
            className="liquid-btn shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold text-rose-500"
          >
            Повторить
          </button>
        </section>
      )}

      {/* Block 3: События сезона — Edge-Peeking Full-Bleed Carousel */}
      <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[19px] font-extrabold tracking-tight">
            События сезона
          </h2>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshGiveaways()}
              aria-label="Обновить список"
              className="liquid-btn rounded-full p-2 text-[var(--text-secondary)]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoadingGiveaways ? 'animate-spin' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setGiveawayFilter('active');
                setActiveTab('giveaways');
              }}
              className="liquid-btn inline-flex items-center gap-0.5 rounded-full px-3 py-1.5 text-xs font-bold text-[#5B52F3] dark:text-[#C4B5FD]"
            >
              Все ({activeGiveaways.length})
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {isLoadingGiveaways ? (
          <CarouselSkeleton />
        ) : activeGiveaways.length === 0 ? (
          <div className="prism-card flex flex-col items-center p-7 text-center">
            <div className="liquid-btn-accent flex h-12 w-12 items-center justify-center rounded-2xl">
              <Gift className="h-6 w-6 text-white" />
            </div>
            <p className="mt-3 text-sm font-bold tracking-tight">
              Розыгрышей пока нет
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Запустите первый розыгрыш во вкладке «Создать» и отправьте в канал
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className="liquid-btn-accent mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold"
            >
              <PlusCircle className="h-4 w-4" />
              Создать розыгрыш
            </button>
          </div>
        ) : (
          <div className="-mx-4 flex touch-pan-x snap-x snap-mandatory gap-3.5 overflow-x-auto px-6 pb-2 no-scrollbar">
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
                  variant="hero-carousel"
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
    </div>
  );
};
