import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Shield, Skull, Trash2, X, Zap } from 'lucide-react';
import { useHeist } from '../context/HeistContext';
import {
  computeHeistHeroStats,
  HEIST_HERO_ORDER,
  HEIST_HEROES,
  HEIST_LOCATIONS,
} from '../data/heistData';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact, hapticNotification } from '../lib/telegram';
import type { HeistHeroId } from '../types/heist';

interface NeonLudusArenaProps {
  mode: 'raid' | 'boss';
  onExit: () => void;
}

const GRID_COLS = 4;
const GRID_ROWS = 3;
const SUMMON_COST = 40;
const MAX_TIER = 4;
const COL_X = [17, 39, 61, 83];
const HERO_ROW_Y = [61, 74, 87];

interface PlacedHero {
  uid: string;
  heroId: HeistHeroId;
  tier: number;
  row: number;
  col: number;
  hpRatio: number;
  popUntil?: number;
}

interface ActiveUnit {
  uid: string;
  team: 'hero' | 'enemy';
  heroId?: HeistHeroId;
  tier: number;
  name: string;
  sprite: string;
  combatStyle: 'melee' | 'ranged';
  projectileIcon: string;
  isBoss?: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shield: number;
  atk: number;
  def: number;
  critPct: number;
  atkSpeedMs: number;
  cooldownMs: number;
  stunMs: number;
  moving: boolean;
  strikeUntil: number;
  flashUntil: number;
}

interface Projectile {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  progress: number;
  durationMs: number;
  icon: string;
  attackerUid: string;
  targetUid: string;
}

interface FloatNum {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

export const NeonLudusArena: React.FC<NeonLudusArenaProps> = ({ mode, onExit }) => {
  const { profile, heist, completeRaid, completeLocationBoss } = useHeist();
  const loc = HEIST_LOCATIONS[heist.locationIndex] ?? HEIST_LOCATIONS[0];
  const totalWaves = mode === 'raid' ? 1 : 2;

  const [phase, setPhase] = useState<'prep' | 'fight'>('prep');
  const [waveIdx, setWaveIdx] = useState(0);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [summonMana, setSummonMana] = useState(mode === 'raid' ? 200 : 160);
  const [combatMana, setCombatMana] = useState(50);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [board, setBoard] = useState<PlacedHero[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [floats, setFloats] = useState<FloatNum[]>([]);
  const [outcome, setOutcome] = useState<'playing' | 'won' | 'lost'>('playing');
  const [rewardText, setRewardText] = useState<string>('');
  const [, setTick] = useState(0);

  const unitsRef = useRef<ActiveUnit[]>([]);
  const projRef = useRef<Projectile[]>([]);
  const seqRef = useRef(1);
  const finishRef = useRef(false);
  const lastFrameRef = useRef(0);
  const lastCommitRef = useRef(0);
  const speedRef = useRef<1 | 2>(1);
  const waveRef = useRef(0);

  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { waveRef.current = waveIdx; }, [waveIdx]);

  const flashBanner = useCallback((msg: string) => {
    setBanner(msg);
    window.setTimeout(() => setBanner((c) => (c === msg ? null : c)), 1400);
  }, []);

  const spawnFloat = useCallback((x: number, y: number, text: string, color: string) => {
    const id = seqRef.current++;
    setFloats((prev) => [...prev.slice(-12), { id, x, y, text, color }]);
    window.setTimeout(() => setFloats((prev) => prev.filter((f) => f.id !== id)), 900);
  }, []);

  useEffect(() => {
    setBoard([
      { uid: `ph-${seqRef.current++}`, heroId: 'jax', tier: 1, row: 0, col: 1, hpRatio: 1 },
      { uid: `ph-${seqRef.current++}`, heroId: 'nova', tier: 1, row: 2, col: 2, hpRatio: 1 },
      ...(mode === 'raid'
        ? [{ uid: `ph-${seqRef.current++}`, heroId: 'rex' as HeistHeroId, tier: 1, row: 2, col: 0, hpRatio: 1 }]
        : []),
    ]);
  }, [mode]);

  const enemyPreview = useMemo(() => {
    const scale = 1 + (heist.locationIndex + heist.prestigeLevel * 4) * 0.35;
    if (mode === 'boss' && waveIdx === 1) {
      return [
        { name: loc.boss.name, sprite: loc.boss.sprite, hp: Math.round(loc.boss.hp * scale * 0.85), x: 50, y: 24, isBoss: true },
      ];
    }
    const guardHp = Math.round(1300 * scale);
    return [
      { name: 'Охранник', sprite: loc.boss.sprite, hp: guardHp, x: 32, y: 24, isBoss: false },
      { name: 'Дрон-Страж', sprite: loc.boss.sprite, hp: guardHp, x: 68, y: 24, isBoss: false },
    ];
  }, [heist.locationIndex, heist.prestigeLevel, loc.boss.hp, loc.boss.name, loc.boss.sprite, mode, waveIdx]);

  const handleSummon = () => {
    if (phase !== 'prep' || summonMana < SUMMON_COST || board.length >= GRID_COLS * GRID_ROWS) return;
    const used = new Set(board.map((h) => `${h.row}:${h.col}`));
    const free: Array<{ row: number; col: number }> = [];
    for (let r = 0; r < GRID_ROWS; r++) for (let c = 0; c < GRID_COLS; c++) if (!used.has(`${r}:${c}`)) free.push({ row: r, col: c });
    if (free.length === 0) return;
    const hid = HEIST_HERO_ORDER[Math.floor(Math.random() * HEIST_HERO_ORDER.length)];
    free.sort((a, b) => (hid === 'jax' ? a.row - b.row : b.row - a.row));
    const slot = free[0];
    soundEngine.play('ui_click');
    hapticImpact('light', profile.settings_json.haptics);
    setSummonMana((m) => m - SUMMON_COST);
    setBoard((prev) => [...prev, { uid: `ph-${seqRef.current++}`, heroId: hid, tier: 1, row: slot.row, col: slot.col, hpRatio: 1, popUntil: performance.now() + 420 }]);
  };

  const handleCellTap = (row: number, col: number) => {
    if (phase !== 'prep') return;
    const occ = board.find((h) => h.row === row && h.col === col);
    if (!selectedUid) {
      if (occ) {
        soundEngine.play('ui_click');
        setSelectedUid(occ.uid);
      }
      return;
    }
    if (occ && occ.uid === selectedUid) {
      setSelectedUid(null);
      return;
    }
    const sel = board.find((h) => h.uid === selectedUid);
    if (!sel) {
      setSelectedUid(occ?.uid ?? null);
      return;
    }
    if (!occ) {
      soundEngine.play('ui_click');
      setBoard((prev) => prev.map((h) => (h.uid === selectedUid ? { ...h, row, col } : h)));
      setSelectedUid(null);
      return;
    }
    if (occ.heroId === sel.heroId && occ.tier === sel.tier && occ.tier < MAX_TIER) {
      const nextTier = occ.tier + 1;
      soundEngine.play('renovate');
      hapticNotification('success', profile.settings_json.haptics);
      setBoard((prev) =>
        prev.filter((h) => h.uid !== selectedUid).map((h) => (h.uid === occ.uid ? { ...h, tier: nextTier, hpRatio: 1, popUntil: performance.now() + 480 } : h))
      );
      setSelectedUid(null);
      flashBanner(`СЛИЯНИЕ! ${HEIST_HEROES[occ.heroId].name} ${'★'.repeat(nextTier)}`);
      return;
    }
    setSelectedUid(occ.uid);
  };

  const applyDamage = useCallback((attacker: ActiveUnit | undefined, target: ActiveUnit, raw: number, forceCrit = false) => {
    if (target.hp <= 0) return;
    const isCrit = forceCrit || Math.random() * 100 < (attacker?.critPct ?? 12);
    let dmg = Math.max(18, Math.round(raw * (100 / (100 + target.def * 1.8)) * (isCrit ? 1.6 : 1)));
    if (target.shield > 0) {
      const abs = Math.min(target.shield, dmg);
      target.shield -= abs;
      dmg -= abs;
    }
    target.hp = Math.max(0, target.hp - dmg);
    target.flashUntil = performance.now() + 200;
    spawnFloat(target.x, target.y - 6, isCrit ? `-${dmg}!` : `-${dmg}`, isCrit ? '#FDE047' : '#FFFFFF');
  }, [spawnFloat]);

  const startFight = () => {
    if (board.length === 0) return;
    soundEngine.play('bomb');
    hapticImpact('medium', profile.settings_json.haptics);
    finishRef.current = false;
    projRef.current = [];
    setSelectedUid(null);

    const heroes: ActiveUnit[] = board.map((bh, i) => {
      const bp = HEIST_HEROES[bh.heroId];
      const st = computeHeistHeroStats(bh.heroId, heist.heroes[bh.heroId]);
      const mult = Math.pow(1.82, bh.tier - 1);
      const maxHp = Math.round(st.maxHp * mult);
      return {
        uid: bh.uid,
        team: 'hero',
        heroId: bh.heroId,
        tier: bh.tier,
        name: bp.name,
        sprite: bp.sprite,
        combatStyle: bp.combatStyle,
        projectileIcon: bp.projectileIcon,
        x: COL_X[bh.col],
        y: HERO_ROW_Y[bh.row],
        hp: Math.max(Math.round(maxHp * 0.25), Math.round(maxHp * bh.hpRatio)),
        maxHp,
        shield: 0,
        atk: Math.round(st.atk * mult),
        def: Math.round(st.def * (1 + (bh.tier - 1) * 0.3)),
        critPct: Math.min(80, st.critPct + (bh.tier - 1) * 5),
        atkSpeedMs: bp.atkSpeedMs,
        cooldownMs: 360 + i * 120,
        stunMs: 0,
        moving: false,
        strikeUntil: 0,
        flashUntil: 0,
      };
    });

    const scale = 1 + (heist.locationIndex + heist.prestigeLevel * 4) * 0.35;
    const enemies: ActiveUnit[] = enemyPreview.map((ep, i) => ({
      uid: `en-${waveIdx}-${i}`,
      team: 'enemy',
      tier: ep.isBoss ? 3 : 1,
      name: ep.name,
      sprite: ep.sprite,
      combatStyle: ep.isBoss ? loc.boss.combatStyle : 'melee',
      projectileIcon: loc.boss.projectileIcon,
      isBoss: ep.isBoss,
      x: ep.x,
      y: ep.y,
      hp: ep.hp,
      maxHp: ep.hp,
      shield: 0,
      atk: Math.round(loc.boss.atk * (ep.isBoss ? 1 : 0.62) * scale),
      def: loc.boss.def,
      critPct: ep.isBoss ? 14 : 6,
      atkSpeedMs: 1700,
      cooldownMs: 650 + i * 240,
      stunMs: 0,
      moving: false,
      strikeUntil: 0,
      flashUntil: 0,
    }));

    unitsRef.current = [...heroes, ...enemies];
    lastFrameRef.current = performance.now();
    setPhase('fight');
    flashBanner(mode === 'boss' && waveIdx === 1 ? `БОСС: ${loc.boss.name}!` : 'В БОЙ!');
  };

  const castSkill = (sk: 'laser' | 'shield' | 'emp' | 'heal') => {
    if (phase !== 'fight' || outcome !== 'playing') return;
    const cost = sk === 'laser' || sk === 'heal' ? 35 : 30;
    if (combatMana < cost) return;
    const allies = unitsRef.current.filter((u) => u.team === 'hero' && u.hp > 0);
    const enemies = unitsRef.current.filter((u) => u.team === 'enemy' && u.hp > 0);
    if (allies.length === 0) return;
    const avgAtk = allies.reduce((s, h) => s + h.atk, 0) / allies.length;
    setCombatMana((m) => Math.max(0, m - cost));
    hapticImpact('medium', profile.settings_json.haptics);

    if (sk === 'laser') {
      soundEngine.play('bomb');
      flashBanner('ОРБИТАЛЬНЫЙ ЛАЗЕР!');
      enemies.forEach((e) => applyDamage(undefined, e, avgAtk * 2.25, true));
    } else if (sk === 'shield') {
      soundEngine.play('renovate');
      flashBanner('КИБЕР-ЩИТ!');
      allies.forEach((a) => {
        const sh = Math.round(a.maxHp * 0.3);
        a.shield += sh;
        spawnFloat(a.x, a.y - 6, `+${sh} ЩИТ`, '#38BDF8');
      });
    } else if (sk === 'emp') {
      soundEngine.play('bomb');
      const target = [...enemies].sort((a, b) => b.hp - a.hp)[0];
      if (target) {
        target.stunMs = 2400;
        applyDamage(undefined, target, avgAtk * 3.1, true);
        spawnFloat(target.x, target.y - 12, 'ЭМИ СТАН', '#22D3EE');
      }
    } else {
      soundEngine.play('renovate');
      flashBanner('НАНО-ХИЛ!');
      allies.forEach((a) => {
        const h = Math.round(a.maxHp * 0.36);
        a.hp = Math.min(a.maxHp, a.hp + h);
        spawnFloat(a.x, a.y - 6, `+${h}`, '#4ADE80');
      });
    }
    setTick((t) => t + 1);
  };

  useEffect(() => {
    if (phase !== 'fight' || outcome !== 'playing') return;
    let raf = 0;
    lastFrameRef.current = performance.now();

    const loop = (now: number) => {
      raf = window.requestAnimationFrame(loop);
      if (finishRef.current) return;
      const dt = Math.min(50, Math.max(0, now - lastFrameRef.current)) * speedRef.current;
      lastFrameRef.current = now;
      const dtSec = dt / 1000;
      setCombatMana((m) => Math.min(100, m + dtSec * 14));

      const units = unitsRef.current;
      for (const u of units) {
        if (u.hp <= 0) { u.moving = false; continue; }
        if (u.stunMs > 0) { u.stunMs = Math.max(0, u.stunMs - dt); u.moving = false; continue; }
        const opps = units.filter((o) => o.team !== u.team && o.hp > 0);
        if (opps.length === 0) { u.moving = false; continue; }
        let target = opps[0];
        let bestD = Infinity;
        for (const o of opps) {
          const d = Math.hypot(o.x - u.x, o.y - u.y);
          if (d < bestD) { bestD = d; target = o; }
        }
        const range = u.combatStyle === 'melee' ? 14 : 52;
        const spd = u.combatStyle === 'melee' ? 19 : 12;
        if (bestD > range) {
          u.x = Math.max(10, Math.min(90, u.x + ((target.x - u.x) / bestD) * spd * dtSec));
          u.y = Math.max(15, Math.min(90, u.y + ((target.y - u.y) / bestD) * spd * dtSec));
          u.moving = true;
        } else {
          u.moving = false;
          u.cooldownMs -= dt;
          if (u.cooldownMs <= 0) {
            u.cooldownMs = u.atkSpeedMs;
            u.strikeUntil = now + 260;
            if (u.combatStyle === 'melee') applyDamage(u, target, u.atk);
            else {
              projRef.current.push({
                id: seqRef.current++,
                fromX: u.x,
                fromY: u.y - 2,
                toX: target.x,
                toY: target.y,
                progress: 0,
                durationMs: 400,
                icon: u.projectileIcon,
                attackerUid: u.uid,
                targetUid: target.uid,
              });
            }
          }
        }
      }

      const nextProj: Projectile[] = [];
      for (const p of projRef.current) {
        p.progress += dt / p.durationMs;
        if (p.progress >= 1) {
          const a = units.find((u) => u.uid === p.attackerUid);
          const t = units.find((u) => u.uid === p.targetUid && u.hp > 0);
          if (t) applyDamage(a, t, a?.atk ?? 70);
        } else nextProj.push(p);
      }
      projRef.current = nextProj;

      const aliveH = units.filter((u) => u.team === 'hero' && u.hp > 0);
      const aliveE = units.filter((u) => u.team === 'enemy' && u.hp > 0);

      if (aliveE.length === 0) {
        finishRef.current = true;
        if (waveRef.current + 1 < totalWaves) {
          const surv = new Map(aliveH.map((h) => [h.uid, Math.min(1, h.hp / h.maxHp + 0.35)]));
          setBoard((prev) => prev.filter((b) => surv.has(b.uid)).map((b) => ({ ...b, hpRatio: surv.get(b.uid) ?? 1 })));
          setSummonMana((m) => m + 120);
          setWaveIdx((w) => w + 1);
          soundEngine.play('renovate');
          flashBanner('Волна зачищена! +120 Маны — готовься к Боссу!');
          setPhase('prep');
        } else {
          soundEngine.play('jackpot');
          hapticNotification('success', profile.settings_json.haptics);
          if (mode === 'boss') {
            void completeLocationBoss(true).then((rew) => {
              if (rew) setRewardText(`+${rew.gold} 🪙 · +${rew.dust} ✨ · +${rew.crystals} 💎 · +${rew.energy} ⚡ · +${rew.shardsEach} чипов каждому!`);
              setOutcome('won');
            });
          } else {
            void completeRaid(true).then((rew) => {
              setRewardText(`+${rew.gold} 🪙 · +${rew.dust} ✨ · +${rew.crystals} 💎 · +${rew.shards} чипов!`);
              setOutcome('won');
            });
          }
        }
      } else if (aliveH.length === 0) {
        finishRef.current = true;
        soundEngine.play('lose');
        hapticNotification('error', profile.settings_json.haptics);
        if (mode === 'raid') {
          void completeRaid(false).then((rew) => {
            setRewardText(`Утешительный лут: +${rew.gold} 🪙 · +${rew.dust} ✨`);
            setOutcome('lost');
          });
        } else {
          setRewardText('Усиль банду Пылью и попробуй снова!');
          setOutcome('lost');
        }
      }

      if (now - lastCommitRef.current >= 28) {
        lastCommitRef.current = now;
        setTick((t) => t + 1);
      }
    };

    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [applyDamage, completeLocationBoss, completeRaid, flashBanner, mode, outcome, phase, profile.settings_json.haptics, totalWaves]);

  const selHero = selectedUid ? board.find((h) => h.uid === selectedUid) : undefined;
  const nowPerf = performance.now();

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#070516] select-none">
      <img src={loc.bg} alt={loc.name} className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070516]/85 via-[#070516]/30 to-[#070516]/94" />

      {/* Top Bar */}
      <header style={{ paddingTop: 'var(--app-safe-top)' }} className="relative z-20 mx-auto flex w-full max-w-[468px] items-center justify-between px-3 pb-1.5">
        <div className="nh-glass flex items-center gap-2 rounded-full px-3 py-1">
          <Skull className="h-3.5 w-3.5 text-rose-400" />
          <span className="text-[11px] font-black text-white">
            {mode === 'boss' ? `БОСС · ${loc.name}` : 'РЕЙД'} ({waveIdx + 1}/{totalWaves})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {phase === 'fight' && (
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
              className={`nh-glass flex h-8 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-black ${speed === 2 ? 'text-cyan-300 border-cyan-300' : 'text-white'}`}
            >
              <FastForward className="h-3.5 w-3.5" /> ×{speed}
            </button>
          )}
          <button type="button" onClick={onExit} className="nh-glass flex h-8 w-8 items-center justify-center rounded-full text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Arena */}
      <main className="relative z-10 mx-auto w-full max-w-[468px] flex-1 overflow-hidden px-2">
        <div className="pointer-events-none absolute inset-x-4 bottom-[4%] top-[46%] rounded-[26px] border border-cyan-400/25 bg-[#0A0824]/45" />
        {banner && (
          <div className="pointer-events-none absolute inset-x-0 top-[40%] z-30 flex justify-center">
            <div className="nh-glass rounded-full border-amber-300 px-4 py-1 text-xs font-black uppercase text-amber-200">{banner}</div>
          </div>
        )}

        {phase === 'prep' && (
          <>
            {enemyPreview.map((ep, i) => (
              <div key={i} style={{ left: `${ep.x}%`, top: `${ep.y}%` }} className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
                <span className="mb-1 rounded-full bg-black/80 px-2 py-0.5 text-[8.5px] font-black text-rose-200">{ep.name}</span>
                <img src={ep.sprite} alt={ep.name} className={`nh-unit-idle object-contain ${ep.isBoss ? 'h-24' : 'h-16'}`} />
                <span className="text-[8.5px] font-black text-white">{ep.hp.toLocaleString('ru-RU')} ХП</span>
              </div>
            ))}
            <div className="absolute inset-x-4 bottom-[5%] top-[47%] grid grid-cols-4 grid-rows-3 gap-1.5 p-2">
              {Array.from({ length: GRID_ROWS * GRID_COLS }).map((_, idx) => {
                const row = Math.floor(idx / GRID_COLS);
                const col = idx % GRID_COLS;
                const hero = board.find((h) => h.row === row && h.col === col);
                const isSel = hero?.uid === selectedUid;
                const canMerge = Boolean(selHero && hero && hero.uid !== selHero.uid && hero.heroId === selHero.heroId && hero.tier === selHero.tier && hero.tier < MAX_TIER);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleCellTap(row, col)}
                    className={`relative flex items-center justify-center rounded-2xl border transition-all active:scale-95 ${
                      canMerge
                        ? 'animate-pulse border-emerald-300 bg-emerald-500/25 shadow-[0_0_16px_rgba(74,222,128,0.65)]'
                        : isSel
                        ? 'border-amber-300 bg-amber-500/25'
                        : 'border-white/15 bg-white/5'
                    }`}
                  >
                    {row === 0 && !hero && <Shield className="h-4 w-4 text-amber-300/25" />}
                    {hero && (
                      <div className={`relative flex h-full w-full flex-col items-center justify-center ${hero.popUntil && hero.popUntil > nowPerf ? 'ludus-merge-pop' : ''}`}>
                        <img src={HEIST_HEROES[hero.heroId].sprite} alt="" className="h-[72%] w-auto object-contain" />
                        <span className="absolute -top-0.5 rounded-full bg-black/85 px-1.5 text-[8px] font-black text-amber-300">{'★'.repeat(hero.tier)}</span>
                        {canMerge && <span className="absolute bottom-0 rounded-full bg-emerald-400 px-1.5 text-[7px] font-black text-emerald-950">СЛИТЬ</span>}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {phase === 'fight' && (
          <>
            {unitsRef.current.map((u) => {
              const hpPct = Math.round((u.hp / Math.max(1, u.maxHp)) * 100);
              return (
                <div
                  key={u.uid}
                  style={{ left: `${u.x}%`, top: `${u.y}%`, zIndex: Math.round(u.y) }}
                  className={`pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-opacity ${u.hp <= 0 ? 'opacity-0' : ''}`}
                >
                  <div className={`mb-0.5 ${u.isBoss ? 'w-20' : 'w-14'}`}>
                    <div className="h-1.5 overflow-hidden rounded-full bg-black/85">
                      <div className={`h-full ${u.team === 'hero' ? 'bg-emerald-400' : 'bg-rose-500'}`} style={{ width: `${hpPct}%` }} />
                    </div>
                  </div>
                  <img
                    src={u.sprite}
                    alt={u.name}
                    style={u.flashUntil > nowPerf ? { filter: 'brightness(2.2)' } : undefined}
                    className={`object-contain ${u.isBoss ? 'h-24' : 'h-16'} ${u.strikeUntil > nowPerf ? 'ludus-striking' : u.moving ? 'ludus-walking' : ''}`}
                  />
                </div>
              );
            })}
            {projRef.current.map((p) => (
              <img
                key={p.id}
                src={p.icon}
                alt=""
                style={{ left: `${p.fromX + (p.toX - p.fromX) * p.progress}%`, top: `${p.fromY + (p.toY - p.fromY) * p.progress}%`, zIndex: 95 }}
                className="nh-vfx-additive pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 object-contain"
              />
            ))}
          </>
        )}

        {floats.map((f) => (
          <span key={f.id} style={{ left: `${f.x}%`, top: `${f.y}%`, color: f.color, zIndex: 100 }} className="ludus-float-dmg pointer-events-none absolute text-xs font-black drop-shadow">
            {f.text}
          </span>
        ))}
      </main>

      {/* Bottom Deck */}
      <footer style={{ paddingBottom: 'max(14px, var(--app-safe-bottom))' }} className="relative z-20 mx-auto w-full max-w-[468px] px-3 pt-2">
        {phase === 'prep' ? (
          <div className="nh-glass flex items-center gap-2 rounded-[22px] p-2.5">
            <button
              type="button"
              disabled={summonMana < SUMMON_COST || board.length >= GRID_COLS * GRID_ROWS}
              onClick={handleSummon}
              className="flex h-12 flex-1 flex-col items-center justify-center rounded-2xl border border-cyan-300 bg-gradient-to-b from-cyan-500 to-blue-700 text-xs font-black text-white disabled:opacity-45"
            >
              <span>ПРИЗВАТЬ</span>
              <span className="text-[9px] text-cyan-100">{SUMMON_COST}💧 (есть {summonMana})</span>
            </button>
            {selHero && board.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setBoard((p) => p.filter((h) => h.uid !== selHero.uid));
                  setSummonMana((m) => m + 20 * selHero.tier);
                  setSelectedUid(null);
                }}
                className="flex h-12 w-12 flex-col items-center justify-center rounded-2xl bg-rose-600 text-[9px] font-black text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />+{20 * selHero.tier}
              </button>
            )}
            <button type="button" onClick={startFight} className="nh-btn-spin h-12 px-7 text-sm uppercase">
              БОЙ!
            </button>
          </div>
        ) : (
          <div className="nh-glass space-y-2 rounded-[22px] p-2">
            <div className="flex items-center gap-2 px-1">
              <Zap className="h-3.5 w-3.5 text-cyan-300" />
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-black">
                <div className="h-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300" style={{ width: `${Math.round(combatMana)}%` }} />
              </div>
              <span className="text-[10px] font-black text-cyan-200">{Math.floor(combatMana)}⚡</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {([
                { id: 'laser', label: 'Лазер', cost: 35, icon: '/assets/neon/slot/sym_raid.png' },
                { id: 'shield', label: 'Щит', cost: 30, icon: '/assets/neon/slot/sym_safe.png' },
                { id: 'emp', label: 'ЭМИ', cost: 30, icon: '/assets/neon/slot/sym_energy.png' },
                { id: 'heal', label: 'Хил', cost: 35, icon: '/assets/neon/slot/sym_dust.png' },
              ] as const).map((sk) => (
                <button
                  key={sk.id}
                  type="button"
                  disabled={combatMana < sk.cost}
                  onClick={() => castSkill(sk.id)}
                  className="flex flex-col items-center rounded-xl border border-white/20 bg-white/10 p-1.5 text-[9px] font-black text-white disabled:opacity-40"
                >
                  <img src={sk.icon} alt="" className="h-8 w-8 object-contain" />
                  <span>{sk.label}</span>
                  <span className="text-[8px] text-cyan-300">{sk.cost}⚡</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </footer>

      {outcome !== 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 px-4 backdrop-blur-md">
          <div className="nh-glass w-full max-w-[340px] space-y-3 rounded-[28px] border-amber-300 p-5 text-center">
            <h3 className={`text-2xl font-black uppercase ${outcome === 'won' ? 'nh-neon-text' : 'text-rose-400'}`}>
              {outcome === 'won' ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ'}
            </h3>
            <p className="text-xs font-bold text-cyan-100">{rewardText}</p>
            <button type="button" onClick={onExit} className="nh-btn-spin flex h-12 w-full items-center justify-center text-sm uppercase">
              {mode === 'boss' && outcome === 'won' ? 'СЛЕДУЮЩАЯ ЛОКАЦИЯ!' : 'ВЕРНУТЬСЯ К СЛОТУ'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
