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
import { fetchWheelStatusApi, spinWheelApi } from '../lib/api';
import { hapticImpact, hapticNotification } from '../lib/telegram';
import type { WheelStatusResponse } from '../types';

const SECTORS = [
  { index: 0, label: '0', sub: 'Мимо', chance: '45%', badge: 'bg-slate-600/80' },
  { index: 1, label: '+1', sub: 'билет', chance: '34%', badge: 'bg-blue-600/85' },
  { index: 2, label: '+2', sub: 'билета', chance: '12.5%', badge: 'bg-violet-600/85' },
  { index: 3, label: '+3', sub: 'билета', chance: '5.5%', badge: 'bg-sky-600/85' },
  { index: 4, label: '+4', sub: 'билета', chance: '2.2%', badge: 'bg-fuchsia-600/85' },
  { index: 5, label: '+5 👑', sub: 'билетов', chance: '0.8%', badge: 'bg-amber-600/90' },
] as const;

const CONFETTI_SHARDS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 75 + (i % 3) * 38;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist - 20)}px`,
    color:
      i % 3 === 0
        ? '#FDE68A'
        : i % 3 === 1
        ? '#38BDF8'
        : '#C084FC',
  };
});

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

  const [status, setStatus] = useState<WheelStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [lastReward, setLastReward] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [pointerKick, setPointerKick] = useState(false);
  const timersRef = useRef<number[]>([]);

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 backdrop-blur-md sm:items-center"
    >
      <div className="relative max-h-[93dvh] w-full max-w-[430px] overflow-y-auto overflow-x-hidden rounded-3xl border border-[#E8C4A2]/35 bg-[#090D1F] p-5 text-white shadow-[0_24px_60px_rgba(0,0,0,0.85)] no-scrollbar">
        {/* Luxury Stage Background */}
        <img
          src="/wheel/stage-bg.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090D1F]/55 via-transparent to-[#090D1F]/95" />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="gold-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#E8C4A2]">
                <Disc3 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-base font-extrabold tracking-tight">
                  Рулетка удачи PRIZMA
                </h2>
                <p className="truncate text-[11px] text-sky-200/80">
                  1 друг по ссылке = 1 спин (от +1 до +5 билетов)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeWheelModal}
              aria-label="Закрыть рулетку"
              className="shrink-0 rounded-full bg-white/10 p-2 text-white/80 backdrop-blur-md active:scale-95 transition-transform"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3D Crystal Roulette Stage */}
          <div className="relative mx-auto my-5 flex h-72 w-72 items-center justify-center">
            {/* Ambient Pulsing Aura */}
            <div className="wheel-aura-pulse pointer-events-none absolute -inset-4 rounded-full bg-[radial-gradient(circle,rgba(232,196,162,0.34),rgba(124,58,237,0.28),transparent_70%)] blur-xl" />

            {/* Top Ornate Diamond Pointer */}
            <div
              className={`absolute -top-3 left-1/2 z-30 -translate-x-1/2 transition-transform duration-100 ${
                pointerKick ? '-rotate-12 scale-110' : 'rotate-0 scale-100'
              }`}
            >
              <div className="h-0 w-0 border-x-[12px] border-t-[22px] border-x-transparent border-t-[#FDE68A] drop-shadow-[0_4px_10px_rgba(253,230,138,0.9)]" />
            </div>

            {/* 24 Animated Rim Chase Bulbs */}
            <div className="pointer-events-none absolute inset-0 z-20">
              {bulbs.map((b) => (
                <span
                  key={b.idx}
                  className="bulb-chase-dot absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FDE68A] shadow-[0_0_8px_rgba(253,230,138,0.95)]"
                  style={{
                    left: b.left,
                    top: b.top,
                    animationDelay: b.delay,
                  }}
                />
              ))}
            </div>

            {/* Rotating Studio 3D Disc + Synchronized Sector Labels */}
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
                src="/wheel/roulette-disc.png"
                alt="Барабан рулетки"
                className="h-full w-full select-none object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.85)]"
                draggable={false}
              />

              {/* Razor-Sharp Luminous Value Labels Centered in Each 60-Deg Sector */}
              {SECTORS.map((sec) => {
                const midAngle = sec.index * 60 + 30;
                return (
                  <div
                    key={sec.index}
                    className="pointer-events-none absolute inset-0 flex items-start justify-center"
                    style={{ transform: `rotate(${midAngle}deg)` }}
                  >
                    <div className="mt-[34px] flex flex-col items-center">
                      <span
                        className={`rounded-full px-2 py-0.5 text-sm font-black tracking-tight text-white shadow-[0_2px_10px_rgba(0,0,0,0.65)] ${
                          sec.index === 5
                            ? 'bg-amber-400/30 text-[#FEF3C7] ring-1 ring-[#FDE68A]/70'
                            : ''
                        }`}
                      >
                        {sec.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Static 3D Dome Specular Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 z-20 rounded-full bg-[radial-gradient(circle_at_30%_22%,rgba(255,255,255,0.22),transparent_55%)]"
            />

            {/* Confetti Burst on Win */}
            {showConfetti && (
              <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                {CONFETTI_SHARDS.map((shard) => (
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

            {/* Center Gold Medallion Spin Trigger */}
            <button
              type="button"
              disabled={isSpinning || loadingStatus}
              onClick={() => void handleSpin()}
              className="glow-cta absolute z-30 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#FDE68A] text-[11px] font-extrabold uppercase tracking-wider shadow-[0_0_24px_rgba(232,196,162,0.55)] active:scale-95 transition-transform disabled:opacity-65"
            >
              {isSpinning ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                'КРУТЬ'
              )}
            </button>
          </div>

          {/* Last Spin Result */}
          {lastReward !== null && (
            <div
              className={`mb-3 rounded-2xl border px-4 py-2.5 text-center text-xs font-bold ${
                lastReward > 0
                  ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/15 bg-white/10 text-slate-200'
              }`}
            >
              {lastReward > 0
                ? `Победа! На баланс начислено +${lastReward} билет(а)`
                : 'Выпало 0 билетов — пригласите друга для следующей попытки!'}
            </div>
          )}

          {/* Strict 1-Friend = 1-Spin Rule Card */}
          <div className="space-y-2.5 rounded-2xl border border-white/15 bg-white/5 p-3.5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">
                Доступно вращений
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 font-extrabold text-[#FDE68A]">
                <Sparkles className="h-3.5 w-3.5" />
                {loadingStatus ? '...' : availableSpins}
              </span>
            </div>

            <div className="flex items-start gap-2 rounded-xl bg-black/30 p-2.5 text-[11px] leading-snug text-slate-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <p>
                <strong>Как открыть спин:</strong> отправьте свою реферальную ссылку
                другу. Когда он подпишется на каналы и пройдёт проверку — вы сразу
                получите <strong>+1 попытку</strong> ({referralsCount} приглашено).
              </p>
            </div>
          </div>

          {/* Rare Drop Chances */}
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {SECTORS.map((s) => (
              <div
                key={s.index}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px]"
              >
                <span className="inline-flex items-center gap-1 font-bold text-white">
                  <Ticket className="h-3 w-3 text-[#38BDF8]" />
                  {s.label}
                </span>
                <span className="text-slate-300">{s.chance}</span>
              </div>
            ))}
          </div>

          {/* Referral Share & Spin CTAs */}
          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] gap-2">
            <button
              type="button"
              onClick={() => shareGiveawayReferral(selectedGiveawayId ?? undefined)}
              className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-2.5 py-3 text-xs font-bold text-white active:scale-95 transition-transform"
            >
              <Share2 className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>Другу</span>
            </button>

            <button
              type="button"
              onClick={() => void copyReferralLink(selectedGiveawayId ?? undefined)}
              aria-label="Скопировать реферальную ссылку"
              className="flex items-center justify-center rounded-2xl border border-white/20 bg-white/10 px-3 py-3 text-white active:scale-95 transition-transform"
            >
              <Copy className="h-4 w-4 text-[#E8C4A2]" />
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
