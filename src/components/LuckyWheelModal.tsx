import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Disc3,
  Loader2,
  Share2,
  Sparkles,
  Ticket,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { fetchWheelStatusApi, spinWheelApi } from '../lib/api';
import { hapticImpact, hapticNotification } from '../lib/telegram';
import type { WheelStatusResponse } from '../types';

const SECTORS = [
  { index: 0, label: '0', chance: '45%', isLightSectorInWhiteTheme: true },
  { index: 1, label: '+1', chance: '34%', isLightSectorInWhiteTheme: true },
  { index: 2, label: '+2', chance: '12.5%', isLightSectorInWhiteTheme: false },
  { index: 3, label: '+3', chance: '5.5%', isLightSectorInWhiteTheme: true },
  { index: 4, label: '+4', chance: '2.2%', isLightSectorInWhiteTheme: false },
  { index: 5, label: '+5 👑', chance: '0.8%', isLightSectorInWhiteTheme: true },
] as const;

export const LuckyWheelModal: React.FC = () => {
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
        const dist = 75 + (i % 3) * 38;
        return {
          id: i,
          tx: `${Math.round(Math.cos(angle) * dist)}px`,
          ty: `${Math.round(Math.sin(angle) * dist - 20)}px`,
          color: isLight
            ? i % 3 === 0
              ? '#7C3AED'
              : i % 3 === 1
              ? '#A855F7'
              : '#F59E0B'
            : i % 3 === 0
            ? '#FDE68A'
            : i % 3 === 1
            ? '#38BDF8'
            : '#C084FC',
        };
      }),
    [isLight]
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

  const bulbs = useMemo(
    () =>
      Array.from({ length: 24 }, (_, idx) => {
        const angle = (idx * 15 - 90) * (Math.PI / 180);
        const r = 49;
        return {
          idx,
          left: `${50 + r * Math.cos(angle)}%`,
          top: `${50 + r * Math.sin(angle)}%`,
          delay: `${(idx % 4) * 0.18}s`,
        };
      }),
    []
  );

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
          showToast(`Выпало +${result.rewardTickets} билет(а)!`, 'success');
        } else {
          hapticNotification('warning');
          showToast('В этот раз 0 — позовите ещё друга и попробуйте снова!', 'info');
        }
        void refreshUserProfile();
        void refreshGiveaways();
      }, 4900);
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
        isLight ? 'bg-slate-900/45' : 'bg-black/75'
      }`}
    >
      <div
        className={`relative max-h-[93dvh] w-full max-w-[430px] overflow-y-auto overflow-x-hidden rounded-3xl border p-5 no-scrollbar ${
          isLight
            ? 'border-violet-200 bg-white/95 text-[#1E1B4B] shadow-[0_24px_60px_rgba(109,40,217,0.22)]'
            : 'border-[#E8C4A2]/35 bg-[#090D1F] text-white shadow-[0_24px_60px_rgba(0,0,0,0.85)]'
        }`}
      >
        {/* Theme-Adaptive Stage Background */}
        <img
          src={isLight ? '/wheel/stage-bg-light.jpg' : '/wheel/stage-bg.jpg'}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
            isLight ? 'opacity-85' : 'opacity-55'
          }`}
        />
        <div
          className={`pointer-events-none absolute inset-0 ${
            isLight
              ? 'bg-gradient-to-b from-white/55 via-transparent to-violet-50/90'
              : 'bg-gradient-to-b from-[#090D1F]/55 via-transparent to-[#090D1F]/95'
          }`}
        />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                  isLight
                    ? 'border-violet-200 bg-violet-100 text-violet-700'
                    : 'gold-chip text-[#E8C4A2]'
                }`}
              >
                <Disc3 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-base font-extrabold tracking-tight">
                  Рулетка удачи PRIZMA
                </h2>
                <p
                  className={`truncate text-[11px] font-medium ${
                    isLight ? 'text-violet-700/80' : 'text-sky-200/80'
                  }`}
                >
                  1 друг по ссылке = 1 спин (от +1 до +5 билетов)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeWheelModal}
              aria-label="Закрыть рулетку"
              className={`shrink-0 rounded-full p-2 backdrop-blur-md active:scale-95 transition-transform ${
                isLight
                  ? 'bg-violet-100/80 text-violet-800'
                  : 'bg-white/10 text-white/80'
              }`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3D Roulette Stage */}
          <div className="relative mx-auto my-5 flex h-72 w-72 items-center justify-center">
            <div
              className="wheel-aura-pulse pointer-events-none absolute -inset-4 rounded-full blur-xl"
              style={{
                background: isLight
                  ? 'radial-gradient(circle, rgba(139,92,246,0.34), rgba(196,181,253,0.42), transparent 70%)'
                  : 'radial-gradient(circle, rgba(232,196,162,0.34), rgba(124,58,237,0.28), transparent 70%)',
              }}
            />

            {/* Top Pointer */}
            <div
              className={`absolute -top-3 left-1/2 z-30 -translate-x-1/2 transition-transform duration-100 ${
                pointerKick ? '-rotate-12 scale-110' : 'rotate-0 scale-100'
              }`}
            >
              <div
                className={`h-0 w-0 border-x-[12px] border-t-[22px] border-x-transparent ${
                  isLight
                    ? 'border-t-violet-700 drop-shadow-[0_4px_10px_rgba(109,40,217,0.55)]'
                    : 'border-t-[#FDE68A] drop-shadow-[0_4px_10px_rgba(253,230,138,0.9)]'
                }`}
              />
            </div>

            {/* 24 Animated Rim Chase Bulbs */}
            <div className="pointer-events-none absolute inset-0 z-20">
              {bulbs.map((b) => (
                <span
                  key={b.idx}
                  className={`bulb-chase-dot absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    isLight
                      ? 'bg-violet-500 shadow-[0_0_8px_rgba(124,58,237,0.85)]'
                      : 'bg-[#FDE68A] shadow-[0_0_8px_rgba(253,230,138,0.95)]'
                  }`}
                  style={{
                    left: b.left,
                    top: b.top,
                    animationDelay: b.delay,
                  }}
                />
              ))}
            </div>

            {/* Rotating Studio Disc + Labels */}
            <div
              className="relative z-10 h-[272px] w-[272px] rounded-full"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: isSpinning
                  ? 'transform 4.8s cubic-bezier(0.1, 0.88, 0.14, 1)'
                  : 'none',
              }}
            >
              <img
                src={
                  isLight
                    ? '/wheel/roulette-disc-light.png'
                    : '/wheel/roulette-disc.png'
                }
                alt="Барабан рулетки"
                className={`h-full w-full select-none object-contain ${
                  isLight
                    ? 'drop-shadow-[0_14px_26px_rgba(109,40,217,0.28)]'
                    : 'drop-shadow-[0_14px_28px_rgba(0,0,0,0.85)]'
                }`}
                draggable={false}
              />

              {SECTORS.map((sec) => {
                const midAngle = sec.index * 60 + 30;
                const darkTextOnLight =
                  isLight && sec.isLightSectorInWhiteTheme && sec.index !== 5;
                return (
                  <div
                    key={sec.index}
                    className="pointer-events-none absolute inset-0 flex items-start justify-center"
                    style={{ transform: `rotate(${midAngle}deg)` }}
                  >
                    <div className="mt-[34px] flex flex-col items-center">
                      <span
                        className={`rounded-full px-2 py-0.5 text-sm font-black tracking-tight ${
                          sec.index === 5
                            ? isLight
                              ? 'bg-amber-600 text-white shadow-sm'
                              : 'bg-amber-400/30 text-[#FEF3C7] ring-1 ring-[#FDE68A]/70'
                            : darkTextOnLight
                            ? 'text-[#312E81]'
                            : 'text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]'
                        }`}
                      >
                        {sec.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 z-20 rounded-full bg-[radial-gradient(circle_at_30%_22%,rgba(255,255,255,0.24),transparent_55%)]"
            />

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

            {/* Center Spin Trigger */}
            <button
              type="button"
              disabled={isSpinning || loadingStatus}
              onClick={() => void handleSpin()}
              className={`glow-cta absolute z-30 flex h-16 w-16 items-center justify-center rounded-full border-2 text-[11px] font-extrabold uppercase tracking-wider active:scale-95 transition-transform disabled:opacity-65 ${
                isLight
                  ? 'border-white shadow-[0_6px_20px_rgba(124,58,237,0.5)]'
                  : 'border-[#FDE68A] shadow-[0_0_24px_rgba(232,196,162,0.55)]'
              }`}
            >
              {isSpinning ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                'КРУТЬ'
              )}
            </button>
          </div>

          {lastReward !== null && (
            <div
              className={`mb-3 rounded-2xl border px-4 py-2.5 text-center text-xs font-bold ${
                lastReward > 0
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                  : isLight
                  ? 'border-violet-200 bg-violet-50 text-violet-800'
                  : 'border-white/15 bg-white/10 text-slate-200'
              }`}
            >
              {lastReward > 0
                ? `Победа! На баланс начислено +${lastReward} билет(а)`
                : 'Выпало 0 билетов — пригласите друга для следующей попытки!'}
            </div>
          )}

          {/* Rule Card */}
          <div
            className={`space-y-2.5 rounded-2xl border p-3.5 backdrop-blur-md ${
              isLight
                ? 'border-violet-200/80 bg-white/80'
                : 'border-white/15 bg-white/5'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span
                className={`font-semibold ${
                  isLight ? 'text-violet-800' : 'text-slate-300'
                }`}
              >
                Доступно вращений
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-extrabold ${
                  isLight
                    ? 'bg-violet-600 text-white'
                    : 'bg-amber-400/20 text-[#FDE68A]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {loadingStatus ? '...' : availableSpins}
              </span>
            </div>

            <div
              className={`flex items-start gap-2 rounded-xl p-2.5 text-[11px] leading-snug ${
                isLight
                  ? 'bg-violet-100/70 text-violet-950'
                  : 'bg-black/30 text-slate-200'
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <p>
                <strong>Как открыть спин:</strong> отправьте реферальную ссылку
                другу. Когда он подпишется на каналы и пройдёт проверку — вы сразу
                получите <strong>+1 попытку</strong> ({referralsCount} приглашено).
              </p>
            </div>
          </div>

          {/* Chances */}
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {SECTORS.map((s) => (
              <div
                key={s.index}
                className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] ${
                  isLight
                    ? 'border-violet-200/80 bg-white/80 text-violet-950'
                    : 'border-white/10 bg-white/5 text-white'
                }`}
              >
                <span className="inline-flex items-center gap-1 font-bold">
                  <Ticket className="h-3 w-3 text-[#7C4DFF]" />
                  {s.label}
                </span>
                <span
                  className={isLight ? 'text-violet-600/80' : 'text-slate-300'}
                >
                  {s.chance}
                </span>
              </div>
            ))}
          </div>

          {/* CTAs */}
          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] gap-2">
            <button
              type="button"
              onClick={() => shareGiveawayReferral(selectedGiveawayId ?? undefined)}
              className={`flex items-center justify-center gap-1.5 rounded-2xl border px-2.5 py-3 text-xs font-bold active:scale-95 transition-transform ${
                isLight
                  ? 'border-violet-200 bg-white text-violet-900'
                  : 'border-white/20 bg-white/10 text-white'
              }`}
            >
              <Share2 className="h-3.5 w-3.5 text-[#7C4DFF]" />
              <span>Другу</span>
            </button>

            <button
              type="button"
              onClick={() => void copyReferralLink(selectedGiveawayId ?? undefined)}
              aria-label="Скопировать реферальную ссылку"
              className={`flex items-center justify-center rounded-2xl border px-3 py-3 active:scale-95 transition-transform ${
                isLight
                  ? 'border-violet-200 bg-white text-violet-700'
                  : 'border-white/20 bg-white/10 text-white'
              }`}
            >
              <Copy className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={isSpinning || availableSpins <= 0}
              onClick={() => void handleSpin()}
              className="glow-cta flex items-center justify-center gap-1.5 rounded-2xl px-2.5 py-3 text-xs font-bold active:scale-95 transition-transform disabled:opacity-45"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Крутить ({availableSpins})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
