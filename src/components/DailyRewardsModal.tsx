import React, { useState } from 'react';
import { Check, Gift, Sparkles } from 'lucide-react';
import { GameButton, GameModalFrame } from './ui/GamePrimitives';
import {
  canClaimDaily,
  DAILY_REWARDS,
  SPIN_SEGMENTS,
  type RetentionState,
  type RewardPayload,
} from '../lib/retentionState';
import { soundEngine } from '../game/soundEngine';

interface DailyRewardsModalProps {
  retention: RetentionState;
  onClaimDaily: (reward: RewardPayload) => void;
  onConsumeSpin: (reward: RewardPayload) => void;
  onClose: () => void;
}

function describeArcPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const rad = Math.PI / 180;
  const x1 = cx + r * Math.cos((startDeg - 90) * rad);
  const y1 = cy + r * Math.sin((startDeg - 90) * rad);
  const x2 = cx + r * Math.cos((endDeg - 90) * rad);
  const y2 = cy + r * Math.sin((endDeg - 90) * rad);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

export const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({
  retention,
  onClaimDaily,
  onConsumeSpin,
  onClose,
}) => {
  const [tab, setTab] = useState<'daily' | 'spin'>(
    canClaimDaily(retention) ? 'daily' : 'spin'
  );
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const dailyReady = canClaimDaily(retention);
  const currentDay = retention.dailyDayIndex;
  const segAngle = 360 / SPIN_SEGMENTS.length;

  const handleClaim = () => {
    if (!dailyReady) return;
    const slot = DAILY_REWARDS[currentDay];
    soundEngine.unlock();
    soundEngine.play('win');
    onClaimDaily(slot.reward);
    setToast(`Получено: ${slot.title}`);
  };

  const handleSpin = () => {
    if (spinning || retention.freeSpins <= 0) return;
    soundEngine.unlock();
    soundEngine.play('ui_click');
    setSpinning(true);
    setToast(null);

    const winnerIdx = Math.floor(Math.random() * SPIN_SEGMENTS.length);
    const segment = SPIN_SEGMENTS[winnerIdx];
    // Align chosen segment center under top pointer (0 deg)
    const targetMod = 360 - (winnerIdx * segAngle + segAngle / 2);
    const baseNext = wheelAngle + 360 * 5;
    const aligned = baseNext + ((targetMod - (baseNext % 360) + 360) % 360);
    setWheelAngle(aligned);

    window.setTimeout(() => {
      setSpinning(false);
      soundEngine.play('renovate');
      onConsumeSpin(segment.reward);
      setToast(`Выигрыш: ${segment.label}`);
    }, 3850);
  };

  return (
    <GameModalFrame
      title="Подарки и Спин"
      subtitle="Заходи каждый день и крути Энерго-Спин"
      accent="emerald"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Glass Tab Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('daily');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-all ${
              tab === 'daily'
                ? 'bg-gradient-to-b from-violet-500 to-violet-700 text-white shadow-[0_6px_16px_-4px_rgba(124,58,237,0.75)]'
                : 'text-violet-200/70 hover:text-white'
            }`}
          >
            <Gift className="h-3.5 w-3.5" />
            <span>7 дней</span>
            {dailyReady && (
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('spin');
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-all ${
              tab === 'spin'
                ? 'bg-gradient-to-b from-violet-500 to-violet-700 text-white shadow-[0_6px_16px_-4px_rgba(124,58,237,0.75)]'
                : 'text-violet-200/70 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Энерго-Спин</span>
            {retention.freeSpins > 0 && (
              <span className="rounded-full bg-emerald-500/30 px-1.5 text-[10px] font-bold text-emerald-200">
                {retention.freeSpins}
              </span>
            )}
          </button>
        </div>

        {toast && (
          <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-center text-xs font-bold text-emerald-200">
            {toast}
          </div>
        )}

        {tab === 'daily' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              {DAILY_REWARDS.slice(0, 6).map((slot, idx) => {
                const isClaimed = idx < currentDay || (idx === currentDay && !dailyReady);
                const isToday = idx === currentDay && dailyReady;

                return (
                  <div
                    key={slot.day}
                    className={`playrix-card-inset relative flex flex-col items-center gap-1.5 rounded-[20px] p-3 text-center transition-all ${
                      isToday
                        ? 'border-emerald-400/80 shadow-[0_0_24px_rgba(52,211,153,0.4)] ring-1 ring-emerald-300/60'
                        : isClaimed
                        ? 'opacity-55'
                        : ''
                    }`}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider text-violet-200/70">
                      День {slot.day}
                    </span>
                    <img
                      src={slot.icon}
                      alt={slot.title}
                      className="h-10 w-10 object-contain drop-shadow"
                    />
                    <span className="text-[10.5px] font-bold leading-tight text-white">
                      {slot.title}
                    </span>
                    {isClaimed && (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Day 7 Grand Prize Card */}
            {(() => {
              const grand = DAILY_REWARDS[6];
              const isToday = currentDay === 6 && dailyReady;
              return (
                <div
                  className={`relative flex items-center gap-3.5 overflow-hidden rounded-[24px] border p-4 ${
                    isToday
                      ? 'border-amber-300/80 bg-gradient-to-r from-[#3B2172] via-[#2A1B5C] to-[#4A2545] shadow-[0_0_30px_rgba(251,191,36,0.35)]'
                      : 'border-amber-300/25 bg-gradient-to-r from-[#2D1C57]/85 to-[#1E1642]/90'
                  }`}
                >
                  <img
                    src={grand.icon}
                    alt={grand.title}
                    className="hero-podium-float h-14 w-14 shrink-0 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)]"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex rounded-full bg-amber-400/20 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-200 ring-1 ring-amber-300/40">
                      День 7 · {grand.badge}
                    </span>
                    <p className="mt-1 text-sm font-bold text-white">
                      {grand.title}
                    </p>
                  </div>
                </div>
              );
            })()}

            <GameButton
              type="button"
              variant={dailyReady ? 'green' : 'glass'}
              disabled={!dailyReady}
              onClick={handleClaim}
              className="flex h-12 w-full items-center justify-center gap-2 text-sm font-bold disabled:opacity-60"
            >
              <Gift className="h-4 w-4" />
              <span>
                {dailyReady
                  ? `Забрать подарок Дня ${currentDay + 1}`
                  : 'Подарок получен · Возвращайся завтра'}
              </span>
            </GameButton>
          </div>
        )}

        {tab === 'spin' && (
          <div className="flex flex-col items-center gap-4 pt-1">
            {/* Cosmic Fortune Wheel */}
            <div className="relative flex h-[236px] w-[236px] items-center justify-center">
              {/* Pointer triangle */}
              <div className="pointer-events-none absolute -top-2 z-20 h-0 w-0 border-x-[10px] border-t-[16px] border-x-transparent border-t-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]" />

              {/* Outer glowing ring */}
              <div className="absolute inset-0 rounded-full border-2 border-violet-300/50 shadow-[0_0_40px_rgba(139,92,246,0.45)]" />

              <svg
                viewBox="0 0 220 220"
                className="h-[224px] w-[224px] rounded-full"
                style={{
                  transform: `rotate(${wheelAngle}deg)`,
                  transition: spinning
                    ? 'transform 3.8s cubic-bezier(0.14, 0.85, 0.22, 1)'
                    : 'none',
                }}
              >
                {SPIN_SEGMENTS.map((seg, i) => {
                  const start = i * segAngle;
                  const end = start + segAngle;
                  const mid = (start + end) / 2;
                  const rad = (mid - 90) * (Math.PI / 180);
                  const tx = 110 + 68 * Math.cos(rad);
                  const ty = 110 + 68 * Math.sin(rad);
                  return (
                    <g key={seg.id}>
                      <path
                        d={describeArcPath(110, 110, 108, start, end)}
                        fill={seg.color}
                        stroke="rgba(255,255,255,0.28)"
                        strokeWidth="2"
                      />
                      <text
                        x={tx}
                        y={ty}
                        fill="#FFFFFF"
                        fontSize="12"
                        fontWeight="800"
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${mid}, ${tx}, ${ty})`}
                      >
                        {seg.shortLabel}
                      </text>
                    </g>
                  );
                })}
                <circle
                  cx="110"
                  cy="110"
                  r="24"
                  fill="#150E36"
                  stroke="#F6D28B"
                  strokeWidth="3"
                />
                <text
                  x="110"
                  y="112"
                  fill="#FDE68A"
                  fontSize="16"
                  fontWeight="900"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  ★
                </text>
              </svg>
            </div>

            <div className="w-full space-y-2 text-center">
              <p className="text-xs font-medium text-violet-200/75">
                {retention.freeSpins > 0
                  ? `Доступно бесплатных спинов: ${retention.freeSpins}`
                  : 'Новый спин даётся за каждые 3 победы или раз в день!'}
              </p>

              <GameButton
                type="button"
                variant={retention.freeSpins > 0 ? 'violet' : 'glass'}
                disabled={spinning || retention.freeSpins <= 0}
                onClick={handleSpin}
                className="flex h-12 w-full items-center justify-center gap-2 text-sm font-bold disabled:opacity-55"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {spinning
                    ? 'Крутится...'
                    : retention.freeSpins > 0
                    ? 'Крутить Энерго-Спин'
                    : 'Нет спинов'}
                </span>
              </GameButton>
            </div>
          </div>
        )}
      </div>
    </GameModalFrame>
  );
};
