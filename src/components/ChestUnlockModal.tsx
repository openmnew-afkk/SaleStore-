import React from 'react';
import { GameModalFrame } from './ui/GamePrimitives';
import { soundEngine } from '../game/soundEngine';

interface ChestUnlockModalProps {
  chestWins: number;
  onOpenChest: () => void;
  onClose: () => void;
}

export const ChestUnlockModal: React.FC<ChestUnlockModalProps> = ({
  chestWins,
  onOpenChest,
  onClose,
}) => {
  const ready = chestWins >= 3;
  const pct = Math.min(100, Math.round((chestWins / 3) * 100));

  return (
    <GameModalFrame
      title="СУНДУК ПОБЕД"
      subtitle={ready ? 'Награда готова к открытию!' : 'Пройди 3 уровня, чтобы открыть клад'}
      accent="amber"
      onClose={onClose}
      maxWidthClass="max-w-[350px]"
    >
      <div className="relative space-y-4 py-1 text-center">
        {/* Radiant Starburst Behind Chest */}
        <div className="star-ray-burst pointer-events-none absolute left-1/2 top-16 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full" />

        {/* Floating Reward Chips (Photo 2 Window 4!) */}
        <div className="relative z-10 flex items-end justify-center gap-4 pt-1">
          <div className="flex flex-col items-center">
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-10 w-10 object-contain drop-shadow" />
            <span className="text-[11px] font-black text-amber-200">+220</span>
          </div>
          <div className="-mb-1 flex flex-col items-center">
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-11 w-11 object-contain drop-shadow" />
            <span className="text-[11px] font-black text-violet-200">+1 ★</span>
          </div>
          <div className="flex flex-col items-center">
            <img src="/assets/match3/star_booster_rocket.png" alt="Бустер" className="h-10 w-10 object-contain drop-shadow" />
            <span className="text-[11px] font-black text-cyan-200">+1 Молот</span>
          </div>
        </div>

        {/* Overflowing Golden Treasure Chest */}
        <img
          src="/assets/ui/chest_open_gold.png"
          alt="Сундук побед"
          className={`relative z-10 mx-auto h-40 w-40 object-contain drop-shadow-[0_14px_26px_rgba(251,191,36,0.45)] ${
            ready ? 'hero-podium-float' : 'opacity-85 saturate-75'
          }`}
        />

        {/* Progress Bar */}
        <div className="sn-card-inset space-y-1.5 rounded-2xl p-3">
          <div className="flex justify-between text-[11px] font-black">
            <span className="text-cyan-100">Прогресс побед</span>
            <span className="text-amber-200">{Math.min(3, chestWins)} / 3</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full border border-[#E5B95C]/55 bg-[#07162A]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] via-[#34D399] to-[#FACC15] transition-all duration-500"
              style={{ width: `${Math.max(6, pct)}%` }}
            />
          </div>
          <p className="text-[10px] font-semibold text-amber-100/80">
            +1 бесплатный спин колеса в подарок!
          </p>
        </div>

        {/* Open CTA */}
        {ready ? (
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('win');
              onOpenChest();
              onClose();
            }}
            aria-label="Забрать награду из сундука"
            className="sn-btn-img mx-auto flex w-full justify-center"
          >
            <img
              src="/assets/ui/btn_ru_claim.png"
              alt="ЗАБРАТЬ"
              className="h-12 w-auto object-contain"
            />
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="sn-btn-green flex h-11 w-full items-center justify-center text-xs uppercase opacity-55"
          >
            Осталось побед: {Math.max(0, 3 - chestWins)}
          </button>
        )}
      </div>
    </GameModalFrame>
  );
};
