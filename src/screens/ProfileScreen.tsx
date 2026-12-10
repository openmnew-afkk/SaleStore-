import React from 'react';
import {
  CheckCircle2,
  ChevronRight,
  MonitorSmartphone,
  Moon,
  Snowflake,
  Sun,
} from 'lucide-react';
import {
  CrownGlassIcon,
  GiftGlassIcon,
  RocketGlassIcon,
  ShieldGlassIcon,
  WheelGlassIcon,
} from '../components/AppIcons';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import {
  FREE_CREATOR_LAUNCHES,
  FREE_VISIBLE_GIVEAWAYS,
} from '../lib/constants';
import type { ThemeMode } from '../types';

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'light', label: 'Светлая', Icon: Sun },
  { id: 'dark', label: 'Тёмная', Icon: Moon },
  { id: 'auto', label: 'Авто', Icon: MonitorSmartphone },
];

export const ProfileScreen: React.FC = () => {
  const {
    user,
    giveaways,
    createdGiveaways,
    totalTickets,
    totalWins,
    joinedCount,
    isProActive,
    creatorCredits,
    isTelegram,
    isBackendSynced,
    supabaseConfigured,
    openWheelModal,
    openPaymentModal,
    setActiveTab,
    setGiveawayFilter,
  } = useApp();
  const { mode, setMode, autoDetectedTheme, snowEnabled, toggleSnow } =
    useTheme();

  const displayName = user?.first_name || 'Гость';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="space-y-5 pb-32">
      <header className="pt-2">
        <h1 className="text-2xl font-black tracking-tight">Профиль</h1>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Аккаунт, ваш доступ и настройки оформления PRIZMA
        </p>
      </header>

      {/* Card 1: Serene Hero Identity Card w/ Hairline 3-Col Stats */}
      <section className="prism-card overflow-hidden">
        <div className="hero-prism-card relative rounded-none border-0 px-5 pb-5 pt-6 text-center shadow-none">
          <div className="hero-stipple-overlay absolute inset-0" />

          <div className="relative z-10 flex flex-col items-center">
            {user?.photo_url ? (
              <div className="h-[72px] w-[72px] overflow-hidden rounded-[24px] border-2 border-white/60 shadow-lg">
                <img
                  src={user.photo_url}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="liquid-btn-on-hero flex h-[72px] w-[72px] items-center justify-center rounded-[24px] text-xl font-black text-white">
                {initials || 'PR'}
              </div>
            )}

            <div className="mt-3 flex items-center gap-1.5">
              <h2 className="text-lg font-extrabold tracking-tight text-white">
                {displayName}
              </h2>
              {isProActive && (
                <span className="rounded-full border border-white/45 bg-white/25 px-2 py-0.5 text-[10px] font-black text-white backdrop-blur-md">
                  PRO
                </span>
              )}
            </div>

            <p className="mt-0.5 text-xs font-medium text-white/80">
              {user?.username
                ? `@${user.username}`
                : user?.telegram_id
                ? `ID ${user.telegram_id}`
                : 'Откройте в Telegram-боте'}
            </p>

            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/35 bg-white/18 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
              {isProActive ? 'PRIZMA PRO активен' : 'Базовый план'}
              {' · '}
              {isTelegram ? 'Telegram' : 'Браузер'}
            </div>
          </div>
        </div>

        {/* Hairline 3-Col Inline Stats */}
        <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] py-4 text-center">
          <div>
            <p className="text-xl font-black tabular-nums">{totalTickets}</p>
            <p className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
              Билетов
            </p>
          </div>
          <div>
            <p className="text-xl font-black tabular-nums">{joinedCount}</p>
            <p className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
              Участий
            </p>
          </div>
          <div>
            <p className="text-xl font-black tabular-nums">{totalWins}</p>
            <p className="mt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
              Побед
            </p>
          </div>
        </div>
      </section>

      {/* Card 2: Grouped Liquid Glass Settings List ("Ваш доступ") */}
      <section className="prism-card overflow-hidden">
        <div className="px-4 pb-1.5 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Ваш доступ
          </h3>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {/* Row 1: PRIZMA PRO */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-500/12 text-[#6D4CF6]">
                <CrownGlassIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">PRIZMA PRO</p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {isProActive
                    ? `Открыты все ${giveaways.length} призов`
                    : `Открыты ${Math.min(
                        FREE_VISIBLE_GIVEAWAYS,
                        giveaways.length
                      )} из ${giveaways.length} · PRO открывает все`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openPaymentModal('pro_monthly')}
              className="liquid-btn-accent shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold"
            >
              {isProActive ? 'Продлить' : '200 ₽ / 149 ★'}
            </button>
          </div>

          {/* Row 2: Creator Credits */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/12 text-[#3B82F6]">
                <RocketGlassIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">Запуски создателя</p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {FREE_CREATOR_LAUNCHES} бесплатно · осталось:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {user?.role === 'admin' ? '∞' : creatorCredits}
                  </strong>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openPaymentModal('creator_pro_pack')}
              className="liquid-btn shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold"
            >
              + Пакет
            </button>
          </div>

          {/* Row 3: Lucky Wheel */}
          <button
            type="button"
            onClick={openWheelModal}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors active:bg-slate-500/10"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-500/12 text-[#9333EA]">
                <WheelGlassIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">Рулетка удачи</p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  1 друг по ссылке = 1 спин (+1..+5 билетов)
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
          </button>

          {/* Row 4: My Giveaways */}
          <button
            type="button"
            onClick={() => {
              setGiveawayFilter('mine');
              setActiveTab('giveaways');
            }}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors active:bg-slate-500/10"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/12 text-[#4F46E5]">
                <GiftGlassIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">Мои розыгрыши</p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  Создано: {createdGiveaways.length} · Участий: {joinedCount}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
          </button>
        </div>
      </section>

      {/* Card 3: Calm Appearance Settings */}
      <section className="prism-card space-y-3.5 p-4">
        <div>
          <h3 className="text-sm font-bold tracking-tight">Оформление</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {mode === 'auto'
              ? `Авто из Telegram (${
                  autoDetectedTheme === 'dark' ? 'Тёмная' : 'Светлая'
                })`
              : mode === 'dark'
              ? 'Тёмная тема'
              : 'Светлая тема'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[var(--bg-input)] p-1.5">
          {THEME_OPTIONS.map(({ id, label, Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all ${
                  active
                    ? 'liquid-btn-accent'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-input)] px-3.5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
              <Snowflake className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold">Зимний снег</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Мягкие падающие снежинки
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={snowEnabled}
            onClick={toggleSnow}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              snowEnabled ? 'bg-[#7C5DF9]' : 'bg-slate-400/40'
            }`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                snowEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Single-Line Security Footer */}
      <div className="flex items-center justify-center gap-1.5 px-2 text-center text-[11px] text-[var(--text-secondary)]">
        <ShieldGlassIcon className="h-4 w-4 text-emerald-500" />
        <span>
          Telegram HMAC {isBackendSynced ? 'подтверждён' : 'ожидает вход'} · Supabase{' '}
          {supabaseConfigured ? 'подключён' : 'не настроен'}
        </span>
      </div>
    </div>
  );
};
