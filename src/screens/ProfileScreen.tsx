import React from 'react';
import {
  CheckCircle2,
  Gift,
  MonitorSmartphone,
  Moon,
  ShieldCheck,
  Snowflake,
  Sun,
  Ticket,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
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
    totalTickets,
    totalWins,
    joinedCount,
    isTelegram,
    isBackendSynced,
    supabaseConfigured,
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
          Аккаунт Telegram, статистика и настройки оформления
        </p>
      </header>

      {/* User Card */}
      <section className="glass-card flex items-center gap-4 rounded-3xl border border-white/20 p-5 shadow-lg shadow-indigo-500/10 dark:border-white/10">
        {user?.photo_url ? (
          <img
            src={user.photo_url}
            alt={displayName}
            className="h-16 w-16 shrink-0 rounded-[20px] object-cover shadow-md"
          />
        ) : (
          <div className="accent-pill flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px] text-lg font-extrabold shadow-md">
            {initials || 'GD'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold tracking-tight">
            {displayName}
          </h2>
          <p className="truncate text-xs font-medium text-[var(--text-secondary)]">
            {user?.username
              ? `@${user.username}`
              : user?.telegram_id
              ? `ID ${user.telegram_id}`
              : 'Откройте Mini App через Telegram-бота'}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {user && (
              <span className="rounded-full bg-[#7C4DFF]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#7C4DFF]">
                {user.role === 'creator'
                  ? 'Организатор'
                  : user.role === 'admin'
                  ? 'Администратор'
                  : 'Участник'}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500">
              <CheckCircle2 className="h-3 w-3" />
              {isTelegram ? 'Telegram WebApp' : 'Браузер'}
            </span>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="glass-card rounded-3xl border border-white/20 p-3.5 text-center shadow-lg shadow-indigo-500/10 dark:border-white/10">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
            <Trophy className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{totalWins}</p>
          <p className="text-[11px] font-medium text-[var(--text-secondary)]">
            Побед
          </p>
        </div>

        <div className="glass-card rounded-3xl border border-white/20 p-3.5 text-center shadow-lg shadow-indigo-500/10 dark:border-white/10">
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

        <div className="glass-card rounded-3xl border border-white/20 p-3.5 text-center shadow-lg shadow-indigo-500/10 dark:border-white/10">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-500">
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

      {/* Theme Switcher */}
      <section className="glass-card space-y-3 rounded-3xl border border-white/20 p-4 shadow-lg shadow-indigo-500/10 dark:border-white/10">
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
                    ? 'accent-pill shadow-sm'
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
              <p className="text-xs font-bold">Новогодний снег</p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Зимний эффект падающих снежинок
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
      <section className="glass-card space-y-2 rounded-3xl border border-white/20 p-4 shadow-lg shadow-indigo-500/10 dark:border-white/10">
        <div className="flex items-center gap-2 text-sm font-bold tracking-tight">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          Состояние подключения
        </div>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          Авторизация Telegram:{' '}
          <strong className="text-[var(--text-primary)]">
            {isBackendSynced ? 'подтверждена (HMAC-SHA256)' : 'ожидает вход из Telegram'}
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
