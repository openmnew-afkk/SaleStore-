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
import { MANSION_ROOMS } from '../data/rooms';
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

  const totalZonesCount = MANSION_ROOMS.reduce(
    (sum, r) => sum + r.slots.length,
    0
  );
  const doneZonesCount = MANSION_ROOMS.reduce((sum, r) => {
    const st = rooms.find((item) => item.room_id === r.id);
    const sMap = st?.slots_json || {};
    return sum + r.slots.filter((sl) => Boolean(sMap[sl.id]?.activeStyle)).length;
  }, 0);
  const shipPct = Math.round((doneZonesCount / Math.max(1, totalZonesCount)) * 100);

  const captainRank =
    profile.current_level >= 25 || doneZonesCount >= 18
      ? 'Адмирал STAR NEST'
      : profile.current_level >= 15 || doneZonesCount >= 10
      ? 'Командор Галактики'
      : profile.current_level >= 7 || doneZonesCount >= 4
      ? 'Звёздный Штурман'
      : 'Капитан Космо-Дома';

  const syncLabel =
    syncStatus === 'syncing'
      ? 'Синхронизация облака...'
      : syncStatus === 'synced'
      ? `Облачное сохранение · v${profile.save_version}`
      : cloudSource === 'telegram_cloud'
      ? `Telegram Cloud · v${profile.save_version}`
      : `Локальный профиль · v${profile.save_version}`;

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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3.5 pt-8 backdrop-blur-md">
      <div className="game-panel relative max-h-[86dvh] w-full max-w-[405px] space-y-3.5 rounded-[32px] px-4 pb-5 pt-7">
        {/* Top Overlapping Sculpted Ribbon */}
        <div className="pointer-events-none absolute inset-x-0 -top-5 flex justify-center">
          <div className="game-ribbon text-xs font-black uppercase tracking-wider">
            <Crown className="h-4 w-4" />
            <span>Профиль Капитана</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть профиль"
          className="game-close-btn absolute -right-2 -top-2 z-20"
        >
          <X className="h-4 w-4 stroke-[3]" />
        </button>

        <div className="max-h-[75dvh] space-y-3.5 overflow-y-auto pr-0.5 no-scrollbar">
          {/* Captain Identity & Ship Restoration Progress */}
          <div className="game-stat-tile space-y-3 rounded-2xl p-3.5">
            <div className="flex items-center gap-3">
              {user?.photo_url ? (
                <img
                  src={user.photo_url}
                  alt={displayName}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-[#F6D28B]"
                />
              ) : (
                <div className="game-btn-gold flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-base font-black">
                  {initials || 'SN'}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-base font-black text-white">
                    {displayName}
                  </h2>
                  {user?.role === 'admin' && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-black text-[#241202]">
                      <Crown className="h-2.5 w-2.5" />
                      ADMIN
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-extrabold text-[#F6D28B]">
                  {captainRank}
                </p>
                <p className="text-[10px] font-semibold text-white/70">
                  {user?.username ? `@${user.username} · ` : ''}Уровень {profile.current_level}
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-extrabold">
                <span className="text-white/80">
                  Готовность корабля: {doneZonesCount}/{totalZonesCount} зон
                </span>
                <span className="text-[#F6D28B]">{shipPct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-black/60 p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-[#F6D28B] to-violet-400 transition-all duration-500"
                  style={{ width: `${Math.max(4, shipPct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Sculpted Resource Tiles */}
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="game-stat-tile rounded-2xl p-2">
              <img
                src="/assets/ui/icon_heart.png"
                alt="Жизни"
                className="mx-auto h-6 w-6 object-contain drop-shadow"
              />
              <p className="mt-1 text-sm font-black text-white">
                {profile.lives}/5
              </p>
              <p className="text-[9px] font-semibold text-white/70">
                {nextLifeCountdown || 'Полные'}
              </p>
            </div>

            <div className="game-stat-tile rounded-2xl p-2">
              <img
                src="/assets/ui/icon_star.png"
                alt="Звёзды"
                className="mx-auto h-6 w-6 object-contain drop-shadow"
              />
              <p className="mt-1 text-sm font-black text-[#F6D28B]">
                {profile.stars}
              </p>
              <p className="text-[9px] font-semibold text-white/70">Звёзды</p>
            </div>

            <div className="game-stat-tile rounded-2xl p-2">
              <img
                src="/assets/ui/icon_coin.png"
                alt="Монеты"
                className="mx-auto h-6 w-6 object-contain drop-shadow"
              />
              <p className="mt-1 text-sm font-black text-white">
                {profile.coins}
              </p>
              <p className="text-[9px] font-semibold text-white/70">Монеты</p>
            </div>

            <div className="game-stat-tile rounded-2xl p-2">
              <img
                src="/assets/ui/icon_hammer.png"
                alt="Ремонт"
                className="mx-auto h-6 w-6 object-contain drop-shadow"
              />
              <p className="mt-1 text-sm font-black text-white">
                {doneZonesCount}/{totalZonesCount}
              </p>
              <p className="text-[9px] font-semibold text-white/70">Зоны</p>
            </div>
          </div>

          {/* Boosters Inventory Strip */}
          <div className="game-stat-tile grid grid-cols-3 gap-2 rounded-2xl p-2.5 text-center">
            <div className="flex items-center justify-center gap-1.5">
              <img src="/assets/ui/icon_hammer.png" alt="Молоток" className="h-5 w-5 object-contain" />
              <span className="text-xs font-black text-white">×{profile.boosters_json.hammer ?? 0}</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <img src="/assets/ui/icon_glove.png" alt="Перчатка" className="h-5 w-5 object-contain" />
              <span className="text-xs font-black text-white">×{profile.boosters_json.glove ?? 0}</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <img src="/assets/ui/icon_shuffle.png" alt="Микс" className="h-5 w-5 object-contain" />
              <span className="text-xs font-black text-white">×{profile.boosters_json.shuffle ?? 0}</span>
            </div>
          </div>

          {/* Sound, Music & Haptics Controls */}
          <div className="space-y-2">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#F6D28B]">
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
                  className={`flex flex-col items-center gap-1 rounded-2xl py-2.5 text-xs font-black transition-all ${
                    active
                      ? 'game-btn-blue'
                      : 'game-stat-tile text-white/60 opacity-80'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  <span className="text-[9px] opacity-90">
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
              <span>Проверить звук и вибро</span>
            </button>

            {testToast && (
              <p className="rounded-xl bg-emerald-500/20 px-3 py-2 text-center text-[10px] font-semibold text-emerald-200">
                {testToast}
              </p>
            )}
          </div>

          {/* Cloud Save Status */}
          <div className="game-stat-tile flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5">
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
                <p className="truncate text-[10px] text-white/65">
                  {isTelegram
                    ? dbSchemaPending
                      ? 'Облако Telegram активно'
                      : 'Прогресс надёжно сохранён'
                    : 'Режим браузера · локальное сохранение'}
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
              className="game-btn-dock shrink-0 rounded-full p-2 text-[#F6D28B]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  syncStatus === 'syncing' ? 'animate-spin' : ''
                }`}
              />
            </button>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-[10px] text-white/65">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>STAR NEST · Космо-Дом Экипажа</span>
          </p>
        </div>
      </div>
    </div>
  );
};
