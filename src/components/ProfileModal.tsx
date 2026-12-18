import React, { useState } from 'react';
import {
  Cloud,
  Crown,
  Music,
  RefreshCw,
  ShieldCheck,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { GameButton, GameModalFrame, GameSwitch } from './ui/GamePrimitives';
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
  const shipPct = Math.round(
    (doneZonesCount / Math.max(1, totalZonesCount)) * 100
  );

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
    setTestToast('Звук и вибрация работают!');
    window.setTimeout(() => setTestToast(null), 3000);
  };

  return (
    <GameModalFrame title="Профиль Капитана" onClose={onClose} maxWidthClass="max-w-[405px]">
      <div className="space-y-3">
        {/* Captain Identity Card */}
        <div className="playrix-card-inset space-y-2.5 rounded-2xl p-3">
          <div className="flex items-center gap-3">
            {user?.photo_url ? (
              <img
                src={user.photo_url}
                alt={displayName}
                className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-[#F59E0B] shadow"
              />
            ) : (
              <div className="playrix-square-btn flex h-14 w-14 shrink-0 items-center justify-center pb-0.5 text-base font-black text-[#FFF8DB]">
                {initials || 'SN'}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-base font-black text-[#2C1D48]">
                  {displayName}
                </h2>
                {user?.role === 'admin' && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-black text-[#3B1C03]">
                    <Crown className="h-2.5 w-2.5" />
                    ADMIN
                  </span>
                )}
              </div>
              <p className="text-xs font-extrabold text-[#B45309]">
                {captainRank}
              </p>
              <p className="text-[11px] font-bold text-[#6E5C8A]">
                {user?.username ? `@${user.username} · ` : ''}Уровень{' '}
                {profile.current_level}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#4A386B]">
              <span>Готовность корабля: {doneZonesCount}/{totalZonesCount}</span>
              <span className="text-[#B45309]">{shipPct}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border border-[#D8C2A2] bg-[#EBDDC2] p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-violet-500 transition-all duration-500"
                style={{ width: `${Math.max(5, shipPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Sculpted Resource Tiles */}
        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="playrix-card-inset rounded-2xl p-2">
            <img
              src="/assets/ui/icon_heart.png"
              alt="Жизни"
              className="mx-auto h-6 w-6 object-contain"
            />
            <p className="mt-1 text-sm font-black text-[#2C1D48]">
              {profile.lives}/5
            </p>
            <p className="text-[9px] font-bold text-[#6E5C8A]">
              {nextLifeCountdown || 'Полные'}
            </p>
          </div>

          <div className="playrix-card-inset rounded-2xl p-2">
            <img
              src="/assets/ui/icon_star.png"
              alt="Звёзды"
              className="mx-auto h-6 w-6 object-contain"
            />
            <p className="mt-1 text-sm font-black text-[#B45309]">
              {profile.stars}
            </p>
            <p className="text-[9px] font-bold text-[#6E5C8A]">Звёзды</p>
          </div>

          <div className="playrix-card-inset rounded-2xl p-2">
            <img
              src="/assets/ui/icon_coin.png"
              alt="Монеты"
              className="mx-auto h-6 w-6 object-contain"
            />
            <p className="mt-1 text-sm font-black text-[#2C1D48]">
              {profile.coins}
            </p>
            <p className="text-[9px] font-bold text-[#6E5C8A]">Монеты</p>
          </div>

          <div className="playrix-card-inset rounded-2xl p-2">
            <img
              src="/assets/ui/icon_hammer.png"
              alt="Ремонт"
              className="mx-auto h-6 w-6 object-contain"
            />
            <p className="mt-1 text-sm font-black text-[#2C1D48]">
              {doneZonesCount}/{totalZonesCount}
            </p>
            <p className="text-[9px] font-bold text-[#6E5C8A]">Зоны</p>
          </div>
        </div>

        {/* Boosters Strip */}
        <div className="playrix-card-inset grid grid-cols-3 gap-2 rounded-2xl p-2.5 text-center">
          <div className="flex items-center justify-center gap-1.5">
            <img src="/assets/ui/icon_hammer.png" alt="Молоток" className="h-5 w-5 object-contain" />
            <span className="text-xs font-black text-[#2C1D48]">
              ×{profile.boosters_json.hammer ?? 0}
            </span>
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <img src="/assets/ui/icon_glove.png" alt="Перчатка" className="h-5 w-5 object-contain" />
            <span className="text-xs font-black text-[#2C1D48]">
              ×{profile.boosters_json.glove ?? 0}
            </span>
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <img src="/assets/ui/icon_shuffle.png" alt="Микс" className="h-5 w-5 object-contain" />
            <span className="text-xs font-black text-[#2C1D48]">
              ×{profile.boosters_json.shuffle ?? 0}
            </span>
          </div>
        </div>

        {/* Chunky Playrix Audio & Haptics Switches */}
        <div className="space-y-2">
          <GameSwitch
            checked={profile.settings_json.sound}
            label="Звуковые эффекты"
            icon={<Volume2 className="h-4 w-4" />}
            onToggle={() =>
              handleToggleSetting('sound', !profile.settings_json.sound)
            }
          />
          <GameSwitch
            checked={profile.settings_json.music}
            label="Фоновая музыка"
            icon={<Music className="h-4 w-4" />}
            onToggle={() =>
              handleToggleSetting('music', !profile.settings_json.music)
            }
          />
          <GameSwitch
            checked={profile.settings_json.haptics}
            label="Виброотклик"
            icon={<Vibrate className="h-4 w-4" />}
            onToggle={() =>
              handleToggleSetting('haptics', !profile.settings_json.haptics)
            }
          />

          <GameButton
            type="button"
            variant="amber"
            onClick={handleTestFeedback}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-black"
          >
            <Volume2 className="h-4 w-4" />
            <span>Проверить звук и вибро</span>
          </GameButton>

          {testToast && (
            <p className="rounded-xl border border-emerald-300 bg-emerald-100 px-3 py-1.5 text-center text-[11px] font-extrabold text-emerald-800">
              {testToast}
            </p>
          )}
        </div>

        {/* Cloud Save Card */}
        <div className="playrix-card-inset flex items-center justify-between gap-2 rounded-2xl px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Cloud
              className={`h-4 w-4 shrink-0 ${
                syncStatus === 'synced' ? 'text-emerald-600' : 'text-sky-600'
              }`}
            />
            <div className="min-w-0">
              <p className="truncate text-[11px] font-black text-[#2C1D48]">
                {syncLabel}
              </p>
              <p className="truncate text-[10px] font-semibold text-[#6E5C8A]">
                {isTelegram
                  ? dbSchemaPending
                    ? 'Облако Telegram активно'
                    : 'Прогресс сохранён в облаке'
                  : 'Режим браузера · локальное сохранение'}
              </p>
            </div>
          </div>

          <GameButton
            type="button"
            variant="blue"
            onClick={() => {
              soundEngine.play('ui_click');
              void syncNow();
            }}
            aria-label="Синхронизировать"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                syncStatus === 'syncing' ? 'animate-spin' : ''
              }`}
            />
          </GameButton>
        </div>

        <p className="flex items-center justify-center gap-1 text-[10px] font-bold text-[#6E5C8A]">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>STAR NEST · Космо-Дом Экипажа</span>
        </p>
      </div>
    </GameModalFrame>
  );
};
