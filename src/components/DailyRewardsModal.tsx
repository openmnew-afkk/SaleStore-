import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { GameModalFrame } from './ui/GamePrimitives';
import { useRpg } from '../context/RpgContext';
import { DAILY_LOGIN_REWARDS } from '../data/rpgItems';
import { soundEngine } from '../game/soundEngine';

interface DailyRewardsModalProps {
  onClose: () => void;
}

export const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({ onClose }) => {
  const { rpg, dailyReady, claimDailyReward } = useRpg();
  const [toast, setToast] = useState<string | null>(null);
  const currentDay = rpg.dailyDayIndex;

  const handleClaim = () => {
    if (!dailyReady) return;
    soundEngine.unlock();
    const res = claimDailyReward();
    if (res.ok) {
      soundEngine.play('win');
      setToast(`Получено: ${res.summary}`);
    }
  };

  return (
    <GameModalFrame
      title="ЕЖЕДНЕВНЫЕ НАГРАДЫ"
      subtitle="Заходи каждый день за золотом, билетами и эпическим шмотом!"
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
          {DAILY_LOGIN_REWARDS.slice(0, 6).map((slot, idx) => {
            const isClaimed = idx < currentDay || (idx === currentDay && !dailyReady);
            const isToday = idx === currentDay && dailyReady;
            return (
              <div
                key={slot.day}
                className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 px-2 py-2.5 text-center ${
                  isToday
                    ? 'border-[#FFF0B3] bg-gradient-to-b from-[#664B22] to-[#1D3554] shadow-[0_0_20px_rgba(229,185,92,0.55)]'
                    : isClaimed
                    ? 'border-[#E5B95C]/30 bg-[#122640]/70 opacity-60'
                    : 'border-[#E5B95C]/50 bg-[#182C4F]/85'
                }`}
              >
                <span className="text-[9.5px] font-black uppercase text-[#FFF0B3]">День {slot.day}</span>
                <img src={slot.icon} alt={slot.title} className="h-10 w-10 object-contain" />
                <span className="line-clamp-2 text-[9.5px] font-bold text-white">{slot.title}</span>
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
          const grand = DAILY_LOGIN_REWARDS[6];
          const isToday = currentDay === 6 && dailyReady;
          return (
            <div
              className={`flex flex-col items-center gap-1 rounded-2xl border-2 px-4 py-3 text-center ${
                isToday
                  ? 'border-[#FFF0B3] bg-gradient-to-b from-[#664B22] to-[#1D3554] shadow-[0_0_24px_rgba(229,185,92,0.6)]'
                  : 'border-[#E5B95C]/70 bg-[#1A2D54]/90'
              }`}
            >
              <span className="text-[10px] font-black uppercase tracking-wider text-[#FFF0B3]">
                День 7 · Гранд-Награда
              </span>
              <img src={grand.icon} alt={grand.title} className="hero-podium-float h-14 w-14 object-contain" />
              <p className="text-xs font-black text-white">{grand.title}</p>
            </div>
          );
        })()}

        {dailyReady ? (
          <button type="button" onClick={handleClaim} className="sn-btn-img mx-auto flex w-full justify-center">
            <img src="/assets/ui/btn_ru_claim.png" alt="ЗАБРАТЬ" className="h-12 w-auto object-contain" />
          </button>
        ) : (
          <button type="button" disabled className="sn-btn-gold flex h-11 w-full items-center justify-center text-xs uppercase opacity-55">
            Получено · Приходи завтра
          </button>
        )}
      </div>
    </GameModalFrame>
  );
};
