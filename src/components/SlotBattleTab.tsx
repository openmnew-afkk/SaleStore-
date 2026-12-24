import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Skull, Sparkles } from 'lucide-react';
import { ArenaVfxCanvas, type ArenaVfxHandle } from './ArenaVfxCanvas';
import { SpriteButton } from './SpriteButton';
import { useBobGame } from '../context/BobGameContext';
import { getStageDef, SLOT_SYMBOL_LIST, SLOT_SYMBOLS } from '../data/bobData';
import { soundFx } from '../game/soundFx';
import { hapticImpact } from '../lib/telegram';
import type { BetStep, HeroAnimState, SlotSymbol } from '../types/bobGame';

interface FloatingTxt {
  id: number;
  side: 'left' | 'right' | 'center';
  text: string;
  color: string;
}

const BET_STEPS: BetStep[] = [1, 2, 5];

const BOB_SPRITE: Record<HeroAnimState, string> = {
  idle: '/assets/bob/ult/heroes/bob_idle.png',
  jump: '/assets/bob/ult/heroes/bob_jump.png',
  shoot: '/assets/bob/ult/heroes/bob_shoot.png',
  victory: '/assets/bob/ult/heroes/bob_victory.png',
};

const PATRICK_SPRITE: Record<HeroAnimState, string> = {
  idle: '/assets/bob/ult/heroes/patrick_idle.png',
  jump: '/assets/bob/ult/heroes/patrick_jump.png',
  shoot: '/assets/bob/ult/heroes/patrick_shoot.png',
  victory: '/assets/bob/ult/heroes/patrick_victory.png',
};

export const SlotBattleTab: React.FC = () => {
  const {
    state,
    stats,
    battleResetSeq,
    eventModal,
    t,
    setBet,
    toggleAutoFight,
    toggleAutoSpin,
    spinSlot,
    addBattleRewards,
    triggerStageClear,
    triggerStageDefeat,
    openWheelModal,
    wheelFreeReady,
  } = useBobGame();

  const stage = useMemo(() => getStageDef(state.currentStage), [state.currentStage]);
  const hasCompanion = Boolean(state.equipped.companion);

  const [bobHp, setBobHp] = useState(stats.maxHp);
  const [enemyHp, setEnemyHp] = useState(stage.enemyHp);
  const [bobAnim, setBobAnim] = useState<HeroAnimState>('idle');
  const [patAnim, setPatAnim] = useState<HeroAnimState>('idle');
  const [enemyAttacking, setEnemyAttacking] = useState(false);
  const [bobHit, setBobHit] = useState(false);
  const [enemyHit, setEnemyHit] = useState(false);
  const [bobShielded, setBobShielded] = useState(false);
  const [shakeArena, setShakeArena] = useState(false);
  const [showMuzzle, setShowMuzzle] = useState(false);
  const [showImpact, setShowImpact] = useState<'none' | 'normal' | 'crit'>('none');
  const [showCoinBurst, setShowCoinBurst] = useState(false);
  const [floats, setFloats] = useState<FloatingTxt[]>([]);

  const [reels, setReels] = useState<[SlotSymbol, SlotSymbol, SlotSymbol]>(['patrick', 'patrick', 'patrick']);
  const [spinning, setSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [landed, setLanded] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [busySpin, setBusySpin] = useState(false);
  const [marquee, setMarquee] = useState(() => t('slot_marquee_idle'));
  const [payoutTicker, setPayoutTicker] = useState(() => t('arena_tap_hint'));

  const vfxRef = useRef<ArenaVfxHandle | null>(null);
  const seqRef = useRef(1);
  const mountedRef = useRef(true);
  const outcomeLockRef = useRef(false);
  const autoSpinBusyRef = useRef(false);
  const lastTapAtRef = useRef(0);
  const tickRef = useRef<number | null>(null);
  const bobShieldRef = useRef(false);

  useEffect(() => {
    bobShieldRef.current = bobShielded;
  }, [bobShielded]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (tickRef.current !== null) window.clearInterval(tickRef.current);
    };
  }, []);

  // Reset stage HP; trigger entrance jump only when advancing to stage > 1 (avoids initial load abort)
  useEffect(() => {
    outcomeLockRef.current = false;
    setEnemyHp(stage.enemyHp);
    setBobHp(stats.maxHp);
    setBobShielded(false);
    if (stage.id === 1 && battleResetSeq === 0) return;
    setBobAnim('jump');
    setPatAnim('jump');
    const tm = window.setTimeout(() => {
      if (mountedRef.current && !outcomeLockRef.current) {
        setBobAnim('idle');
        setPatAnim('idle');
      }
    }, 480);
    return () => window.clearTimeout(tm);
  }, [battleResetSeq, stage.enemyHp, stage.id, stats.maxHp]);

  const spawnFloat = useCallback((side: FloatingTxt['side'], text: string, color: string) => {
    const id = seqRef.current++;
    setFloats((prev) => [...prev.slice(-7), { id, side, text, color }]);
    window.setTimeout(() => {
      if (mountedRef.current) setFloats((prev) => prev.filter((f) => f.id !== id));
    }, 920);
  }, []);

  const dealDamageToEnemy = useCallback((rawDmg: number, isCrit: boolean, heavy = false) => {
    if (outcomeLockRef.current || rawDmg <= 0) return;
    setBobAnim('shoot');
    if (hasCompanion) setPatAnim('shoot');
    setShowMuzzle(true);
    setShowImpact(isCrit || heavy ? 'crit' : 'normal');
    setEnemyHit(true);
    if (isCrit || heavy) setShakeArena(true);
    vfxRef.current?.fireBobBurst(isCrit, heavy);
    if (heavy) vfxRef.current?.spawnCritShockwave(73, 66);
    soundFx.play('cannon_hit');
    hapticImpact(isCrit || heavy ? 'medium' : 'light', true);
    spawnFloat('right', isCrit ? `${t('arena_crit')} -${rawDmg.toLocaleString()}` : `-${rawDmg.toLocaleString()}`, isCrit ? '#FDE047' : '#FFFFFF');

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setShowMuzzle(false);
      setShowImpact('none');
      setEnemyHit(false);
      setShakeArena(false);
      if (!outcomeLockRef.current) {
        setBobAnim('idle');
        setPatAnim('idle');
      }
    }, 280);

    setEnemyHp((prev) => {
      const next = Math.max(0, prev - rawDmg);
      if (next <= 0 && !outcomeLockRef.current) {
        outcomeLockRef.current = true;
        setBobAnim('victory');
        setPatAnim('victory');
        setShowCoinBurst(true);
        vfxRef.current?.spawnCoinRain(24);
        window.setTimeout(() => {
          if (mountedRef.current) {
            setShowCoinBurst(false);
            triggerStageClear(stage.id);
          }
        }, 620);
      }
      return next;
    });
  }, [hasCompanion, spawnFloat, stage.id, t, triggerStageClear]);

  // Interactive Tap-to-Shoot
  const handleArenaTap = useCallback(() => {
    if (outcomeLockRef.current || eventModal.type !== 'none') return;
    const now = Date.now();
    if (now - lastTapAtRef.current < 220) return;
    lastTapAtRef.current = now;
    soundFx.unlock();
    const isCrit = Math.random() * 100 < stats.crit;
    const dmg = Math.max(1, Math.round(stats.atk * (0.9 + Math.random() * 0.22) * (isCrit ? 1.85 : 1)));
    dealDamageToEnemy(dmg, isCrit, false);
  }, [dealDamageToEnemy, eventModal.type, stats.atk, stats.crit]);

  // Real Enemy Attack Loop (no immortality!)
  useEffect(() => {
    if (eventModal.type !== 'none') return;
    const intervalMs = stage.isBoss ? 1700 : 2000;
    const id = window.setInterval(() => {
      if (outcomeLockRef.current) return;
      const blocked = bobShieldRef.current;
      setEnemyAttacking(true);
      vfxRef.current?.fireEnemyAttack(stage.isBoss, blocked);

      window.setTimeout(() => {
        if (!mountedRef.current || outcomeLockRef.current) return;
        const rawEDmg = Math.round(stage.enemyAtk * (0.85 + Math.random() * 0.3));
        const finalDmg = blocked ? Math.round(rawEDmg * 0.35) : rawEDmg;
        if (blocked) {
          spawnFloat('left', `${t('arena_shield')} -${finalDmg}`, '#67E8F9');
        } else {
          setBobHit(true);
          spawnFloat('left', `-${finalDmg}`, '#FCA5A5');
        }
        setBobHp((prev) => {
          const next = Math.max(0, prev - finalDmg);
          if (next <= 0 && !outcomeLockRef.current) {
            outcomeLockRef.current = true;
            window.setTimeout(() => {
              if (mountedRef.current) triggerStageDefeat(stage.id);
            }, 340);
          }
          return next;
        });
        window.setTimeout(() => {
          if (!mountedRef.current) return;
          setEnemyAttacking(false);
          setBobHit(false);
        }, 210);
      }, 300);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [eventModal.type, spawnFloat, stage.enemyAtk, stage.id, stage.isBoss, t, triggerStageDefeat]);

  // Optional Auto-Fight
  useEffect(() => {
    if (!state.autoFight || eventModal.type !== 'none') return;
    const id = window.setInterval(() => {
      if (outcomeLockRef.current) return;
      const isCrit = Math.random() * 100 < stats.crit;
      const dmg = Math.max(1, Math.round(stats.atk * (0.88 + Math.random() * 0.24) * (isCrit ? 1.8 : 1)));
      dealDamageToEnemy(dmg, isCrit, false);
    }, 1350);
    return () => window.clearInterval(id);
  }, [dealDamageToEnemy, eventModal.type, state.autoFight, stats.atk, stats.crit]);

  const executeSpin = useCallback(() => {
    if (autoSpinBusyRef.current || eventModal.type !== 'none') return;
    soundFx.unlock();
    const res = spinSlot();
    if (!res) return;

    autoSpinBusyRef.current = true;
    setBusySpin(true);
    setLanded([false, false, false]);
    setSpinning([true, true, true]);
    setMarquee(t('slot_marquee_spin'));
    setPayoutTicker(t('slot_marquee_spin'));
    hapticImpact('light', true);

    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => soundFx.play('spin_tick'), 115);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReels((prev) => [res.reels[0], prev[1], prev[2]]);
      setSpinning([false, true, true]);
      setLanded([true, false, false]);
      soundFx.play('reel_stop', 1);
    }, 440);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReels((prev) => [res.reels[0], res.reels[1], prev[2]]);
      setSpinning([false, false, true]);
      setLanded([true, true, false]);
      soundFx.play('reel_stop', 2);
    }, 780);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      if (tickRef.current !== null) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
      setReels(res.reels);
      setSpinning([false, false, false]);
      setLanded([true, true, true]);
      const msg = t(res.marqueeKey, res.marqueeVars);
      setMarquee(msg);
      setPayoutTicker(
        res.coins > 0 || res.gems > 0
          ? `${t('coins_short', { n: res.coins.toLocaleString() })}${res.gems > 0 ? ` · ${t('gems_short', { n: res.gems })}` : ''}`
          : msg
      );

      if (res.comboKind === 'coins' || res.comboKind === 'gem' || res.comboKind === 'double' || res.comboKind === 'spatula') {
        soundFx.play('win_coins');
        setShowCoinBurst(true);
        window.setTimeout(() => {
          if (mountedRef.current) setShowCoinBurst(false);
        }, 700);
        vfxRef.current?.spawnCoinRain(res.comboKind === 'coins' ? 18 : 10);
        if (res.coins > 0) spawnFloat('center', t('coins_short', { n: res.coins.toLocaleString() }), '#FDE047');
        if (res.gems > 0) spawnFloat('center', t('gems_short', { n: res.gems }), '#67E8F9');
      }
      if (res.damage > 0) {
        dealDamageToEnemy(res.damage, res.comboKind === 'cannon' || res.comboKind === 'patrick' || res.comboKind === 'spatula', res.comboKind === 'cannon' || res.comboKind === 'patrick');
      }
      if (res.healPct > 0) {
        soundFx.play('shield_heal');
        vfxRef.current?.spawnHealBurst();
        setBobShielded(true);
        const healAmt = Math.round((stats.maxHp * res.healPct) / 100);
        setBobHp((h) => Math.min(stats.maxHp, h + healAmt));
        spawnFloat('left', `${t('arena_heal')} +${healAmt}`, '#86EFAC');
        window.setTimeout(() => {
          if (mountedRef.current) setBobShielded(false);
        }, 4500);
      }

      if (res.comboKind === 'coins') addBattleRewards(0, 0, 10);
      setBusySpin(false);
      autoSpinBusyRef.current = false;
    }, 1120);
  }, [addBattleRewards, dealDamageToEnemy, eventModal.type, spawnFloat, spinSlot, stats.maxHp, t]);

  useEffect(() => {
    if (!state.autoSpin || busySpin || eventModal.type !== 'none') return;
    const id = window.setTimeout(() => executeSpin(), 550);
    return () => window.clearTimeout(id);
  }, [busySpin, eventModal.type, executeSpin, state.autoSpin]);

  const bobHpPct = Math.max(0, Math.min(100, Math.round((bobHp / Math.max(1, stats.maxHp)) * 100)));
  const enemyHpPct = Math.max(0, Math.min(100, Math.round((enemyHp / Math.max(1, stage.enemyHp)) * 100)));

  const buildStrip = (idx: number) => {
    const seq = [...SLOT_SYMBOL_LIST.slice(idx), ...SLOT_SYMBOL_LIST.slice(0, idx)];
    return [...seq, ...seq];
  };

  // Exact measured coordinates of the 3 cream windows inside slot_cabinet.png (820x726)
  const REEL_WINDOWS = [
    { left: '14.2%', width: '16.4%' },
    { left: '37.5%', width: '16.8%' },
    { left: '61.3%', width: '16.4%' },
  ];

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 66px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 84px)',
      }}
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0A3E82]"
    >
      {/* TOP 46%: Multi-Location Underwater Battle Arena */}
      <section
        onClick={handleArenaTap}
        className={`relative mx-auto w-full max-w-[468px] flex-[0.46] cursor-pointer overflow-hidden select-none border-b-[3px] border-[#101E42] ${shakeArena ? 'bob-shake' : ''}`}
      >
        <img src={stage.arenaBg} alt="" className="absolute inset-0 h-full w-full object-cover" />

        {/* 60 FPS Canvas VFX Layer */}
        <ArenaVfxCanvas ref={vfxRef} />

        {/* Symmetric Arena Header so title is DEAD CENTER */}
        <div className="relative z-20 grid grid-cols-[74px_1fr_74px] items-start px-2 pt-1.5">
          <div className="flex justify-start">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openWheelModal();
              }}
              className={`bob-pill inline-flex items-center gap-1 px-2 py-0.5 text-[8.5px] font-black active:scale-95 ${
                wheelFreeReady
                  ? 'animate-pulse bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3D1C02]'
                  : 'bg-[#0E3675]/90 text-white'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {t('slot_wheel_btn')}
            </button>
          </div>

          <div className="text-center leading-tight">
            <h1 className="bob-font bob-outline-text text-[13px] font-black uppercase text-white">
              {t('arena_title')}
            </h1>
            <p className="bob-outline-sm text-[9px] font-extrabold text-cyan-100">
              {stage.isBoss ? t('arena_boss_sub', { n: stage.id }) : t('arena_stage_sub', { n: stage.id })}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleAutoFight();
              }}
              className="flex flex-col items-center active:scale-95"
            >
              <span className="bob-outline-sm text-[7.5px] font-black uppercase text-white">{t('arena_auto_fight')}</span>
              <img
                src={state.autoFight ? '/assets/bob/ui/toggle_on.png' : '/assets/bob/ui/toggle_off.png'}
                alt=""
                className="h-[22px] w-[42px] object-contain drop-shadow"
              />
            </button>
          </div>
        </div>

        {/* HP Bars */}
        <div className="relative z-20 mt-1 grid grid-cols-2 items-center gap-2.5 px-2.5">
          <div className="flex items-center gap-1">
            <div className="h-7 w-7 shrink-0 overflow-hidden rounded-lg border-2 border-[#101E42] bg-[#FFE45C]">
              <img src="/assets/bob/ult/heroes/bob_idle.png" alt="Bob" className="h-full w-full scale-125 object-cover object-top" />
            </div>
            <div className="relative h-3.5 min-w-0 flex-1 overflow-hidden rounded-full border-2 border-[#101E42] bg-[#0B1F3A]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#86EFAC] transition-all duration-200"
                style={{ width: `${bobHpPct}%` }}
              />
              <span className="bob-outline-sm absolute inset-0 flex items-center justify-center text-[8px] font-black text-white">
                {bobHp}/{stats.maxHp}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <div className="relative h-3.5 min-w-0 flex-1 overflow-hidden rounded-full border-2 border-[#101E42] bg-[#0B1F3A]">
              <div
                className="ml-auto h-full rounded-full bg-gradient-to-l from-[#DC2626] via-[#EF4444] to-[#FB923C] transition-all duration-200"
                style={{ width: `${enemyHpPct}%` }}
              />
              <span className="bob-outline-sm absolute inset-0 flex items-center justify-center text-[8px] font-black text-white">
                {enemyHp.toLocaleString()}/{stage.enemyHp.toLocaleString()}
              </span>
            </div>
            <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#101E42] ${stage.isBoss ? 'bg-gradient-to-b from-[#FB7185] to-[#B91C1C]' : 'bg-gradient-to-b from-[#60A5FA] to-[#1D4ED8]'}`}>
              <Skull className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Animated Heroes + VFX Decals (#31) + Enemy */}
        <div className="pointer-events-none absolute inset-x-4 bottom-1 z-10 flex items-end justify-between">
          {/* Left Side: Animated Patrick (if equipped) + Animated 4-state Bob Warrior */}
          <div className="relative flex items-end">
            {hasCompanion && (
              <img
                src={PATRICK_SPRITE[patAnim]}
                alt="Patrick"
                className={`-mr-7 h-[82px] w-[82px] object-contain drop-shadow-[0_4px_6px_rgba(16,30,66,0.65)] transition-transform ${
                  patAnim === 'shoot' ? 'translate-x-2 scale-105' : patAnim === 'jump' ? '-translate-y-4' : 'bob-idle'
                }`}
              />
            )}
            <div className="relative">
              {/* Real VFX Shield Dome (#31) */}
              {bobShielded && (
                <img
                  src="/assets/bob/ult/vfx/vfx_shield.png"
                  alt=""
                  className="pointer-events-none absolute inset-[-18%] z-20 h-[136%] w-[136%] animate-pulse object-contain opacity-85"
                />
              )}
              <img
                src={BOB_SPRITE[bobAnim]}
                alt="Bob Warrior"
                className={`h-[132px] w-[132px] object-contain drop-shadow-[0_6px_10px_rgba(16,30,66,0.7)] transition-transform ${
                  bobAnim === 'shoot'
                    ? 'translate-x-4 scale-105'
                    : bobAnim === 'jump'
                    ? '-translate-y-5 scale-105'
                    : bobHit
                    ? 'bob-hit-flash'
                    : 'bob-idle'
                }`}
              />
              {/* Real VFX Muzzle Flash & Bubbles (#31) */}
              {showMuzzle && (
                <>
                  <img src="/assets/bob/ult/vfx/vfx_muzzle.png" alt="" className="absolute -right-8 top-[42%] z-20 h-16 w-16 object-contain" />
                  <img src="/assets/bob/ult/vfx/vfx_bubbles.png" alt="" className="absolute -right-12 top-[28%] z-20 h-14 w-14 object-contain opacity-90" />
                </>
              )}
            </div>
          </div>

          {/* Right Side: Studio Enemy / Boss + Real VFX Impact Decals */}
          <div className="relative flex h-[132px] w-[132px] items-end justify-center">
            <img
              src={stage.enemySprite}
              alt="Enemy"
              className={`object-contain drop-shadow-[0_6px_12px_rgba(16,30,66,0.7)] ${
                stage.isBoss ? 'h-[130px] w-[130px]' : 'h-[112px] w-[112px]'
              } ${enemyAttacking ? 'bob-lunge-left' : enemyHit ? 'bob-hit-flash' : 'bob-idle'}`}
            />
            {showImpact !== 'none' && (
              <img
                src={showImpact === 'crit' ? '/assets/bob/ult/vfx/vfx_lightning.png' : '/assets/bob/ult/vfx/vfx_explosion.png'}
                alt=""
                className="pointer-events-none absolute inset-0 z-20 m-auto h-24 w-24 animate-ping object-contain"
              />
            )}
          </div>
        </div>

        {/* Coin Burst VFX Decal (#31) */}
        {showCoinBurst && (
          <img
            src="/assets/bob/ult/vfx/vfx_coins.png"
            alt=""
            className="pointer-events-none absolute inset-0 z-20 m-auto h-28 w-28 animate-bounce object-contain"
          />
        )}

        {/* Floating Damage / Reward Text */}
        {floats.map((f) => (
          <span
            key={f.id}
            style={{
              left: f.side === 'left' ? '26%' : f.side === 'right' ? '74%' : '50%',
              top: f.side === 'center' ? '48%' : '42%',
              color: f.color,
            }}
            className="bob-float-num bob-font bob-outline-text pointer-events-none absolute z-30 whitespace-nowrap text-base font-black"
          >
            {f.text}
          </span>
        ))}
      </section>

      {/* BOTTOM 54%: REAL Studio PNG Slot Machine Cabinet (#23) + SpriteButton Controls */}
      <section className="relative mx-auto flex w-full max-w-[468px] flex-[0.54] flex-col items-center justify-evenly bg-gradient-to-b from-[#0A53A8] via-[#2A1B6E] to-[#08387A] px-2 py-1">
        {/* Ornate PNG Slot Cabinet (#23) — larger to close empty blue gap above SPIN */}
        <div className="relative mx-auto aspect-[820/726] max-h-[76%] w-full max-w-[366px]">
          <img
            src="/assets/bob/ult/chrome/slot_cabinet.png"
            alt="Slot Cabinet"
            draggable={false}
            className="pointer-events-none h-full w-full select-none object-contain drop-shadow-[0_8px_14px_rgba(6,21,51,0.65)]"
          />

          {/* Marquee text centered inside the pink lighted plaque (clear of top/bottom bulbs) */}
          <div className="pointer-events-none absolute left-[21%] right-[28%] top-[15.8%] flex h-[11.2%] items-center justify-center">
            <span className="bob-font bob-outline-sm truncate text-[10.5px] font-black uppercase text-[#FFF066]">
              {marquee}
            </span>
          </div>

          {/* 3 Spinning Reel Strips aligned pixel-snug inside the 3 cream windows of #23 */}
          {REEL_WINDOWS.map((win, idx) => {
            const sym = reels[idx];
            const isSp = spinning[idx];
            const isLand = landed[idx];
            const def = SLOT_SYMBOLS[sym];
            const strip = buildStrip(idx);
            return (
              <div
                key={idx}
                style={{ left: win.left, top: '41.2%', width: win.width, height: '28.6%' }}
                className="absolute overflow-hidden rounded-lg"
              >
                {isSp ? (
                  <div className="bob-strip-spin flex flex-col items-center gap-2 py-1">
                    {strip.map((s, si) => (
                      <img key={`${s}-${si}`} src={SLOT_SYMBOLS[s].icon} alt="" className="h-[46px] w-[46px] object-contain" />
                    ))}
                  </div>
                ) : (
                  <div className={`flex h-full w-full flex-col items-center justify-center ${isLand ? 'bob-reel-land' : ''}`}>
                    <img src={def.icon} alt={t(def.labelKey)} className="h-[72%] w-[86%] object-contain drop-shadow" />
                    <span className="bob-font text-[6.5px] font-black uppercase leading-none text-[#101E42]">
                      {t(def.labelKey)}
                    </span>
                  </div>
                )}
              </div>
            );
          })}

          {/* Payout ticker centered inside dark recessed tray (x: 34%..57.6%) */}
          <div className="pointer-events-none absolute left-[34%] top-[80.6%] flex h-[8.2%] w-[23.6%] items-center justify-center px-0.5">
            <span className="bob-font truncate text-[7px] font-black uppercase text-[#FFE85C]">
              {payoutTicker}
            </span>
          </div>

          {/* Invisible clickable hitbox over the red pull-lever on the right edge of #23 */}
          <button
            type="button"
            aria-label="Pull lever"
            disabled={busySpin}
            onClick={executeSpin}
            className="absolute right-[1%] top-[24%] h-[42%] w-[14%] cursor-pointer rounded-full active:scale-95"
          />
        </div>

        {/* Control Deck: Bet | Huge PNG SPIN! | UI Kit Auto-Spin Toggle + Streak */}
        <div className="grid w-full max-w-[400px] grid-cols-[88px_1fr_92px] items-center gap-2 pb-0.5">
          {/* Bet Selector */}
          <div className="grid grid-cols-3 gap-0.5 rounded-xl border-2 border-[#101E42] bg-[#4A0D2B]/90 p-1">
            {BET_STEPS.map((b) => (
              <button
                key={b}
                type="button"
                disabled={busySpin}
                onClick={() => setBet(b)}
                className={`bob-font flex h-8 items-center justify-center rounded-lg border-[1.5px] border-[#101E42] text-[10px] font-black transition-transform active:scale-90 ${
                  state.bet === b
                    ? 'bg-gradient-to-b from-[#FFF57A] to-[#F59E0B] text-[#3D1C02]'
                    : 'bg-[#FBCFE8] text-[#831843]'
                }`}
              >
                ×{b}
              </button>
            ))}
          </div>

          {/* Real Studio PNG Wide Gold SPIN Button */}
          <SpriteButton
            variant="wide_gold"
            disabled={busySpin}
            onClick={executeSpin}
            className="h-[58px] w-full"
          >
            <span className="text-[19px] font-black uppercase tracking-wide">{t('slot_spin')}</span>
            <span className="text-[9px] font-extrabold opacity-90">({t('slot_energy_cost', { n: state.bet })})</span>
          </SpriteButton>

          {/* Auto-Spin UI Kit Toggle + Streak */}
          <div className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              onClick={toggleAutoSpin}
              className="flex flex-col items-center leading-none active:scale-95"
            >
              <span className="bob-outline-sm mb-0.5 text-[7.5px] font-black uppercase text-white">
                {t('slot_auto_spin')}
              </span>
              <img
                src={state.autoSpin ? '/assets/bob/ui/toggle_on.png' : '/assets/bob/ui/toggle_off.png'}
                alt=""
                className="h-[24px] w-[46px] object-contain drop-shadow"
              />
            </button>
            <span className="bob-pill bg-[#4C1D95] px-2 py-[1px] text-[8px] font-black text-amber-200">
              {t('slot_streak', { n: state.streak })}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
