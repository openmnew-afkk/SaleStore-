import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { fetchWheelStatusApi, spinWheelApi } from '../lib/api';
import { hapticImpact, hapticNotification } from '../lib/telegram';
import { DiceWheelIcon, TicketGlossIcon } from './AppIcons';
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
      Array.from({ length: 18 }, (_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const dist = 84 + (i % 3) * 34;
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
        isLight ? 'bg-slate-900/35' : 'bg-black/75'
      }`}
    >
      <div
        className={`relative max-h-[93dvh] w-full max-w-[420px] overflow-y-auto overflow-x-hidden rounded-[30px] p-5 shadow-2xl no-scrollbar ${
          isLight
            ? 'bg-gradient-to-b from-[#FFFFFF] via-[#FAF9FF] to-[#F4F2FF] text-[#181C3A]'
            : 'border border-white/10 bg-gradient-to-b from-[#131936] via-[#0E1328] to-[#0A0E1F] text-white'
        }`}
      >
        {/* Top Ambient Aura Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 left-1/2 h-60 w-64 -translate-x-1/2 rounded-full blur-2xl"
          style={{
            background: isLight
              ? 'radial-gradient(circle, rgba(139,92,246,0.22), rgba(96,165,250,0.16), transparent 72%)'
              : 'radial-gradient(circle, rgba(124,93,249,0.34), rgba(59,130,246,0.22), transparent 72%)',
          }}
        />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 shrink-0" />
            <div className="text-center">
              <h2 className="text-[22px] font-black tracking-tight">
                Рулетка удачи
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[var(--text-secondary)]">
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

          {/* 3D Glossy Roulette Stage Matching Concept Screen #4 */}
          <div className="relative mx-auto my-3.5 flex h-[292px] w-full max-w-[320px] items-center justify-center">
            {/* Soft Outer Halo */}
            <div
              className="wheel-aura-pulse pointer-events-none absolute inset-4 rounded-full blur-xl"
              style={{
                background: isLight
                  ? 'radial-gradient(circle, rgba(123,92,255,0.28), rgba(75,139,255,0.22), transparent 70%)'
                  : 'radial-gradient(circle, rgba(124,93,249,0.48), rgba(59,130,246,0.32), transparent 70%)',
              }}
            />

            {/* Custom 3D Glossy Celebratory Vector Props (Matching Screen #4) */}
            {/* Top-Left Party Popper Cone */}
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              className="pointer-events-none absolute left-1 top-5 h-11 w-11 -rotate-12 opacity-90 drop-shadow-sm"
            >
              <defs>
                <linearGradient id={`popL-${uid}`} x1="6" y1="38" x2="32" y2="14" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#FDE68A" />
                </linearGradient>
              </defs>
              <path d="M9 39L18 16L33 30L9 39Z" fill={`url(#popL-${uid})`} />
              <path d="M14 27L24 33" stroke="#A855F7" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="34" cy="14" r="2.2" fill="#8B5CF6" />
              <circle cx="39" cy="21" r="1.8" fill="#38BDF8" />
              <path d="M27 11L30 7" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
            </svg>

            {/* Top-Right Confetti Ribbons & Star */}
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              className="pointer-events-none absolute right-2 top-6 h-10 w-10 rotate-12 opacity-90"
            >
              <path
                d="M14 34C18 28 24 28 28 22C31 18 35 16 38 12"
                stroke="#A855F7"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M11 21C16 19 19 15 24 14"
                stroke="#60A5FA"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="34" cy="28" r="2.3" fill="#FBBF24" />
              <path d="M24 34L25 37L28 38L25 39L24 42L23 39L20 38L23 37L24 34Z" fill="#C084FC" />
            </svg>

            {/* Bottom-Left Floating Lilac Streamer & Sparkle */}
            <svg
              aria-hidden="true"
              viewBox="0 0 44 44"
              className="pointer-events-none absolute bottom-6 left-1 h-9 w-9 opacity-85"
            >
              <path
                d="M8 14C13 18 14 25 21 27C27 29 29 34 34 36"
                stroke="#8B5CF6"
                strokeWidth="2.8"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="29" cy="14" r="2.2" fill="#60A5FA" />
              <circle cx="14" cy="31" r="2" fill="#FBBF24" />
            </svg>

            {/* Bottom-Right Floating Golden Tickets */}
            <svg
              aria-hidden="true"
              viewBox="0 0 54 44"
              className="pointer-events-none absolute bottom-5 right-0 h-11 w-12 rotate-[-10deg] opacity-95 drop-shadow-sm"
            >
              <defs>
                <linearGradient id={`tktR-${uid}`} x1="6" y1="10" x2="46" y2="34" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
              </defs>
              <g transform="rotate(8 27 22)">
                <rect x="10" y="13" width="34" height="19" rx="4.5" fill={`url(#tktR-${uid})`} stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.2" />
                <line x1="21" y1="15" x2="21" y2="30" stroke="#B45309" strokeOpacity="0.45" strokeWidth="1.3" strokeDasharray="2.2 2.2" />
                <circle cx="32" cy="22.5" r="3" fill="#FFFFFF" fillOpacity="0.7" />
              </g>
            </svg>

            {/* 3D Translucent Crystal Teardrop Pointer */}
            <div
              className={`absolute top-0 left-1/2 z-30 -translate-x-1/2 drop-shadow-[0_6px_12px_rgba(99,102,241,0.45)] transition-transform duration-100 ${
                pointerKick ? '-rotate-12 scale-110' : 'rotate-0 scale-100'
              }`}
            >
              <svg width="30" height="36" viewBox="0 0 30 36" fill="none">
                <defs>
                  <linearGradient id={`ptr-${uid}`} x1="15" y1="2" x2="15" y2="34" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#93C5FD" />
                    <stop offset="50%" stopColor="#7C5DF9" />
                    <stop offset="100%" stopColor="#4F46E5" />
                  </linearGradient>
                </defs>
                <path
                  d="M15 34L4.2 14.5C1.9 10.3 4.8 4 9.7 4H20.3C25.2 4 28.1 10.3 25.8 14.5L15 34Z"
                  fill={`url(#ptr-${uid})`}
                  fillOpacity="0.94"
                  stroke="#FFFFFF"
                  strokeOpacity="0.88"
                  strokeWidth="1.8"
                />
                <circle cx="15" cy="12" r="3.6" fill="#FFFFFF" fillOpacity="0.92" />
              </svg>
            </div>

            {/* 3D Rotating Wheel SVG */}
            <div
              className="relative z-10 h-[274px] w-[274px] drop-shadow-[0_18px_28px_rgba(79,70,229,0.28)]"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: isSpinning
                  ? 'transform 4.7s cubic-bezier(0.12, 0.88, 0.16, 1)'
                  : 'none',
              }}
            >
              <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible">
                <defs>
                  <linearGradient id={`bezelOut-${uid}`} x1="12" y1="12" x2="288" y2="288" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#4CA6FF" />
                    <stop offset="48%" stopColor="#7C5DF9" />
                    <stop offset="100%" stopColor="#C084FC" />
                  </linearGradient>
                  <linearGradient id={`bezelIn-${uid}`} x1="25" y1="25" x2="275" y2="275" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.85" />
                    <stop offset="50%" stopColor="#7C5DF9" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#A855F7" stopOpacity="0.9" />
                  </linearGradient>
                  <radialGradient id={`secLightA-${uid}`} cx="50%" cy="46%" r="65%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="100%" stopColor="#F1F4FF" />
                  </radialGradient>
                  <radialGradient id={`secLightB-${uid}`} cx="50%" cy="46%" r="65%">
                    <stop offset="0%" stopColor="#F5F3FF" />
                    <stop offset="100%" stopColor="#E4DEFF" />
                  </radialGradient>
                  <radialGradient id={`secLightJack-${uid}`} cx="50%" cy="46%" r="65%">
                    <stop offset="0%" stopColor="#FFFBEB" />
                    <stop offset="100%" stopColor="#EDE9FE" />
                  </radialGradient>
                  <radialGradient id={`secDarkA-${uid}`} cx="50%" cy="46%" r="65%">
                    <stop offset="0%" stopColor="#1D254B" />
                    <stop offset="100%" stopColor="#141936" />
                  </radialGradient>
                  <radialGradient id={`secDarkB-${uid}`} cx="50%" cy="46%" r="65%">
                    <stop offset="0%" stopColor="#2E2666" />
                    <stop offset="100%" stopColor="#20194A" />
                  </radialGradient>
                  <radialGradient id={`secDarkJack-${uid}`} cx="50%" cy="46%" r="65%">
                    <stop offset="0%" stopColor="#432B7A" />
                    <stop offset="100%" stopColor="#291D54" />
                  </radialGradient>
                  <radialGradient id={`hub-${uid}`} cx="36%" cy="30%" r="72%">
                    <stop offset="0%" stopColor="#BFDBFE" />
                    <stop offset="42%" stopColor="#7C5DF9" />
                    <stop offset="100%" stopColor="#4338CA" />
                  </radialGradient>
                  <radialGradient id={`bulb-${uid}`} cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="70%" stopColor="#E0E7FF" />
                    <stop offset="100%" stopColor="#A5B4FC" />
                  </radialGradient>
                </defs>

                {/* Beveled Outer Neon Frame */}
                <circle cx="150" cy="150" r="144" fill={`url(#bezelOut-${uid})`} />
                <circle
                  cx="150"
                  cy="150"
                  r="141"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
                <circle cx="150" cy="150" r="127" fill={`url(#bezelIn-${uid})`} />
                <circle
                  cx="150"
                  cy="150"
                  r="123.5"
                  fill={isLight ? '#FFFFFF' : '#121833'}
                />

                {/* 6 Glossy Porcelain / Obsidian Sectors */}
                {SECTORS.map((sec) => {
                  const start = sec.index * 60;
                  const end = start + 60;
                  const mid = start + 30;
                  const numPos = polar(150, 150, 95, mid);
                  const ticketPos = polar(150, 150, 61, mid);

                  const sectorFill = isLight
                    ? sec.index === 5
                      ? `url(#secLightJack-${uid})`
                      : sec.even
                      ? `url(#secLightA-${uid})`
                      : `url(#secLightB-${uid})`
                    : sec.index === 5
                    ? `url(#secDarkJack-${uid})`
                    : sec.even
                    ? `url(#secDarkA-${uid})`
                    : `url(#secDarkB-${uid})`;

                  const strokeCol = isLight
                    ? 'rgba(139, 92, 246, 0.25)'
                    : 'rgba(167, 139, 250, 0.26)';

                  return (
                    <g key={sec.index}>
                      <path
                        d={sectorPath(150, 150, 122.5, start, end)}
                        fill={sectorFill}
                        stroke={strokeCol}
                        strokeWidth="1.6"
                      />

                      {/* Stylized Glossy Notched Ticket Watermark */}
                      <g
                        transform={`translate(${ticketPos.x.toFixed(
                          1
                        )}, ${ticketPos.y.toFixed(1)}) rotate(${mid})`}
                        opacity={isLight ? 0.34 : 0.42}
                      >
                        <path
                          d="M-13 -8.5C-13 -9.3 -12.3 -10 -11.5 -10H11.5C12.3 -10 13 -9.3 13 -8.5V-3C11.4 -3 10.2 -1.7 10.2 0C10.2 1.7 11.4 3 13 3V8.5C13 9.3 12.3 10 11.5 10H-11.5C-12.3 10 -13 9.3 -13 8.5V3C-11.4 3 -10.2 1.7 -10.2 0C-10.2 -1.7 -11.4 -3 -13 -3V-8.5Z"
                          fill={sec.index === 5 ? '#F59E0B' : '#8B5CF6'}
                          fillOpacity="0.24"
                          stroke={sec.index === 5 ? '#D97706' : '#7C5DF9'}
                          strokeWidth="1.4"
                        />
                        <line
                          x1="-3.5"
                          y1="-7.5"
                          x2="-3.5"
                          y2="7.5"
                          stroke={sec.index === 5 ? '#D97706' : '#7C5DF9'}
                          strokeWidth="1.2"
                          strokeDasharray="2 2"
                        />
                      </g>

                      {/* Bold Chunky Sector Number */}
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
                        fontSize="21"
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

                {/* Soft Inner Rim Shadow Over Sectors */}
                <circle
                  cx="150"
                  cy="150"
                  r="121.5"
                  fill="none"
                  stroke={isLight ? 'rgba(99,102,241,0.14)' : 'rgba(0,0,0,0.35)'}
                  strokeWidth="3"
                />

                {/* 12 3D Pearl Rim Bulbs */}
                {rimBulbs.map((b) => (
                  <g key={b.idx}>
                    <circle
                      cx={b.cx}
                      cy={b.cy}
                      r="6.2"
                      fill="#FFFFFF"
                      fillOpacity="0.24"
                    />
                    <circle
                      cx={b.cx}
                      cy={b.cy}
                      r="4.3"
                      fill={`url(#bulb-${uid})`}
                      stroke="rgba(124,93,249,0.38)"
                      strokeWidth="0.9"
                    />
                  </g>
                ))}

                {/* 3D Luminous Center Star Orb */}
                <circle
                  cx="150"
                  cy="150"
                  r="33"
                  fill={isLight ? '#FFFFFF' : '#181E3D'}
                  stroke="rgba(139,92,246,0.28)"
                  strokeWidth="1.5"
                />
                <circle cx="150" cy="150" r="27" fill={`url(#hub-${uid})`} />
                {/* Specular Glossy Arc on Orb */}
                <path
                  d="M133 139C137 132 145 128 154 129"
                  stroke="#FFFFFF"
                  strokeOpacity="0.55"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M150 135.5L154 144.2L163.5 145.4L156.6 152L158.3 161.4L150 156.8L141.7 161.4L143.4 152L136.5 145.4L146 144.2L150 135.5Z"
                  fill="#FFFFFF"
                  fillOpacity="0.96"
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
              <DiceWheelIcon className="h-[18px] w-[18px]" />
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
              <TicketGlossIcon className="h-4 w-4 text-[#7B5CFF]" />
              <span>
                {lastReward > 0
                  ? `Получено +${lastReward} билет(а)!`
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
