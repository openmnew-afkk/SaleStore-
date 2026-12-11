import React from 'react';
import { ChevronRight, Database, PlusCircle } from 'lucide-react';
import {
  GiftGlassIcon,
  LuxuryGiftIcon,
  RefreshGlassIcon,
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
      {/* Block 1: Editorial Calm Header matching Concept */}
      <header className="flex items-start justify-between gap-3 pt-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5">
            <h1 className="text-[25px] font-black leading-none tracking-tight text-[#1E244D] dark:text-white">
              PRIZMA
            </h1>
            <span className="text-xs font-extrabold text-[#6255F6] dark:text-[#A5B4FC]">
              &rsquo;27
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-[var(--text-secondary)]">
            Розыгрыши
          </p>
        </div>

        <button
          type="button"
          onClick={() => openPaymentModal('pro_monthly')}
          className="liquid-btn mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold"
        >
          <PrizmaLogo size={18} />
          <span>{isProActive ? 'PRO × 2027' : 'PRIZMA × 2027'}</span>
        </button>
      </header>

      {/* Block 2: Luminous Concept Hero Balance Card */}
      {isAuthLoading && isLoadingGiveaways ? (
        <BalanceCardSkeleton />
      ) : (
        <section className="hero-prism-card overflow-hidden p-5">
          <div className="hero-stipple-overlay absolute inset-0" />

          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-6 top-1 select-none text-[84px] font-black leading-none tracking-tighter text-white/10"
          >
            &rsquo;27
          </span>

          <SparkleStarIcon className="pointer-events-none absolute right-14 top-12 h-5 w-5 text-white/35" />
          <SparkleStarIcon className="pointer-events-none absolute right-8 bottom-16 h-3.5 w-3.5 text-sky-200/45" />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-[26px] font-extrabold leading-none tracking-tight text-white">
                  Баланс: {totalTickets}
                </span>
                <TicketGlossIcon className="h-6 w-6 text-white/95" />
                {bonusTickets > 0 && (
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white">
                    +{bonusTickets} рул.
                  </span>
                )}
              </div>

              {!isProActive && (
                <button
                  type="button"
                  onClick={() => openPaymentModal('pro_monthly')}
                  className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold text-white transition-transform active:scale-95"
                >
                  PRO · 200 ₽
                </button>
              )}
            </div>
          </div>

          {/* Concept Actions: 1 Soft Frosted Pill + Clean Borderless Secondary Action */}
          <div className="relative z-10 mt-5 space-y-2.5">
            <button
              type="button"
              onClick={openWheelModal}
              className="liquid-btn-on-hero flex w-full items-center justify-center gap-2 rounded-full py-3 text-[13px] font-bold tracking-tight"
            >
              <GiftGlassIcon className="h-4 w-4 text-white" />
              <span>Получить билеты · Рулетка</span>
            </button>

            <button
              type="button"
              onClick={handleOpenMyGiveaways}
              className="flex w-full items-center justify-center gap-2 rounded-full py-1.5 text-xs font-bold text-white/90 transition-opacity hover:text-white active:opacity-75"
            >
              <TicketGlossIcon className="h-4 w-4 text-white/90" />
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

      {/* Block 3: События сезона */}
      <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[18px] font-extrabold tracking-tight">
              События сезона
            </h2>
            <button
              type="button"
              onClick={() => void refreshGiveaways()}
              aria-label="Обновить список"
              className="rounded-full p-1.5 text-[var(--text-secondary)] transition-transform active:scale-90"
            >
              <RefreshGlassIcon
                className={`h-3.5 w-3.5 ${isLoadingGiveaways ? 'animate-spin' : ''}`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setGiveawayFilter('active');
              setActiveTab('giveaways');
            }}
            className="inline-flex items-center gap-0.5 text-xs font-bold text-[#6255F6] transition-opacity active:opacity-70 dark:text-[#C4B5FD]"
          >
            Все ({activeGiveaways.length})
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {isLoadingGiveaways ? (
          <CarouselSkeleton />
        ) : activeGiveaways.length === 0 ? (
          <div className="prism-card flex flex-col items-center px-6 py-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#7B5CFF]/10">
              <LuxuryGiftIcon className="h-12 w-12" />
            </div>
            <p className="mt-3 text-base font-extrabold tracking-tight">
              Розыгрышей пока нет
            </p>
            <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-[var(--text-secondary)]">
              Запустите первый розыгрыш во вкладке «Создать» и отправьте в канал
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
