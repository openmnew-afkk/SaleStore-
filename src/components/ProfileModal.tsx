import React, { useState } from 'react';
import {
  Award,
  Cloud,
  Crown,
  Flame,
  Music,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { GameButton, GameModalFrame, GameSwitch } from './ui/GamePrimitives';
import { useGame } from '../context/GameContext';
import { HANDCRAFTED_LEVELS } from '../data/levels';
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
  const [musicVol, setMusicVol] = useState<number>(() =>
    Math.round(soundEngine.getMusicVolume() * 100)
  );
  const [sfxVol, setSfxVol] = useState<number>(() =>
    Math.round(soundEngine.getSfxVolume() * 100)
  );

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
  const levelPct = Math.min(
    100,
    Math.round(((profile.current_level - 1) / Math.max(1, HANDCRAFTED_LEVELS.length)) * 100)
  );
  const boostersTotal =
    (profile.boosters_json.hammer ?? 0) +
    (profile.boosters_json.glove ?? 0) +
    (profile.boosters_json.shuffle ?? 0);
  const boostersPct = Math.min(100, Math.round((boostersTotal / 12) * 100));

  const captainRank =
    profile.current_level >= 25 || doneZonesCount >= 18
      ? 'Адмирал STAR NEST'
      : profile.current_level >= 15 || doneZonesCount >= 10
      ? 'Командор Галактики'
      : profile.current_level >= 7 || doneZonesCount >= 4
      ? 'Звёздный Штурман'
      : 'Капитан Святилища';

  const syncLabel =
    syncStatus === 'syncing'
      ? 'Синхронизация облака...'
      : syncStatus === 'synced'
      ? `Облачное сохранение · v${profile.save_version}`
      : cloudSource === 'telegram_cloud'
      ? `Telegram Cloud · v${profile.save_version}`
      : `Локальный профиль · v${profile.save_version}`;

  const achievements = [
    {
      id: 'first_zone',
      label: 'Искра света',
      hint: '1+ зона',
      done: doneZonesCount >= 1,
      icon: Sparkles,
      color: 'text-violet-300',
    },
    {
      id: 'streak',
      label: 'Победный ход',
      hint: 'Ур. 3+',
      done: profile.current_level >= 3,
      icon: Flame,
      color: 'text-amber-300',
    },
    {
      id: 'rich',
      label: 'Магнат',
      hint: '500+ монет',
      done: profile.coins >= 500,
      icon: Trophy,
      color: 'text-emerald-300',
    },
    {
      id: 'architect',
      label: 'Архитектор',
      hint: '5+ зон',
      done: doneZonesCount >= 5,
      icon: Award,
      color: 'text-sky-300',
    },
  ];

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
    <GameModalFrame
      title="Профиль Капитана"
      subtitle="Прогресс, достижения, звук и облако"
      accent="emerald"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        {/* Captain Identity + Mini Progress Bars Card (reference-inspired) */}
        <div className="playrix-card-inset space-y-3 rounded-[22px] p-3.5">
          <div className="flex items-center gap-3">
            {user?.photo_url ? (
              <img
                src={user.photo_url}
                alt={displayName}
                className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-violet-400/70 shadow-lg"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-base font-bold text-white shadow-[0_0_20px_rgba(139,92,246,0.5)]">
                {initials || 'SN'}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-base font-bold text-white">
                  {displayName}
                </h2>
                {user?.role === 'admin' && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 text-[9px] font-bold text-amber-200 ring-1 ring-amber-300/40">
                    <Crown className="h-2.5 w-2.5" />
                    ADMIN
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-violet-300">
                {captainRank}
              </p>
              <p className="text-[11px] font-medium text-violet-200/65">
                {user?.username ? `@${user.username} · ` : ''}Уровень{' '}
                {profile.current_level} · {nextLifeCountdown || 'Жизни полные'}
              </p>
            </div>
          </div>

          {/* 3 Sleek Mini Progress Bars */}
          <div className="grid grid-cols-1 gap-2 pt-0.5">
            <div className="space-y-1">
              <div className="flex justify-between text-[10.5px] font-semibold">
                <span className="text-violet-100/85">Святилище ({doneZonesCount}/{totalZonesCount})</span>
                <span className="text-violet-300">{shipPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-500"
                  style={{ width: `${Math.max(4, shipPct)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-semibold">
                  <span className="text-violet-100/80">Уровни</span>
                  <span className="text-emerald-300">{levelPct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                    style={{ width: `${Math.max(6, levelPct)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-semibold">
                  <span className="text-violet-100/80">Бустеры</span>
                  <span className="text-amber-300">{boostersTotal}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400"
                    style={{ width: `${Math.max(8, boostersPct)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Achievements Row (matching reference bottom cards) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-white">Достижения</h3>
            <span className="text-[10.5px] font-medium text-violet-200/65">
              {achievements.filter((a) => a.done).length}/{achievements.length}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {achievements.map((ach) => {
              const Icon = ach.icon;
              return (
                <div
                  key={ach.id}
                  className={`playrix-card-inset flex flex-col items-center gap-1 rounded-2xl px-1.5 py-2.5 text-center ${
                    ach.done ? 'border-violet-400/40' : 'opacity-50'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${ach.color}`} />
                  <span className="line-clamp-1 text-[9px] font-bold text-white">
                    {ach.label}
                  </span>
                  <span className="text-[8px] font-medium text-violet-200/65">
                    {ach.hint}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Audio & Haptics Switches + Volume Sliders */}
        <div className="space-y-2.5">
          <div className="sn-card-inset space-y-3 rounded-2xl px-4 py-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5 text-white">
                  <img src="/assets/ui/icon_sound.png" alt="Звук" className="h-4 w-4 object-contain" />
                  Громкость эффектов
                </span>
                <span className="text-amber-200">{sfxVol}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sfxVol}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSfxVol(val);
                  soundEngine.setSfxVolume(val / 100);
                }}
                onPointerUp={() => {
                  soundEngine.unlock();
                  soundEngine.play('ui_click');
                }}
                aria-label="Громкость эффектов"
                className="game-slider"
                style={{
                  background: `linear-gradient(90deg, #38BDF8 0%, #A855F7 ${sfxVol}%, rgba(10,6,26,0.72) ${sfxVol}%)`,
                }}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5 text-white">
                  <img src="/assets/ui/icon_settings.png" alt="Музыка" className="h-4 w-4 object-contain" />
                  Громкость музыки
                </span>
                <span className="text-amber-200">{musicVol}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={musicVol}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMusicVol(val);
                  soundEngine.setMusicVolume(val / 100);
                }}
                aria-label="Громкость музыки"
                className="game-slider"
                style={{
                  background: `linear-gradient(90deg, #34D399 0%, #38BDF8 ${musicVol}%, rgba(10,6,26,0.72) ${musicVol}%)`,
                }}
              />
            </div>
          </div>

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
            variant="violet"
            onClick={handleTestFeedback}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold"
          >
            <Volume2 className="h-4 w-4" />
            <span>Проверить звук и вибро</span>
          </GameButton>

          {testToast && (
            <p className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-center text-[11px] font-semibold text-emerald-200">
              {testToast}
            </p>
          )}
        </div>

        {/* Cloud Save Card */}
        <div className="playrix-card-inset flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5">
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
              <p className="truncate text-[10px] font-medium text-violet-200/65">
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
            variant="glass"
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

        <p className="flex items-center justify-center gap-1 text-[10px] font-medium text-violet-200/60">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>STAR NEST · Звёздное Святилище</span>
        </p>
      </div>
    </GameModalFrame>
  );
};
