import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Lock, Sparkles, X, Zap } from 'lucide-react';
import { useHeist, MAX_HEIST_ENERGY } from '../context/HeistContext';
import {
  BET_MULTIPLIERS,
  HEIST_HEROES,
  HEIST_LOCATIONS,
  SLOT_SYMBOL_ORDER,
  SLOT_SYMBOLS,
} from '../data/heistData';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact, hapticNotification } from '../lib/telegram';
import type { SafePickResult, SlotSymbolId, SpinOutcome, WheelSpinResult } from '../types/heist';

interface NeonSlotScreenProps {
  onOpenLocation: () => void;
  onOpenShop: (tab?: 'coins' | 'stars') => void;
  onStartRaid: () => void;
}

interface FlyingParticle {
  id: number;
  x: number;
  text: string;
  color: string;
}

const BET_COLORS: Record<number, string> = {
  1: 'from-cyan-500 to-blue-600 border-cyan-300',
  2: 'from-violet-500 to-indigo-600 border-violet-300',
  5: 'from-amber-400 to-orange-600 border-yellow-200',
  10: 'from-fuchsia-500 via-pink-500 to-amber-400 border-white',
};

export const NeonSlotScreen: React.FC<NeonSlotScreenProps> = ({
  onOpenLocation,
  onOpenShop,
  onStartRaid,
}) => {
  const {
    profile,
    heist,
    isAdmin,
    nextEnergyCountdown,
    feverActive,
    feverSecondsLeft,
    setBetMultiplier,
    spinSlot,
    spinJackpotWheel,
    pickSafe,
    buyShopItem,
  } = useHeist();

  const loc = HEIST_LOCATIONS[heist.locationIndex] ?? HEIST_LOCATIONS[0];
  const locProgress = heist.buildingLevels.reduce((a, b) => a + b, 0);
  const canAffordAnyBuilding = useMemo(() => {
    return loc.buildings.some((b, i) => {
      const lv = heist.buildingLevels[i] ?? 0;
      if (lv >= 3) return false;
      const cost = Math.round(b.baseCost * Math.pow(1.65, lv) * (1 + heist.prestigeLevel * 0.45));
      return profile.coins >= cost;
    });
  }, [heist.buildingLevels, heist.prestigeLevel, loc.buildings, profile.coins]);

  const [reelSyms, setReelSyms] = useState<[SlotSymbolId, SlotSymbolId, SlotSymbolId]>([
    'jackpot',
    'crystal',
    'gold',
  ]);
  const [reelSpinning, setReelSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [busy, setBusy] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [nearMissActive, setNearMissActive] = useState(false);
  const [headline, setHeadline] = useState<string>('КРУТИ И СОРВИ КУШ!');
  const [lastOutcome, setLastOutcome] = useState<SpinOutcome | null>(null);
  const [particles, setParticles] = useState<FlyingParticle[]>([]);
  const [lowEnergyModal, setLowEnergyModal] = useState(false);

  // Bonus overlays
  const [showWheelModal, setShowWheelModal] = useState(false);
  const [wheelFreeSpin, setWheelFreeSpin] = useState(false);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [wheelResult, setWheelResult] = useState<WheelSpinResult | null>(null);
  const [wheelErr, setWheelErr] = useState<string | null>(null);

  const [showSafeModal, setShowSafeModal] = useState(false);
  const [safeResult, setSafeResult] = useState<SafePickResult | null>(null);
  const [safeBusy, setSafeBusy] = useState(false);

  const [raidPrompt, setRaidPrompt] = useState(false);

  const partIdRef = useRef(1);
  const holdTimerRef = useRef<number | null>(null);
  const didHoldRef = useRef(false);
  const autoSpinRef = useRef(false);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  const spawnParticles = useCallback((o: SpinOutcome) => {
    const items: Array<{ text: string; color: string; x: number }> = [];
    if (o.gold > 0) items.push({ text: `+${o.gold.toLocaleString('ru-RU')} 🪙`, color: '#FDE047', x: 24 });
    if (o.dust > 0) items.push({ text: `+${o.dust} ✨`, color: '#D8B4FE', x: 50 });
    if (o.crystals > 0) items.push({ text: `+${o.crystals} 💎`, color: '#67E8F9', x: 76 });
    if (o.energy > 0) items.push({ text: `+${o.energy} ⚡`, color: '#38BDF8', x: 50 });
    if (o.shards && o.shardHeroId) {
      items.push({ text: `+${o.shards} ${HEIST_HEROES[o.shardHeroId].name}`, color: '#4ADE80', x: 50 });
    }
    const created: FlyingParticle[] = items.map((it) => ({
      id: partIdRef.current++,
      x: it.x,
      text: it.text,
      color: it.color,
    }));
    setParticles((prev) => [...prev.slice(-8), ...created]);
    window.setTimeout(() => {
      const ids = new Set(created.map((c) => c.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1150);
  }, []);

  const executeSpin = useCallback(async () => {
    if (busyRef.current || showWheelModal || showSafeModal || raidPrompt) return;
    soundEngine.unlock();
    setBusy(true);
    busyRef.current = true;
    setNearMissActive(false);
    setLastOutcome(null);
    setHeadline('КРУТИМ...');
    setReelSpinning([true, true, true]);
    soundEngine.play('slot_tick');
    hapticImpact('light', profile.settings_json.haptics);

    const res = await spinSlot();
    if (!mountedRef.current) return;

    if (!res.ok || !res.outcome) {
      setReelSpinning([false, false, false]);
      setBusy(false);
      busyRef.current = false;
      setAutoSpin(false);
      soundEngine.play('invalid');
      if (res.lowEnergy) {
        setLowEnergyModal(true);
      } else {
        setHeadline(res.error || 'Ошибка спина');
      }
      return;
    }

    const out = res.outcome;
    // Staggered Boinkers reel stops with juicy Near-Miss suspense!
    const t1 = 560;
    const t2 = 960;
    const isNear = out.nearMiss || out.reels[0] === out.reels[1];
    const t3 = isNear ? 1950 : 1360;

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReelSyms((prev) => [out.reels[0], prev[1], prev[2]]);
      setReelSpinning([false, true, true]);
      soundEngine.play('slot_stop');
      hapticImpact('light', profile.settings_json.haptics);
    }, t1);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReelSyms((prev) => [out.reels[0], out.reels[1], prev[2]]);
      setReelSpinning([false, false, true]);
      soundEngine.play('slot_stop');
      if (isNear) {
        setNearMissActive(true);
        setHeadline('ПОЧТИ ДЖЕКПОТ...');
        soundEngine.play('near_miss');
        hapticImpact('medium', profile.settings_json.haptics);
      }
    }, t2);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReelSyms(out.reels);
      setReelSpinning([false, false, false]);
      setNearMissActive(false);
      setLastOutcome(out);
      setHeadline(out.headline);
      spawnParticles(out);

      if (out.matchKind === 'jackpot' || out.feverTriggered) {
        soundEngine.play('jackpot');
        hapticNotification('success', profile.settings_json.haptics);
      } else if (out.matchKind === 'triple' || out.matchKind === 'wheel' || out.matchKind === 'raid' || out.matchKind === 'safe') {
        soundEngine.play('coin_shower');
        hapticNotification('success', profile.settings_json.haptics);
      } else {
        soundEngine.play('slot_stop');
      }

      setBusy(false);
      busyRef.current = false;

      if (out.matchKind === 'wheel') {
        setAutoSpin(false);
        setWheelFreeSpin(true);
        setWheelResult(null);
        setWheelErr(null);
        setShowWheelModal(true);
      } else if (out.matchKind === 'safe') {
        setAutoSpin(false);
        setSafeResult(null);
        setShowSafeModal(true);
      } else if (out.matchKind === 'raid') {
        setAutoSpin(false);
        setRaidPrompt(true);
      }
    }, t3);
  }, [profile.settings_json.haptics, raidPrompt, showSafeModal, showWheelModal, spawnParticles, spinSlot]);

  // Auto-spin loop
  useEffect(() => {
    if (!autoSpin || busy || showWheelModal || showSafeModal || raidPrompt || lowEnergyModal) return;
    const t = window.setTimeout(() => {
      if (autoSpinRef.current && !busyRef.current) void executeSpin();
    }, 620);
    return () => window.clearTimeout(t);
  }, [autoSpin, busy, executeSpin, lowEnergyModal, raidPrompt, showSafeModal, showWheelModal]);

  const cycleBet = () => {
    soundEngine.play('ui_click');
    const idx = BET_MULTIPLIERS.indexOf(heist.betMultiplier);
    setBetMultiplier(BET_MULTIPLIERS[(idx + 1) % BET_MULTIPLIERS.length]);
  };

  const handleSpinWheel = async (payCrystals: boolean) => {
    if (wheelSpinning) return;
    soundEngine.unlock();
    soundEngine.play('slot_tick');
    setWheelErr(null);
    setWheelResult(null);
    setWheelSpinning(true);

    const res = await spinJackpotWheel(payCrystals);
    if (!res.ok || !res.result) {
      setWheelSpinning(false);
      setWheelErr(res.error || 'Ошибка вращения');
      soundEngine.play('invalid');
      return;
    }

    const segAngle = 360 / 8;
    const targetDeg = 360 * 5 + (360 - res.result.segmentIndex * segAngle);
    setWheelDeg((prev) => prev + targetDeg);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setWheelSpinning(false);
      setWheelFreeSpin(false);
      setWheelResult(res.result ?? null);
      soundEngine.play(res.result?.isJackpot ? 'jackpot' : 'coin_shower');
      hapticNotification('success', profile.settings_json.haptics);
    }, 2800);
  };

  const handlePickSafe = async (idx: number) => {
    if (safeBusy || safeResult) return;
    setSafeBusy(true);
    soundEngine.play('bomb');
    hapticImpact('medium', profile.settings_json.haptics);
    const res = await pickSafe(idx);
    setSafeBusy(false);
    if (res.ok && res.result) {
      setSafeResult(res.result);
      soundEngine.play('coin_shower');
    }
  };

  const bet = heist.betMultiplier;
  const energyPct = Math.min(100, Math.round((profile.lives / MAX_HEIST_ENERGY) * 100));

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#070516] select-none">
      {/* Fullscreen Scenic Location Background */}
      <img
        src={loc.bg}
        alt={loc.name}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070516]/72 via-[#070516]/25 to-[#070516]/94" />

      {/* Main Content Layout */}
      <div
        style={{
          paddingTop: 'calc(var(--app-safe-top) + 56px)',
          paddingBottom: 'calc(var(--app-safe-bottom) + 86px)',
        }}
        className="relative z-10 mx-auto flex h-full w-full max-w-[468px] flex-col justify-between px-3"
      >
        {/* Top Location Pill + Star Vault + Quick Wheel */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              onOpenLocation();
            }}
            className={`nh-glass flex items-center gap-2 rounded-2xl px-2.5 py-1.5 text-left transition-transform active:scale-95 ${
              canAffordAnyBuilding ? 'border-amber-300 shadow-[0_0_16px_rgba(250,204,21,0.5)]' : ''
            }`}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/30 to-purple-600/40 text-xs font-black text-amber-200">
              {loc.index + 1}
            </div>
            <div className="leading-tight">
              <p className="text-[10.5px] font-black text-white">{loc.name}</p>
              <p className="text-[8.5px] font-bold text-cyan-200">
                Постройки {locProgress}/15 {canAffordAnyBuilding ? '· УЛУЧШИ!' : ''}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                onOpenShop('stars');
              }}
              className="nh-glass flex items-center gap-1.5 rounded-2xl border-amber-300/65 px-2.5 py-1.5 transition-transform active:scale-95"
            >
              <img src="/assets/neon/slot/sym_safe.png" alt="Копилка" className="h-5 w-5 object-contain" />
              <div className="text-left leading-none">
                <p className="text-[7.5px] font-black uppercase text-amber-200">Копилка</p>
                <p className="text-[9.5px] font-black text-white">
                  {Math.max(2500, heist.vaultCoins).toLocaleString('ru-RU')}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setWheelFreeSpin(false);
                setWheelResult(null);
                setWheelErr(null);
                setShowWheelModal(true);
              }}
              aria-label="Колесо Фортуны"
              className="nh-glass flex h-9 w-9 items-center justify-center rounded-full border-fuchsia-300/70 transition-transform active:scale-90"
            >
              <img src="/assets/neon/wheel_jackpot.png" alt="Колесо" className="h-7 w-7 rounded-full object-contain" />
            </button>
          </div>
        </div>

        {/* Center: Live Fever x3 Tube + Boinkers 3-Reel Neon Slot Machine */}
        <div className="my-auto space-y-2.5">
          {/* Fever Bar */}
          <div
            className={`nh-glass mx-auto flex max-w-[360px] items-center gap-2 rounded-full px-3 py-1.5 ${
              feverActive ? 'nh-fever-active border-amber-300' : ''
            }`}
          >
            <Flame
              className={`h-4 w-4 shrink-0 ${
                feverActive ? 'animate-pulse text-amber-300 fill-amber-300' : 'text-fuchsia-300'
              }`}
            />
            <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[#09051A]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-300 transition-all duration-300"
                style={{ width: `${feverActive ? 100 : heist.fever}%` }}
              />
            </div>
            <span className="shrink-0 text-[9.5px] font-black uppercase text-amber-200">
              {feverActive ? `FEVER ×3 · ${feverSecondsLeft}с` : `ЛИХОРАДКА ${Math.round(heist.fever)}%`}
            </span>
          </div>

          {/* Slot Cabinet */}
          <div
            className={`relative mx-auto max-w-[388px] rounded-[28px] border-[3px] p-3 shadow-[0_18px_46px_rgba(0,0,0,0.85)] ${
              feverActive
                ? 'nh-fever-active border-amber-300 bg-gradient-to-b from-[#3E135E]/95 via-[#1C0B38]/95 to-[#0D0720]/98'
                : nearMissActive
                ? 'nh-near-miss-glow bg-gradient-to-b from-[#2B104E]/95 via-[#160B33]/95 to-[#0A061C]/98'
                : 'border-amber-300/85 bg-gradient-to-b from-[#1D1548]/95 via-[#120C30]/95 to-[#0A061C]/98'
            }`}
          >
            {/* Top Glowing LED Rim Dots */}
            <div className="mb-2 flex items-center justify-between px-4">
              {[0, 1, 2, 3, 4, 5, 6].map((dot) => (
                <span
                  key={dot}
                  className="nh-led-pulse h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: dot % 2 === 0 ? '#FDE047' : '#22D3EE',
                    animationDelay: `${dot * 0.14}s`,
                  }}
                />
              ))}
            </div>

            {/* Dynamic Win Headline */}
            <div className="mb-2 flex h-7 items-center justify-center rounded-full border border-white/15 bg-[#070414]/85 px-3">
              <span
                className={`truncate text-xs font-black uppercase tracking-wider ${
                  lastOutcome?.matchKind === 'jackpot' || feverActive
                    ? 'nh-neon-text'
                    : nearMissActive
                    ? 'text-fuchsia-300 animate-pulse'
                    : 'text-cyan-200'
                }`}
              >
                {headline}
              </span>
            </div>

            {/* 3 Spinning Reels */}
            <div className="relative grid grid-cols-3 gap-2">
              {reelSyms.map((symId, idx) => {
                const isSpin = reelSpinning[idx];
                const meta = SLOT_SYMBOLS[symId];
                const isThirdNear = idx === 2 && isSpin && nearMissActive;

                return (
                  <div
                    key={idx}
                    className={`nh-reel-window flex h-[126px] items-center justify-center ${
                      isThirdNear ? 'nh-near-miss-glow' : ''
                    }`}
                  >
                    {isSpin ? (
                      <div className="nh-reel-spinning flex flex-col items-center gap-3 py-2">
                        {SLOT_SYMBOL_ORDER.slice(idx * 2, idx * 2 + 4).map((sid) => (
                          <img
                            key={sid}
                            src={SLOT_SYMBOLS[sid].icon}
                            alt=""
                            className="h-[68px] w-[68px] object-contain"
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1 transition-transform duration-200">
                        <img
                          src={meta.icon}
                          alt={meta.label}
                          className={`h-[78px] w-[78px] object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.8)] ${
                            lastOutcome && (lastOutcome.matchKind === 'jackpot' || lastOutcome.matchKind === 'triple')
                              ? 'scale-110'
                              : ''
                          }`}
                        />
                        <span
                          className="text-[8.5px] font-black uppercase tracking-wide"
                          style={{ color: meta.color }}
                        >
                          {meta.label}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Flying Reward Particles */}
              {particles.map((p) => (
                <span
                  key={p.id}
                  style={{ left: `${p.x}%`, top: '42%', color: p.color }}
                  className="nh-coin-fly pointer-events-none absolute z-30 whitespace-nowrap text-xs font-black drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                >
                  {p.text}
                </span>
              ))}
            </div>

            {/* Bottom LED Rim */}
            <div className="mt-2 flex items-center justify-between px-4">
              {[0, 1, 2, 3, 4, 5, 6].map((dot) => (
                <span
                  key={dot}
                  className="nh-led-pulse h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: dot % 2 === 0 ? '#E879F9' : '#FACC15',
                    animationDelay: `${dot * 0.17}s`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Spin Deck: Energy Bar + Multiplier + Massive SPIN Button */}
        <div className="mx-auto w-full max-w-[388px] space-y-2.5">
          {/* Energy Bar */}
          <div className="nh-glass flex items-center gap-2 rounded-full px-3 py-1.5">
            <Zap className="h-4 w-4 shrink-0 fill-cyan-300 text-cyan-300" />
            <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-[#09051A]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-200"
                style={{ width: `${energyPct}%` }}
              />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[9px] font-black text-white drop-shadow">
                {profile.lives} / {MAX_HEIST_ENERGY}
              </span>
            </div>
            <span className="shrink-0 text-[9px] font-bold text-cyan-200">
              {nextEnergyCountdown ? `+1 (${nextEnergyCountdown})` : 'МАКС'}
            </span>
          </div>

          {/* Bet Multiplier + Big SPIN */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={cycleBet}
              className={`flex h-14 w-[76px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 bg-gradient-to-b text-white shadow-lg transition-transform active:scale-95 disabled:opacity-60 ${BET_COLORS[bet]}`}
            >
              <span className="text-[8.5px] font-black uppercase opacity-90">Ставка</span>
              <span className="text-lg font-black leading-none">×{bet}</span>
            </button>

            <button
              type="button"
              onPointerDown={() => {
                didHoldRef.current = false;
                if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
                holdTimerRef.current = window.setTimeout(() => {
                  didHoldRef.current = true;
                  setAutoSpin((cur) => {
                    const next = !cur;
                    hapticImpact('medium', profile.settings_json.haptics);
                    setHeadline(next ? 'АВТО-СПИН ВКЛ!' : 'АВТО-СПИН ВЫКЛ');
                    return next;
                  });
                }, 480);
              }}
              onPointerUp={() => {
                if (holdTimerRef.current !== null) {
                  window.clearTimeout(holdTimerRef.current);
                  holdTimerRef.current = null;
                }
              }}
              onPointerLeave={() => {
                if (holdTimerRef.current !== null) {
                  window.clearTimeout(holdTimerRef.current);
                  holdTimerRef.current = null;
                }
              }}
              onClick={() => {
                if (didHoldRef.current) return;
                if (autoSpin) {
                  setAutoSpin(false);
                  return;
                }
                void executeSpin();
              }}
              className={`nh-btn-spin flex h-14 flex-1 flex-col items-center justify-center leading-tight ${
                autoSpin ? 'nh-btn-spin-auto' : ''
              }`}
            >
              <span className="text-lg font-black uppercase tracking-wider">
                {autoSpin ? 'СТОП АВТО' : busy ? 'КРУТИМ...' : 'КРУТИТЬ'}
              </span>
              <span className="text-[8.5px] font-extrabold opacity-85">
                {autoSpin ? 'Нажми, чтобы остановить' : isAdmin ? 'ADMIN · БЕЗЛИМИТ' : `${bet} ⚡ · Удержи = АВТО`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Raid Prompt Overlay (3× Raid Swords!) */}
      {raidPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md">
          <div className="nh-glass w-full max-w-[340px] space-y-3 rounded-[28px] border-rose-400 p-5 text-center shadow-[0_0_40px_rgba(244,63,94,0.45)]">
            <img src="/assets/neon/slot/sym_raid.png" alt="Рейд" className="mx-auto h-20 w-20 object-contain" />
            <h3 className="nh-neon-text text-xl font-black uppercase">РЕЙД НА СИНДИКАТ!</h3>
            <p className="text-xs font-semibold text-slate-200">
              Выпали 3 лазерных клинка! Прорви охрану на LUDUS-арене и забери ×5 Звёздной пыли и Золота!
            </p>
            <button
              type="button"
              onClick={() => {
                setRaidPrompt(false);
                onStartRaid();
              }}
              className="nh-btn-spin flex h-12 w-full items-center justify-center text-sm uppercase"
            >
              В БОЙ ЗА КУШ!
            </button>
            <button
              type="button"
              onClick={() => setRaidPrompt(false)}
              className="text-[11px] font-bold text-slate-300"
            >
              Позже
            </button>
          </div>
        </div>
      )}

      {/* 360° Neon Jackpot Wheel Overlay */}
      {showWheelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 backdrop-blur-md">
          <div className="nh-glass relative w-full max-w-[370px] space-y-3 rounded-[28px] border-amber-300 p-4 text-center">
            <button
              type="button"
              onClick={() => setShowWheelModal(false)}
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="nh-neon-text text-lg font-black uppercase">КОЛЕСО ДЖЕКПОТА</h3>
            <p className="text-[10.5px] font-semibold text-cyan-200">
              {wheelFreeSpin ? 'БЕСПЛАТНЫЙ СПИН С РУЛЕТКИ!' : 'Джекпот до 1 000 💎 + 5 000 🪙!'}
            </p>

            {/* Pointer */}
            <div className="pointer-events-none relative z-20 -mb-3 flex justify-center">
              <svg viewBox="0 0 32 28" className="h-7 w-7 drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]">
                <polygon points="16,26 2,3 30,3" fill="#FDE047" stroke="#78350F" strokeWidth="2.5" />
              </svg>
            </div>

            <div className="relative mx-auto h-[230px] w-[230px]">
              <img
                src="/assets/neon/wheel_jackpot.png"
                alt="Колесо"
                style={{
                  transform: `rotate(${wheelDeg}deg)`,
                  transition: wheelSpinning ? 'transform 2.8s cubic-bezier(0.12, 0.88, 0.2, 1)' : 'none',
                }}
                className="h-full w-full rounded-full object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]"
              />
            </div>

            {wheelErr && <p className="text-xs font-bold text-rose-300">{wheelErr}</p>}

            {wheelResult && (
              <div className="rounded-2xl border border-amber-300/60 bg-amber-500/20 px-3 py-2">
                <p className="text-sm font-black text-amber-200">{wheelResult.label}</p>
                <p className="text-xs font-bold text-white">
                  {wheelResult.gold > 0 ? `+${wheelResult.gold} 🪙 ` : ''}
                  {wheelResult.dust > 0 ? `+${wheelResult.dust} ✨ ` : ''}
                  {wheelResult.crystals > 0 ? `+${wheelResult.crystals} 💎 ` : ''}
                  {wheelResult.energy > 0 ? `+${wheelResult.energy} ⚡ ` : ''}
                  {wheelResult.shards ? `+${wheelResult.shards} 🧩` : ''}
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={wheelSpinning}
              onClick={() => void handleSpinWheel(!wheelFreeSpin)}
              className="nh-btn-spin flex h-12 w-full items-center justify-center gap-1.5 text-sm uppercase disabled:opacity-55"
            >
              <Sparkles className="h-4 w-4" />
              {wheelSpinning
                ? 'КРУТИМ...'
                : wheelFreeSpin
                ? 'КРУТИТЬ БЕСПЛАТНО!'
                : isAdmin
                ? 'КРУТИТЬ (ADMIN)'
                : 'КРУТИТЬ ЗА 150 💎'}
            </button>
          </div>
        </div>
      )}

      {/* Safe Crack Mini-Game Overlay (3× Safe!) */}
      {showSafeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-4 backdrop-blur-md">
          <div className="nh-glass w-full max-w-[360px] space-y-3 rounded-[28px] border-amber-300 p-5 text-center">
            <h3 className="nh-neon-text text-lg font-black uppercase">ВЗЛОМ СЕЙФА</h3>
            <p className="text-xs font-semibold text-cyan-200">
              Выбери 1 из 3 квантовых сейфов и забери куш!
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((idx) => {
                const picked = safeResult?.pickIndex === idx;
                const rew = safeResult?.rewards[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={safeBusy || Boolean(safeResult)}
                    onClick={() => void handlePickSafe(idx)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2.5 transition-transform active:scale-95 ${
                      picked
                        ? 'border-amber-300 bg-amber-500/25 shadow-[0_0_20px_rgba(250,204,21,0.55)]'
                        : 'border-white/20 bg-white/5 opacity-90'
                    }`}
                  >
                    <img src="/assets/neon/slot/sym_safe.png" alt="Сейф" className="h-14 w-14 object-contain" />
                    {rew ? (
                      <span className="text-[9px] font-black leading-tight text-white">
                        {rew.gold > 0 ? `+${rew.gold}🪙` : ''} {rew.dust > 0 ? `+${rew.dust}✨` : ''}{' '}
                        {rew.crystals > 0 ? `+${rew.crystals}💎` : ''} {rew.energy > 0 ? `+${rew.energy}⚡` : ''}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-amber-200">
                        <Lock className="h-2.5 w-2.5" /> ОТКРЫТЬ
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {safeResult && (
              <button
                type="button"
                onClick={() => setShowSafeModal(false)}
                className="nh-btn-spin flex h-11 w-full items-center justify-center text-sm uppercase"
              >
                ЗАБРАТЬ И КРУТИТЬ!
              </button>
            )}
          </div>
        </div>
      )}

      {/* Low-Energy Contextual Conversion Sheet */}
      {lowEnergyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 px-4 backdrop-blur-md">
          <div className="nh-glass relative w-full max-w-[340px] space-y-3 rounded-[28px] border-cyan-300 p-5 text-center">
            <button
              type="button"
              onClick={() => setLowEnergyModal(false)}
              className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img src="/assets/neon/slot/sym_energy.png" alt="Энергия" className="mx-auto h-16 w-16 object-contain" />
            <h3 className="nh-neon-text text-lg font-black uppercase">ЭНЕРГИЯ НА НУЛЕ!</h3>
            <p className="text-xs font-semibold text-cyan-100">
              До <strong className="text-amber-200">ЛИХОРАДКИ ×3</strong> осталось{' '}
              <strong>{Math.max(1, 100 - Math.round(heist.fever))}%</strong>!
            </p>
            <button
              type="button"
              onClick={async () => {
                const res = await buyShopItem('heist_energy_pack_s');
                if (res.ok) {
                  setLowEnergyModal(false);
                  soundEngine.play('coin_shower');
                }
              }}
              className="nh-btn-spin flex h-12 w-full items-center justify-center text-xs uppercase"
            >
              +60 ⚡ + 180 ✨ · 15 ⭐ Stars
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await buyShopItem('heist_energy_coins');
                if (res.ok) {
                  setLowEnergyModal(false);
                  soundEngine.play('coin_shower');
                } else {
                  setLowEnergyModal(false);
                  onOpenShop('coins');
                }
              }}
              className="w-full rounded-full border border-amber-300/60 bg-amber-500/20 py-2.5 text-xs font-black text-amber-200"
            >
              +25 ⚡ за 800 🪙 Золота
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
