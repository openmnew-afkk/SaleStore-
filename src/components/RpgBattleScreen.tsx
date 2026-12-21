import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Pause, Play, Shield, Skull, Star, Trash2, X, Zap } from 'lucide-react';
import { StoryDialogueOverlay } from './StoryDialogueOverlay';
import { useRpg, type BattleCompletionLoot } from '../context/RpgContext';
import { getChapterForStage, getStageDef, MONSTERS } from '../data/rpgCampaign';
import {
  computeHeroStats,
  getHeroFullBodySprite,
  HERO_BLUEPRINTS,
  HERO_ORDER,
  RPG_SKINS,
} from '../data/rpgHeroes';
import { getEquipmentById, RARITY_META } from '../data/rpgItems';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact, hapticNotification } from '../lib/telegram';
import type { HeroId } from '../types/rpg';

interface RpgBattleScreenProps {
  stageId: number;
  onExit: () => void;
  onOpenHeroes: () => void;
  onNextStage: (nextId: number) => void;
}

const GRID_COLS = 4;
const GRID_ROWS = 3;
const SUMMON_COST = 40;
const MAX_TIER = 4;

interface PlacedHero {
  uid: string;
  heroId: HeroId;
  tier: number;
  row: number; // 0 = front, 1 = mid, 2 = back
  col: number; // 0..3
  hpRatio: number; // persisted across waves (0.2..1)
  mergePopUntil?: number;
}

interface ActiveUnit {
  uid: string;
  team: 'hero' | 'enemy';
  heroId?: HeroId;
  monsterId?: string;
  tier: number;
  name: string;
  sprite: string;
  combatStyle: 'melee' | 'ranged';
  projectileIcon: string;
  accentHex: string;
  isBoss?: boolean;
  x: number; // 0..100 arena %
  y: number; // 0..100 arena %
  homeRow?: number;
  homeCol?: number;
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
  hitFlashUntil: number;
  skinFilter?: string;
}

interface Projectile {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  progress: number; // 0..1
  durationMs: number;
  icon: string;
  attackerUid: string;
  targetUid: string;
  multiplier: number;
  forceCrit?: boolean;
}

interface VfxBurst {
  id: number;
  x: number;
  y: number;
  icon: string;
  size: number;
  expiresAt: number;
}

interface FloatingDmg {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  isCrit?: boolean;
  expiresAt: number;
}

interface EnemyPreviewSlot {
  uid: string;
  name: string;
  sprite: string;
  hp: number;
  isBoss?: boolean;
  accentHex: string;
  x: number;
  y: number;
}

const COL_X = [17, 39, 61, 83];
const HERO_ROW_Y = [61, 74, 87];

function getTierMultiplier(tier: number): number {
  return Math.pow(1.85, Math.max(0, tier - 1));
}

function getEnemyFormation(count: number): Array<{ x: number; y: number }> {
  if (count === 1) return [{ x: 50, y: 26 }];
  if (count === 2) return [{ x: 35, y: 25 }, { x: 65, y: 25 }];
  if (count === 3) return [{ x: 25, y: 23 }, { x: 50, y: 31 }, { x: 75, y: 23 }];
  return Array.from({ length: count }, (_, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return { x: 18 + col * 21.5, y: 20 + row * 14 };
  });
}

function renderTierStars(tier: number): string {
  return '★'.repeat(Math.max(1, Math.min(MAX_TIER, tier)));
}

export const RpgBattleScreen: React.FC<RpgBattleScreenProps> = ({
  stageId,
  onExit,
  onOpenHeroes,
  onNextStage,
}) => {
  const { rpg, profile, completeBattle } = useRpg();
  const stage = useMemo(() => getStageDef(stageId), [stageId]);
  const chapter = useMemo(() => getChapterForStage(stageId), [stageId]);

  const [showDialogue, setShowDialogue] = useState(() => Boolean(stage.dialogue?.length));
  const [phase, setPhase] = useState<'prep' | 'fight'>('prep');
  const [waveIdx, setWaveIdx] = useState(0);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [paused, setPaused] = useState(false);
  const [summonMana, setSummonMana] = useState(120);
  const [combatMana, setCombatMana] = useState(40);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [boardHeroes, setBoardHeroes] = useState<PlacedHero[]>([]);
  const [showHint, setShowHint] = useState(true);
  const [outcome, setOutcome] = useState<'playing' | 'won' | 'lost'>('playing');
  const [loot, setLoot] = useState<BattleCompletionLoot | null>(null);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [vfxList, setVfxList] = useState<VfxBurst[]>([]);
  const [floats, setFloats] = useState<FloatingDmg[]>([]);
  const [, setRenderTick] = useState(0);

  const unitsRef = useRef<ActiveUnit[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const uidCounterRef = useRef(1);
  const finishingRef = useRef(false);
  const waveTransitionRef = useRef(false);
  const lastFrameRef = useRef(0);
  const lastCommitRef = useRef(0);
  const speedRef = useRef<1 | 2>(1);
  const pausedRef = useRef(false);
  const phaseRef = useRef<'prep' | 'fight'>('prep');
  const waveIdxRef = useRef(0);
  const hapticsRef = useRef(profile.settings_json.haptics);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    waveIdxRef.current = waveIdx;
  }, [waveIdx]);
  useEffect(() => {
    hapticsRef.current = profile.settings_json.haptics;
  }, [profile.settings_json.haptics]);

  const flashBanner = useCallback((msg: string, durationMs = 1750) => {
    setBannerText(msg);
    window.setTimeout(() => {
      setBannerText((cur) => (cur === msg ? null : cur));
    }, durationMs);
  }, []);

  const spawnVfx = useCallback((x: number, y: number, icon: string, size = 64, durationMs = 560) => {
    const id = uidCounterRef.current++;
    const expiresAt = performance.now() + durationMs;
    setVfxList((prev) => [...prev.slice(-14), { id, x, y, icon, size, expiresAt }]);
    window.setTimeout(() => {
      setVfxList((prev) => prev.filter((v) => v.id !== id));
    }, durationMs + 40);
  }, []);

  const spawnFloat = useCallback(
    (x: number, y: number, text: string, color: string, isCrit = false) => {
      const id = uidCounterRef.current++;
      const expiresAt = performance.now() + 920;
      setFloats((prev) => [...prev.slice(-14), { id, x, y, text, color, isCrit, expiresAt }]);
      window.setTimeout(() => {
        setFloats((prev) => prev.filter((f) => f.id !== id));
      }, 960);
    },
    []
  );

  // Initialize Round 1 starter heroes + state on stage change
  useEffect(() => {
    finishingRef.current = false;
    waveTransitionRef.current = false;
    unitsRef.current = [];
    projectilesRef.current = [];
    setOutcome('playing');
    setLoot(null);
    setWaveIdx(0);
    setPhase('prep');
    setPaused(false);
    setSpeed(1);
    setSummonMana(120);
    setCombatMana(45);
    setSelectedUid(null);
    setShowHint(true);
    setShowDialogue(Boolean(stage.dialogue?.length));
    setBoardHeroes([
      { uid: `ph-${uidCounterRef.current++}`, heroId: 'bron', tier: 1, row: 0, col: 1, hpRatio: 1 },
      { uid: `ph-${uidCounterRef.current++}`, heroId: 'kvint', tier: 1, row: 2, col: 2, hpRatio: 1 },
    ]);
    // Reset only when stageId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageId]);

  // Enemy preview for current wave during Prep phase
  const enemyPreview = useMemo<EnemyPreviewSlot[]>(() => {
    const ids = stage.waves[waveIdx] || stage.waves[0];
    const scaleMult = 1 + Math.max(0, (stage.id - 1) % 8) * 0.055;
    const spots = getEnemyFormation(ids.length);
    return ids.map((mid, i) => {
      const m = MONSTERS[mid] ?? MONSTERS.slime_crystal;
      return {
        uid: `ep-${waveIdx}-${i}-${mid}`,
        name: m.name,
        sprite: m.badgeIcon,
        hp: Math.round(m.hp * scaleMult),
        isBoss: m.isBoss,
        accentHex: m.accentHex,
        x: spots[i]?.x ?? 50,
        y: spots[i]?.y ?? 25,
      };
    });
  }, [stage.id, stage.waves, waveIdx]);

  const computeHeroBattleStats = useCallback(
    (heroId: HeroId, tier: number) => {
      const st = computeHeroStats(heroId, rpg.heroes[heroId], rpg.inventory);
      const mult = getTierMultiplier(tier);
      return {
        maxHp: Math.round(st.maxHp * mult),
        atk: Math.round(st.atk * mult),
        def: Math.round(st.def * (1 + (tier - 1) * 0.35)),
        critPct: Math.min(80, st.critPct + (tier - 1) * 6),
      };
    },
    [rpg.heroes, rpg.inventory]
  );

  // Summon random hero into empty tile
  const handleSummon = useCallback(() => {
    if (phase !== 'prep' || summonMana < SUMMON_COST) return;
    if (boardHeroes.length >= GRID_COLS * GRID_ROWS) {
      soundEngine.play('invalid');
      flashBanner('Поле заполнено! Объедини одинаковых героев!');
      return;
    }
    const occupied = new Set(boardHeroes.map((h) => `${h.row}:${h.col}`));
    const freeCells: Array<{ row: number; col: number }> = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (!occupied.has(`${r}:${c}`)) freeCells.push({ row: r, col: c });
      }
    }
    if (freeCells.length === 0) return;

    const chosenHeroId = HERO_ORDER[Math.floor(Math.random() * HERO_ORDER.length)];
    const preferredRows = chosenHeroId === 'bron' ? [0, 1, 2] : [2, 1, 0];
    freeCells.sort((a, b) => preferredRows.indexOf(a.row) - preferredRows.indexOf(b.row));
    const slot = freeCells[0];
    const uid = `ph-${uidCounterRef.current++}`;

    soundEngine.unlock();
    soundEngine.play('ui_click');
    hapticImpact('light', hapticsRef.current);

    setSummonMana((m) => m - SUMMON_COST);
    setBoardHeroes((prev) => [
      ...prev,
      {
        uid,
        heroId: chosenHeroId,
        tier: 1,
        row: slot.row,
        col: slot.col,
        hpRatio: 1,
        mergePopUntil: performance.now() + 450,
      },
    ]);
    spawnVfx(COL_X[slot.col], HERO_ROW_Y[slot.row], '/assets/rpg/vfx/stardust_gold_vortex.png', 70, 520);
    setShowHint(false);
  }, [boardHeroes, flashBanner, phase, spawnVfx, summonMana]);

  // Tap-to-Select / Tap-to-Move / Tap-to-Merge on the 4x3 grid
  const handleCellTap = useCallback(
    (row: number, col: number) => {
      if (phase !== 'prep') return;
      soundEngine.unlock();
      const occupant = boardHeroes.find((h) => h.row === row && h.col === col);

      if (!selectedUid) {
        if (occupant) {
          soundEngine.play('ui_click');
          hapticImpact('light', hapticsRef.current);
          setSelectedUid(occupant.uid);
        }
        return;
      }

      if (occupant && occupant.uid === selectedUid) {
        setSelectedUid(null);
        return;
      }

      const selectedHero = boardHeroes.find((h) => h.uid === selectedUid);
      if (!selectedHero) {
        setSelectedUid(occupant ? occupant.uid : null);
        return;
      }

      // Empty tile -> Move
      if (!occupant) {
        soundEngine.play('ui_click');
        hapticImpact('light', hapticsRef.current);
        setBoardHeroes((prev) =>
          prev.map((h) => (h.uid === selectedUid ? { ...h, row, col } : h))
        );
        setSelectedUid(null);
        return;
      }

      // Same heroId & same tier & < MAX_TIER -> MERGE!
      if (
        occupant.heroId === selectedHero.heroId &&
        occupant.tier === selectedHero.tier &&
        occupant.tier < MAX_TIER
      ) {
        const newTier = occupant.tier + 1;
        const bp = HERO_BLUEPRINTS[occupant.heroId];
        soundEngine.play('renovate');
        hapticNotification('success', hapticsRef.current);
        setBoardHeroes((prev) =>
          prev
            .filter((h) => h.uid !== selectedUid)
            .map((h) =>
              h.uid === occupant.uid
                ? {
                    ...h,
                    tier: newTier,
                    hpRatio: 1,
                    mergePopUntil: performance.now() + 520,
                  }
                : h
            )
        );
        setSelectedUid(null);
        setShowHint(false);
        spawnVfx(COL_X[col], HERO_ROW_Y[row], '/assets/rpg/vfx/star_flare_gold.png', 110, 620);
        spawnFloat(
          COL_X[col],
          HERO_ROW_Y[row] - 6,
          `${renderTierStars(newTier)} ${bp.name}!`,
          '#FFE684',
          true
        );
        flashBanner(`СЛИЯНИЕ! ${bp.name} ${renderTierStars(newTier)}`, 1200);
        return;
      }

      // Otherwise swap selection
      soundEngine.play('ui_click');
      setSelectedUid(occupant.uid);
    },
    [boardHeroes, flashBanner, phase, selectedUid, spawnFloat, spawnVfx]
  );

  const handleSellSelected = useCallback(() => {
    if (phase !== 'prep' || !selectedUid || boardHeroes.length <= 1) return;
    const target = boardHeroes.find((h) => h.uid === selectedUid);
    if (!target) return;
    const refund = 20 * target.tier;
    soundEngine.play('ui_click');
    hapticImpact('light', hapticsRef.current);
    setBoardHeroes((prev) => prev.filter((h) => h.uid !== selectedUid));
    setSummonMana((m) => m + refund);
    setSelectedUid(null);
    spawnFloat(COL_X[target.col], HERO_ROW_Y[target.row] - 4, `+${refund}💧`, '#5CE7FF');
  }, [boardHeroes, phase, selectedUid, spawnFloat]);

  const applyDamage = useCallback(
    (attacker: ActiveUnit | undefined, target: ActiveUnit, rawBase: number, forceCrit = false) => {
      if (target.hp <= 0) return;
      const critChance = attacker ? attacker.critPct : 10;
      const isCrit = forceCrit || Math.random() * 100 < critChance;
      const mitigation = 100 / (100 + target.def * 1.9);
      let dmg = Math.max(14, Math.round(rawBase * (0.93 + Math.random() * 0.14) * mitigation * (isCrit ? 1.65 : 1)));

      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, dmg);
        target.shield -= absorbed;
        dmg -= absorbed;
      }

      target.hp = Math.max(0, target.hp - dmg);
      target.hitFlashUntil = performance.now() + 220;

      spawnFloat(
        target.x + (Math.random() - 0.5) * 4,
        target.y - 6,
        isCrit ? `-${dmg}!` : `-${dmg}`,
        isCrit ? '#FFE684' : target.team === 'enemy' ? '#FFFFFF' : '#FF8BA0',
        isCrit
      );
      if (isCrit) {
        spawnVfx(target.x, target.y, '/assets/rpg/vfx/star_flare_gold.png', 74, 420);
      }
    },
    [spawnFloat, spawnVfx]
  );

  // Start Fight Phase for current wave
  const handleStartFight = useCallback(() => {
    if (phase !== 'prep' || boardHeroes.length === 0) return;
    soundEngine.unlock();
    soundEngine.play('ui_click');
    hapticImpact('medium', hapticsRef.current);
    setSelectedUid(null);
    setShowHint(false);
    waveTransitionRef.current = false;
    projectilesRef.current = [];

    const heroes: ActiveUnit[] = boardHeroes.map((bh, idx) => {
      const bp = HERO_BLUEPRINTS[bh.heroId];
      const hState = rpg.heroes[bh.heroId];
      const skin = RPG_SKINS[hState.activeSkin] ?? RPG_SKINS.base;
      const st = computeHeroBattleStats(bh.heroId, bh.tier);
      const hp = Math.max(Math.round(st.maxHp * 0.2), Math.round(st.maxHp * bh.hpRatio));
      return {
        uid: bh.uid,
        team: 'hero',
        heroId: bh.heroId,
        tier: bh.tier,
        name: bp.name,
        sprite: getHeroFullBodySprite(bh.heroId, hState.activeSkin),
        combatStyle: bp.combatStyle,
        projectileIcon: bp.projectileIcon,
        accentHex: bp.accentHex,
        x: COL_X[bh.col],
        y: HERO_ROW_Y[bh.row],
        homeRow: bh.row,
        homeCol: bh.col,
        hp,
        maxHp: st.maxHp,
        shield: 0,
        atk: st.atk,
        def: st.def,
        critPct: st.critPct,
        atkSpeedMs: bp.atkSpeedMs,
        cooldownMs: 360 + idx * 140,
        stunMs: 0,
        moving: false,
        strikeUntil: 0,
        hitFlashUntil: 0,
        skinFilter: skin.id === 'base' ? undefined : skin.cssFilter,
      };
    });

    const ids = stage.waves[waveIdx] || stage.waves[0];
    const scaleMult = 1 + Math.max(0, (stage.id - 1) % 8) * 0.055;
    const spots = getEnemyFormation(ids.length);
    const enemies: ActiveUnit[] = ids.map((mid, i) => {
      const m = MONSTERS[mid] ?? MONSTERS.slime_crystal;
      const maxHp = Math.round(m.hp * scaleMult);
      return {
        uid: `e-${waveIdx}-${i}-${mid}`,
        team: 'enemy',
        monsterId: mid,
        tier: m.isBoss ? 3 : 1,
        name: m.name,
        sprite: m.badgeIcon,
        combatStyle: m.combatStyle,
        projectileIcon: m.projectileIcon,
        accentHex: m.accentHex,
        isBoss: m.isBoss,
        x: spots[i]?.x ?? 50,
        y: spots[i]?.y ?? 25,
        hp: maxHp,
        maxHp,
        shield: 0,
        atk: Math.round(m.atk * scaleMult),
        def: m.def,
        critPct: m.isBoss ? 14 : 6,
        atkSpeedMs: m.atkSpeedMs,
        cooldownMs: 650 + i * 240,
        stunMs: 0,
        moving: false,
        strikeUntil: 0,
        hitFlashUntil: 0,
      };
    });

    unitsRef.current = [...heroes, ...enemies];
    lastFrameRef.current = performance.now();
    setPhase('fight');
    flashBanner(
      waveIdx === stage.waves.length - 1 && stage.isBoss
        ? `БОСС: ${stage.bossName}!`
        : `Раунд ${waveIdx + 1}/${stage.waves.length} — В БОЙ!`,
      1150
    );
  }, [boardHeroes, computeHeroBattleStats, flashBanner, phase, rpg.heroes, stage.bossName, stage.id, stage.isBoss, stage.waves, waveIdx]);

  // 4 Commander Active Skills
  const castCommanderSkill = useCallback(
    (skill: 'meteor' | 'shield' | 'lightning' | 'heal') => {
      if (phase !== 'fight' || outcome !== 'playing' || paused) return;
      const costs = { meteor: 35, shield: 30, lightning: 30, heal: 35 };
      const cost = costs[skill];
      if (combatMana < cost) {
        soundEngine.play('invalid');
        return;
      }
      const aliveHeroes = unitsRef.current.filter((u) => u.team === 'hero' && u.hp > 0);
      const aliveEnemies = unitsRef.current.filter((u) => u.team === 'enemy' && u.hp > 0);
      if (aliveHeroes.length === 0) return;

      const avgAtk =
        aliveHeroes.reduce((sum, h) => sum + h.atk, 0) / Math.max(1, aliveHeroes.length);

      soundEngine.unlock();
      hapticImpact('medium', hapticsRef.current);
      setCombatMana((m) => Math.max(0, m - cost));

      if (skill === 'meteor') {
        soundEngine.play('bomb');
        flashBanner('МЕТЕОР!', 900);
        for (const e of aliveEnemies) {
          spawnVfx(e.x, e.y, '/assets/rpg/vfx/orb_sun_energy.png', 94, 580);
          applyDamage(undefined, e, avgAtk * 2.15, true);
        }
      } else if (skill === 'shield') {
        soundEngine.play('renovate');
        flashBanner('ЛЕДЯНОЙ ЩИТ!', 900);
        for (const a of aliveHeroes) {
          const sh = Math.round(a.maxHp * 0.28);
          a.shield = Math.min(a.maxHp, a.shield + sh);
          spawnVfx(a.x, a.y, '/assets/rpg/vfx/vfx_shield_bubble.png', 86, 540);
          spawnFloat(a.x, a.y - 6, `+${sh} ЩИТ`, '#5CE7FF');
        }
      } else if (skill === 'lightning') {
        soundEngine.play('bomb');
        const target = [...aliveEnemies].sort((a, b) => (b.isBoss ? 1 : 0) - (a.isBoss ? 1 : 0) || b.hp - a.hp)[0];
        if (target) {
          flashBanner('РАЗРЯД МОЛНИИ!', 900);
          target.stunMs = Math.max(target.stunMs, 2200);
          spawnVfx(target.x, target.y, '/assets/rpg/vfx/orb_lightning_ball.png', 102, 620);
          applyDamage(undefined, target, avgAtk * 3.1, true);
          spawnFloat(target.x, target.y - 12, 'СТАН 2.2с', '#5CE7FF');
        }
      } else {
        soundEngine.play('renovate');
        flashBanner('ИСЦЕЛЕНИЕ!', 900);
        for (const a of aliveHeroes) {
          const heal = Math.round(a.maxHp * 0.35);
          a.hp = Math.min(a.maxHp, a.hp + heal);
          spawnVfx(a.x, a.y, '/assets/rpg/vfx/pickup_ruby_heart.png', 68, 560);
          spawnFloat(a.x, a.y - 6, `+${heal}`, '#3DE0A3');
        }
      }
      setRenderTick((t) => t + 1);
    },
    [applyDamage, combatMana, flashBanner, outcome, paused, phase, spawnFloat, spawnVfx]
  );

  // Main requestAnimationFrame LUDUS Simulation Loop
  useEffect(() => {
    if (showDialogue || phase !== 'fight' || outcome !== 'playing') return;

    let rafId = 0;
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (pausedRef.current || finishingRef.current || waveTransitionRef.current || phaseRef.current !== 'fight') {
        lastFrameRef.current = now;
        return;
      }

      const rawDt = Math.min(50, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;
      const dt = rawDt * speedRef.current;
      const dtSec = dt / 1000;

      // Steadily fill Commander combat mana
      setCombatMana((prev) => Math.min(100, prev + dtSec * 12));

      const units = unitsRef.current;

      // Move & Attack
      for (const u of units) {
        if (u.hp <= 0) {
          u.moving = false;
          continue;
        }
        if (u.stunMs > 0) {
          u.stunMs = Math.max(0, u.stunMs - dt);
          u.moving = false;
          continue;
        }

        const opps = units.filter((o) => o.team !== u.team && o.hp > 0);
        if (opps.length === 0) {
          u.moving = false;
          continue;
        }

        // Nearest alive enemy target
        let target = opps[0];
        let bestDist = Infinity;
        for (const o of opps) {
          const d = Math.hypot(o.x - u.x, o.y - u.y);
          if (d < bestDist) {
            bestDist = d;
            target = o;
          }
        }

        const attackRange = u.combatStyle === 'melee' ? 14 : 52;
        const moveSpeed = u.combatStyle === 'melee' ? 19 : 12; // % per second (calm & readable at x1!)

        if (bestDist > attackRange) {
          const dx = (target.x - u.x) / bestDist;
          const dy = (target.y - u.y) / bestDist;
          u.x = Math.max(10, Math.min(90, u.x + dx * moveSpeed * dtSec));
          u.y = Math.max(15, Math.min(90, u.y + dy * moveSpeed * dtSec));
          u.moving = true;
        } else {
          u.moving = false;
          u.cooldownMs -= dt;
          if (u.cooldownMs <= 0) {
            u.cooldownMs = u.atkSpeedMs;
            u.strikeUntil = now + 290;

            if (u.combatStyle === 'melee') {
              applyDamage(u, target, u.atk);
              spawnVfx(
                (u.x + target.x) / 2,
                (u.y + target.y) / 2,
                '/assets/rpg/vfx/star_flare_gold.png',
                56,
                380
              );
            } else {
              // Ranged: launch smooth animated travelling projectile!
              projectilesRef.current.push({
                id: uidCounterRef.current++,
                fromX: u.x,
                fromY: u.y - 2,
                toX: target.x,
                toY: target.y - 1,
                progress: 0,
                durationMs: 420,
                icon: u.projectileIcon,
                attackerUid: u.uid,
                targetUid: target.uid,
                multiplier: 1,
              });
            }
          }
        }
      }

      // Advance travelling projectiles
      const remainingProjectiles: Projectile[] = [];
      for (const p of projectilesRef.current) {
        p.progress += dt / p.durationMs;
        if (p.progress >= 1) {
          const attacker = units.find((u) => u.uid === p.attackerUid);
          const target = units.find((u) => u.uid === p.targetUid && u.hp > 0);
          if (target) {
            applyDamage(attacker, target, (attacker?.atk ?? 60) * p.multiplier, p.forceCrit);
            spawnVfx(target.x, target.y, p.icon, 52, 340);
          }
        } else {
          remainingProjectiles.push(p);
        }
      }
      projectilesRef.current = remainingProjectiles;

      // Soft separation to prevent overlap clumps
      for (let i = 0; i < units.length; i++) {
        const a = units[i];
        if (a.hp <= 0) continue;
        for (let j = i + 1; j < units.length; j++) {
          const b = units[j];
          if (b.hp <= 0) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1 && dist < 11) {
            const push = (11 - dist) * 0.25;
            const nx = dx / dist;
            const ny = dy / dist;
            a.x = Math.max(10, Math.min(90, a.x - nx * push));
            a.y = Math.max(15, Math.min(90, a.y - ny * push));
            b.x = Math.max(10, Math.min(90, b.x + nx * push));
            b.y = Math.max(15, Math.min(90, b.y + ny * push));
          }
        }
      }

      // Check Wave / Match Outcomes
      const aliveHeroes = units.filter((u) => u.team === 'hero' && u.hp > 0);
      const aliveEnemies = units.filter((u) => u.team === 'enemy' && u.hp > 0);

      if (aliveEnemies.length === 0) {
        if (waveIdxRef.current + 1 < stage.waves.length) {
          waveTransitionRef.current = true;
          soundEngine.play('renovate');
          hapticNotification('success', hapticsRef.current);

          const survivorMap = new Map<string, number>();
          for (const h of aliveHeroes) {
            survivorMap.set(h.uid, Math.min(1, h.hp / Math.max(1, h.maxHp) + 0.35));
          }
          setBoardHeroes((prev) =>
            prev
              .filter((bh) => survivorMap.has(bh.uid))
              .map((bh) => ({ ...bh, hpRatio: survivorMap.get(bh.uid) ?? 1 }))
          );
          setSummonMana((m) => m + 100);
          setWaveIdx((w) => w + 1);
          projectilesRef.current = [];
          flashBanner('Раунд пройден! +100 Маны — усиливай отряд!', 2000);
          setPhase('prep');
        } else {
          finishingRef.current = true;
          const stars = aliveHeroes.length >= 3 ? 3 : aliveHeroes.length >= 2 ? 2 : 1;
          soundEngine.play('win');
          hapticNotification('success', hapticsRef.current);
          void completeBattle(stage.id, true, stars).then((res) => {
            setLoot(res);
            setOutcome('won');
          });
        }
      } else if (aliveHeroes.length === 0) {
        finishingRef.current = true;
        soundEngine.play('lose');
        hapticNotification('error', hapticsRef.current);
        void completeBattle(stage.id, false, 0).then(() => {
          setOutcome('lost');
        });
      }

      if (now - lastCommitRef.current >= 28) {
        lastCommitRef.current = now;
        setRenderTick((t) => t + 1);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [applyDamage, completeBattle, flashBanner, outcome, phase, showDialogue, spawnVfx, stage.id, stage.waves.length]);

  const selectedHero = selectedUid ? boardHeroes.find((h) => h.uid === selectedUid) : undefined;
  const droppedDef = loot?.droppedItem ? getEquipmentById(loot.droppedItem.itemId) : undefined;
  const droppedMeta = droppedDef ? RARITY_META[droppedDef.rarity] : undefined;
  const nowPerf = performance.now();

  const totalMergePairs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const h of boardHeroes) {
      if (h.tier >= MAX_TIER) continue;
      const key = `${h.heroId}:${h.tier}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    let pairs = 0;
    for (const c of counts.values()) if (c >= 2) pairs++;
    return pairs;
  }, [boardHeroes]);

  return (
    <div className="rpg-arena relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#090D21] select-none">
      {/* Arena Background */}
      <img
        src={chapter.battleBg}
        alt={chapter.title}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-48 saturate-[1.08]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090D21]/82 via-[#090D21]/28 to-[#090D21]/92" />

      {/* Top Arena Bar */}
      <header
        style={{ paddingTop: 'var(--app-safe-top)' }}
        className="relative z-20 mx-auto flex w-full max-w-[480px] items-center justify-between gap-2 px-3 pb-1.5"
      >
        <div className="flex items-center gap-1.5">
          <div className="sn-header-plaque px-3 py-1">
            <span className="sn-gold-text text-[11px] font-black">
              {stage.id}.{' '}
              {waveIdx === stage.waves.length - 1 && stage.isBoss
                ? `Раунд ${waveIdx + 1}/3 БОСС`
                : `Раунд ${waveIdx + 1}/${stage.waves.length}`}
            </span>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
              phase === 'prep'
                ? 'border border-[#E5B95C]/70 bg-[#1B2A52]/90 text-[#FFF0B3]'
                : 'border border-[#5CE7FF]/70 bg-[#0D334A]/90 text-[#5CE7FF]'
            }`}
          >
            {phase === 'prep' ? 'СБОР' : 'БОЙ'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {phase === 'fight' && (
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setSpeed((s) => (s === 1 ? 2 : 1));
              }}
              className={`sn-hud-pill h-8 gap-1 px-2.5 text-[10.5px] font-black ${
                speed === 2 ? 'border-[#5CE7FF] text-[#5CE7FF]' : 'text-white'
              }`}
            >
              <FastForward className="h-3.5 w-3.5" />
              ×{speed}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setPaused((p) => !p);
            }}
            aria-label="Пауза"
            className="sn-circle-btn sn-circle-blue h-8 w-8"
          >
            {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5 fill-current" />}
          </button>
        </div>
      </header>

      {/* Center LUDUS Tactical Arena */}
      <main className="relative z-10 mx-auto w-full max-w-[480px] flex-1 overflow-hidden px-2">
        {/* Subtle Arena Floor Perspective Glow */}
        <div
          className="pointer-events-none absolute inset-x-4 bottom-[4%] top-[46%] rounded-[28px] border border-[#5CE7FF]/22"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,32,72,0.34) 0%, rgba(10,18,46,0.68) 100%)',
            boxShadow: 'inset 0 0 36px rgba(92,231,255,0.12)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-x-10 top-[44%] h-[2px] rounded-full opacity-60"
          style={{ background: 'linear-gradient(90deg, transparent, #E5B95C, #5CE7FF, transparent)' }}
        />

        {/* Onboarding Banner (Prep Round 1) */}
        {phase === 'prep' && showHint && waveIdx === 0 && !bannerText && (
          <div className="pointer-events-none absolute inset-x-3 top-[40%] z-20 flex justify-center">
            <div className="rounded-full border border-[#5CE7FF]/60 bg-[#090D21]/88 px-3 py-1 text-center text-[9.5px] font-extrabold text-[#E2F4FF] shadow-lg backdrop-blur-md">
              1. Нажми «Призвать» → 2. Тапни на 2 одинаковых героя для слияния в ★2 → 3. Жми «БОЙ»!
            </div>
          </div>
        )}

        {/* Dynamic Event Banner */}
        {bannerText && (
          <div className="pointer-events-none absolute inset-x-0 top-[40%] z-30 flex justify-center px-3">
            <div className="sn-header-plaque px-4 py-1.5 text-center shadow-[0_0_24px_rgba(92,231,255,0.55)]">
              <span className="sn-gold-text text-[11px] font-black uppercase tracking-wide">
                {bannerText}
              </span>
            </div>
          </div>
        )}

        {/* PREP PHASE: Enemy Formation Top + Interactive 4x3 Merge Grid Bottom */}
        {phase === 'prep' && (
          <>
            {/* Enemy Wave Preview */}
            {enemyPreview.map((ep) => (
              <div
                key={ep.uid}
                style={{ left: `${ep.x}%`, top: `${ep.y}%` }}
                className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
              >
                <div className="mb-1 flex items-center gap-1 rounded-full bg-[#090D21]/80 px-2 py-0.5 text-[8.5px] font-black text-white">
                  {ep.isBoss && <Skull className="h-2.5 w-2.5 text-[#FF4D6D]" />}
                  <span className="max-w-[96px] truncate">{ep.name}</span>
                </div>
                <img
                  src={ep.sprite}
                  alt={ep.name}
                  className={`rpg-unit w-auto object-contain ${ep.isBoss ? 'boss h-[96px]' : 'h-[70px]'}`}
                  style={ep.isBoss ? { filter: 'drop-shadow(0 0 18px rgba(176,110,255,0.75))' } : undefined}
                />
                <span className="mt-0.5 rounded-full border border-[#FF4D6D]/50 bg-[#090D21]/85 px-1.5 py-[1px] text-[8px] font-black text-rose-200">
                  {ep.hp.toLocaleString('ru-RU')} ХП
                </span>
              </div>
            ))}

            {/* 4x3 Tactical Merge Grid */}
            <div className="absolute inset-x-4 bottom-[5%] top-[47%] grid grid-cols-4 grid-rows-3 gap-1.5 p-2">
              {Array.from({ length: GRID_ROWS * GRID_COLS }).map((_, idx) => {
                const row = Math.floor(idx / GRID_COLS);
                const col = idx % GRID_COLS;
                const hero = boardHeroes.find((h) => h.row === row && h.col === col);
                const isSelected = Boolean(hero && hero.uid === selectedUid);
                const canMergeWithSelected = Boolean(
                  selectedHero &&
                    hero &&
                    hero.uid !== selectedHero.uid &&
                    hero.heroId === selectedHero.heroId &&
                    hero.tier === selectedHero.tier &&
                    hero.tier < MAX_TIER
                );
                const bp = hero ? HERO_BLUEPRINTS[hero.heroId] : null;
                const hState = hero ? rpg.heroes[hero.heroId] : null;
                const isPopping = Boolean(hero?.mergePopUntil && hero.mergePopUntil > nowPerf);

                return (
                  <button
                    key={`${row}-${col}`}
                    type="button"
                    onClick={() => handleCellTap(row, col)}
                    className={`relative flex items-center justify-center rounded-2xl border transition-all active:scale-95 ${
                      canMergeWithSelected
                        ? 'border-emerald-300 bg-emerald-500/28 shadow-[0_0_18px_rgba(61,224,163,0.65)] animate-pulse'
                        : isSelected
                        ? 'border-[#FFF0B3] bg-[#E5B95C]/24 shadow-[0_0_16px_rgba(229,185,92,0.55)]'
                        : selectedHero && !hero
                        ? 'border-[#5CE7FF]/45 bg-[#5CE7FF]/12'
                        : row === 0
                        ? 'border-[#E5B95C]/25 bg-[#122048]/52'
                        : 'border-white/12 bg-[#0D1636]/48'
                    }`}
                  >
                    {row === 0 && !hero && (
                      <Shield className="pointer-events-none h-4 w-4 text-[#E5B95C]/25" />
                    )}

                    {/* Arcane Rune Circle under selected hero */}
                    {isSelected && (
                      <img
                        src="/assets/rpg/vfx/vfx_arcane_rune_circle.png"
                        alt=""
                        className="sn-vfx-additive sn-sunbeam-spin pointer-events-none absolute h-[92%] w-[92%] object-contain opacity-90"
                      />
                    )}

                    {hero && bp && hState && (
                      <div
                        className={`relative z-10 flex h-full w-full flex-col items-center justify-center ${
                          isPopping ? 'ludus-merge-pop' : ''
                        }`}
                      >
                        <img
                          src={getHeroFullBodySprite(hero.heroId, hState.activeSkin)}
                          alt={bp.name}
                          className={`pointer-events-none object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.75)] ${
                            hero.tier >= 3 ? 'h-[78%]' : 'h-[68%]'
                          } w-auto`}
                        />
                        <span className="pointer-events-none absolute -top-0.5 rounded-full border border-[#E5B95C]/70 bg-[#090D21]/90 px-1.5 py-[1px] text-[8.5px] font-black leading-none text-[#FFE684]">
                          {renderTierStars(hero.tier)}
                        </span>
                        {canMergeWithSelected && (
                          <span className="pointer-events-none absolute bottom-0 rounded-full bg-emerald-400 px-1.5 py-[1px] text-[7.5px] font-black uppercase text-[#042416]">
                            СЛИТЬ!
                          </span>
                        )}
                        {hero.hpRatio < 0.99 && (
                          <div className="pointer-events-none absolute bottom-0.5 h-1 w-[72%] overflow-hidden rounded-full bg-black/70">
                            <div
                              className="h-full bg-emerald-400"
                              style={{ width: `${Math.round(hero.hpRatio * 100)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* FIGHT PHASE: Live Continuous Movement, Projectiles & Shields */}
        {phase === 'fight' && (
          <>
            {unitsRef.current.map((u) => {
              const alive = u.hp > 0;
              const hpPct = Math.round((u.hp / Math.max(1, u.maxHp)) * 100);
              const shPct = Math.round((u.shield / Math.max(1, u.maxHp)) * 100);
              const isStriking = u.strikeUntil > nowPerf;
              const isFlashing = u.hitFlashUntil > nowPerf;
              const isStunned = u.stunMs > 0;

              return (
                <div
                  key={u.uid}
                  style={{
                    left: `${u.x}%`,
                    top: `${u.y}%`,
                    zIndex: Math.round(u.y),
                  }}
                  className={`pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-opacity duration-300 ${
                    !alive ? 'opacity-0 scale-75' : ''
                  }`}
                >
                  {/* Overhead Compact HP + Tier */}
                  <div className={`mb-0.5 ${u.isBoss ? 'w-[86px]' : 'w-[54px]'}`}>
                    <div className="flex items-center justify-between text-[7.5px] font-black text-white drop-shadow">
                      <span className="text-[#FFE684]">
                        {u.team === 'hero' ? renderTierStars(u.tier) : u.isBoss ? 'БОСС' : ''}
                      </span>
                      {isStunned && <Zap className="h-2.5 w-2.5 text-[#5CE7FF] animate-pulse" />}
                    </div>
                    <div className="relative h-1.5 w-full overflow-hidden rounded-full border border-black/60 bg-[#090D21]/88">
                      <div
                        className={`h-full rounded-full transition-all duration-100 ${
                          u.team === 'hero'
                            ? 'bg-gradient-to-r from-[#22C55E] to-[#3DE0A3]'
                            : 'bg-gradient-to-r from-[#FF4D6D] to-[#FF6EC7]'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                      {shPct > 0 && (
                        <div
                          className="absolute inset-y-0 left-0 bg-[#5CE7FF]/85"
                          style={{ width: `${Math.min(100, shPct)}%` }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Unit Sprite + Shield Bubble */}
                  <div
                    className={`relative flex items-center justify-center ${
                      isStriking ? 'ludus-striking' : u.moving ? 'ludus-walking' : ''
                    }`}
                  >
                    <img
                      src={u.sprite}
                      alt={u.name}
                      style={{
                        filter: isFlashing
                          ? 'brightness(2.2) saturate(1.4) drop-shadow(0 0 12px #FFE684)'
                          : u.skinFilter,
                      }}
                      className={`object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.75)] ${
                        u.isBoss ? 'h-[92px]' : u.team === 'hero' ? 'h-[62px]' : 'h-[60px]'
                      } w-auto`}
                    />
                    {u.shield > 0 && (
                      <img
                        src="/assets/rpg/vfx/vfx_shield_bubble.png"
                        alt=""
                        className="sn-vfx-additive pointer-events-none absolute inset-[-18%] h-[136%] w-[136%] object-contain opacity-80"
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {/* Travelling Ranged Projectiles */}
            {projectilesRef.current.map((p) => {
              const px = p.fromX + (p.toX - p.fromX) * p.progress;
              const py = p.fromY + (p.toY - p.fromY) * p.progress;
              return (
                <img
                  key={p.id}
                  src={p.icon}
                  alt=""
                  style={{ left: `${px}%`, top: `${py}%`, zIndex: 98 }}
                  className="sn-vfx-additive pointer-events-none absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 object-contain"
                />
              );
            })}
          </>
        )}

        {/* VFX Bursts */}
        {vfxList.map((v) => (
          <img
            key={v.id}
            src={v.icon}
            alt=""
            style={{ left: `${v.x}%`, top: `${v.y}%`, width: v.size, height: v.size, zIndex: 99 }}
            className="sn-vfx-additive ludus-vfx-burst pointer-events-none absolute object-contain"
          />
        ))}

        {/* Floating Damage / Heal Numbers */}
        {floats.map((f) => (
          <span
            key={f.id}
            style={{ left: `${f.x}%`, top: `${f.y}%`, color: f.color, zIndex: 100 }}
            className={`ludus-float-dmg pointer-events-none absolute whitespace-nowrap font-black drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)] ${
              f.isCrit ? 'text-sm' : 'text-xs'
            }`}
          >
            {f.text}
          </span>
        ))}
      </main>

      {/* Bottom Controls: Prep Summon/Battle OR Fight 4 Commander Skills */}
      <footer
        style={{ paddingBottom: 'max(14px, var(--app-safe-bottom))' }}
        className="relative z-20 mx-auto w-full max-w-[480px] px-3 pt-2"
      >
        {phase === 'prep' ? (
          <div className="sn-card-inset space-y-2 rounded-[22px] p-2.5">
            {totalMergePairs > 0 && (
              <p className="text-center text-[9.5px] font-black text-emerald-300">
                Есть пара для слияния ({totalMergePairs})! Тапни по одинаковым героям!
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={summonMana < SUMMON_COST || boardHeroes.length >= GRID_COLS * GRID_ROWS}
                onClick={handleSummon}
                className="sn-btn-blue flex h-12 flex-1 flex-col items-center justify-center leading-tight disabled:opacity-45"
              >
                <span className="text-xs font-black uppercase">ПРИЗВАТЬ</span>
                <span className="text-[9.5px] font-bold text-[#5CE7FF]">
                  {SUMMON_COST}💧 (есть {Math.floor(summonMana)}💧)
                </span>
              </button>

              {selectedHero && boardHeroes.length > 1 && (
                <button
                  type="button"
                  onClick={handleSellSelected}
                  aria-label="Продать героя"
                  className="sn-btn-red flex h-12 w-14 flex-col items-center justify-center text-[8.5px] font-black"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  +{20 * selectedHero.tier}💧
                </button>
              )}

              <button
                type="button"
                onClick={handleStartFight}
                className="sn-btn-img shrink-0 active:scale-95 transition-transform"
              >
                <img
                  src="/assets/rpg/ui/btn_mega_battle.png"
                  alt="БОЙ"
                  className="h-12 w-auto object-contain"
                />
              </button>
            </div>
          </div>
        ) : (
          <div className="sn-card-inset space-y-2 rounded-[22px] p-2">
            {/* Commander Live Mana Gauge */}
            <div className="flex items-center gap-2 px-1">
              <Zap className="h-3.5 w-3.5 shrink-0 text-[#5CE7FF]" />
              <div className="h-2 flex-1 overflow-hidden rounded-full border border-[#5CE7FF]/40 bg-[#090D21]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5CE7FF] via-[#B06EFF] to-[#FFE684] transition-all duration-100"
                  style={{ width: `${Math.round(combatMana)}%` }}
                />
              </div>
              <span className="w-10 text-right text-[10px] font-black text-[#5CE7FF]">
                {Math.floor(combatMana)}⚡
              </span>
            </div>

            {/* 4 Active Commander Skills */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'meteor', label: 'Метеор', cost: 35, icon: '/assets/rpg/skills/skill_meteor_fireball.png' },
                  { id: 'shield', label: 'Щит', cost: 30, icon: '/assets/rpg/skills/skill_ice_shield.png' },
                  { id: 'lightning', label: 'Молния', cost: 30, icon: '/assets/rpg/skills/skill_lightning_bolt.png' },
                  { id: 'heal', label: 'Хил', cost: 35, icon: '/assets/rpg/skills/skill_heal_leaf.png' },
                ] as const
              ).map((sk) => {
                const ready = combatMana >= sk.cost;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    disabled={!ready}
                    onClick={() => castCommanderSkill(sk.id)}
                    className={`flex flex-col items-center gap-0.5 rounded-2xl border-2 p-1 transition-transform active:scale-95 ${
                      ready
                        ? 'border-[#FFF0B3] bg-gradient-to-b from-[#1D4E73] to-[#2B1F5C] shadow-[0_0_14px_rgba(92,231,255,0.55)]'
                        : 'border-white/12 bg-[#090D21]/85 opacity-50 grayscale'
                    }`}
                  >
                    <img src={sk.icon} alt={sk.label} className="h-9 w-9 object-contain" />
                    <span className="text-[8.5px] font-black text-white leading-none">{sk.label}</span>
                    <span className="text-[7.5px] font-bold text-[#5CE7FF] leading-none">{sk.cost}⚡</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </footer>

      {/* Story Dialogue */}
      {showDialogue && stage.dialogue && (
        <StoryDialogueOverlay
          title={`Остров ${chapter.order} · ${stage.title}`}
          lines={stage.dialogue}
          onFinish={() => setShowDialogue(false)}
        />
      )}

      {/* Pause Overlay */}
      {paused && outcome === 'playing' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#05081A]/80 px-4 backdrop-blur-md">
          <div className="sn-window relative w-full max-w-[320px] space-y-3 p-5 text-center">
            <h3 className="sn-gold-text text-lg font-black uppercase">ПАУЗА</h3>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="sn-btn-green flex h-11 w-full items-center justify-center text-sm uppercase"
            >
              Продолжить
            </button>
            <button
              type="button"
              onClick={onExit}
              className="sn-btn-red flex h-10 w-full items-center justify-center text-xs uppercase"
            >
              Отступить на карту
            </button>
          </div>
        </div>
      )}

      {/* Victory Overlay */}
      {outcome === 'won' && loot && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#05081A]/82 px-4 backdrop-blur-md">
          <div className="sn-window relative w-full max-w-[355px] space-y-3 px-5 pb-5 pt-11 text-center">
            <div className="pointer-events-none absolute -top-11 inset-x-0 flex flex-col items-center">
              <div className="flex items-end gap-1.5">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`${n === 2 ? 'h-12 w-12' : 'h-9 w-9'} ${
                      loot.stars >= n
                        ? 'fill-amber-300 text-yellow-100 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                        : 'fill-[#1F2D4A] text-[#5B7694]'
                    }`}
                  />
                ))}
              </div>
              <div className="sn-victory-ribbon -mt-2">
                <span className="text-lg font-black uppercase">ПОБЕДА!</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onExit}
              aria-label="Закрыть"
              className="sn-circle-btn sn-circle-blue absolute -right-2 -top-2 h-8 w-8"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>

            <img
              src="/assets/characters/keks_celebrate.png"
              alt="Кекс"
              className="hero-podium-float mx-auto h-28 w-28 object-contain"
            />

            <div className="sn-card-inset space-y-2 rounded-2xl p-3">
              <div className="flex items-center justify-center gap-5">
                <div className="flex flex-col items-center">
                  <img src="/assets/ui/icon_coin.png" alt="Золото" className="h-8 w-8 object-contain" />
                  <span className="text-xs font-black text-[#FFF0B3]">+{loot.gold}</span>
                </div>
                <div className="flex flex-col items-center">
                  <img src="/assets/ui/icon_gem.png" alt="Кристаллы" className="h-8 w-8 object-contain" />
                  <span className="text-xs font-black text-[#5CE7FF]">+{loot.crystals}</span>
                </div>
                <div className="flex flex-col items-center">
                  <img src="/assets/ui/icon_star.png" alt="Опыт" className="h-8 w-8 object-contain" />
                  <span className="text-xs font-black text-emerald-300">+{loot.xp} XP</span>
                </div>
              </div>

              {droppedDef && droppedMeta && (
                <div
                  className={`flex items-center gap-2.5 rounded-xl border bg-gradient-to-r p-2 text-left ${droppedMeta.bg}`}
                  style={{ borderColor: droppedMeta.border }}
                >
                  <img src={droppedDef.icon} alt={droppedDef.name} className="h-10 w-10 object-contain" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-black uppercase" style={{ color: droppedMeta.color }}>
                      Трофей · {droppedMeta.label}
                    </p>
                    <p className="truncate text-xs font-black text-white">{droppedDef.name}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col items-center gap-2">
              {stage.id < 40 && (
                <button
                  type="button"
                  onClick={() => onNextStage(stage.id + 1)}
                  className="sn-btn-img"
                >
                  <img src="/assets/ui/btn_ru_next.png" alt="ДАЛЕЕ" className="h-12 w-auto object-contain" />
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="sn-btn-blue flex h-10 w-full items-center justify-center text-xs uppercase"
              >
                На карту островов
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Defeat Overlay */}
      {outcome === 'lost' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#05081A]/82 px-4 backdrop-blur-md">
          <div className="sn-window relative w-full max-w-[340px] space-y-3.5 px-5 pb-5 pt-9 text-center">
            <div className="pointer-events-none absolute -top-5 inset-x-0 flex justify-center">
              <div className="sn-header-plaque-crimson">
                <span className="sn-gold-text text-sm font-black uppercase">ПОРАЖЕНИЕ</span>
              </div>
            </div>
            <img
              src="/assets/ui/icon_broken_heart.png"
              alt="Поражение"
              className="mx-auto h-24 w-24 object-contain"
            />
            <p className="text-xs font-semibold text-[#B6C8EA]">
              Объединяй одинаковых героев в ★2–★3, используй Щит и Метеор или усиль отряд в Гардеробе!
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenHeroes}
                className="sn-btn-gold flex h-11 items-center justify-center text-xs uppercase"
              >
                Герои
              </button>
              <button
                type="button"
                onClick={() => onNextStage(stage.id)}
                className="sn-btn-img"
              >
                <img src="/assets/ui/btn_ru_retry.png" alt="ПОВТОР" className="h-11 w-auto object-contain" />
              </button>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="text-[11px] font-bold text-[#B6C8EA] hover:underline"
            >
              Вернуться на карту
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
