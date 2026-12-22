import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, HelpCircle, Lock, Sparkles, X, Zap } from 'lucide-react';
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

interface FlyingLabel {
  id: number;
  x: number;
  text: string;
  color: string;
}

interface FlyingSprite {
  id: number;
  icon: string;
  tx: number;
  ty: number;
  rot: number;
  delayMs: number;
}

const BET_COLORS: Record<number, string> = {
  1: 'from-cyan-500 to-blue-600 border-cyan-300',
  2: 'from-violet-500 to-indigo-600 border-violet-300',
  5: 'from-amber-400 to-orange-600 border-yellow-200',
  10: 'from-fuchsia-500 via-pink-500 to-amber-400 border-white',
};

const HOLD_TO_AUTO_MS = 480;

function getAdjacentSymbol(sym: SlotSymbolId, offset: number): SlotSymbolId {
  const idx = SLOT_SYMBOL_ORDER.indexOf(sym);
  const len = SLOT_SYMBOL_ORDER.length;
  return SLOT_SYMBOL_ORDER[(idx + offset + len) % len];
}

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
  const locTier = heist.locationIndex + heist.prestigeLevel * 4;
  const locMult = 1 + locTier * 0.45;
  const locProgress = heist.buildingLevels.reduce((a, b) => a + b, 0);

  const canAffordAnyBuilding = useMemo(() => {
    return loc.buildings.some((b, i) => {
      const lv = heist.buildingLevels[i] ?? 0;
      if (lv >= 3) return false;
      const cost = Math.round(b.baseCost * Math.pow(1.65, lv) * (1 + heist.prestigeLevel * 0.45));
      return profile.coins >= cost;
    });
  }, [heist.buildingLevels, heist.prestigeLevel, loc.buildings, profile.coins]);

  const bet = heist.betMultiplier;
  const feverMult = feverActive ? 3 : 1;
  const jackpotGold = Math.round(1400 * bet * locMult * feverMult) + heist.totalSpins * 35;
  const jackpotCrystals = Math.round(120 * Math.max(1, bet * 0.65) * feverMult);

  const [reelSyms, setReelSyms] = useState<[SlotSymbolId, SlotSymbolId, SlotSymbolId]>([
    'jackpot',
    'crystal',
    'gold',
  ]);
  const [reelSpinning, setReelSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [reelLanded, setReelLanded] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [leverPulled, setLeverPulled] = useState(false);
  const [cabinetShake, setCabinetShake] = useState(false);
  const [paylineFlash, setPaylineFlash] = useState(false);
  const [busy, setBusy] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [autoCount, setAutoCount] = useState(0);
  const [nearMissActive, setNearMissActive] = useState(false);
  const [headline, setHeadline] = useState<string>('КРУТИ И СОРВИ КУШ!');
  const [winCountText, setWinCountText] = useState<string | null>(null);
  const [bigWinBanner, setBigWinBanner] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<SpinOutcome | null>(null);
  const [particles, setParticles] = useState<FlyingLabel[]>([]);
  const [sprites, setSprites] = useState<FlyingSprite[]>([]);
  const [holdPct, setHoldPct] = useState(0);
  const [showPaytable, setShowPaytable] = useState(false);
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

  const seqRef = useRef(1);
  const tickIntervalRef = useRef<number | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef(0);
  const didHoldRef = useRef(false);
  const autoSpinRef = useRef(false);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const countRafRef = useRef<number | null>(null);

  const stopTickLoop = useCallback(() => {
    if (tickIntervalRef.current !== null) {
      window.clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
  }, []);

  const stopHoldTimer = useCallback(() => {
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setHoldPct(0);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopTickLoop();
      stopHoldTimer();
      if (countRafRef.current !== null) window.cancelAnimationFrame(countRafRef.current);
    };
  }, [stopHoldTimer, stopTickLoop]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    if (!autoSpin) setAutoCount(0);
  }, [autoSpin]);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  const animateWinCountUp = useCallback((o: SpinOutcome) => {
    if (countRafRef.current !== null) window.cancelAnimationFrame(countRafRef.current);
    if (o.gold <= 0 && o.dust <= 0 && o.crystals <= 0) {
      setWinCountText(null);
      return;
    }
    const start = performance.now();
    const dur = 440;
    const step = (now: number) => {
      if (!mountedRef.current) return;
      const t = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      const parts: string[] = [];
      if (o.gold > 0) parts.push(`+${Math.round(o.gold * ease).toLocaleString('ru-RU')} 🪙`);
      if (o.dust > 0) parts.push(`+${Math.round(o.dust * ease)} ✨`);
      if (o.crystals > 0) parts.push(`+${Math.round(o.crystals * ease)} 💎`);
      setWinCountText(parts.join('  '));
      if (t < 1) {
        countRafRef.current = window.requestAnimationFrame(step);
      }
    };
    countRafRef.current = window.requestAnimationFrame(step);
  }, []);

  const spawnFountain = useCallback((o: SpinOutcome) => {
    const labelItems: Array<{ text: string; color: string; x: number }> = [];
    const poolIcons: string[] = [];

    if (o.gold > 0) {
      labelItems.push({ text: `+${o.gold.toLocaleString('ru-RU')} 🪙`, color: '#FDE047', x: 24 });
      poolIcons.push('/assets/neon/slot/sym_gold.png', '/assets/neon/slot/sym_gold.png');
    }
    if (o.dust > 0) {
      labelItems.push({ text: `+${o.dust} ✨`, color: '#D8B4FE', x: 50 });
      poolIcons.push('/assets/neon/slot/sym_dust.png');
    }
    if (o.crystals > 0) {
      labelItems.push({ text: `+${o.crystals} 💎`, color: '#67E8F9', x: 76 });
      poolIcons.push('/assets/neon/slot/sym_crystal.png');
    }
    if (o.energy > 0) {
      labelItems.push({ text: `+${o.energy} ⚡`, color: '#38BDF8', x: 50 });
      poolIcons.push('/assets/neon/slot/sym_energy.png');
    }
    if (o.shards && o.shardHeroId) {
      labelItems.push({ text: `+${o.shards} ${HEIST_HEROES[o.shardHeroId].name}`, color: '#4ADE80', x: 50 });
      poolIcons.push('/assets/neon/slot/sym_shard.png');
    }

    const createdLabels: FlyingLabel[] = labelItems.map((it) => ({
      id: seqRef.current++,
      x: it.x,
      text: it.text,
      color: it.color,
    }));
    setParticles((prev) => [...prev.slice(-8), ...createdLabels]);
    window.setTimeout(() => {
      if (!mountedRef.current) return;
      const ids = new Set(createdLabels.map((c) => c.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1100);

    const spriteCount = o.matchKind === 'jackpot' || o.feverTriggered ? 20 : o.matchKind === 'triple' ? 15 : 10;
    const iconPool = poolIcons.length > 0 ? poolIcons : ['/assets/neon/slot/sym_gold.png'];
    const createdSprites: FlyingSprite[] = Array.from({ length: spriteCount }, (_, idx) => ({
      id: seqRef.current++,
      icon: iconPool[idx % iconPool.length],
      tx: Math.round((Math.random() - 0.5) * 240),
      ty: -Math.round(90 + Math.random() * 115),
      rot: Math.round((Math.random() - 0.5) * 440),
      delayMs: (idx % 5) * 35,
    }));
    setSprites((prev) => [...prev.slice(-16), ...createdSprites]);
    window.setTimeout(() => {
      if (!mountedRef.current) return;
      const ids = new Set(createdSprites.map((s) => s.id));
      setSprites((prev) => prev.filter((s) => !ids.has(s.id)));
    }, 1180);
  }, []);

  const executeSpin = useCallback(async () => {
    if (busyRef.current || showWheelModal || showSafeModal || raidPrompt) return;
    soundEngine.unlock();
    setBusy(true);
    busyRef.current = true;
    setNearMissActive(false);
    setPaylineFlash(false);
    setWinCountText(null);
    setLastOutcome(null);
    setReelLanded([false, false, false]);
    setHeadline('КРУТИМ...');
    setLeverPulled(true);
    setReelSpinning([true, true, true]);
    if (autoSpinRef.current) setAutoCount((c) => c + 1);

    window.setTimeout(() => {
      if (mountedRef.current) setLeverPulled(false);
    }, 260);

    stopTickLoop();
    tickIntervalRef.current = window.setInterval(() => {
      if (mountedRef.current) soundEngine.play('slot_tick');
    }, 130);
    soundEngine.play('slot_tick');
    hapticImpact('light', profile.settings_json.haptics);

    const res = await spinSlot();
    if (!mountedRef.current) return;

    if (!res.ok || !res.outcome) {
      stopTickLoop();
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
    const isNear = out.nearMiss || out.reels[0] === out.reels[1];
    const t1 = 540;
    const t2 = 920;
    const t3 = isNear ? 1980 : 1320;

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReelSyms((prev) => [out.reels[0], prev[1], prev[2]]);
      setReelSpinning([false, true, true]);
      setReelLanded([true, false, false]);
      soundEngine.play('slot_stop', 1);
      hapticImpact('light', profile.settings_json.haptics);
    }, t1);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReelSyms((prev) => [out.reels[0], out.reels[1], prev[2]]);
      setReelSpinning([false, false, true]);
      setReelLanded([true, true, false]);
      soundEngine.play('slot_stop', 2);
      if (isNear) {
        setNearMissActive(true);
        setHeadline('ПОЧТИ ДЖЕКПОТ...');
        soundEngine.play('near_miss');
        hapticImpact('medium', profile.settings_json.haptics);
      }
    }, t2);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      stopTickLoop();
      setReelSyms(out.reels);
      setReelSpinning([false, false, false]);
      setReelLanded([true, true, true]);
      setNearMissActive(false);
      setLastOutcome(out);
      setHeadline(out.headline);
      animateWinCountUp(out);
      spawnFountain(out);

      const isBig =
        out.matchKind === 'jackpot' ||
        out.matchKind === 'triple' ||
        out.feverTriggered;

      if (out.matchKind !== 'consolation') {
        setPaylineFlash(true);
      }

      if (out.feverTriggered) {
        soundEngine.play('fever_start');
        hapticNotification('success', profile.settings_json.haptics);
        setCabinetShake(true);
        setBigWinBanner('FEVER ×3!');
        window.setTimeout(() => {
          if (!mountedRef.current) return;
          setCabinetShake(false);
          setBigWinBanner(null);
        }, 1450);
      } else if (out.matchKind === 'jackpot') {
        soundEngine.play('jackpot');
        hapticNotification('success', profile.settings_json.haptics);
        setCabinetShake(true);
        setBigWinBanner('ДЖЕКПОТ!');
        window.setTimeout(() => {
          if (!mountedRef.current) return;
          setCabinetShake(false);
          setBigWinBanner(null);
        }, 1450);
      } else if (isBig || out.matchKind === 'wheel' || out.matchKind === 'raid' || out.matchKind === 'safe') {
        soundEngine.play('coin_shower');
        hapticNotification('success', profile.settings_json.haptics);
        if (isBig) {
          setCabinetShake(true);
          setBigWinBanner('MEGA WIN!');
          window.setTimeout(() => {
            if (!mountedRef.current) return;
            setCabinetShake(false);
            setBigWinBanner(null);
          }, 1250);
        }
      } else {
        soundEngine.play('slot_stop', 3);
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
  }, [animateWinCountUp, profile.settings_json.haptics, raidPrompt, showSafeModal, showWheelModal, spawnFountain, spinSlot, stopTickLoop]);

  // Auto-spin loop
  useEffect(() => {
    if (!autoSpin || busy || showWheelModal || showSafeModal || raidPrompt || lowEnergyModal) return;
    const t = window.setTimeout(() => {
      if (autoSpinRef.current && !busyRef.current) void executeSpin();
    }, 640);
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

  const startHoldProgress = () => {
    didHoldRef.current = false;
    holdStartRef.current = performance.now();
    stopHoldTimer();
    const tick = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const pct = Math.min(100, (elapsed / HOLD_TO_AUTO_MS) * 100);
      setHoldPct(pct);
      if (elapsed >= HOLD_TO_AUTO_MS) {
        didHoldRef.current = true;
        setHoldPct(0);
        setAutoSpin((cur) => {
          const next = !cur;
          hapticImpact('medium', profile.settings_json.haptics);
          setHeadline(next ? 'АВТО-СПИН ВКЛ!' : 'АВТО-СПИН ВЫКЛ');
          return next;
        });
        return;
      }
      holdRafRef.current = window.requestAnimationFrame(tick);
    };
    holdRafRef.current = window.requestAnimationFrame(tick);
  };

  const energyPct = Math.min(100, Math.round((profile.lives / MAX_HEIST_ENERGY) * 100));
  const isWinningMatch = Boolean(lastOutcome && lastOutcome.matchKind !== 'consolation');
  const pipMood = feverActive
    ? 'drop-shadow-[0_0_18px_rgba(250,204,21,0.95)] scale-110'
    : nearMissActive
    ? 'drop-shadow-[0_0_18px_rgba(232,121,249,0.95)] scale-105'
    : isWinningMatch
    ? 'drop-shadow-[0_0_16px_rgba(74,222,128,0.85)] scale-105'
    : 'drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]';

  const pipChip = feverActive
    ? 'FEVER ×3!'
    : nearMissActive
    ? 'ДАВАЙ!'
    : lastOutcome?.matchKind === 'jackpot'
    ? 'КУШ!'
    : isWinningMatch
    ? 'ЕСТЬ!'
    : null;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#070516] select-none">
      {/* Fullscreen Scenic Location Background */}
      <img
        src={loc.bg}
        alt={loc.name}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-82"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070516]/72 via-[#070516]/22 to-[#070516]/94" />

      {/* Main Content */}
      <div
        style={{
          paddingTop: 'calc(var(--app-safe-top) + 52px)',
          paddingBottom: 'calc(var(--app-safe-bottom) + 84px)',
        }}
        className="relative z-10 mx-auto flex h-full w-full max-w-[468px] flex-col justify-between px-3"
      >
        {/* Top Bar: Location Pill + Vault + Wheel */}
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

        {/* Center Stage: Fever Tube + Reactive Pip + Jackpot Marquee + 3D Arcade Cabinet */}
        <div className="my-auto space-y-2">
          {/* Fever Bar */}
          <div
            className={`nh-glass mx-auto flex max-w-[376px] items-center gap-2 rounded-full px-3 py-1.5 ${
              feverActive ? 'nh-fever-active border-amber-300' : ''
            }`}
          >
            <Flame
              className={`h-4 w-4 shrink-0 ${
                feverActive ? 'animate-pulse fill-amber-300 text-amber-300' : 'text-fuchsia-300'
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

          {/* Cabinet Wrapper (holds peeking Pip, Jackpot Marquee, Pull-Lever & Bursts) */}
          <div className={`relative mx-auto max-w-[388px] pr-3 pt-4 ${cabinetShake ? 'nh-cabinet-shake' : ''}`}>
            {/* Reactive Mascot Pip peeking at top-left */}
            <div className="pointer-events-none absolute -top-2 left-2 z-20 flex items-end gap-1">
              <img
                src="/assets/neon/heroes/pip.png"
                alt="Пип"
                className={`nh-unit-idle h-12 w-12 object-contain transition-transform duration-200 ${pipMood}`}
              />
              {pipChip && (
                <span className="mb-5 rounded-full border border-amber-200 bg-[#1B0B3E]/95 px-2 py-0.5 text-[8px] font-black uppercase text-amber-200 shadow-lg">
                  {pipChip}
                </span>
              )}
            </div>

            {/* Progressive Jackpot Marquee + Info Trigger */}
            <div className="relative z-10 mx-auto -mb-3 flex max-w-[270px] items-center justify-center gap-1.5 rounded-t-2xl border-2 border-b-0 border-amber-300 bg-gradient-to-b from-[#45176E] to-[#1A0B3B] px-3 py-1 shadow-[0_-6px_22px_rgba(250,204,21,0.35)]">
              <div className="text-center leading-tight">
                <p className="text-[7.5px] font-black uppercase tracking-widest text-amber-200/90">
                  Прогрессивный Джекпот
                </p>
                <p className="nh-neon-text text-[12px] font-black tracking-wide">
                  {jackpotGold.toLocaleString('ru-RU')} 🪙 · {jackpotCrystals} 💎
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('ui_click');
                  setShowPaytable((v) => !v);
                }}
                aria-label="Таблица выплат"
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-amber-200"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Paytable Popover */}
            {showPaytable && (
              <div className="nh-glass absolute inset-x-3 top-11 z-40 space-y-1.5 rounded-2xl border-amber-300 p-3 text-[10px]">
                <div className="flex items-center justify-between">
                  <span className="font-black uppercase text-amber-200">Комбинации ×3</span>
                  <button
                    type="button"
                    onClick={() => setShowPaytable(false)}
                    className="rounded-full bg-white/10 p-0.5 text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[9.5px] font-bold text-white">
                  <div className="flex items-center gap-1.5 rounded-xl bg-white/5 px-2 py-1">
                    <img src="/assets/neon/slot/sym_jackpot.png" alt="" className="h-5 w-5 object-contain" />
                    <span>Джекпот</span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-xl bg-white/5 px-2 py-1">
                    <img src="/assets/neon/slot/sym_wheel.png" alt="" className="h-5 w-5 object-contain" />
                    <span>Колесо 360°</span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-xl bg-white/5 px-2 py-1">
                    <img src="/assets/neon/slot/sym_raid.png" alt="" className="h-5 w-5 object-contain" />
                    <span>Рейд ×5</span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-xl bg-white/5 px-2 py-1">
                    <img src="/assets/neon/slot/sym_safe.png" alt="" className="h-5 w-5 object-contain" />
                    <span>Взлом сейфа</span>
                  </div>
                </div>
              </div>
            )}

            {/* Right-Side Cyber Pull-Lever */}
            <div className="pointer-events-none absolute right-0 top-1/2 z-0 flex h-24 w-3.5 -translate-y-1/2 flex-col items-center justify-end">
              <div className="h-20 w-1.5 rounded-full bg-slate-700 ring-1 ring-amber-300/40" />
              <div
                className={`nh-lever-arm absolute bottom-4 flex flex-col items-center ${
                  leverPulled ? 'nh-lever-pulled' : ''
                }`}
              >
                <div className="h-5 w-5 rounded-full border-2 border-amber-200 bg-gradient-to-b from-fuchsia-400 to-rose-600 shadow-[0_0_12px_rgba(244,63,94,0.85)]" />
                <div className="h-12 w-1.5 rounded-full bg-gradient-to-r from-slate-300 to-slate-500" />
              </div>
              <div className="h-6 w-3.5 rounded-r-lg border border-amber-300/70 bg-gradient-to-b from-amber-300 to-orange-600" />
            </div>

            {/* Physical Arcade Slot Cabinet */}
            <div
              className={`nh-cabinet relative z-10 p-3 pt-4 ${
                feverActive
                  ? 'nh-fever-active border-amber-200'
                  : nearMissActive
                  ? 'nh-near-miss-glow'
                  : ''
              }`}
            >
              {/* Top LEDs */}
              <div className="mb-1.5 flex items-center justify-between px-3">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((dot) => (
                  <span
                    key={dot}
                    className="nh-led-pulse h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: dot % 2 === 0 ? '#FDE047' : '#22D3EE',
                      animationDelay: `${dot * 0.12}s`,
                    }}
                  />
                ))}
              </div>

              {/* Dynamic Win Strip / Count-Up Readout */}
              <div className="mb-2 flex h-7 items-center justify-center rounded-full border border-white/15 bg-[#060312]/90 px-3">
                <span
                  className={`truncate text-[11px] font-black uppercase tracking-wider ${
                    winCountText || lastOutcome?.matchKind === 'jackpot' || feverActive
                      ? 'nh-neon-text'
                      : nearMissActive
                      ? 'animate-pulse text-fuchsia-300'
                      : 'text-cyan-200'
                  }`}
                >
                  {winCountText || headline}
                </span>
              </div>

              {/* 3 Curved Cylindrical Drum Reels + Laser Payline */}
              <div className="relative grid grid-cols-3 gap-2">
                {/* Horizontal Laser Payline */}
                <div
                  className={`pointer-events-none absolute inset-x-[-6px] top-1/2 z-20 flex -translate-y-1/2 items-center justify-between ${
                    paylineFlash ? 'nh-payline-flash' : 'opacity-65'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rotate-45 border border-amber-100 bg-amber-300 shadow-[0_0_8px_#facc15]" />
                  <span className="mx-0.5 h-[2px] flex-1 bg-gradient-to-r from-amber-300 via-cyan-300 to-amber-300 shadow-[0_0_10px_#22d3ee]" />
                  <span className="h-2.5 w-2.5 rotate-45 border border-amber-100 bg-amber-300 shadow-[0_0_8px_#facc15]" />
                </div>

                {reelSyms.map((symId, idx) => {
                  const isSpin = reelSpinning[idx];
                  const isLand = reelLanded[idx];
                  const meta = SLOT_SYMBOLS[symId];
                  const topSym = SLOT_SYMBOLS[getAdjacentSymbol(symId, -1)];
                  const botSym = SLOT_SYMBOLS[getAdjacentSymbol(symId, 1)];
                  const isThirdNear = idx === 2 && isSpin && nearMissActive;
                  const isMatchedReel =
                    isWinningMatch &&
                    lastOutcome &&
                    (lastOutcome.matchKind === 'triple' ||
                      lastOutcome.matchKind === 'jackpot' ||
                      lastOutcome.matchKind === 'wheel' ||
                      lastOutcome.matchKind === 'raid' ||
                      lastOutcome.matchKind === 'safe' ||
                      (lastOutcome.matchKind === 'double' && idx < 2));
                  const dimReel =
                    isWinningMatch && lastOutcome?.matchKind === 'double' && idx === 2;

                  return (
                    <div
                      key={idx}
                      className={`nh-reel-window flex h-[142px] items-center justify-center ${
                        isThirdNear
                          ? 'nh-near-miss-glow'
                          : isMatchedReel
                          ? 'border-amber-200 shadow-[0_0_18px_rgba(250,204,21,0.6),inset_0_0_20px_rgba(250,204,21,0.28)]'
                          : ''
                      }`}
                    >
                      <div className="nh-drum-shade" />
                      {isSpin ? (
                        <div className="nh-reel-spinning flex flex-col items-center gap-3 py-2">
                          {SLOT_SYMBOL_ORDER.slice(idx * 2, idx * 2 + 4).map((sid) => (
                            <img
                              key={sid}
                              src={SLOT_SYMBOLS[sid].icon}
                              alt=""
                              className="h-[64px] w-[64px] object-contain"
                            />
                          ))}
                        </div>
                      ) : (
                        <div
                          className={`relative z-10 flex h-full w-full flex-col items-center justify-between py-1 ${
                            isLand ? 'nh-reel-land' : ''
                          } ${dimReel ? 'opacity-55 grayscale-[30%]' : ''}`}
                        >
                          <img
                            src={topSym.icon}
                            alt=""
                            className="h-[34px] w-[34px] object-contain opacity-40"
                          />
                          <div className="flex flex-col items-center">
                            <img
                              src={meta.icon}
                              alt={meta.label}
                              className={`h-[64px] w-[64px] object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)] ${
                                isMatchedReel ? 'scale-110 transition-transform' : ''
                              }`}
                            />
                          </div>
                          <img
                            src={botSym.icon}
                            alt=""
                            className="h-[34px] w-[34px] object-contain opacity-40"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Parabolic 3D Icon Fountain */}
                {sprites.map((sp) => (
                  <img
                    key={sp.id}
                    src={sp.icon}
                    alt=""
                    style={
                      {
                        left: '50%',
                        top: '50%',
                        ['--tx' as string]: `${sp.tx}px`,
                        ['--ty' as string]: `${sp.ty}px`,
                        ['--rot' as string]: `${sp.rot}deg`,
                        animationDelay: `${sp.delayMs}ms`,
                      } as React.CSSProperties
                    }
                    className="nh-particle-arc pointer-events-none absolute z-30 h-7 w-7 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.7)]"
                  />
                ))}

                {/* Floating Numeric Reward Pills */}
                {particles.map((p) => (
                  <span
                    key={p.id}
                    style={{ left: `${p.x}%`, top: '42%', color: p.color }}
                    className="nh-coin-fly pointer-events-none absolute z-30 whitespace-nowrap text-xs font-black drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                  >
                    {p.text}
                  </span>
                ))}

                {/* Non-blocking Big Win / Jackpot / Fever Burst Overlay */}
                {bigWinBanner && (
                  <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden rounded-2xl">
                    <div className="nh-rays-spin" />
                    <div className="relative rounded-full border-2 border-amber-200 bg-[#1B0A3E]/90 px-5 py-2 shadow-[0_0_32px_rgba(250,204,21,0.85)]">
                      <span className="nh-neon-text text-xl font-black uppercase tracking-wider">
                        {bigWinBanner}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom LEDs */}
              <div className="mt-2 flex items-center justify-between px-3">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((dot) => (
                  <span
                    key={dot}
                    className="nh-led-pulse h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: dot % 2 === 0 ? '#E879F9' : '#FACC15',
                      animationDelay: `${dot * 0.15}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Spin Deck */}
        <div className="mx-auto w-full max-w-[388px] space-y-2">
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

          {/* Bet Multiplier + Glossy Shimmer SPIN */}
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
              onPointerDown={startHoldProgress}
              onPointerUp={stopHoldTimer}
              onPointerLeave={stopHoldTimer}
              onPointerCancel={stopHoldTimer}
              onClick={() => {
                if (didHoldRef.current) return;
                if (autoSpin) {
                  setAutoSpin(false);
                  return;
                }
                void executeSpin();
              }}
              className={`nh-btn-spin nh-shimmer flex h-14 flex-1 flex-col items-center justify-center leading-tight ${
                autoSpin ? 'nh-btn-spin-auto' : ''
              }`}
            >
              {holdPct > 0 && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 bg-white/30 transition-none"
                  style={{ width: `${holdPct}%` }}
                />
              )}
              <span className="relative z-10 text-lg font-black uppercase tracking-wider">
                {autoSpin ? `СТОП АВТО ×${autoCount}` : busy ? 'КРУТИМ...' : 'КРУТИТЬ'}
              </span>
              <span className="relative z-10 text-[8.5px] font-extrabold opacity-85">
                {autoSpin
                  ? 'Нажми, чтобы остановить'
                  : isAdmin
                  ? 'ADMIN · БЕЗЛИМИТ'
                  : `${bet} ⚡ · Удержи = АВТО`}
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
