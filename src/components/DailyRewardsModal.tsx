import React, { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { GameModalFrame } from './ui/GamePrimitives';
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
      title="ЕЖЕДНЕВНЫЕ НАГРАДЫ"
      subtitle="Заходи каждый день и крути Энерго-Спин"
      accent="amber"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        {/* Ornate Tab Switcher */}
        <div className="sn-card-inset grid grid-cols-2 gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('daily');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold ${
              tab === 'daily'
                ? 'sn-tab-gold'
                : 'text-cyan-100/75 hover:text-white'
            }`}
          >
            <img src="/assets/ui/icon_calendar.png" alt="7 дней" className="h-4 w-4 object-contain" />
            <span>7 дней</span>
            {dailyReady && (
              <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_8px_#34D399]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setTab('spin');
            }}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-extrabold ${
              tab === 'spin'
                ? 'sn-tab-cyan'
                : 'text-cyan-100/75 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Энерго-Спин</span>
            {retention.freeSpins > 0 && (
              <span className="rounded-full bg-emerald-400 px-1.5 text-[10px] font-black text-[#052e16]">
                {retention.freeSpins}
              </span>
            )}
          </button>
        </div>

        {toast && (
          <div className="rounded-2xl border border-emerald-300/55 bg-emerald-500/20 px-4 py-2 text-center text-xs font-bold text-emerald-100">
            {toast}
          </div>
        )}

        {/* === PHOTO 4 WINDOW 3: 3x2 Grid + Wide Day 7 Chest + Gold CLAIM === */}
        {tab === 'daily' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {DAILY_REWARDS.slice(0, 6).map((slot, idx) => {
                const isClaimed =
                  idx < currentDay || (idx === currentDay && !dailyReady);
                const isToday = idx === currentDay && dailyReady;

                return (
                  <div
                    key={slot.day}
                    className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-3 text-center transition-all ${
                      isToday
                        ? 'border-[#FFE684] bg-gradient-to-b from-[#664B22]/90 via-[#383359]/92 to-[#1D3554]/92 shadow-[0_0_24px_rgba(250,204,21,0.55),inset_0_0_16px_rgba(253,224,71,0.28)]'
                        : isClaimed
                        ? 'border-[#E5B95C]/35 bg-[#122640]/70 opacity-60'
                        : 'border-[#E5B95C]/55 bg-gradient-to-b from-[#1E3B5C]/90 to-[#112440]/94'
                    }`}
                  >
                    <span
                      className={`text-[9.5px] font-black uppercase tracking-wider ${
                        isToday ? 'text-amber-200' : 'text-cyan-100/80'
                      }`}
                    >
                      ДЕНЬ {slot.day}
                    </span>
                    <img
                      src={slot.icon}
                      alt={slot.title}
                      className="h-11 w-11 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
                    />
                    <span className="line-clamp-1 text-[10px] font-extrabold text-white">
                      {slot.title}
                    </span>
                    {isClaimed && (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Wide Centered Day 7 Grand Chest Card */}
            {(() => {
              const grand = DAILY_REWARDS[6];
              const isToday = currentDay === 6 && dailyReady;
              return (
                <div
                  className={`relative mx-auto flex w-full max-w-[240px] flex-col items-center gap-1 rounded-2xl border-2 px-4 py-3 text-center ${
                    isToday
                      ? 'border-[#FFE684] bg-gradient-to-b from-[#664B22] to-[#1D3554] shadow-[0_0_28px_rgba(250,204,21,0.6)]'
                      : 'border-[#E5B95C]/75 bg-gradient-to-b from-[#1F3F64]/95 to-[#122642]/95'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-200">
                    ДЕНЬ 7 · {grand.badge}
                  </span>
                  <img
                    src={grand.icon}
                    alt={grand.title}
                    className="hero-podium-float h-16 w-16 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)]"
                  />
                  <p className="text-[10.5px] font-bold text-white">
                    {grand.title}
                  </p>
                </div>
              );
            })()}

            {dailyReady ? (
              <button
                type="button"
                onClick={handleClaim}
                aria-label="Забрать награду"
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
                className="sn-btn-gold flex h-11 w-full items-center justify-center gap-2 text-xs uppercase opacity-55"
              >
                Получено · Возвращайся завтра
              </button>
            )}
          </div>
        )}

        {tab === 'spin' && (
          <div className="flex flex-col items-center gap-4 pt-1">
            <div className="relative flex h-[230px] w-[230px] items-center justify-center">
              <div className="pointer-events-none absolute -top-2 z-20 h-0 w-0 border-x-[10px] border-t-[16px] border-x-transparent border-t-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
              <div className="absolute inset-0 rounded-full border-2 border-[#E5B95C] shadow-[0_0_32px_rgba(56,224,240,0.4)]" />
              <svg
                viewBox="0 0 220 220"
                className="h-[220px] w-[220px] rounded-full"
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
                        stroke="#F5D37B"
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
                  fill="#0D223A"
                  stroke="#F5D37B"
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
              <p className="text-xs font-medium text-cyan-100/80">
                {retention.freeSpins > 0
                  ? `Доступно бесплатных спинов: ${retention.freeSpins}`
                  : 'Новый спин даётся за каждые 3 победы или раз в день!'}
              </p>

              <button
                type="button"
                disabled={spinning || retention.freeSpins <= 0}
                onClick={handleSpin}
                className="sn-btn-gold flex h-12 w-full items-center justify-center gap-2 text-sm uppercase disabled:opacity-55"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {spinning
                    ? 'Крутится...'
                    : retention.freeSpins > 0
                    ? 'Крутить Энерго-Спин'
                    : 'Нет спинов'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </GameModalFrame>
  );
};
