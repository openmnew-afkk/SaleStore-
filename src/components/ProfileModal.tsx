import React, { useState } from 'react';
import { Crown, Music, RefreshCw, Smartphone, Volume2 } from 'lucide-react';
import { GameModalFrame, GameSwitch } from './ui/GamePrimitives';
import { useHeist } from '../context/HeistContext';
import { HEIST_LOCATIONS } from '../data/heistData';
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
  const { user, profile, heist, squadPower, syncStatus, updateSettings, syncNow } = useHeist();
  const [tab, setTab] = useState<'profile' | 'settings'>(initialTab);
  const [toast, setToast] = useState<string | null>(null);

  const displayName = user?.first_name || 'Босс';
  const portraitSrc = user?.photo_url || '/assets/neon/heroes/pip.png';
  const loc = HEIST_LOCATIONS[heist.locationIndex] ?? HEIST_LOCATIONS[0];

  return (
    <GameModalFrame
      title={tab === 'profile' ? 'ПРОФИЛЬ БОССА' : 'НАСТРОЙКИ'}
      accent={tab === 'profile' ? 'amber' : 'cyan'}
      onClose={onClose}
      maxWidthClass="max-w-[400px]"
    >
      <div className="space-y-3">
        <div className="nh-glass grid grid-cols-2 gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('profile');
            }}
            className={`rounded-xl py-2 text-xs font-black ${tab === 'profile' ? 'bg-amber-400 text-amber-950' : 'text-slate-300'}`}
          >
            Профиль
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('settings');
            }}
            className={`rounded-xl py-2 text-xs font-black ${tab === 'settings' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300'}`}
          >
            Настройки
          </button>
        </div>

        {tab === 'profile' && (
          <div className="space-y-3 text-center">
            <div className="relative flex flex-col items-center pt-1">
              <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-300 bg-[#120C30] p-1">
                <img src={portraitSrc} alt={displayName} className="h-full w-full rounded-full object-cover" />
                {user?.role === 'admin' && (
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-300 text-amber-950">
                    <Crown className="h-3.5 w-3.5 fill-current" />
                  </span>
                )}
              </div>
              <h3 className="mt-2 text-base font-black text-white">{displayName}</h3>
              <p className="text-[10.5px] font-bold text-cyan-200">{loc.name} · БМ {squadPower.toLocaleString('ru-RU')}</p>
            </div>

            <div className="nh-glass divide-y divide-white/10 rounded-2xl px-3.5 text-xs">
              <div className="flex justify-between py-2.5">
                <span className="font-bold text-slate-300">Всего спинов</span>
                <span className="font-black text-amber-200">{heist.totalSpins}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="font-bold text-slate-300">Джекпотов сорвано</span>
                <span className="font-black text-fuchsia-300">{heist.jackpotsHit}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="font-bold text-slate-300">Рейдов выиграно</span>
                <span className="font-black text-emerald-300">{heist.totalRaidsWon}</span>
              </div>
              <div className="flex justify-between py-2.5">
                <span className="font-bold text-slate-300">Звёздная пыль</span>
                <span className="font-black text-cyan-300">{heist.dust.toLocaleString('ru-RU')} ✨</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-2">
            <GameSwitch
              checked={profile.settings_json.sound}
              label="Звуки и слот SFX"
              icon={<Volume2 className="h-4 w-4 text-cyan-300" />}
              onToggle={() => updateSettings({ sound: !profile.settings_json.sound })}
            />
            <GameSwitch
              checked={profile.settings_json.music}
              label="Музыка"
              icon={<Music className="h-4 w-4 text-fuchsia-300" />}
              onToggle={() => updateSettings({ music: !profile.settings_json.music })}
            />
            <GameSwitch
              checked={profile.settings_json.haptics}
              label="Вибрация (Haptics)"
              icon={<Smartphone className="h-4 w-4 text-amber-300" />}
              onToggle={() => updateSettings({ haptics: !profile.settings_json.haptics })}
            />
          </div>
        )}

        {toast && <p className="text-center text-xs font-bold text-emerald-300">{toast}</p>}

        <button
          type="button"
          onClick={async () => {
            await syncNow();
            hapticNotification('success', profile.settings_json.haptics);
            setToast('Сохранение синхронизировано!');
            window.setTimeout(() => setToast(null), 1800);
          }}
          className="nh-glass flex h-10 w-full items-center justify-center gap-2 rounded-2xl text-xs font-black text-cyan-200"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Синхронизировать ({syncStatus})
        </button>
      </div>
    </GameModalFrame>
  );
};
