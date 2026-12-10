import React, { useEffect, useState } from 'react';
import {
  Disc3,
  Loader2,
  Sparkles,
  Ticket,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fetchWheelStatusApi, spinWheelApi } from '../lib/api';
import { hapticImpact, hapticNotification } from '../lib/telegram';
import type { WheelStatusResponse } from '../types';

const SECTORS = [
  { index: 0, label: '0', sub: 'Мимо', chance: '45%', color: '#334155' },
  { index: 1, label: '+1', sub: 'билет', chance: '34%', color: '#2563EB' },
  { index: 2, label: '+2', sub: 'билета', chance: '12.5%', color: '#6D28D9' },
  { index: 3, label: '+3', sub: 'билета', chance: '5.5%', color: '#9333EA' },
  { index: 4, label: '+4', sub: 'билета', chance: '2.2%', color: '#0284C7' },
  { index: 5, label: '+5', sub: 'билетов', chance: '0.8%', color: '#D97706' },
] as const;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSectorPath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArc,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

export const LuckyWheelModal: React.FC = () => {
  const {
    isWheelOpen,
    closeWheelModal,
    initData,
    selectedGiveawayId,
    copyReferralLink,
    refreshUserProfile,
    refreshGiveaways,
    showToast,
  } = useApp();

  const [status, setStatus] = useState<WheelStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [lastReward, setLastReward] = useState<number | null>(null);

  useEffect(() => {
    if (!isWheelOpen) return;
    setLastReward(null);
    if (!initData) {
      setStatus({
        ok: true,
        referralsCount: 0,
        referralsPerSpin: 5,
        availableSpins: 0,
        totalSpinsUsed: 0,
        bonusTickets: 0,
      });
      return;
    }

    setLoadingStatus(true);
    void fetchWheelStatusApi(initData)
      .then((res) => setStatus(res))
      .catch(() => {
        // Fallback softly
      })
      .finally(() => setLoadingStatus(false));
  }, [initData, isWheelOpen]);

  if (!isWheelOpen) return null;

  const referralsCount = status?.referralsCount ?? 0;
  const perSpin = status?.referralsPerSpin ?? 5;
  const progressCount = referralsCount % perSpin;
  const availableSpins = status?.availableSpins ?? 0;

  const handleSpin = async () => {
    if (isSpinning) return;
    if (!initData) {
      showToast('Откройте приложение в Telegram, чтобы крутить рулетку', 'warning');
      return;
    }
    if (availableSpins <= 0) {
      showToast(
        `Пригласите ещё ${perSpin - progressCount} друзей для нового спина`,
        'warning'
      );
      return;
    }

    setIsSpinning(true);
    setLastReward(null);
    hapticImpact('medium');

    try {
      const result = await spinWheelApi(initData, selectedGiveawayId);
      const sectorCenterAngle = result.sectorIndex * 60 + 30;
      const targetOffset = (360 - sectorCenterAngle) % 360;
      setRotationDeg((prev) => {
        const base = prev - (prev % 360);
        return base + 360 * 5 + targetOffset;
      });

      window.setTimeout(() => {
        setIsSpinning(false);
        setLastReward(result.rewardTickets);
        setStatus((prev) =>
          prev
            ? {
                ...prev,
                availableSpins: result.availableSpins,
                bonusTickets: result.bonusTickets,
                totalSpinsUsed: prev.totalSpinsUsed + 1,
              }
            : null
        );
        if (result.rewardTickets > 0) {
          hapticNotification('success');
          showToast(
            `Выпало +${result.rewardTickets} билет(а)!`,
            'success'
          );
        } else {
          hapticNotification('warning');
          showToast('В этот раз 0 — удача совсем близко!', 'info');
        }
        void refreshUserProfile();
        void refreshGiveaways();
      }, 3900);
    } catch (err) {
      setIsSpinning(false);
      showToast(
        err instanceof Error ? err.message : 'Не удалось запустить рулетку',
        'warning'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Рулетка удачи"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
    >
      <div className="prism-card relative max-h-[92dvh] w-full max-w-[430px] overflow-y-auto rounded-3xl p-5 no-scrollbar">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="gold-chip flex h-9 w-9 items-center justify-center rounded-2xl text-[#B45309] dark:text-[#E8C4A2]">
              <Disc3 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">
                Рулетка удачи
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Выигрывайте от +1 до +5 билетов
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeWheelModal}
            aria-label="Закрыть рулетку"
            className="rounded-full bg-[var(--bg-input)] p-2 text-[var(--text-secondary)] active:scale-95 transition-transform"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Wheel Visual */}
        <div className="relative mx-auto my-5 flex h-64 w-64 items-center justify-center">
          {/* Top Pointer */}
          <div className="absolute -top-2 left-1/2 z-20 -translate-x-1/2">
            <div className="h-0 w-0 border-x-[10px] border-t-[18px] border-x-transparent border-t-[#E8C4A2] drop-shadow-[0_3px_8px_rgba(232,196,162,0.8)]" />
          </div>

          {/* Outer Luminous Ring */}
          <div className="orbital-ring-frame h-64 w-64 rounded-full p-[3px]">
            <div
              className="h-full w-full overflow-hidden rounded-full bg-[#0B1026]"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: isSpinning
                  ? 'transform 3.8s cubic-bezier(0.12, 0.85, 0.16, 1)'
                  : 'none',
              }}
            >
              <svg viewBox="0 0 200 200" className="h-full w-full">
                {SECTORS.map((sec) => {
                  const start = sec.index * 60;
                  const end = start + 60;
                  const mid = start + 30;
                  const textPos = polarToCartesian(100, 100, 66, mid);
                  return (
                    <g key={sec.index}>
                      <path
                        d={describeSectorPath(100, 100, 98, start, end)}
                        fill={sec.color}
                        stroke="rgba(255,255,255,0.24)"
                        strokeWidth="1.2"
                      />
                      <text
                        x={textPos.x}
                        y={textPos.y}
                        fill="#FFFFFF"
                        fontSize="16"
                        fontWeight="800"
                        textAnchor="middle"
                        dominantBaseline="central"
                        transform={`rotate(${mid}, ${textPos.x}, ${textPos.y})`}
                      >
                        {sec.label}
                      </text>
                    </g>
                  );
                })}
                <circle
                  cx="100"
                  cy="100"
                  r="20"
                  fill="#0B1026"
                  stroke="#E8C4A2"
                  strokeWidth="3"
                />
              </svg>
            </div>
          </div>

          <button
            type="button"
            disabled={isSpinning || loadingStatus}
            onClick={() => void handleSpin()}
            className="glow-cta absolute z-20 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#E8C4A2] text-[11px] font-extrabold uppercase tracking-tight active:scale-95 transition-transform disabled:opacity-60"
          >
            {isSpinning ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              'Круть'
            )}
          </button>
        </div>

        {/* Last Spin Banner */}
        {lastReward !== null && (
          <div
            className={`mb-3 rounded-2xl px-4 py-2.5 text-center text-xs font-bold ${
              lastReward > 0
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
            }`}
          >
            {lastReward > 0
              ? `Поздравляем! Вы получили +${lastReward} билет(а) на баланс`
              : 'Выпало 0 билетов — попробуйте ещё раз!'}
          </div>
        )}

        {/* Spins & Referral Progress */}
        <div className="space-y-2.5 rounded-2xl bg-[var(--bg-input)] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-secondary)]">
              Доступно вращений
            </span>
            <span className="inline-flex items-center gap-1 font-extrabold text-[#7C4DFF]">
              <Sparkles className="h-3.5 w-3.5" />
              {loadingStatus ? '...' : availableSpins}
            </span>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">
                Прогресс до нового спина (1 за {perSpin} друзей)
              </span>
              <span className="font-bold tabular-nums">
                {progressCount}/{perSpin}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-500/20">
              <div
                className="accent-pill h-full rounded-full transition-all duration-300"
                style={{ width: `${(progressCount / perSpin) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Drop Chances */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {SECTORS.map((s) => (
            <div
              key={s.index}
              className="flex items-center justify-between rounded-xl bg-[var(--bg-input)] px-2.5 py-1.5 text-[11px]"
            >
              <span className="inline-flex items-center gap-1 font-bold">
                <Ticket className="h-3 w-3 text-[#7C4DFF]" />
                {s.label}
              </span>
              <span className="text-[var(--text-secondary)]">{s.chance}</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void copyReferralLink()}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] py-3 text-xs font-bold active:scale-95 transition-transform"
          >
            <UserPlus className="h-4 w-4 text-[#7C4DFF]" />
            Позвать друзей
          </button>

          <button
            type="button"
            disabled={isSpinning || availableSpins <= 0}
            onClick={() => void handleSpin()}
            className="glow-cta flex items-center justify-center gap-1.5 rounded-2xl py-3 text-xs font-bold active:scale-95 transition-transform disabled:opacity-50"
          >
            <Disc3 className="h-4 w-4" />
            Крутить ({availableSpins})
          </button>
        </div>
      </div>
    </div>
  );
};
