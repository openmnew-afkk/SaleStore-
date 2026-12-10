import React from 'react';
import {
  CheckCircle2,
  Crown,
  Disc3,
  Gift,
  Layers,
  Lock,
  MonitorSmartphone,
  Moon,
  Rocket,
  ShieldCheck,
  Snowflake,
  Sun,
  Ticket,
  Trophy,
} from 'lucide-react';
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
    <div className="space-y-5 pb-28">
      <header className="pt-2">
        <h1 className="text-xl font-bold tracking-tight">Профиль</h1>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Аккаунт, понятные тарифы и настройки оформления PRIZMA
        </p>
      </header>

      {/* Account Identity Card */}
      <section className="prism-card flex items-center gap-4 rounded-3xl p-5">
        {user?.photo_url ? (
          <div className="orbital-ring-frame h-16 w-16 shrink-0 rounded-[22px]">
            <img
              src={user.photo_url}
              alt={displayName}
              className="h-full w-full rounded-[20px] object-cover"
            />
          </div>
        ) : (
          <div className="glow-cta flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] text-lg font-extrabold text-white">
            {initials || 'PR'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="truncate text-lg font-bold tracking-tight">
              {displayName}
            </h2>
            {isProActive && (
              <span className="gold-chip inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold text-[#B45309] dark:text-[#E8C4A2]">
                <Crown className="h-2.5 w-2.5" />
                PRO
              </span>
            )}
          </div>
          <p className="truncate text-xs font-medium text-[var(--text-secondary)]">
            {user?.username
              ? `@${user.username}`
              : user?.telegram_id
              ? `ID ${user.telegram_id}`
              : 'Откройте Mini App через Telegram-бота'}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-[#7C4DFF]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#7C4DFF]">
              {createdGiveaways.length > 0 || user?.role === 'creator'
                ? 'Организатор'
                : user?.role === 'admin'
                ? 'Администратор'
                : 'Участник'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500">
              <CheckCircle2 className="h-3 w-3" />
              {isTelegram ? 'Telegram Mini App' : 'Браузер'}
            </span>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="prism-card rounded-3xl p-3.5 text-center">
          <div className="gold-chip mx-auto flex h-9 w-9 items-center justify-center rounded-2xl text-[#B45309] dark:text-[#E8C4A2]">
            <Trophy className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{totalWins}</p>
          <p className="text-[11px] font-medium text-[var(--text-secondary)]">
            Побед
          </p>
        </div>

        <div className="prism-card rounded-3xl p-3.5 text-center">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-2xl bg-[#7C4DFF]/15 text-[#7C4DFF]">
            <Ticket className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">
            {totalTickets}
          </p>
          <p className="text-[11px] font-medium text-[var(--text-secondary)]">
            Билетов
          </p>
        </div>

        <div className="prism-card rounded-3xl p-3.5 text-center">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400">
            <Gift className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">
            {joinedCount}
          </p>
          <p className="text-[11px] font-medium text-[var(--text-secondary)]">
            Участий
          </p>
        </div>
      </section>

      {/* Crystal-Clear Tier & Limits Overview */}
      <section className="prism-card space-y-3 rounded-3xl p-4">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-bold tracking-tight">
            <Crown className="h-4 w-4 text-amber-500" />
            Тариф и возможности
          </h3>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
              isProActive
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
            }`}
          >
            {isProActive ? 'PRIZMA PRO' : 'Базовый'}
          </span>
        </div>

        {/* Participant Limit Block */}
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-input)] p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-[#7C4DFF]">
              <Lock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">
                Сетка розыгрышей для участия
              </p>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                {isProActive
                  ? `Открыты все ${giveaways.length} призов и PRO-сеты`
                  : `Бесплатно видны ${Math.min(
                      FREE_VISIBLE_GIVEAWAYS,
                      giveaways.length
                    )} из ${giveaways.length} · PRO открывает все`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openPaymentModal('pro_monthly')}
            className="glow-cta shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold active:scale-95 transition-transform"
          >
            {isProActive ? 'Продлить' : '200 ₽ / 149 ★'}
          </button>
        </div>

        {/* Creator Launch Credits Block */}
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-input)] p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Rocket className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">
                Запуски для создателей
              </p>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                Первые {FREE_CREATOR_LAUNCHES} бесплатно · осталось:{' '}
                <strong className="text-[var(--text-primary)]">
                  {user?.role === 'admin' ? '∞' : creatorCredits}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openPaymentModal('creator_pro_pack')}
            className="shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-[11px] font-bold active:scale-95 transition-transform"
          >
            + Пакет
          </button>
        </div>

        {/* Quick Actions Row */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            onClick={openWheelModal}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-input)] py-2.5 text-xs font-bold active:scale-95 transition-transform"
          >
            <Disc3 className="h-3.5 w-3.5 text-[#7C4DFF]" />
            Рулетка (1 друг = 1 спин)
          </button>

          <button
            type="button"
            onClick={() => {
              setGiveawayFilter('mine');
              setActiveTab('giveaways');
            }}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] py-2.5 text-xs font-bold active:scale-95 transition-transform"
          >
            <Layers className="h-3.5 w-3.5 text-[#7C4DFF]" />
            Мои ({createdGiveaways.length})
          </button>
        </div>
      </section>

      {/* Theme Switcher */}
      <section className="prism-card space-y-3 rounded-3xl p-4">
        <div>
          <h3 className="text-sm font-bold tracking-tight">Тема оформления</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {mode === 'auto'
              ? `Автоматически из Telegram (${
                  autoDetectedTheme === 'dark' ? 'Тёмная' : 'Светлая'
                })`
              : mode === 'dark'
              ? 'Выбрана тёмная тема'
              : 'Выбрана светлая тема'}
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
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all active:scale-95 ${
                  active
                    ? 'glow-cta'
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
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Snowflake className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold">Зимний снег</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Атмосферный эффект падающих снежинок
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={snowEnabled}
            onClick={toggleSnow}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              snowEnabled ? 'bg-[#7C4DFF]' : 'bg-slate-400/40'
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

      {/* Verification & Connection Status */}
      <section className="prism-card space-y-2 rounded-3xl p-4">
        <div className="flex items-center gap-2 text-sm font-bold tracking-tight">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          Безопасность и подключение
        </div>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          Авторизация Telegram:{' '}
          <strong className="text-[var(--text-primary)]">
            {isBackendSynced
              ? 'подтверждена (HMAC-SHA256)'
              : 'ожидает вход из Telegram'}
          </strong>
          . База Supabase:{' '}
          <strong className="text-[var(--text-primary)]">
            {supabaseConfigured ? 'подключена' : 'не настроена'}
          </strong>
          .
        </p>
      </section>
    </div>
  );
};
