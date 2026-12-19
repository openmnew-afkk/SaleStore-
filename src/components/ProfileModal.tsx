import React, { useState } from 'react';
import { Crown, RefreshCw, ShieldCheck } from 'lucide-react';
import { GameModalFrame, GameSwitch } from './ui/GamePrimitives';
import { useGame } from '../context/GameContext';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact, hapticNotification } from '../lib/telegram';

interface ProfileModalProps {
  initialTab?: 'profile' | 'settings';
  winStreak?: number;
  onClose: () => void;
}

const CREW_ROW = [
  { id: 'kvint', name: 'Квинт', img: '/assets/characters/medallion_kvint.png' },
  { id: 'sola', name: 'Сола', img: '/assets/characters/medallion_sola.png' },
  { id: 'bron', name: 'Брон', img: '/assets/characters/medallion_bron.png' },
  { id: 'keks', name: 'Кекс', img: '/assets/characters/medallion_keks.png' },
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  initialTab = 'profile',
  winStreak = 0,
  onClose,
}) => {
  const {
    user,
    profile,
    isTelegram,
    syncStatus,
    cloudSource,
    dbSchemaPending,
    updateSettings,
    syncNow,
  } = useGame();

  const [tab, setTab] = useState<'profile' | 'settings'>(initialTab);
  const [testToast, setTestToast] = useState<string | null>(null);
  const [musicVol, setMusicVol] = useState<number>(() =>
    Math.round(soundEngine.getMusicVolume() * 100)
  );
  const [sfxVol, setSfxVol] = useState<number>(() =>
    Math.round(soundEngine.getSfxVolume() * 100)
  );

  const displayName = user?.first_name || 'Капитан';
  const portraitSrc = user?.photo_url || '/assets/characters/keks_celebrate.png';
  const winsApprox = Math.max(0, profile.current_level - 1);

  const syncLabel =
    syncStatus === 'syncing'
      ? 'Синхронизация...'
      : syncStatus === 'synced'
      ? `Облако · v${profile.save_version}`
      : cloudSource === 'telegram_cloud'
      ? `Telegram Cloud · v${profile.save_version}`
      : `Локальное · v${profile.save_version}`;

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

  const handleSaveCloud = () => {
    soundEngine.unlock();
    soundEngine.play('renovate');
    hapticNotification('success', true);
    void syncNow();
    setTestToast(
      isTelegram && !dbSchemaPending
        ? 'Прогресс сохранён в облаке!'
        : 'Прогресс сохранён!'
    );
    window.setTimeout(() => setTestToast(null), 2600);
  };

  return (
    <GameModalFrame
      title={tab === 'profile' ? 'ПРОФИЛЬ' : 'НАСТРОЙКИ'}
      accent={tab === 'profile' ? 'crimson' : 'cyan'}
      onClose={onClose}
      maxWidthClass="max-w-[400px]"
    >
      <div className="space-y-3">
        {/* Tab Switcher */}
        <div className="sn-card-inset grid grid-cols-2 gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('profile');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold ${
              tab === 'profile' ? 'sn-tab-gold' : 'text-cyan-100/75'
            }`}
          >
            <img src="/assets/ui/icon_trophy.png" alt="Профиль" className="h-4 w-4 object-contain" />
            <span>Профиль</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('settings');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold ${
              tab === 'settings' ? 'sn-tab-cyan' : 'text-cyan-100/75'
            }`}
          >
            <img src="/assets/ui/icon_settings.png" alt="Настройки" className="h-4 w-4 object-contain" />
            <span>Настройки</span>
          </button>
        </div>

        {/* === PHOTO 2 WINDOW 2: PROFILE === */}
        {tab === 'profile' && (
          <div className="space-y-3 text-center">
            {/* Golden-Winged Portrait Frame + Level Ribbon */}
            <div className="relative flex flex-col items-center pt-2">
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#F4C862] bg-gradient-to-b from-[#1F4A73] to-[#0E2440] p-1 shadow-[0_0_24px_rgba(244,200,98,0.45)]">
                <img
                  src={portraitSrc}
                  alt={displayName}
                  className="h-full w-full rounded-full object-cover"
                />
                {user?.role === 'admin' && (
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#FFF2B2] bg-amber-500 text-[#261202] shadow">
                    <Crown className="h-3.5 w-3.5 fill-current" />
                  </span>
                )}
              </div>
              <div className="sn-victory-ribbon -mt-3 px-4 py-0.5">
                <span className="text-[11px] font-black uppercase">
                  УР. {profile.current_level}
                </span>
              </div>
              <h3 className="mt-1.5 text-base font-black uppercase tracking-wide text-white">
                {displayName}
              </h3>
              {user?.username && (
                <p className="text-[10.5px] font-semibold text-cyan-200/75">
                  @{user.username}
                </p>
              )}
            </div>

            {/* Stat Rows (Wins / Stars / Best Streak) */}
            <div className="sn-card-inset divide-y divide-white/10 rounded-2xl px-3.5">
              <div className="flex items-center justify-between py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 font-black uppercase text-amber-100">
                  <img src="/assets/ui/icon_trophy.png" alt="Победы" className="h-5 w-5 object-contain" />
                  Победы
                </span>
                <span className="text-sm font-black text-white">{winsApprox}</span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 font-black uppercase text-amber-100">
                  <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-5 w-5 object-contain" />
                  Звёзды
                </span>
                <span className="text-sm font-black text-amber-200">{profile.stars}</span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 font-black uppercase text-amber-100">
                  <img src="/assets/ui/icon_streak.png" alt="Серия" className="h-5 w-5 object-contain" />
                  Серия
                </span>
                <span className="text-sm font-black text-orange-300">×{winStreak}</span>
              </div>
            </div>

            {/* Heroes Medallion Strip */}
            <div className="space-y-1.5">
              <p className="text-[10.5px] font-black uppercase tracking-widest text-amber-200/90">
                Герои
              </p>
              <div className="grid grid-cols-4 gap-2">
                {CREW_ROW.map((hero) => (
                  <div
                    key={hero.id}
                    className="sn-card-inset flex flex-col items-center gap-1 rounded-2xl p-1.5"
                  >
                    <img
                      src={hero.img}
                      alt={hero.name}
                      className="h-11 w-11 object-contain drop-shadow"
                    />
                    <span className="text-[9px] font-bold text-white">{hero.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* === PHOTO 2 WINDOW 1: SETTINGS === */}
        {tab === 'settings' && (
          <div className="space-y-2.5">
            <GameSwitch
              checked={profile.settings_json.sound}
              label="Звуковые эффекты"
              icon={<img src="/assets/ui/icon_sound.png" alt="Звук" className="h-5 w-5 object-contain" />}
              onToggle={() => handleToggleSetting('sound', !profile.settings_json.sound)}
            />
            <GameSwitch
              checked={profile.settings_json.music}
              label="Фоновая музыка"
              icon={<img src="/assets/ui/icon_music.png" alt="Музыка" className="h-5 w-5 object-contain" />}
              onToggle={() => handleToggleSetting('music', !profile.settings_json.music)}
            />
            <GameSwitch
              checked={profile.settings_json.haptics}
              label="Вибрация"
              icon={<img src="/assets/ui/icon_vibrate.png" alt="Вибро" className="h-5 w-5 object-contain" />}
              onToggle={() => handleToggleSetting('haptics', !profile.settings_json.haptics)}
            />

            {/* Volume Sliders */}
            <div className="sn-card-inset space-y-2.5 rounded-2xl px-4 py-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="text-cyan-100">Громкость эффектов</span>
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
                  className="game-slider"
                  style={{
                    background: `linear-gradient(90deg, #38BDF8 0%, #A855F7 ${sfxVol}%, rgba(10,6,26,0.72) ${sfxVol}%)`,
                  }}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="text-cyan-100">Громкость музыки</span>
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
                  className="game-slider"
                  style={{
                    background: `linear-gradient(90deg, #34D399 0%, #38BDF8 ${musicVol}%, rgba(10,6,26,0.72) ${musicVol}%)`,
                  }}
                />
              </div>
            </div>

            {testToast && (
              <p className="rounded-xl border border-emerald-300/45 bg-emerald-500/20 px-3 py-1.5 text-center text-[11px] font-bold text-emerald-100">
                {testToast}
              </p>
            )}

            {/* Bottom Dual Buttons (Exact Photo 2 Window 1: SUPPORT | SAVE PROGRESS) */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play('ui_click');
                  setTestToast('STAR NEST · Версия 2026');
                  window.setTimeout(() => setTestToast(null), 2400);
                }}
                className="sn-btn-blue flex h-10 items-center justify-center gap-1.5 text-[11px] uppercase"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Инфо
              </button>
              <button
                type="button"
                onClick={handleSaveCloud}
                className="sn-btn-gold flex h-10 items-center justify-center gap-1.5 text-[11px] uppercase"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
                Сохранить
              </button>
            </div>

            <p className="text-center text-[10px] font-semibold text-cyan-100/65">
              {syncLabel}
            </p>
          </div>
        )}
      </div>
    </GameModalFrame>
  );
};
