import React from 'react';
import {
  CheckCircle2,
  Gift,
  MonitorSmartphone,
  Moon,
  ShieldCheck,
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
  const { user, totalTickets, totalWins, joinedCount, isTelegram, isBackendSynced } =
    useApp();
  const { mode, setMode, autoDetectedTheme } = useTheme();

  const initials = user.first_name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="space-y-5 pb-28">
      <header className="pt-2">
        <h1 className="text-xl font-extrabold tracking-tight">Профиль</h1>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Аккаунт Telegram, статистика и настройки оформления
        </p>
      </header>

      {/* User Card */}
      <section className="glass-card flex items-center gap-4 p-5">
        {user.photo_url ? (
          <img
            src={user.photo_url}
            alt={user.first_name}
            className="h-16 w-16 shrink-0 rounded-[20px] object-cover shadow-md"
          />
        ) : (
          <div className="accent-pill flex h-16 w-16 shrink-0 items-center justify-center rounded-[20px] text-lg font-extrabold shadow-md">
            {initials || 'SS'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-extrabold tracking-tight">
            {user.first_name}
          </h2>
          <p className="truncate text-xs font-medium text-[var(--text-secondary)]">
            {user.username ? `@${user.username}` : `ID ${user.telegram_id}`}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-[#7C4DFF]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#7C4DFF]">
              {user.role === 'creator'
                ? 'Организатор'
                : user.role === 'admin'
                ? 'Администратор'
                : 'Участник'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500">
              <CheckCircle2 className="h-3 w-3" />
              {isTelegram ? 'Telegram WebApp' : 'Демо-режим браузера'}
            </span>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid grid-cols-3 gap-2.5">
        <div className="glass-card p-3.5 text-center">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
            <Trophy className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{totalWins}</p>
          <p className="text-[11px] font-medium text-[var(--text-secondary)]">
            Побед
          </p>
        </div>

        <div className="glass-card p-3.5 text-center">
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

        <div className="glass-card p-3.5 text-center">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-500">
            <Gift className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{joinedCount}</p>
          <p className="text-[11px] font-medium text-[var(--text-secondary)]">
            Участий
          </p>
        </div>
      </section>

      {/* Theme Switcher */}
      <section className="glass-card space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold">Тема оформления</h3>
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
      </section>

      {/* Verification & Security Info */}
      <section className="glass-card space-y-2 p-4">
        <div className="flex items-center gap-2 text-sm font-bold">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          Авторизация и честность
        </div>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          Сессия проверяется криптографической подписью Telegram{' '}
          <code className="rounded bg-[var(--bg-input)] px-1.5 py-0.5 text-[11px]">
            HMAC-SHA256
          </code>{' '}
          через{' '}
          <code className="rounded bg-[var(--bg-input)] px-1.5 py-0.5 text-[11px]">
            /api/auth
          </code>
          .{' '}
          {isBackendSynced
            ? 'Профиль синхронизирован с сервером.'
            : 'Сейчас активен локальный режим с тестовыми розыгрышами.'}
        </p>
      </section>
    </div>
  );
};
