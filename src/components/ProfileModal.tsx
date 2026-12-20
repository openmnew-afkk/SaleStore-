import React, { useState } from 'react';
import { Crown, RefreshCw } from 'lucide-react';
import { GameModalFrame, GameSwitch } from './ui/GamePrimitives';
import { useRpg } from '../context/RpgContext';
import { HERO_ORDER } from '../data/rpgHeroes';
import { soundEngine } from '../game/soundEngine';
import { hapticNotification } from '../lib/telegram';

interface ProfileModalProps {
  initialTab?: 'profile' | 'settings';
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  initialTab = 'profile',
  onClose,
}) => {
  const { user, profile, rpg, squadPower, syncStatus, updateSettings, syncNow } = useRpg();
  const [tab, setTab] = useState<'profile' | 'settings'>(initialTab);
  const [toast, setToast] = useState<string | null>(null);

  const displayName = user?.first_name || 'Капитан';
  const portraitSrc = user?.photo_url || '/assets/characters/medallion_keks.png';
  const totalSkins = HERO_ORDER.reduce((s, id) => s + (rpg.unlockedSkins[id]?.length || 0), 0);

  return (
    <GameModalFrame
      title={tab === 'profile' ? 'ПРОФИЛЬ ГЕРОЯ' : 'НАСТРОЙКИ'}
      accent={tab === 'profile' ? 'crimson' : 'cyan'}
      onClose={onClose}
      maxWidthClass="max-w-[400px]"
    >
      <div className="space-y-3">
        <div className="sn-card-inset grid grid-cols-2 gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('profile');
            }}
            className={`py-2 text-xs font-extrabold ${tab === 'profile' ? 'sn-tab-gold' : 'text-[#B6C8EA]'}`}
          >
            Профиль
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('settings');
            }}
            className={`py-2 text-xs font-extrabold ${tab === 'settings' ? 'sn-tab-cyan' : 'text-[#B6C8EA]'}`}
          >
            Настройки
          </button>
        </div>

        {tab === 'profile' && (
          <div className="space-y-3 text-center">
            <div className="relative flex flex-col items-center pt-1">
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#E5B95C] bg-[#0E2440] p-1">
                <img src={portraitSrc} alt={displayName} className="h-full w-full rounded-full object-cover" />
                {user?.role === 'admin' && (
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-[#261202]">
                    <Crown className="h-3.5 w-3.5 fill-current" />
                  </span>
                )}
              </div>
              <div className="sn-victory-ribbon -mt-3 px-4 py-0.5">
                <span className="text-[11px] font-black uppercase">Этап {profile.current_level} / 40</span>
              </div>
              <h3 className="mt-1.5 text-base font-black text-white">{displayName}</h3>
            </div>

            <div className="sn-card-inset divide-y divide-white/10 rounded-2xl px-3.5 text-xs">
              <div className="flex justify-between py-2.5">
                <span className="font-bold text-[#B6C8EA]">Мощь отряда (БМ)</span>
                <span className="font-black text-[#5CE7FF]">{squadPower.toLocaleString('ru-RU')}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="font-bold text-[#B6C8EA]">Побед в боях</span>
                <span className="font-black text-white">{rpg.totalBattlesWon}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="font-bold text-[#B6C8EA]">Предметов в сумке</span>
                <span className="font-black text-[#FFF0B3]">{rpg.inventory.length}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="font-bold text-[#B6C8EA]">Открыто костюмов</span>
                <span className="font-black text-purple-300">{totalSkins}</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-2.5">
            <GameSwitch
              checked={profile.settings_json.sound}
              label="Звуковые эффекты"
              icon={<img src="/assets/ui/icon_sound.png" alt="" className="h-5 w-5 object-contain" />}
              onToggle={() => {
                const next = !profile.settings_json.sound;
                soundEngine.setSoundEnabled(next);
                updateSettings({ sound: next });
              }}
            />
            <GameSwitch
              checked={profile.settings_json.music}
              label="Фоновая музыка"
              icon={<img src="/assets/ui/icon_music.png" alt="" className="h-5 w-5 object-contain" />}
              onToggle={() => {
                const next = !profile.settings_json.music;
                soundEngine.setMusicEnabled(next);
                updateSettings({ music: next });
              }}
            />
            <GameSwitch
              checked={profile.settings_json.haptics}
              label="Вибрация"
              icon={<img src="/assets/ui/icon_vibrate.png" alt="" className="h-5 w-5 object-contain" />}
              onToggle={() => updateSettings({ haptics: !profile.settings_json.haptics })}
            />

            {toast && (
              <p className="rounded-xl bg-emerald-500/20 px-3 py-1.5 text-center text-xs font-bold text-emerald-100">
                {toast}
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                void syncNow();
                hapticNotification('success', true);
                setToast('Прогресс сохранён!');
                window.setTimeout(() => setToast(null), 2200);
              }}
              className="sn-btn-gold flex h-10 w-full items-center justify-center gap-1.5 text-xs uppercase"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
              Сохранить в облако
            </button>
          </div>
        )}
      </div>
    </GameModalFrame>
  );
};
