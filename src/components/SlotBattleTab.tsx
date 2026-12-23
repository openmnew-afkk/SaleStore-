import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Skull, Sparkles } from 'lucide-react';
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
    t,
    setBet,
    toggleAutoFight,
    toggleAutoSpin,
    spinSlot,
    addBattleRewards,
    triggerStageClear,
    openWheelModal,
    wheelFreeReady,
  } = useBobGame();

  const stage = useMemo(() => getStageDef(state.currentStage), [state.currentStage]);
  const [bobHp, setBobHp] = useState(stats.maxHp);
  const [enemyHp, setEnemyHp] = useState(stage.enemyHp);
  const [bobAttacking, setBobAttacking] = useState(false);
  const [enemyAttacking, setEnemyAttacking] = useState(false);
  const [bobHit, setBobHit] = useState(false);
  const [enemyHit, setEnemyHit] = useState(false);
  const [bobShielded, setBobShielded] = useState(false);
  const [shakeArena, setShakeArena] = useState(false);
  const [floats, setFloats] = useState<FloatingTxt[]>([]);

  const [reels, setReels] = useState<[SlotSymbol, SlotSymbol, SlotSymbol]>(['patrick', 'patrick', 'patrick']);
  const [spinning, setSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [bounced, setBounced] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [leverPulled, setLeverPulled] = useState(false);
  const [busySpin, setBusySpin] = useState(false);
  const [marquee, setMarquee] = useState(() => t('slot_marquee_idle'));

  const seqRef = useRef(1);
  const mountedRef = useRef(true);
  const stageClearLockRef = useRef(false);
  const autoSpinBusyRef = useRef(false);
  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (tickRef.current !== null) window.clearInterval(tickRef.current);
    };
  }, []);

  // Reset stage HP when currentStage changes
  useEffect(() => {
    stageClearLockRef.current = false;
    setEnemyHp(stage.enemyHp);
    setBobHp(stats.maxHp);
  }, [stage.enemyHp, stage.id, stats.maxHp]);

  const spawnFloat = useCallback((side: FloatingTxt['side'], text: string, color: string) => {
    const id = seqRef.current++;
    setFloats((prev) => [...prev.slice(-6), { id, side, text, color }]);
    window.setTimeout(() => {
      if (mountedRef.current) setFloats((prev) => prev.filter((f) => f.id !== id));
    }, 920);
  }, []);

  const dealDamageToEnemy = useCallback((rawDmg: number, isCrit: boolean) => {
    if (stageClearLockRef.current || rawDmg <= 0) return;
    setBobAttacking(true);
    setEnemyHit(true);
    if (isCrit) setShakeArena(true);
    soundFx.play('cannon_hit');
    hapticImpact(isCrit ? 'medium' : 'light', true);
    spawnFloat('right', isCrit ? `${t('arena_crit')} -${rawDmg.toLocaleString()}` : `-${rawDmg.toLocaleString()}`, isCrit ? '#FDE047' : '#FFFFFF');
    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setBobAttacking(false);
      setEnemyHit(false);
      setShakeArena(false);
    }, 280);

    setEnemyHp((prev) => {
      const next = Math.max(0, prev - rawDmg);
      if (next <= 0 && !stageClearLockRef.current) {
        stageClearLockRef.current = true;
        window.setTimeout(() => {
          if (mountedRef.current) triggerStageClear(stage.id);
        }, 420);
      }
      return next;
    });
  }, [spawnFloat, stage.id, t, triggerStageClear]);

  // Live Auto-Fight background combat loop
  useEffect(() => {
    if (!state.autoFight) return;
    const id = window.setInterval(() => {
      if (stageClearLockRef.current) return;
      const isCrit = Math.random() * 100 < stats.crit;
      const dmg = Math.round(stats.atk * (0.9 + Math.random() * 0.25) * (isCrit ? 1.8 : 1));
      dealDamageToEnemy(dmg, isCrit);

      window.setTimeout(() => {
        if (!mountedRef.current || stageClearLockRef.current) return;
        setEnemyAttacking(true);
        setBobHit(true);
        const rawEDmg = Math.round(stage.enemyAtk * (0.8 + Math.random() * 0.3));
        const finalDmg = bobShielded ? Math.round(rawEDmg * 0.45) : rawEDmg;
        spawnFloat('left', `-${finalDmg}`, '#FCA5A5');
        setBobHp((prev) => {
          const next = prev - finalDmg;
          return next <= Math.round(stats.maxHp * 0.15) ? stats.maxHp : next;
        });
        window.setTimeout(() => {
          if (!mountedRef.current) return;
          setEnemyAttacking(false);
          setBobHit(false);
        }, 240);
      }, 650);
    }, 1900);
    return () => window.clearInterval(id);
  }, [bobShielded, dealDamageToEnemy, spawnFloat, stage.enemyAtk, state.autoFight, stats.atk, stats.crit, stats.maxHp]);

  const executeSpin = useCallback(() => {
    if (autoSpinBusyRef.current) return;
    soundFx.unlock();
    const res = spinSlot();
    if (!res) return;

    autoSpinBusyRef.current = true;
    setBusySpin(true);
    setBounced([false, false, false]);
    setSpinning([true, true, true]);
    setLeverPulled(true);
    setMarquee(t('slot_marquee_spin'));
    hapticImpact('light', true);

    if (tickRef.current !== null) window.clearInterval(tickRef.current);
    tickRef.current = window.setInterval(() => soundFx.play('spin_tick'), 120);

    window.setTimeout(() => {
      if (mountedRef.current) setLeverPulled(false);
    }, 240);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReels((prev) => [res.reels[0], prev[1], prev[2]]);
      setSpinning([false, true, true]);
      setBounced([true, false, false]);
      soundFx.play('reel_stop', 1);
    }, 460);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      setReels((prev) => [res.reels[0], res.reels[1], prev[2]]);
      setSpinning([false, false, true]);
      setBounced([true, true, false]);
      soundFx.play('reel_stop', 2);
    }, 820);

    window.setTimeout(() => {
      if (!mountedRef.current) return;
      if (tickRef.current !== null) {
        window.clearInterval(tickRef.current);
        tickRef.current = null;
      }
      setReels(res.reels);
      setSpinning([false, false, false]);
      setBounced([true, true, true]);
      setMarquee(t(res.marqueeKey, res.marqueeVars));

      if (res.comboKind === 'coins' || res.comboKind === 'gem' || res.comboKind === 'double') {
        soundFx.play('win_coins');
        if (res.coins > 0) spawnFloat('center', t('coins_short', { n: res.coins.toLocaleString() }), '#FDE047');
        if (res.gems > 0) spawnFloat('center', t('gems_short', { n: res.gems }), '#67E8F9');
      }
      if (res.damage > 0) {
        dealDamageToEnemy(res.damage, res.comboKind === 'cannon' || res.comboKind === 'patrick' || res.comboKind === 'spatula');
      }
      if (res.healPct > 0) {
        soundFx.play('shield_heal');
        setBobShielded(true);
        const healAmt = Math.round((stats.maxHp * res.healPct) / 100);
        setBobHp((h) => Math.min(stats.maxHp, h + healAmt));
        spawnFloat('left', `${t('arena_heal')} +${healAmt}`, '#86EFAC');
        window.setTimeout(() => {
          if (mountedRef.current) setBobShielded(false);
        }, 4000);
      }

      // Bonus battle XP reward every few spins
      if (res.comboKind === 'coins') addBattleRewards(0, 0, 10);

      setBusySpin(false);
      autoSpinBusyRef.current = false;
    }, 1180);
  }, [addBattleRewards, dealDamageToEnemy, spawnFloat, spinSlot, stats.maxHp, t]);

  // Auto-spin loop
  useEffect(() => {
    if (!state.autoSpin || busySpin) return;
    const id = window.setTimeout(() => executeSpin(), 550);
    return () => window.clearTimeout(id);
  }, [busySpin, executeSpin, state.autoSpin]);

  const bobHpPct = Math.max(0, Math.min(100, Math.round((bobHp / Math.max(1, stats.maxHp)) * 100)));
  const enemyHpPct = Math.max(0, Math.min(100, Math.round((enemyHp / Math.max(1, stage.enemyHp)) * 100)));

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 46px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 74px)',
      }}
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0D7CE0]"
    >
      {/* TOP 46%: Underwater Battle Arena */}
      <section className={`relative mx-auto w-full max-w-[468px] flex-[0.47] overflow-hidden ${shakeArena ? 'bob-shake' : ''}`}>
        <img
          src="/assets/bob/bg/arena_underwater.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Arena Header Bar */}
        <div className="relative z-20 flex items-center justify-between gap-2 px-2.5 pt-2">
          <div className="bob-pill inline-flex items-center gap-1 bg-gradient-to-b from-[#2563EB] to-[#1E3A8A] px-2.5 py-0.5 text-[10px] font-black text-white">
            {stage.isBoss && <Skull className="h-3.5 w-3.5 text-amber-300" />}
            <span>
              {stage.isBoss && stage.bossNameKey
                ? t('arena_boss', { name: t(stage.bossNameKey) })
                : t('arena_stage', { n: stage.id })}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openWheelModal}
              className={`bob-pill inline-flex items-center gap-1 px-2 py-0.5 text-[9.5px] font-black active:scale-95 ${
                wheelFreeReady
                  ? 'animate-pulse bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#3D1C02]'
                  : 'bg-[#0E3675] text-white'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {t('slot_wheel_btn')}
            </button>
            <button
              type="button"
              onClick={toggleAutoFight}
              className={`bob-pill px-2.5 py-0.5 text-[9.5px] font-black active:scale-95 ${
                state.autoFight
                  ? 'bg-gradient-to-b from-[#86EFAC] to-[#16A34A] text-white'
                  : 'bg-slate-600 text-slate-200'
              }`}
            >
              {t('arena_auto_fight')}: {state.autoFight ? t('arena_on') : t('arena_off')}
            </button>
          </div>
        </div>

        {/* HP Bars Row */}
        <div className="relative z-20 mt-2 grid grid-cols-2 gap-3 px-3">
          <div>
            <div className="mb-0.5 flex items-center justify-between text-[10px] font-black text-white bob-outline-sm">
              <span>{t('arena_bob')}</span>
              <span>{bobHp}/{stats.maxHp}</span>
            </div>
            <div className="h-3.5 overflow-hidden rounded-full border-2 border-[#101E42] bg-[#0F172A]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#86EFAC] transition-all duration-200"
                style={{ width: `${bobHpPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-0.5 flex items-center justify-between text-[10px] font-black text-white bob-outline-sm">
              <span className="truncate">{stage.isBoss && stage.bossNameKey ? t(stage.bossNameKey) : t('arena_stage', { n: stage.id })}</span>
              <span>{enemyHp.toLocaleString()}</span>
            </div>
            <div className="h-3.5 overflow-hidden rounded-full border-2 border-[#101E42] bg-[#0F172A]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#EF4444] to-[#FB923C] transition-all duration-200"
                style={{ width: `${enemyHpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Characters Stage */}
        <div className="absolute inset-x-3 bottom-2 z-10 flex items-end justify-between">
          <PaperDollBob
            equipped={state.equipped}
            inventory={state.inventory}
            size="arena"
            attacking={bobAttacking}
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
              className={`object-contain drop-shadow-[0_6px_10px_rgba(16,30,66,0.6)] ${
                stage.isBoss ? 'h-[126px] w-[126px]' : 'h-[106px] w-[106px]'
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

      {/* BOTTOM 53%: Pink & Gold 3-Reel Carnival Slot Machine */}
      <section className="relative mx-auto flex w-full max-w-[468px] flex-[0.53] flex-col justify-center bg-gradient-to-b from-[#0C4FA6] via-[#2B1F74] to-[#0B61B8] px-2.5 py-2">
        <div className="relative pr-4">
          {/* Red Pull-Lever on Right Edge */}
          <div className="pointer-events-none absolute right-0 top-1/2 z-0 flex h-24 w-4 -translate-y-1/2 flex-col items-center justify-end">
            <div className="h-20 w-2 rounded-full border border-[#101E42] bg-amber-300" />
            <div className={`bob-lever-arm absolute bottom-4 flex flex-col items-center ${leverPulled ? 'bob-lever-pull' : ''}`}>
              <div className="h-6 w-6 rounded-full border-[3px] border-[#101E42] bg-gradient-to-b from-[#FF7B7B] to-[#DC2626]" />
              <div className="h-12 w-2 rounded-full border-x border-[#101E42] bg-slate-200" />
            </div>
            <div className="h-7 w-4 rounded-r-lg border-2 border-[#101E42] bg-amber-400" />
          </div>

          <div className="bob-slot-shell relative z-10 px-2.5 pb-2.5 pt-2">
            {/* Marquee Banner */}
            <div className="mb-2 flex h-9 items-center justify-center rounded-2xl border-[3px] border-[#101E42] bg-gradient-to-b from-[#FFE654] via-[#F59E0B] to-[#D97706] px-2 shadow-inner">
              <span className="bob-font bob-outline-sm truncate text-[13px] font-black uppercase text-white">
                {marquee}
              </span>
            </div>

            {/* 3 Cream-White Reels */}
            <div className="grid grid-cols-3 gap-2 rounded-2xl border-[3px] border-[#101E42] bg-[#831843] p-1.5">
              {reels.map((sym, idx) => {
                const isSp = spinning[idx];
                const isBnc = bounced[idx];
                const def = SLOT_SYMBOLS[sym];
                return (
                  <div key={idx} className="bob-reel-box flex h-[112px] items-center justify-center">
                    {isSp ? (
                      <div className="bob-reel-spin flex flex-col items-center gap-3">
                        {SLOT_SYMBOL_LIST.slice(idx, idx + 4).map((s) => (
                          <img key={s} src={SLOT_SYMBOLS[s].icon} alt="" className="h-14 w-14 object-contain" />
                        ))}
                      </div>
                    ) : (
                      <div className={`flex flex-col items-center gap-0.5 ${isBnc ? 'bob-reel-bounce' : ''}`}>
                        <img src={def.icon} alt={t(def.labelKey)} className="h-[72px] w-[72px] object-contain drop-shadow-[0_3px_4px_rgba(16,30,66,0.35)]" />
                        <span className="bob-font text-[9.5px] font-black uppercase text-[#101E42]">
                          {t(def.labelKey)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom Controls: Bet | Big Yellow SPIN! | Auto-Spin + Streak */}
            <div className="mt-2.5 flex items-center justify-between gap-2">
              {/* Bet Selector */}
              <div className="flex flex-col items-center gap-1 rounded-2xl border-2 border-[#101E42] bg-[#831843] p-1">
                <div className="flex gap-0.5">
                  {BET_STEPS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      disabled={busySpin}
                      onClick={() => setBet(b)}
                      className={`bob-font h-8 w-8 rounded-xl border-2 border-[#101E42] text-[11px] font-black transition-transform active:scale-90 ${
                        state.bet === b
                          ? 'bg-gradient-to-b from-[#FFF066] to-[#F59E0B] text-[#3D1C02]'
                          : 'bg-[#FBCFE8] text-[#831843]'
                      }`}
                    >
                      ×{b}
                    </button>
                  ))}
                </div>
              </div>

              {/* Big Yellow 3D SPIN Button */}
              <button
                type="button"
                disabled={busySpin}
                onClick={executeSpin}
                className="bob-btn bob-btn-yellow flex h-[56px] flex-1 flex-col items-center justify-center leading-none disabled:opacity-75"
              >
                <span className="text-[19px] font-black uppercase tracking-wide">{t('slot_spin')}</span>
                <span className="mt-0.5 text-[10px] font-extrabold opacity-85">
                  ({t('slot_energy_cost', { n: state.bet })})
                </span>
              </button>

              {/* Auto-Spin + Streak */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={toggleAutoSpin}
                  className={`bob-pill px-2.5 py-1 text-[9px] font-black uppercase active:scale-95 ${
                    state.autoSpin
                      ? 'bg-gradient-to-b from-[#86EFAC] to-[#16A34A] text-white'
                      : 'bg-gradient-to-b from-[#FDA4AF] to-[#DC2626] text-white'
                  }`}
                >
                  {t('slot_auto_spin')}: {state.autoSpin ? t('arena_on') : t('arena_off')}
                </button>
                <span className="bob-pill bg-[#4C1D95] px-2.5 py-0.5 text-[9px] font-black text-amber-200">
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
