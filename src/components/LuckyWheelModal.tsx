import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Dices,
  Loader2,
  Share2,
  Ticket,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { fetchWheelStatusApi, spinWheelApi } from '../lib/api';
import { hapticImpact, hapticNotification } from '../lib/telegram';
import type { WheelStatusResponse } from '../types';

const SECTORS = [
  { index: 0, label: '0', chance: '45%', even: true },
  { index: 1, label: '+1', chance: '34%', even: false },
  { index: 2, label: '+2', chance: '12.5%', even: true },
  { index: 3, label: '+3', chance: '5.5%', even: false },
  { index: 4, label: '+4', chance: '2.2%', even: true },
  { index: 5, label: '+5', chance: '0.8%', even: false },
] as const;

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function sectorPath(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const s = polar(cx, cy, r, endAngle);
  const e = polar(cx, cy, r, startAngle);
  const large = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${s.x.toFixed(2)} ${s.y.toFixed(
    2
  )} A ${r} ${r} 0 ${large} 0 ${e.x.toFixed(2)} ${e.y.toFixed(2)} Z`;
}

export const LuckyWheelModal: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const {
    isWheelOpen,
    closeWheelModal,
    initData,
    selectedGiveawayId,
    copyReferralLink,
    shareGiveawayReferral,
    refreshUserProfile,
    refreshGiveaways,
    showToast,
  } = useApp();

  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';

  const [status, setStatus] = useState<WheelStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [lastReward, setLastReward] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [pointerKick, setPointerKick] = useState(false);
  const timersRef = useRef<number[]>([]);

  const confettiShards = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const dist = 80 + (i % 3) * 34;
        return {
          id: i,
          tx: `${Math.round(Math.cos(angle) * dist)}px`,
          ty: `${Math.round(Math.sin(angle) * dist - 18)}px`,
          color:
            i % 3 === 0 ? '#60A5FA' : i % 3 === 1 ? '#A855F7' : '#FBBF24',
        };
      }),
    []
  );

  const rimBulbs = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => {
        const pt = polar(150, 150, 134, idx * 30);
        return { idx, cx: pt.x, cy: pt.y };
      }),
    []
  );

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!isWheelOpen) {
      clearScheduledTimers();
      setShowConfetti(false);
      return;
    }
    setLastReward(null);
    setShowConfetti(false);
    if (!initData) {
      setStatus({
        ok: true,
        referralsCount: 0,
        referralsPerSpin: 1,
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

    return clearScheduledTimers;
  }, [initData, isWheelOpen]);

  if (!isWheelOpen) return null;

  const referralsCount = status?.referralsCount ?? 0;
  const availableSpins = status?.availableSpins ?? 0;

  const runSpinHaptics = () => {
    const tickDelays = [
      120, 220, 330, 450, 580, 720, 880, 1060, 1270, 1510, 1790, 2120, 2500,
      2940, 3450, 4020,
    ];
    tickDelays.forEach((ms) => {
      const id = window.setTimeout(() => {
        hapticImpact('light');
        setPointerKick(true);
        const resetId = window.setTimeout(() => setPointerKick(false), 90);
        timersRef.current.push(resetId);
      }, ms);
      timersRef.current.push(id);
    });
  };

  const handleSpin = async () => {
    if (isSpinning) return;
    if (!initData) {
      showToast('Откройте приложение в Telegram, чтобы крутить рулетку', 'warning');
      return;
    }
    if (availableSpins <= 0) {
      showToast(
        'Пригласите друга по реферальной ссылке — 1 друг = 1 вращение!',
        'warning'
      );
      return;
    }

    clearScheduledTimers();
    setIsSpinning(true);
    setLastReward(null);
    setShowConfetti(false);
    hapticImpact('heavy');

    try {
      const result = await spinWheelApi(initData, selectedGiveawayId);
      runSpinHaptics();

      const sectorCenterAngle = result.sectorIndex * 60 + 30;
      const targetOffset = (360 - sectorCenterAngle) % 360;
      setRotationDeg((prev) => {
        const base = prev - (prev % 360);
        return base + 360 * 6 + targetOffset;
      });

      const doneId = window.setTimeout(() => {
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
          setShowConfetti(true);
          hapticNotification('success');
          showToast(`Получено +${result.rewardTickets} билет(а)!`, 'success');
        } else {
          hapticNotification('warning');
          showToast('В этот раз 0 — пригласите ещё друга и попробуйте снова!', 'info');
        }
        void refreshUserProfile();
        void refreshGiveaways();
      }, 4800);
      timersRef.current.push(doneId);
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
      aria-label="Рулетка удачи PRIZMA"
      className={`fixed inset-0 z-50 flex items-end justify-center p-3 backdrop-blur-md sm:items-center ${
        isLight ? 'bg-slate-900/35' : 'bg-black/70'
      }`}
    >
      <div
        className={`relative max-h-[93dvh] w-full max-w-[420px] overflow-y-auto overflow-x-hidden rounded-[30px] p-5 shadow-2xl no-scrollbar ${
          isLight
            ? 'bg-white text-[#181C3A]'
            : 'border border-white/10 bg-[#0E1328] text-white'
        }`}
      >
        {/* Soft Ambient Corner Glow inside Modal */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-2xl"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(139,92,246,0.18), rgba(96,165,250,0.14), transparent 72%)'
              : 'radial-gradient(circle, rgba(124,93,249,0.28), rgba(59,130,246,0.2), transparent 72%)',
          }}
        />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 shrink-0" />
            <div className="text-center">
              <h2 className="text-xl font-black tracking-tight">
                Рулетка удачи
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Испытай удачу и выиграй билеты
              </p>
            </div>
            <button
              type="button"
              onClick={closeWheelModal}
              aria-label="Закрыть рулетку"
              className="liquid-btn shrink-0 rounded-full p-2 text-[var(--text-secondary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Concept Luminous Vector Roulette Stage */}
          <div className="relative mx-auto my-4 flex h-[284px] w-[284px] items-center justify-center">
            {/* Soft Outer Halo */}
            <div
              className="wheel-aura-pulse pointer-events-none absolute inset-1 rounded-full blur-xl"
              style={{
                background: isLight
                  ? 'radial-gradient(circle, rgba(123,92,255,0.26), rgba(75,139,255,0.2), transparent 70%)'
                  : 'radial-gradient(circle, rgba(124,93,249,0.42), rgba(59,130,246,0.28), transparent 70%)',
              }}
            />

            {/* Floating Festive Confetti & Stars Accent Marks Around Wheel */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1 top-5 rotate-[-14deg] select-none text-lg opacity-85"
            >
              🎉
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2 top-6 rotate-12 select-none text-base opacity-80"
            >
              ✨
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-6 left-2 -rotate-12 select-none text-base opacity-75"
            >
              🎫
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-5 right-2 rotate-12 select-none text-base opacity-80"
            >
              🎊
            </span>

            {/* Translucent Crystal Top Pointer */}
            <div
              className={`absolute -top-1 left-1/2 z-30 -translate-x-1/2 transition-transform duration-100 ${
                pointerKick ? '-rotate-12 scale-110' : 'rotate-0 scale-100'
              }`}
            >
              <svg width="26" height="30" viewBox="0 0 26 30" fill="none">
                <path
                  d="M13 28L3.5 11.5C1.5 8 4 3 8.2 3H17.8C22 3 24.5 8 22.5 11.5L13 28Z"
                  fill={isLight ? '#7C5DF9' : '#A78BFA'}
                  fillOpacity="0.92"
                  stroke="#FFFFFF"
                  strokeOpacity="0.75"
                  strokeWidth="1.5"
                />
                <circle cx="13" cy="10" r="3" fill="#FFFFFF" fillOpacity="0.85" />
              </svg>
            </div>

            {/* Razor-Sharp Rotating Vector Wheel SVG */}
            <div
              className="relative z-10 h-[272px] w-[272px]"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: isSpinning
                  ? 'transform 4.7s cubic-bezier(0.12, 0.88, 0.16, 1)'
                  : 'none',
              }}
            >
              <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible">
                <defs>
                  <linearGradient id={`ring-${uid}`} x1="0" y1="0" x2="300" y2="300" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#5AA2FF" />
                    <stop offset="50%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#C084FC" />
                  </linearGradient>
                  <radialGradient id={`hub-${uid}`} cx="38%" cy="32%" r="70%">
                    <stop offset="0%" stopColor="#93C5FD" />
                    <stop offset="45%" stopColor="#7C5DF9" />
                    <stop offset="100%" stopColor="#4F46E5" />
                  </radialGradient>
                </defs>

                {/* Luminous Neon Outer Rim */}
                <circle
                  cx="150"
                  cy="150"
                  r="142"
                  fill={`url(#ring-${uid})`}
                />
                <circle
                  cx="150"
                  cy="150"
                  r="124"
                  fill={isLight ? '#FFFFFF' : '#121833'}
                />

                {/* 6 Clean Sectors Aligned 100% with sectorIndex 0..5 */}
                {SECTORS.map((sec) => {
                  const start = sec.index * 60;
                  const end = start + 60;
                  const mid = start + 30;
                  const numPos = polar(150, 150, 96, mid);
                  const ticketPos = polar(150, 150, 62, mid);

                  const sectorFill = isLight
                    ? sec.index === 5
                      ? '#F5F0FF'
                      : sec.even
                      ? '#FFFFFF'
                      : '#ECEAFF'
                    : sec.index === 5
                    ? '#352468'
                    : sec.even
                    ? '#171E3D'
                    : '#241E52';

                  const strokeCol = isLight
                    ? 'rgba(139, 92, 246, 0.28)'
                    : 'rgba(167, 139, 250, 0.25)';

                  return (
                    <g key={sec.index}>
                      <path
                        d={sectorPath(150, 150, 123, start, end)}
                        fill={sectorFill}
                        stroke={strokeCol}
                        strokeWidth="1.5"
                      />

                      {/* Faint Ticket Watermark Icon in Sector */}
                      <g
                        transform={`translate(${ticketPos.x.toFixed(
                          1
                        )}, ${ticketPos.y.toFixed(1)}) rotate(${mid})`}
                        opacity={isLight ? 0.28 : 0.35}
                      >
                        <rect
                          x="-13"
                          y="-9"
                          width="26"
                          height="18"
                          rx="4"
                          fill={sec.index === 5 ? '#F59E0B' : '#8B5CF6'}
                          fillOpacity="0.22"
                          stroke={sec.index === 5 ? '#F59E0B' : '#7C5DF9'}
                          strokeWidth="1.4"
                        />
                        <line
                          x1="-3"
                          y1="-7"
                          x2="-3"
                          y2="7"
                          stroke={sec.index === 5 ? '#F59E0B' : '#7C5DF9'}
                          strokeWidth="1.2"
                          strokeDasharray="2 2"
                        />
                      </g>

                      {/* Crisp Number Label */}
                      <text
                        x={numPos.x}
                        y={numPos.y}
                        fill={
                          sec.index === 5
                            ? isLight
                              ? '#B45309'
                              : '#FDE68A'
                            : isLight
                            ? '#1E244D'
                            : '#F8FAFC'
                        }
                        fontSize="19"
                        fontWeight="900"
                        textAnchor="middle"
                        dominantBaseline="central"
                        transform={`rotate(${mid}, ${numPos.x}, ${numPos.y})`}
                      >
                        {sec.label}
                      </text>
                    </g>
                  );
                })}

                {/* 12 Pearl Rim Bulbs */}
                {rimBulbs.map((b) => (
                  <circle
                    key={b.idx}
                    cx={b.cx}
                    cy={b.cy}
                    r="4.2"
                    fill="#FFFFFF"
                    fillOpacity="0.92"
                    stroke="rgba(124,93,249,0.35)"
                    strokeWidth="1"
                  />
                ))}

                {/* Glossy Center Star Orb */}
                <circle
                  cx="150"
                  cy="150"
                  r="31"
                  fill={isLight ? '#FFFFFF' : '#1E2547'}
                />
                <circle
                  cx="150"
                  cy="150"
                  r="25"
                  fill={`url(#hub-${uid})`}
                />
                <path
                  d="M150 137L153.6 144.8L162 145.9L155.8 151.7L157.4 160L150 155.9L142.6 160L144.2 151.7L138 145.9L146.4 144.8L150 137Z"
                  fill="#FFFFFF"
                  fillOpacity="0.95"
                />
              </svg>
            </div>

            {showConfetti && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                {confettiShards.map((shard) => (
                  <span
                    key={shard.id}
                    className="confetti-shard absolute h-2.5 w-2.5 rounded-sm"
                    style={
                      {
                        backgroundColor: shard.color,
                        '--tx': shard.tx,
                        '--ty': shard.ty,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            )}
          </div>

          {/* Remaining Spins Counter */}
          <p className="text-center text-xs font-bold text-[var(--text-secondary)]">
            Спинов осталось:{' '}
            <span className="text-sm font-black text-[var(--text-primary)]">
              {loadingStatus ? '...' : availableSpins}
            </span>
            <span className="mx-1.5 opacity-40">·</span>
            Друзей: <span className="font-bold">{referralsCount}</span>
          </p>

          {/* Main Luminous Spin Pill CTA */}
          <button
            type="button"
            disabled={isSpinning || loadingStatus}
            onClick={() => void handleSpin()}
            className="liquid-btn-accent mt-3 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-extrabold disabled:opacity-55"
          >
            {isSpinning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Dices className="h-4 w-4" />
            )}
            <span>
              {isSpinning ? 'Крутим рулетку...' : 'Крутить рулетку'}
            </span>
          </button>

          {/* Concept Soft Reward Banner */}
          {lastReward !== null && (
            <div
              className={`mt-3 flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold ${
                lastReward > 0
                  ? isLight
                    ? 'bg-gradient-to-r from-[#EEF2FF] via-[#F3E8FF] to-[#FEF3C7] text-[#312E81]'
                    : 'bg-gradient-to-r from-indigo-950/90 via-violet-950/90 to-amber-950/70 text-white'
                  : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
              }`}
            >
              <Ticket className="h-4 w-4 text-[#7B5CFF]" />
              <span>
                {lastReward > 0
                  ? `Получено +${lastReward} билет(а)! 🎉`
                  : 'Выпало 0 — пригласите друга для новой попытки!'}
              </span>
            </div>
          )}

          {/* 1 Invited Friend = 1 Spin Rule Card */}
          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-[var(--bg-input)] p-3 text-[11px] leading-snug text-[var(--text-secondary)]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <p>
              <strong className="text-[var(--text-primary)]">
                1 друг = 1 спин:
              </strong>{' '}
              отправьте ссылку другу — как только он подпишется на каналы и
              подтвердит участие, вам сразу начислится 1 вращение.
            </p>
          </div>

          {/* Rare Drop Chances */}
          <div className="mt-2.5 grid grid-cols-6 gap-1">
            {SECTORS.map((s) => (
              <div
                key={s.index}
                className="flex flex-col items-center rounded-xl bg-[var(--bg-input)] py-1.5 text-[10px]"
              >
                <span className="font-extrabold text-[var(--text-primary)]">
                  {s.label}
                </span>
                <span className="text-[9px] text-[var(--text-secondary)]">
                  {s.chance}
                </span>
              </div>
            ))}
          </div>

          {/* Share & Copy Actions */}
          <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
            <button
              type="button"
              onClick={() => shareGiveawayReferral(selectedGiveawayId ?? undefined)}
              className="liquid-btn flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold"
            >
              <Share2 className="h-3.5 w-3.5 text-[#7B5CFF]" />
              <span>Пригласить друга (+1 спин)</span>
            </button>

            <button
              type="button"
              onClick={() => void copyReferralLink(selectedGiveawayId ?? undefined)}
              aria-label="Скопировать реферальную ссылку"
              className="liquid-btn flex items-center justify-center rounded-full px-4 py-2.5"
            >
              <Copy className="h-4 w-4 text-[#7B5CFF]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
