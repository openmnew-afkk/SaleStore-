import React, { useState } from 'react';
import {
  Cloud,
  Crown,
  Music,
  RefreshCw,
  ShieldCheck,
  Vibrate,
  Volume2,
  X,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { getRoomBlueprint } from '../data/rooms';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact, hapticNotification } from '../lib/telegram';

interface ProfileModalProps {
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ onClose }) => {
  const {
    user,
    profile,
    rooms,
    isTelegram,
    syncStatus,
    cloudSource,
    dbSchemaPending,
    nextLifeCountdown,
    updateSettings,
    syncNow,
  } = useGame();

  const [testToast, setTestToast] = useState<string | null>(null);

  const displayName = user?.first_name || 'Капитан';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const activeBlueprint = getRoomBlueprint(profile.active_room_id);
  const activeRoomState = rooms.find(
    (r) => r.room_id === profile.active_room_id
  );
  const doneZonesCount = activeBlueprint.slots.filter((s) =>
    Boolean(activeRoomState?.slots_json?.[s.id]?.activeStyle)
  ).length;

  const syncLabel =
    syncStatus === 'syncing'
      ? 'Синхронизация с Telegram...'
      : syncStatus === 'synced'
      ? `Telegram Cloud + Supabase · v${profile.save_version}`
      : cloudSource === 'telegram_cloud'
      ? `Telegram Cloud · v${profile.save_version}`
      : `Локальный кэш · v${profile.save_version}`;

  const handleToggleSetting = (
    key: 'sound' | 'music' | 'haptics',
    nextVal: boolean
  ) => {
    soundEngine.unlock();
    if (key === 'sound') soundEngine.setSoundEnabled(nextVal);
    if (key === 'music') soundEngine.setMusicEnabled(nextVal);
    if (nextVal && (key === 'sound' || key === 'music')) {
      soundEngine.play('ui_click');
    }
    if (key === 'haptics' && nextVal) {
      hapticImpact('medium', true);
    }
    void updateSettings({ [key]: nextVal });
  };

  const handleTestFeedback = () => {
    soundEngine.unlock();
    soundEngine.setSoundEnabled(true);
    soundEngine.play('renovate');
    hapticNotification('success', true);
    setTestToast(
      'Звуковой аккорд и виброотклик отправлены! (Проверьте, не включён ли беззвучный режим телефона)'
    );
    window.setTimeout(() => setTestToast(null), 3500);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="aura-card-gold relative max-h-[88dvh] w-full max-w-[400px] space-y-4 overflow-y-auto rounded-[30px] p-5 no-scrollbar">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть профиль"
          className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white/80 active:scale-90"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Player Identity */}
        <div className="flex items-center gap-3 pr-8">
          {user?.photo_url ? (
            <img
              src={user.photo_url}
              alt={displayName}
              className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-[#F6D28B]/50"
            />
          ) : (
            <div className="aura-gold-pill flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-base font-black">
              {initials || 'SN'}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-lg font-black text-white">
                {displayName}
              </h2>
              {user?.role === 'admin' && (
                <span className="aura-gold-pill inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[9px] font-black">
                  <Crown className="h-2.5 w-2.5" />
                  ADMIN
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-[var(--aura-muted)]">
              {user?.username ? `@${user.username} · ` : ''}Уровень{' '}
              {profile.current_level}
            </p>
          </div>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="rounded-2xl border border-white/10 bg-black/30 p-2.5">
            <img
              src="/assets/ui/icon_heart.png"
              alt="Жизни"
              className="mx-auto h-5 w-5 object-contain"
            />
            <p className="mt-1 text-sm font-black text-white">
              {profile.lives}/5
            </p>
            <p className="text-[9px] text-[var(--aura-muted)]">
              {nextLifeCountdown || 'Полные'}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/30 p-2.5">
            <img
              src="/assets/ui/icon_star.png"
              alt="Звёзды"
              className="mx-auto h-5 w-5 object-contain"
            />
            <p className="mt-1 text-sm font-black text-[#F6D28B]">
              {profile.stars}
            </p>
            <p className="text-[9px] text-[var(--aura-muted)]">Звёзды</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/30 p-2.5">
            <img
              src="/assets/ui/icon_coin.png"
              alt="Монеты"
              className="mx-auto h-5 w-5 object-contain"
            />
            <p className="mt-1 text-sm font-black text-white">
              {profile.coins}
            </p>
            <p className="text-[9px] text-[var(--aura-muted)]">Монеты</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/30 p-2.5">
            <img
              src="/assets/ui/icon_hammer.png"
              alt="Ремонт"
              className="mx-auto h-5 w-5 object-contain"
            />
            <p className="mt-1 text-sm font-black text-white">
              {doneZonesCount}/{activeBlueprint.slots.length}
            </p>
            <p className="text-[9px] text-[var(--aura-muted)]">Ремонт</p>
          </div>
        </div>

        {/* Sound, Music & Haptics Controls */}
        <div className="space-y-2.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--aura-muted)]">
            Звук и отклик
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              {
                key: 'sound' as const,
                label: 'Звуки',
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
                onClick={() => handleToggleSetting(key, !active)}
                className={`flex flex-col items-center gap-1 rounded-2xl border py-3 text-xs font-bold transition-all active:scale-95 ${
                  active
                    ? 'border-[#F6D28B]/50 bg-[#F6D28B]/15 text-[#F6D28B]'
                    : 'border-white/10 bg-black/25 text-[var(--aura-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                <span className="text-[10px] opacity-80">
                  {active ? 'Вкл' : 'Выкл'}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleTestFeedback}
            className="game-btn-gold flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-black"
          >
            <Volume2 className="h-4 w-4" />
            <span>Проверить звук и вибро сейчас</span>
          </button>

          {testToast && (
            <p className="rounded-xl bg-emerald-500/20 px-3 py-2 text-center text-[10px] font-semibold text-emerald-200">
              {testToast}
            </p>
          )}
        </div>

        {/* Cloud Save Status */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Cloud
              className={`h-4 w-4 shrink-0 ${
                syncStatus === 'synced' ? 'text-emerald-400' : 'text-sky-400'
              }`}
            />
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold text-white">
                {syncLabel}
              </p>
              <p className="truncate text-[10px] text-[var(--aura-muted)]">
                {isTelegram
                  ? dbSchemaPending
                    ? 'Облако Telegram активно'
                    : 'Сохранения в Telegram + Supabase активны'
                  : 'Режим браузера · откройте в Telegram для CloudStorage'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              void syncNow();
            }}
            aria-label="Синхронизировать"
            className="shrink-0 rounded-full bg-white/10 p-2 text-[#F6D28B] active:scale-90"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                syncStatus === 'syncing' ? 'animate-spin' : ''
              }`}
            />
          </button>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-[10px] text-[var(--aura-muted)]">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>STAR NEST · Сезон 1: Каюта Солы, Квинта и Брона</span>
        </p>
      </div>
    </div>
  );
};
