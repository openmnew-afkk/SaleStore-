import React from 'react';
import {
  ChevronRight,
  MonitorSmartphone,
  Moon,
  Snowflake,
  Sun,
} from 'lucide-react';
import {
  AdminCrownShieldIcon,
  CrownGlassIcon,
  GiftGlassIcon,
  RocketGlassIcon,
  ShieldGlassIcon,
  SupportChatIcon,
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
    isAdmin,
    creatorCredits,
    isTelegram,
    isBackendSynced,
    supabaseConfigured,
    openWheelModal,
    openPaymentModal,
    openAdminModal,
    openSupportModal,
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
          Аккаунт, ваш доступ и настройки
        </p>
      </header>

      {/* Card 1: Clean Serene Concept Profile Card */}
      <section className="prism-card relative overflow-hidden p-5">
        {/* Subtle Corner Aura Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#7B5CFF]/15 blur-2xl"
        />

        <div className="relative z-10 flex items-center gap-3.5">
          {user?.photo_url ? (
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-[#7B5CFF]/25">
              <img
                src={user.photo_url}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="liquid-btn-accent flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-base font-black text-white">
              {initials || 'PR'}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="truncate text-base font-extrabold tracking-tight">
                {displayName}
              </h2>
              {isAdmin && (
                <span className="gold-chip rounded-full px-2 py-0.5 text-[9px] font-black text-[#B45309] dark:text-[#E8C4A2]">
                  ADMIN
                </span>
              )}
              {isProActive && (
                <span className="liquid-btn-accent rounded-full px-2 py-0.5 text-[9px] font-black">
                  PRO
                </span>
              )}
            </div>
            <p className="truncate text-xs font-medium text-[var(--text-secondary)]">
              {user?.username
                ? `@${user.username}`
                : user?.telegram_id
                ? `ID ${user.telegram_id}`
                : 'Telegram Mini App'}
            </p>
            <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>
                {isAdmin
                  ? 'Полный премиум · Администратор'
                  : isProActive
                  ? 'PRIZMA PRO'
                  : 'Базовый план'}{' '}
                · {isTelegram ? 'Telegram' : 'Браузер'}
              </span>
            </div>
          </div>
        </div>

        {/* Clean 3-Column Stats */}
        <div className="relative z-10 mt-5 grid grid-cols-3 divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-4 text-center">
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

      {/* Admin Control Panel Card (Visible ONLY to @MikySauce / role === 'admin') */}
      {isAdmin && (
        <section>
          <button
            type="button"
            onClick={openAdminModal}
            className="hero-prism-card flex w-full items-center justify-between gap-3 p-4 text-left transition-transform active:scale-[0.98]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur-md">
                <AdminCrownShieldIcon className="h-6 w-6" />
              </div>
              <div className="min-w-0 text-white">
                <p className="truncate text-sm font-black tracking-tight">
                  Админ-панель PRIZMA
                </p>
                <p className="truncate text-[11px] font-medium text-white/85">
                  Полный контроль · Призы, люди, PRO и платежи
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-white/22 px-3 py-1.5 text-[11px] font-extrabold text-white">
              Открыть
            </span>
          </button>
        </section>
      )}

      {/* Card 2: Grouped Access List ("ВАШ ДОСТУП") */}
      <section className="space-y-2">
        <h3 className="px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Ваш доступ
        </h3>

        <div className="prism-card divide-y divide-[var(--border-subtle)] overflow-hidden">
          {/* PRIZMA PRO */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#7B5CFF]/12 text-[#7B5CFF]">
                <CrownGlassIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">PRIZMA PRO</p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {isAdmin
                    ? `Полный доступ навсегда · все ${giveaways.length} призов`
                    : isProActive
                    ? `Открыты все ${giveaways.length} призов`
                    : `Открыты ${Math.min(
                        FREE_VISIBLE_GIVEAWAYS,
                        giveaways.length
                      )} из ${giveaways.length} · PRO открывает все`}
                </p>
              </div>
            </div>
            {isAdmin ? (
              <span className="gold-chip shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold text-[#B45309] dark:text-[#E8C4A2]">
                Навсегда
              </span>
            ) : (
              <button
                type="button"
                onClick={() => openPaymentModal('pro_monthly')}
                className="liquid-btn-accent shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold"
              >
                {isProActive ? 'Продлить' : '200 ₽ / 149 ★'}
              </button>
            )}
          </div>

          {/* Creator Credits */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/12 text-[#4B8BFF]">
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

          {/* Lucky Wheel */}
          <button
            type="button"
            onClick={openWheelModal}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors active:bg-slate-500/10"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-500/12 text-[#A855F7]">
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

          {/* My Giveaways */}
          <button
            type="button"
            onClick={() => {
              setGiveawayFilter('mine');
              setActiveTab('giveaways');
            }}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors active:bg-slate-500/10"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/12 text-[#5B52F3]">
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

          {/* Direct Support / Contact @MikySauce */}
          <button
            type="button"
            onClick={openSupportModal}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors active:bg-slate-500/10"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-500">
                <SupportChatIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">
                  Поддержка · @MikySauce
                </p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  Написать администратору или предложить идею
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
          </button>
        </div>
      </section>

      {/* Card 3: Clean Appearance Card */}
      <section className="space-y-2">
        <div className="flex items-baseline justify-between px-1">
          <h3 className="text-sm font-extrabold tracking-tight">Оформление</h3>
          <span className="text-[11px] text-[var(--text-secondary)]">
            {mode === 'auto'
              ? `Авто (${autoDetectedTheme === 'dark' ? 'Тёмная' : 'Светлая'})`
              : mode === 'dark'
              ? 'Тёмная'
              : 'Светлая'}
          </span>
        </div>

        <div className="prism-card space-y-3 p-4">
          <div className="grid grid-cols-3 gap-1.5 rounded-full bg-[var(--bg-input)] p-1">
            {THEME_OPTIONS.map(({ id, label, Icon }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition-all ${
                    active
                      ? 'liquid-btn'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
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
                snowEnabled ? 'bg-[#7B5CFF]' : 'bg-slate-400/35'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  snowEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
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
