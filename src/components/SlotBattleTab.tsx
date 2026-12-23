import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Skull, Sparkles } from 'lucide-react';
import { ArenaVfxCanvas, type ArenaVfxHandle } from './ArenaVfxCanvas';
import { PaperDollBob } from './PaperDollBob';
import { useBobGame } from '../context/BobGameContext';
import { getStageDef, SLOT_SYMBOL_LIST, SLOT_SYMBOLS } from '../data/bobData';
import { soundFx } from '../game/soundFx';
import { hapticImpact } from '../lib/telegram';
import type { BetStep, SlotSymbol } from '../types/bobGame';

interface FloatingTxt {
  id: number;
  side: 'left' | 'right' | 'center';
  text: string;
  color: string;
}

const BET_STEPS: BetStep[] = [1, 2, 5];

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
  const [bobHp, setBobHp] = useState(stats.maxHp);
  const [enemyHp, setEnemyHp] = useState(stage.enemyHp);
  const [bobAttacking, setBobAttacking] = useState(false);
  const [bobRecoiling, setBobRecoiling] = useState(false);
  const [enemyAttacking, setEnemyAttacking] = useState(false);
  const [bobHit, setBobHit] = useState(false);
  const [enemyHit, setEnemyHit] = useState(false);
  const [bobShielded, setBobShielded] = useState(false);
  const [shakeArena, setShakeArena] = useState(false);
  const [floats, setFloats] = useState<FloatingTxt[]>([]);

  const [reels, setReels] = useState<[SlotSymbol, SlotSymbol, SlotSymbol]>(['patrick', 'patrick', 'patrick']);
  const [spinning, setSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [landed, setLanded] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [leverPulled, setLeverPulled] = useState(false);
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

  // Reset stage HP when currentStage or retry trigger changes
  useEffect(() => {
    outcomeLockRef.current = false;
    setEnemyHp(stage.enemyHp);
    setBobHp(stats.maxHp);
    setBobShielded(false);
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
    setBobAttacking(true);
    setBobRecoiling(true);
    setEnemyHit(true);
    if (isCrit || heavy) setShakeArena(true);
    vfxRef.current?.fireBobBurst(isCrit, heavy);
    if (heavy) vfxRef.current?.spawnCritShockwave(72, 66);
    soundFx.play('cannon_hit');
    hapticImpact(isCrit || heavy ? 'medium' : 'light', true);
    spawnFloat('right', isCrit ? `${t('arena_crit')} -${rawDmg.toLocaleString()}` : `-${rawDmg.toLocaleString()}`, isCrit ? '#FDE047' : '#FFFFFF');

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setBobAttacking(false);
      setBobRecoiling(false);
      setEnemyHit(false);
      setShakeArena(false);
    }, 240);

    setEnemyHp((prev) => {
      const next = Math.max(0, prev - rawDmg);
      if (next <= 0 && !outcomeLockRef.current) {
        outcomeLockRef.current = true;
        vfxRef.current?.spawnCoinRain(22);
        window.setTimeout(() => {
          if (mountedRef.current) triggerStageClear(stage.id);
        }, 420);
      }
      return next;
    });
  }, [spawnFloat, stage.id, t, triggerStageClear]);

  // Interactive Tap-to-Shoot on enemy/arena (220ms cooldown)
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

  // Enemy Real Attack Loop (Boss hits faster & harder; NO immortality!)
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

  // Optional Auto-Fight Bob Attack Loop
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
    setLeverPulled(true);
    setMarquee(t('slot_marquee_spin'));
    setPayoutTicker(t('slot_marquee_spin'));
    hapticImpact('light', true);

    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => soundFx.play('spin_tick'), 115);

    window.setTimeout(() => {
      if (mountedRef.current) setLeverPulled(false);
    }, 240);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReels((prev) => [res.reels[0], prev[1], prev[2]]);
      setSpinning([false, true, true]);
      setLanded([true, false, false]);
      soundFx.play('reel_stop', 1);
    }, 450);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReels((prev) => [res.reels[0], res.reels[1], prev[2]]);
      setSpinning([false, false, true]);
      setLanded([true, true, false]);
      soundFx.play('reel_stop', 2);
    }, 800);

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
    }, 1150);
  }, [addBattleRewards, dealDamageToEnemy, eventModal.type, spawnFloat, spinSlot, stats.maxHp, t]);

  // Auto-spin loop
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

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 46px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 64px)',
      }}
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0D7CE0]"
    >
      {/* TOP 47%: Underwater Battle Arena (matching input_file_8.png) */}
      <section
        onClick={handleArenaTap}
        className={`relative mx-auto w-full max-w-[468px] flex-[0.47] cursor-pointer overflow-hidden select-none ${shakeArena ? 'bob-shake' : ''}`}
      >
        <img src="/assets/bob/bg/arena_underwater.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />

        {/* 60 FPS Canvas VFX Layer */}
        <ArenaVfxCanvas ref={vfxRef} />

        {/* Arena Title + Top-Right Controls */}
        <div className="relative z-20 flex items-start justify-between px-2.5 pt-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openWheelModal();
            }}
            className={`bob-pill inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-black active:scale-95 ${
              wheelFreeReady
                ? 'animate-pulse bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3D1C02]'
                : 'bg-[#0E3675]/90 text-white'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            {t('slot_wheel_btn')}
          </button>

          <div className="text-center leading-tight">
            <h1 className="bob-font bob-outline-text text-[14px] font-black uppercase tracking-wide text-white">
              {t('arena_title')}
            </h1>
            <p className="bob-outline-sm text-[9.5px] font-extrabold text-cyan-100">
              {stage.isBoss ? t('arena_boss_sub', { n: stage.id }) : t('arena_stage_sub', { n: stage.id })}
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleAutoFight();
            }}
            className={`bob-btn bob-chamfer px-2 py-1 text-[8.5px] font-black uppercase leading-tight ${
              state.autoFight ? 'bob-btn-yellow' : 'bob-btn-blue'
            }`}
          >
            <span className="block">{t('arena_auto_fight')}</span>
            <span className="block">[{state.autoFight ? t('arena_on') : t('arena_off')}]</span>
          </button>
        </div>

        {/* Authentic input_file_8.png HP Bars */}
        <div className="relative z-20 mt-1.5 grid grid-cols-2 items-center gap-2.5 px-2.5">
          {/* Bob HP Bar with mini framed portrait */}
          <div className="flex items-center gap-1">
            <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border-2 border-[#101E42] bg-[#FFE45C] shadow">
              <img src="/assets/bob/bob_base.png" alt="Bob" className="h-full w-full scale-125 object-cover object-top" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="bob-outline-sm block text-[8.5px] font-black uppercase text-white">{t('arena_bob')}</span>
              <div className="relative h-3.5 overflow-hidden rounded-full border-2 border-[#101E42] bg-[#0B1F3A]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#22C55E] via-[#4ADE80] to-[#86EFAC] transition-all duration-200"
                  style={{ width: `${bobHpPct}%` }}
                />
                <span className="bob-outline-sm absolute inset-0 flex items-center justify-center text-[8px] font-black text-white">
                  {bobHp}/{stats.maxHp}
                </span>
              </div>
            </div>
          </div>

          {/* Enemy / Boss HP Bar with red skull badge */}
          <div className="flex items-center gap-1">
            <div className="min-w-0 flex-1 text-right">
              <span className="bob-outline-sm block truncate text-[8.5px] font-black uppercase text-amber-200">
                {stage.isBoss && stage.bossNameKey ? t('arena_boss', { name: t(stage.bossNameKey) }) : t('arena_stage', { n: stage.id })}
              </span>
              <div className="relative h-3.5 overflow-hidden rounded-full border-2 border-[#101E42] bg-[#0B1F3A]">
                <div
                  className="ml-auto h-full rounded-full bg-gradient-to-l from-[#DC2626] via-[#EF4444] to-[#FB923C] transition-all duration-200"
                  style={{ width: `${enemyHpPct}%` }}
                />
                <span className="bob-outline-sm absolute inset-0 flex items-center justify-center text-[8px] font-black text-white">
                  {enemyHp.toLocaleString()}/{stage.enemyHp.toLocaleString()}
                </span>
              </div>
            </div>
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#101E42] shadow ${stage.isBoss ? 'bg-gradient-to-b from-[#FB7185] to-[#B91C1C]' : 'bg-gradient-to-b from-[#60A5FA] to-[#1D4ED8]'}`}>
              <Skull className="h-4.5 w-4.5 text-white drop-shadow" />
            </div>
          </div>
        </div>

        {/* Characters Stage */}
        <div className="pointer-events-none absolute inset-x-3 bottom-1 z-10 flex items-end justify-between">
          <PaperDollBob
            equipped={state.equipped}
            inventory={state.inventory}
            size="arena"
            attacking={bobAttacking}
            recoiling={bobRecoiling}
            hit={bobHit}
            shielded={bobShielded}
          />

          <div
            className={`relative flex h-[126px] w-[126px] items-end justify-center ${
              enemyAttacking ? 'bob-lunge-left' : enemyHit ? 'bob-hit-flash' : 'bob-idle'
            }`}
          >
            <img
              src={stage.enemySprite}
              alt="Enemy"
              className={`object-contain drop-shadow-[0_6px_12px_rgba(16,30,66,0.65)] ${
                stage.isBoss ? 'h-[126px] w-[126px]' : 'h-[108px] w-[108px]'
              }`}
            />
          </div>
        </div>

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

      {/* BOTTOM 53%: Ornate Pink & Gold 3-Reel Carnival Slot (matching input_file_8.png) */}
      <section className="relative mx-auto flex w-full max-w-[468px] flex-[0.53] flex-col justify-center bg-gradient-to-b from-[#0A53A8] via-[#2A1B6E] to-[#0B4F9E] px-2 py-1.5">
        <div className="relative flex items-center justify-center px-3">
          {/* Left Gold Structural Pipe */}
          <div className="bob-slot-gold-pipe pointer-events-none absolute left-0.5 top-9 z-0 flex h-[72%] w-3.5 flex-col items-center justify-around py-2">
            {[0, 1, 2, 3].map((b) => (
              <span key={b} className="bob-bulb" style={{ animationDelay: `${b * 0.16}s` }} />
            ))}
          </div>

          {/* Right Gold Structural Pipe + Interactive Pull Lever */}
          <div className="bob-slot-gold-pipe absolute right-0.5 top-9 z-0 flex h-[72%] w-3.5 flex-col items-center justify-around py-2">
            {[0, 1, 2, 3].map((b) => (
              <span key={b} className="bob-bulb" style={{ animationDelay: `${b * 0.16 + 0.08}s` }} />
            ))}
          </div>
          <button
            type="button"
            aria-label="Pull lever"
            disabled={busySpin}
            onClick={executeSpin}
            className="absolute -right-0.5 top-[22%] z-20 flex h-24 w-7 flex-col items-center justify-end active:scale-95"
          >
            <div className={`bob-lever-arm flex flex-col items-center ${leverPulled ? 'bob-lever-pull' : ''}`}>
              <div className="h-7 w-7 rounded-full border-[3px] border-[#101E42] bg-gradient-to-b from-[#FF8B8B] via-[#EF4444] to-[#991B1B] shadow-[0_2px_4px_rgba(0,0,0,0.45)]" />
              <div className="h-12 w-2.5 rounded-full border-x-2 border-[#101E42] bg-gradient-to-r from-slate-100 to-slate-400" />
            </div>
            <div className="h-6 w-5 rounded-r-lg border-2 border-[#101E42] bg-gradient-to-b from-amber-300 to-amber-600" />
          </button>

          {/* Main Pink & Gold Cabinet */}
          <div className="bob-slot-shell relative z-10 w-full px-2.5 pb-2.5 pt-1.5">
            {/* Marquee Lighted Crown Header */}
            <div className="relative -mt-4 mb-1.5 flex items-center justify-center rounded-2xl border-[3px] border-[#101E42] bg-gradient-to-b from-[#FFE85C] via-[#F59E0B] to-[#C2410C] px-3 py-1.5 shadow-[0_4px_0_#78350F]">
              <div className="pointer-events-none absolute inset-x-2 top-0.5 flex justify-between">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <span key={i} className="bob-bulb" style={{ animationDelay: `${i * 0.11}s` }} />
                ))}
              </div>
              <span className="bob-font bob-outline-sm truncate pt-1 text-[12.5px] font-black uppercase text-white">
                {marquee}
              </span>
            </div>

            {/* 3 Reels Housing + Flanking Golden Payline Triangles */}
            <div className="relative rounded-2xl border-[3px] border-[#101E42] bg-gradient-to-b from-[#701A43] to-[#4A0D2B] p-1.5 shadow-inner">
              <div className="pointer-events-none absolute -left-1.5 top-1/2 z-20 h-0 w-0 -translate-y-1/2 border-y-[8px] border-l-[10px] border-y-transparent border-l-[#FDE047] drop-shadow" />
              <div className="pointer-events-none absolute -right-1.5 top-1/2 z-20 h-0 w-0 -translate-y-1/2 border-y-[8px] border-r-[10px] border-y-transparent border-r-[#FDE047] drop-shadow" />

              <div className="grid grid-cols-3 gap-1.5">
                {reels.map((sym, idx) => {
                  const isSp = spinning[idx];
                  const isLand = landed[idx];
                  const def = SLOT_SYMBOLS[sym];
                  const strip = buildStrip(idx);
                  return (
                    <div key={idx} className="bob-reel-box flex h-[110px] items-center justify-center">
                      {isSp ? (
                        <div className="bob-strip-spin flex flex-col items-center gap-3 py-2">
                          {strip.map((s, si) => (
                            <img key={`${s}-${si}`} src={SLOT_SYMBOLS[s].icon} alt="" className="h-[58px] w-[58px] object-contain" />
                          ))}
                        </div>
                      ) : (
                        <div className={`flex flex-col items-center gap-0.5 ${isLand ? 'bob-reel-land' : ''}`}>
                          <img src={def.icon} alt={t(def.labelKey)} className="h-[72px] w-[72px] object-contain drop-shadow-[0_3px_5px_rgba(16,30,66,0.38)]" />
                          <span className="bob-font text-[9px] font-black uppercase tracking-tight text-[#101E42]">
                            {t(def.labelKey)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Payout Ticker Strip */}
            <div className="mt-1.5 flex h-6 items-center justify-center rounded-xl border-2 border-[#101E42] bg-[#FFE85C] px-2 shadow-inner">
              <span className="bob-font truncate text-[10px] font-black uppercase text-[#5C1D04]">
                {payoutTicker}
              </span>
            </div>

            {/* Control Deck: Bet | Huge SPIN! on Metallic Pedestal | UI Kit Toggle + Streak */}
            <div className="mt-2 grid grid-cols-[90px_1fr_92px] items-center gap-1.5">
              {/* Bet Selector */}
              <div className="flex flex-col items-center gap-1 rounded-2xl border-2 border-[#101E42] bg-[#701A43] p-1">
                <div className="grid w-full grid-cols-3 gap-0.5">
                  {BET_STEPS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      disabled={busySpin}
                      onClick={() => setBet(b)}
                      className={`bob-font flex h-8 items-center justify-center rounded-lg border-[2px] border-[#101E42] text-[10.5px] font-black transition-transform active:scale-90 ${
                        state.bet === b
                          ? 'bg-gradient-to-b from-[#FFF57A] to-[#F59E0B] text-[#3D1C02]'
                          : 'bg-[#FBCFE8] text-[#831843]'
                      }`}
                    >
                      ×{b}
                    </button>
                  ))}
                </div>
              </div>

              {/* Metallic 3D Pedestal + Huge Yellow SPIN Button */}
              <div className="bob-spin-deck p-1">
                <button
                  type="button"
                  disabled={busySpin}
                  onClick={executeSpin}
                  className="bob-btn bob-btn-yellow flex h-[54px] w-full flex-col items-center justify-center leading-none disabled:opacity-75"
                >
                  <span className="text-[19px] font-black uppercase tracking-wide">{t('slot_spin')}</span>
                  <span className="mt-0.5 text-[9.5px] font-extrabold opacity-85">
                    ({t('slot_energy_cost', { n: state.bet })})
                  </span>
                </button>
              </div>

              {/* Auto-Spin UI Kit Toggle + Streak */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={toggleAutoSpin}
                  className="flex flex-col items-center leading-none active:scale-95"
                >
                  <span className="bob-outline-sm mb-0.5 text-[8px] font-black uppercase text-white">
                    {t('slot_auto_spin')}
                  </span>
                  <img
                    src={state.autoSpin ? '/assets/bob/ui/toggle_on.png' : '/assets/bob/ui/toggle_off.png'}
                    alt={state.autoSpin ? 'ON' : 'OFF'}
                    className="h-[26px] w-[48px] object-contain drop-shadow"
                  />
                </button>
                <span className="bob-pill bg-[#4C1D95] px-2 py-0.5 text-[8.5px] font-black text-amber-200">
                  {t('slot_streak', { n: state.streak })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
