import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { GameModalFrame } from './ui/GamePrimitives';
import { useHeist } from '../context/HeistContext';
import { HEIST_DAILY_REWARDS } from '../data/heistData';
import { soundEngine } from '../game/soundEngine';

interface DailyRewardsModalProps {
  onClose: () => void;
}

export const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({ onClose }) => {
  const { heist, dailyReady, claimDailyReward } = useHeist();
  const [toast, setToast] = useState<string | null>(null);
  const currentDay = heist.dailyDayIndex;

  const handleClaim = () => {
    if (!dailyReady) return;
    soundEngine.unlock();
    const res = claimDailyReward();
    if (res.ok) {
      soundEngine.play('jackpot');
      setToast(`Получено: ${res.summary}`);
    }
  };

  return (
    <GameModalFrame
      title="ЕЖЕДНЕВНЫЙ КУШ"
      subtitle="Заходи каждый день за энергией, пылью и кристаллами!"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3">
        {toast && (
          <div className="rounded-2xl border border-emerald-300/55 bg-emerald-500/20 px-4 py-2 text-center text-xs font-bold text-emerald-100">
            {toast}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          {HEIST_DAILY_REWARDS.slice(0, 6).map((slot, idx) => {
            const isClaimed = idx < currentDay || (idx === currentDay && !dailyReady);
            const isToday = idx === currentDay && dailyReady;
            return (
              <div
                key={slot.day}
                className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 px-2 py-2.5 text-center ${
                  isToday
                    ? 'border-amber-300 bg-amber-500/25 shadow-[0_0_18px_rgba(250,204,21,0.45)]'
                    : isClaimed
                    ? 'border-white/15 bg-black/35 opacity-60'
                    : 'border-white/20 bg-white/5'
                }`}
              >
                <span className="text-[9.5px] font-black uppercase text-amber-200">День {slot.day}</span>
                <img src={slot.icon} alt={slot.title} className="h-10 w-10 object-contain" />
                <span className="line-clamp-2 text-[9px] font-bold text-white">{slot.title}</span>
                {isClaimed && (
                  <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {(() => {
          const grand = HEIST_DAILY_REWARDS[6];
          const isToday = currentDay === 6 && dailyReady;
          return (
            <div
              className={`flex flex-col items-center gap-1 rounded-2xl border-2 px-4 py-3 text-center ${
                isToday ? 'border-amber-300 bg-amber-500/25' : 'border-fuchsia-400/50 bg-fuchsia-500/15'
              }`}
            >
              <span className="text-[10px] font-black uppercase text-amber-200">День 7 · МЕГА КУШ</span>
              <img src={grand.icon} alt={grand.title} className="h-14 w-14 object-contain" />
              <p className="text-xs font-black text-white">{grand.title}</p>
            </div>
          );
        })()}

        {dailyReady ? (
          <button type="button" onClick={handleClaim} className="nh-btn-spin h-12 w-full text-sm uppercase">
            ЗАБРАТЬ НАГРАДУ!
          </button>
        ) : (
          <p className="text-center text-xs font-bold text-emerald-300">Сегодня уже получено — возвращайся завтра!</p>
        )}
      </div>
    </GameModalFrame>
  );
};
