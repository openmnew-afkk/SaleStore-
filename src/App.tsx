import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Coins,
  Crown,
  Hammer,
  Heart,
  Home,
  Lock,
  Music,
  Palette,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { BeforeAfterRoomStage } from './components/BeforeAfterRoomStage';
import { Match3Screen } from './components/Match3Screen';
import { SquadRosterCard } from './components/SquadRosterCard';
import { GameProvider, useGame } from './context/GameContext';
import { getLevelConfig } from './data/levels';
import { MATCH3_SPRITES, MANSION_ROOMS, getRoomBlueprint } from './data/rooms';
import { hapticImpact } from './lib/telegram';

const STAGE_ROADMAP = [
  { id: 0, label: 'Этап 0 · Фундамент и сохранения Telegram', status: 'done' as const },
  { id: 1, label: 'Этап 1 · Сцена «До и После» и 12 спрайтов', status: 'done' as const },
  { id: 2, label: 'Этап 2 · Движок 60 FPS «Три в ряд»', status: 'done' as const },
  { id: 3, label: 'Этап 2.5 · Вселенная STAR NEST: Сола, Квинт, Брон, питомцы и гости', status: 'done' as const },
  { id: 4, label: 'Этап 3 · 3D-перерисовка космо-каюты, Люми, Комета и спрайтов в Nano Banana', status: 'next' as const },
  { id: 5, label: 'Этап 4 · Ремонт по зонам, звук и музыка', status: 'upcoming' as const },
];

const AuraLobby: React.FC = () => {
  const {
    user,
    profile,
    rooms,
    isTelegram,
    isLoading,
    syncStatus,
    cloudSource,
    dbSchemaPending,
    nextLifeCountdown,
    updateSettings,
    selectActiveRoom,
    syncNow,
    startLevel,
  } = useGame();

  const [activeScreen, setActiveScreen] = useState<'lobby' | 'match3'>('lobby');
  const [playingLevel, setPlayingLevel] = useState<number>(profile.current_level);
  const [launchBusy, setLaunchBusy] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);

  const handlePlayCurrentLevel = async (targetLevel?: number) => {
    const levelNum = targetLevel ?? profile.current_level;
    if (launchBusy) return;
    setLaunchBusy(true);
    setLaunchError(null);
    hapticImpact('medium', profile.settings_json.haptics);

    const res = await startLevel(levelNum);
    setLaunchBusy(false);

    if (!res.ok) {
      setLaunchError(res.error || 'Недостаточно жизней');
      return;
    }

    setPlayingLevel(levelNum);
    setActiveScreen('match3');
  };

  if (activeScreen === 'match3') {
    return (
      <Match3Screen
        levelNumber={playingLevel}
        onExitToLobby={() => setActiveScreen('lobby')}
        onSwitchLevel={(nextNum) => setPlayingLevel(nextNum)}
      />
    );
  }

  const nextLevelMeta = getLevelConfig(profile.current_level);

  const activeRoomMeta = getRoomBlueprint(profile.active_room_id);
  const displayName = user?.first_name || 'Дизайнер';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const syncLabel =
    syncStatus === 'initializing'
      ? 'Загрузка сохранений...'
      : syncStatus === 'syncing'
      ? 'Сохраняем в Telegram...'
      : syncStatus === 'synced'
      ? `Telegram Cloud + Supabase · v${profile.save_version}`
      : cloudSource === 'telegram_cloud'
      ? `Telegram Cloud · v${profile.save_version}`
      : `Локальный кэш (браузер) · v${profile.save_version}`;

  return (
    <div className="aura-shell">
      <div className="aura-scroll">
        <main className="mx-auto w-full max-w-[460px] space-y-4 px-4 pb-10 pt-[max(14px,env(safe-area-inset-top))]">
          {/* Top Luxury HUD */}
          <header className="aura-card flex items-center justify-between gap-2 rounded-3xl px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              {user?.photo_url ? (
                <img
                  src={user.photo_url}
                  alt={displayName}
                  className="h-10 w-10 shrink-0 rounded-2xl object-cover ring-2 ring-[#F6D28B]/40"
                />
              ) : (
                <div className="aura-gold-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-black">
                  {initials || 'AH'}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-extrabold tracking-tight">
                    {displayName}
                  </span>
                  {user?.role === 'admin' && (
                    <span className="aura-gold-pill inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-black">
                      <Crown className="h-2.5 w-2.5" />
                      ADMIN
                    </span>
                  )}
                </div>
                <p className="truncate text-[10px] font-medium text-[var(--aura-muted)]">
                  STAR NEST · Уровень {profile.current_level}
                </p>
              </div>
            </div>

            {/* Resources Strip */}
            <div className="flex shrink-0 items-center gap-1.5">
              <div className="flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-extrabold text-rose-300">
                <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />
                <span>{profile.lives}</span>
                {nextLifeCountdown && (
                  <span className="text-[9px] font-semibold opacity-80">
                    {nextLifeCountdown}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 rounded-full bg-violet-500/20 px-2.5 py-1 text-xs font-extrabold text-violet-200">
                <Star className="h-3.5 w-3.5 fill-[#F6D28B] text-[#F6D28B]" />
                <span>{profile.stars}</span>
              </div>

              <div className="flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold text-[#F6D28B]">
                <Coins className="h-3.5 w-3.5 text-[#F6D28B]" />
                <span>{profile.coins}</span>
              </div>
            </div>
          </header>

          {/* Dual Save Status Bar */}
          <section className="aura-card flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <Cloud
                className={`h-4 w-4 shrink-0 ${
                  syncStatus === 'synced'
                    ? 'text-emerald-400'
                    : syncStatus === 'syncing'
                    ? 'animate-pulse text-[#F6D28B]'
                    : 'text-sky-400'
                }`}
              />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-bold">{syncLabel}</p>
                <p className="truncate text-[10px] text-[var(--aura-muted)]">
                  {isTelegram
                    ? dbSchemaPending
                      ? 'Облако Telegram активно · база Supabase ожидает SQL'
                      : 'Двойное сохранение в аккаунте Telegram активно'
                    : 'Предпросмотр в браузере · откройте в Telegram для CloudStorage'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={syncStatus === 'syncing' || isLoading}
              onClick={() => void syncNow()}
              aria-label="Синхронизировать сохранения"
              className="shrink-0 rounded-full bg-white/10 p-2 text-[#F6D28B] transition-transform active:scale-90 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  syncStatus === 'syncing' ? 'animate-spin' : ''
                }`}
              />
            </button>
          </section>

          {/* Hero Mansion Card + Live Interactive Before/After Stage */}
          <section className="aura-card-gold relative overflow-hidden rounded-[28px] p-4">
            <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#F6D28B]/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-14 -left-10 h-40 w-40 rounded-full bg-violet-500/20 blur-2xl" />

            <div className="relative z-10 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F6D28B]/30 bg-[#F6D28B]/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#F6D28B]">
                  <Sparkles className="h-3 w-3" />
                  Локация #{activeRoomMeta.order}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/90">
                  <Palette className="h-3 w-3 text-[#F6D28B]" />
                  {activeRoomMeta.slots.length} зон ремонта
                </span>
              </div>

              <div>
                <h1 className="text-2xl font-black tracking-tight text-white">
                  {activeRoomMeta.title}
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-[var(--aura-muted)]">
                  {activeRoomMeta.subtitle}. Скоро заменим этот фон на вашу
                  мультяшную 3D-каюту STAR NEST «До и После»!
                </p>
              </div>

              <BeforeAfterRoomStage room={activeRoomMeta} />

              {/* Renovation Slots Preview Strip */}
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {activeRoomMeta.slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex shrink-0 items-center gap-1.5 rounded-2xl border border-white/10 bg-black/25 px-3 py-2 text-[11px] font-semibold"
                  >
                    <Hammer className="h-3 w-3 text-[#F6D28B]" />
                    <span>{slot.title}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-1">
                {launchError && (
                  <p className="rounded-2xl border border-rose-400/35 bg-rose-500/20 px-3 py-2 text-center text-[11px] font-bold text-rose-200">
                    {launchError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={launchBusy}
                  onClick={() => void handlePlayCurrentLevel(profile.current_level)}
                  className="aura-gold-pill flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-black transition-transform active:scale-95 disabled:opacity-65"
                >
                  <span className="flex items-center gap-2">
                    <Play className="h-4 w-4 fill-current" />
                    <span>
                      {launchBusy
                        ? 'Запуск уровня...'
                        : `Играть · Уровень ${profile.current_level}`}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/15 px-2.5 py-0.5 text-[11px] font-extrabold">
                    +{nextLevelMeta.rewardStars} ⭐
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Aliens Squad, Pets & Visiting Guests */}
          <SquadRosterCard />

          {/* Match-3 Alien Assets & Booster Abilities Showcase */}
          <section className="aura-card space-y-3 rounded-3xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold tracking-tight">
                  Космо-фишки и бустеры STAR NEST
                </h2>
                <p className="text-[11px] text-[var(--aura-muted)]">
                  Тапните по любому бустеру на поле или свайпните — он сработает сразу
                </p>
              </div>
              <span className="rounded-full bg-[#F6D28B]/15 px-2.5 py-0.5 text-[10px] font-extrabold text-[#F6D28B]">
                12 SVG
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {MATCH3_SPRITES.map((sprite) => (
                <div
                  key={sprite.id}
                  className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-black/35 p-2 text-center"
                >
                  <img
                    src={sprite.src}
                    alt={sprite.label}
                    className="h-12 w-12 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                  />
                  <span className="mt-1 line-clamp-1 text-[10px] font-bold text-white/90">
                    {sprite.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] leading-snug text-[var(--aura-muted)]">
              <div className="rounded-2xl border border-white/10 bg-black/25 p-2.5">
                <strong className="text-sky-300">Плазма-луч:</strong> ряд или
                столбец + импульс по бокам
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-2.5">
                <strong className="text-violet-300">Грави-ядро:</strong>{' '}
                звёздный взрыв на 13 клеток
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-2.5">
                <strong className="text-teal-300">Мини-НЛО Люми:</strong>{' '}
                бьёт цель + преграду рядом
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-2.5">
                <strong className="text-[#F6D28B]">Чёрная дыра:</strong>{' '}
                поглощает цвет + бьёт ящики
              </div>
            </div>
          </section>

          {/* 3-Room Mansion Overview */}
          <section className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold tracking-tight">
                <Home className="h-4 w-4 text-[#F6D28B]" />
                Локации Космо-Дома
              </h2>
              <span className="text-[11px] text-[var(--aura-muted)]">
                Выбор локации
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {MANSION_ROOMS.map((room) => {
                const state = rooms.find((r) => r.room_id === room.id);
                const unlocked = Boolean(state?.unlocked);
                const selected = profile.active_room_id === room.id;

                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => void selectActiveRoom(room.id)}
                    className={`flex flex-col items-start rounded-2xl p-3 text-left transition-all active:scale-95 ${
                      selected
                        ? 'aura-card-gold'
                        : unlocked
                        ? 'aura-card'
                        : 'aura-card opacity-60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-[10px] font-extrabold text-[#F6D28B]">
                        #{room.order}
                      </span>
                      {unlocked ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-[var(--aura-muted)]" />
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs font-extrabold leading-tight">
                      {room.title}
                    </p>
                    <p className="mt-1 text-[10px] text-[var(--aura-muted)]">
                      {unlocked ? 'Открыта' : 'Скоро'}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Live Persistence Test: Interactive Settings */}
          <section className="aura-card space-y-3 rounded-3xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold tracking-tight">
                  Проверка сохранений (Этап 0)
                </h2>
                <p className="text-[11px] text-[var(--aura-muted)]">
                  Переключите любой параметр — он сохранится в Telegram Cloud и
                  восстановится после перезапуска
                </p>
              </div>
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                {
                  key: 'sound' as const,
                  label: 'Звук',
                  Icon: Volume2,
                  active: profile.settings_json.sound,
                },
                {
                  key: 'music' as const,
                  label: 'Музыка',
                  Icon: Music,
                  active: profile.settings_json.music,
                },
                {
                  key: 'haptics' as const,
                  label: 'Вибро',
                  Icon: Vibrate,
                  active: profile.settings_json.haptics,
                },
              ].map(({ key, label, Icon, active }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => void updateSettings({ [key]: !active })}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-xs font-bold transition-all active:scale-95 ${
                    active
                      ? 'border-[#F6D28B]/45 bg-[#F6D28B]/15 text-[#F6D28B]'
                      : 'border-white/10 bg-white/5 text-[var(--aura-muted)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  <span className="text-[10px] font-semibold opacity-80">
                    {active ? 'Вкл' : 'Выкл'}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Build Roadmap Status */}
          <section className="aura-card space-y-2.5 rounded-3xl p-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--aura-muted)]">
              План сборки STAR NEST
            </h2>
            <div className="space-y-2">
              {STAGE_ROADMAP.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-black/25 px-3 py-2 text-xs"
                >
                  <span
                    className={
                      item.status === 'done'
                        ? 'font-bold text-white'
                        : item.status === 'next'
                        ? 'font-semibold text-[#F6D28B]'
                        : 'text-[var(--aura-muted)]'
                    }
                  >
                    {item.label}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      item.status === 'done'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : item.status === 'next'
                        ? 'bg-[#F6D28B]/20 text-[#F6D28B]'
                        : 'bg-white/5 text-[var(--aura-muted)]'
                    }`}
                  >
                    {item.status === 'done'
                      ? 'Готово'
                      : item.status === 'next'
                      ? 'Следующий'
                      : 'В плане'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <GameProvider>
      <AuraLobby />
    </GameProvider>
  );
};

export default App;
