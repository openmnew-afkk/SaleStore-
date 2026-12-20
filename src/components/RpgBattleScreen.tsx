import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Pause, Play, Shield, Skull, Sparkles, Star, X } from 'lucide-react';
import { StoryDialogueOverlay } from './StoryDialogueOverlay';
import { useRpg, type BattleCompletionLoot } from '../context/RpgContext';
import { getChapterForStage, getStageDef, MONSTERS } from '../data/rpgCampaign';
import { computeHeroStats, HERO_BLUEPRINTS, HERO_ORDER, RPG_SKINS } from '../data/rpgHeroes';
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

interface BattleUnit {
  uid: string;
  team: 'hero' | 'enemy';
  heroId?: HeroId;
  monsterId?: string;
  name: string;
  portrait: string;
  fullBody: string;
  accentHex: string;
  isBoss?: boolean;
  hp: number;
  maxHp: number;
  shield: number;
  atk: number;
  def: number;
  critPct: number;
  atkSpeedMs: number;
  energy: number;
  cooldownMs: number;
  hitFlash: number;
  attackDash: number;
  skinFilter?: string;
  skinName?: string;
}

interface FloatingNum {
  id: number;
  unitUid: string;
  text: string;
  color: string;
  isCrit?: boolean;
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
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [autoUlt, setAutoUlt] = useState(true);
  const [paused, setPaused] = useState(false);
  const [waveIdx, setWaveIdx] = useState(0);
  const [outcome, setOutcome] = useState<'playing' | 'won' | 'lost'>('playing');
  const [loot, setLoot] = useState<BattleCompletionLoot | null>(null);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [floats, setFloats] = useState<FloatingNum[]>([]);
  const [, forceTick] = useState(0);

  const unitsRef = useRef<BattleUnit[]>([]);
  const floatIdRef = useRef(1);
  const finishingRef = useRef(false);

  const spawnFloat = useCallback((unitUid: string, text: string, color: string, isCrit = false) => {
    const id = floatIdRef.current++;
    setFloats((prev) => [...prev.slice(-10), { id, unitUid, text, color, isCrit }]);
    window.setTimeout(() => {
      setFloats((prev) => prev.filter((f) => f.id !== id));
    }, 760);
  }, []);

  const flashBanner = useCallback((msg: string) => {
    setBannerText(msg);
    window.setTimeout(() => {
      setBannerText((cur) => (cur === msg ? null : cur));
    }, 1050);
  }, []);

  const buildEnemyWave = useCallback(
    (idx: number): BattleUnit[] => {
      const ids = stage.waves[idx] || stage.waves[0];
      const scaleMult = 1 + Math.max(0, (stage.id - 1) % 10) * 0.045;
      return ids.map((mid, i) => {
        const m = MONSTERS[mid] ?? MONSTERS.slime_crystal;
        const maxHp = Math.round(m.hp * scaleMult);
        return {
          uid: `e-${idx}-${i}-${mid}`,
          team: 'enemy',
          monsterId: mid,
          name: m.name,
          portrait: m.badgeIcon,
          fullBody: m.badgeIcon,
          accentHex: m.accentHex,
          isBoss: m.isBoss,
          hp: maxHp,
          maxHp,
          shield: 0,
          atk: Math.round(m.atk * scaleMult),
          def: m.def,
          critPct: m.isBoss ? 14 : 6,
          atkSpeedMs: m.atkSpeedMs,
          energy: 0,
          cooldownMs: 700 + i * 320,
          hitFlash: 0,
          attackDash: 0,
        };
      });
    },
    [stage.id, stage.waves]
  );

  // Initialize battle units
  useEffect(() => {
    finishingRef.current = false;
    setOutcome('playing');
    setLoot(null);
    setWaveIdx(0);
    setPaused(false);
    setShowDialogue(Boolean(stage.dialogue?.length));

    const heroes: BattleUnit[] = HERO_ORDER.map((hid, i) => {
      const bp = HERO_BLUEPRINTS[hid];
      const hState = rpg.heroes[hid];
      const st = computeHeroStats(hid, hState, rpg.inventory);
      const skin = RPG_SKINS[hState.activeSkin] ?? RPG_SKINS.base;
      return {
        uid: `h-${hid}`,
        team: 'hero',
        heroId: hid,
        name: bp.name,
        portrait: bp.portrait,
        fullBody: bp.fullBody,
        accentHex: bp.accentHex,
        hp: st.maxHp,
        maxHp: st.maxHp,
        shield: 0,
        atk: st.atk,
        def: st.def,
        critPct: st.critPct,
        atkSpeedMs: bp.atkSpeedMs,
        energy: 35 + i * 10,
        cooldownMs: 300 + i * 210,
        hitFlash: 0,
        attackDash: 0,
        skinFilter: skin.cssFilter,
        skinName: skin.id !== 'base' ? skin.name : undefined,
      };
    });

    unitsRef.current = [...heroes, ...buildEnemyWave(0)];
    forceTick((t) => t + 1);
    // Intentionally reset only when stageId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageId]);

  const applyDamage = useCallback(
    (attacker: BattleUnit, target: BattleUnit, multiplier = 1, forceCrit = false) => {
      if (target.hp <= 0) return;
      const isCrit = forceCrit || Math.random() * 100 < attacker.critPct;
      const raw = attacker.atk * multiplier * (0.92 + Math.random() * 0.16);
      const mitigation = 100 / (100 + target.def * 2.1);
      let dmg = Math.max(12, Math.round(raw * mitigation * (isCrit ? 1.7 : 1)));

      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, dmg);
        target.shield -= absorbed;
        dmg -= absorbed;
      }
      target.hp = Math.max(0, target.hp - dmg);
      target.hitFlash = 260;
      target.energy = Math.min(100, target.energy + (target.team === 'hero' ? 14 : 0));
      attacker.energy = Math.min(100, attacker.energy + (attacker.team === 'hero' ? 22 : 0));

      spawnFloat(
        target.uid,
        isCrit ? `КРИТ -${dmg}!` : `-${dmg}`,
        isCrit ? '#FFE684' : target.team === 'enemy' ? '#FFFFFF' : '#FF8BA0',
        isCrit
      );
    },
    [spawnFloat]
  );

  const castHeroUlt = useCallback(
    (hero: BattleUnit) => {
      if (hero.hp <= 0 || hero.energy < 100 || !hero.heroId) return;
      const bp = HERO_BLUEPRINTS[hero.heroId];
      hero.energy = 0;
      hero.attackDash = 340;
      soundEngine.unlock();
      soundEngine.play(bp.ultKind === 'heal_nova' ? 'renovate' : 'bomb');
      hapticImpact('medium', profile.settings_json.haptics);
      flashBanner(`${bp.name}: ${bp.ultName}!`);

      const allies = unitsRef.current.filter((u) => u.team === 'hero' && u.hp > 0);
      const enemies = unitsRef.current.filter((u) => u.team === 'enemy' && u.hp > 0);

      if (bp.ultKind === 'shield_slam') {
        for (const a of allies) {
          const sh = Math.round(a.maxHp * 0.32);
          a.shield = Math.min(a.maxHp, a.shield + sh);
          spawnFloat(a.uid, `+${sh} Щит`, '#5CE7FF');
        }
        for (const e of enemies) applyDamage(hero, e, 1.55);
      } else if (bp.ultKind === 'crit_barrage') {
        for (let k = 0; k < 3; k++) {
          const alive = unitsRef.current.filter((u) => u.team === 'enemy' && u.hp > 0);
          if (alive.length === 0) break;
          const t = alive[k % alive.length];
          applyDamage(hero, t, 1.45, true);
        }
      } else if (bp.ultKind === 'heal_nova') {
        for (const a of allies) {
          const heal = Math.round(a.maxHp * 0.36);
          a.hp = Math.min(a.maxHp, a.hp + heal);
          spawnFloat(a.uid, `+${heal}`, '#4EE085');
        }
        for (const e of enemies) applyDamage(hero, e, 1.15);
      } else {
        for (const a of allies) {
          if (a.uid !== hero.uid) {
            a.energy = Math.min(100, a.energy + 35);
            spawnFloat(a.uid, '+35⚡', '#C084FC');
          }
        }
        for (const e of enemies) applyDamage(hero, e, 1.35);
      }
      forceTick((t) => t + 1);
    },
    [applyDamage, flashBanner, profile.settings_json.haptics, spawnFloat]
  );

  // Main real-time auto-battle tick
  useEffect(() => {
    if (showDialogue || paused || outcome !== 'playing') return;

    const timer = window.setInterval(() => {
      if (finishingRef.current) return;
      const dt = 100 * speed;
      const list = unitsRef.current;

      for (const u of list) {
        if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - 100);
        if (u.attackDash > 0) u.attackDash = Math.max(0, u.attackDash - 100);
        if (u.hp <= 0) continue;

        if (u.team === 'hero' && autoUlt && u.energy >= 100) {
          castHeroUlt(u);
        }

        u.cooldownMs -= dt;
        if (u.cooldownMs <= 0) {
          u.cooldownMs = u.atkSpeedMs;
          const opps = list.filter((o) => o.team !== u.team && o.hp > 0);
          if (opps.length > 0) {
            // Heroes target frontmost enemy; enemies hit tank first often
            const target =
              u.team === 'hero'
                ? opps[0]
                : opps.find((o) => o.heroId === 'bron' && Math.random() < 0.55) ||
                  opps[Math.floor(Math.random() * opps.length)];
            u.attackDash = 240;
            applyDamage(u, target, 1);
          }
        }
      }

      const aliveHeroes = list.filter((u) => u.team === 'hero' && u.hp > 0);
      const aliveEnemies = list.filter((u) => u.team === 'enemy' && u.hp > 0);

      if (aliveEnemies.length === 0) {
        if (waveIdx + 1 < stage.waves.length) {
          const nextWave = waveIdx + 1;
          setWaveIdx(nextWave);
          unitsRef.current = [...list.filter((u) => u.team === 'hero'), ...buildEnemyWave(nextWave)];
          flashBanner(`Волна ${nextWave + 1} / ${stage.waves.length}!`);
        } else {
          finishingRef.current = true;
          const stars = aliveHeroes.length >= 4 ? 3 : aliveHeroes.length >= 2 ? 2 : 1;
          soundEngine.play('win');
          hapticNotification('success', profile.settings_json.haptics);
          void completeBattle(stage.id, true, stars).then((res) => {
            setLoot(res);
            setOutcome('won');
          });
        }
      } else if (aliveHeroes.length === 0) {
        finishingRef.current = true;
        soundEngine.play('lose');
        hapticNotification('error', profile.settings_json.haptics);
        void completeBattle(stage.id, false, 0).then(() => {
          setOutcome('lost');
        });
      }

      forceTick((t) => t + 1);
    }, 100);

    return () => window.clearInterval(timer);
  }, [
    applyDamage,
    autoUlt,
    buildEnemyWave,
    castHeroUlt,
    completeBattle,
    flashBanner,
    outcome,
    paused,
    profile.settings_json.haptics,
    showDialogue,
    speed,
    stage.id,
    stage.waves.length,
    waveIdx,
  ]);

  const heroes = unitsRef.current.filter((u) => u.team === 'hero');
  const enemies = unitsRef.current.filter((u) => u.team === 'enemy');
  const droppedDef = loot?.droppedItem ? getEquipmentById(loot.droppedItem.itemId) : undefined;
  const droppedMeta = droppedDef ? RARITY_META[droppedDef.rarity] : undefined;

  return (
    <div className="rpg-arena relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#090D21]">
      {/* Battle Arena Background */}
      <img
        src={chapter.battleBg}
        alt={chapter.title}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50 saturate-[1.08]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090D21]/80 via-[#090D21]/22 to-[#090D21]/92" />

      {/* Top Battle Controls */}
      <header
        style={{ paddingTop: 'var(--app-safe-top)' }}
        className="relative z-10 mx-auto flex w-full max-w-[480px] items-center justify-between gap-2 px-3 pb-2"
      >
        <div className="flex items-center gap-1.5">
          <div className="sn-header-plaque px-3 py-1">
            <span className="sn-gold-text text-[11px] font-black">
              {stage.id}. {stage.isBoss ? 'БОСС' : `Волна ${waveIdx + 1}/${stage.waves.length}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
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

          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              setAutoUlt((a) => !a);
            }}
            className={`sn-hud-pill h-8 gap-1 px-2.5 text-[10px] font-black ${
              autoUlt ? 'border-[#E5B95C] text-[#FFF0B3]' : 'text-[#B6C8EA]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            {autoUlt ? 'АВТО' : 'РУЧН'}
          </button>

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

      {/* Center Stage: Full-Body Side-View Arena (Cosmic Pirates LEFT vs Chapter Enemies RIGHT!) */}
      <main className="relative z-10 mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center overflow-hidden px-2">
        {bannerText && (
          <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center">
            <div className="sn-header-plaque px-5 py-1.5 text-center shadow-[0_0_24px_rgba(92,231,255,0.55)]">
              <span className="sn-gold-text text-xs font-black uppercase tracking-wide">
                {bannerText}
              </span>
            </div>
          </div>
        )}

        {/* Arena Floor Glow Ring */}
        <div
          className="pointer-events-none absolute inset-x-4 bottom-[16%] h-24 rounded-full blur-2xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(92,231,255,0.22) 0%, rgba(176,110,255,0.12) 55%, transparent 80%)',
          }}
        />

        <div className="relative grid grid-cols-[1.08fr_0.92fr] items-end gap-1.5 pt-4">
          {/* Left Side: 2x2 Staggered Full-Body Pirate Heroes (facing RIGHT!) */}
          <div className="grid grid-cols-2 items-end gap-x-1 gap-y-4">
            {heroes.map((h, hIdx) => {
              const alive = h.hp > 0;
              const hpPct = Math.round((h.hp / Math.max(1, h.maxHp)) * 100);
              const shPct = Math.round((h.shield / Math.max(1, h.maxHp)) * 100);
              const unitFloats = floats.filter((f) => f.unitUid === h.uid);
              const isKeks = h.heroId === 'keks';
              return (
                <div
                  key={h.uid}
                  className={`relative flex flex-col items-center transition-all duration-150 ${
                    !alive ? 'opacity-25 grayscale' : h.attackDash > 0 ? 'translate-x-5 scale-105' : ''
                  } ${hIdx % 2 === 1 ? 'mb-3' : ''}`}
                >
                  {/* Floating Damage / Heal Numbers */}
                  {unitFloats.map((f) => (
                    <span
                      key={f.id}
                      style={{ color: f.color }}
                      className="pointer-events-none absolute -top-4 left-1/2 z-30 -translate-x-1/2 animate-bounce whitespace-nowrap text-xs font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                    >
                      {f.text}
                    </span>
                  ))}

                  {/* Compact Overhead Micro-HUD */}
                  <div className="mb-0.5 w-[82%] space-y-0.5">
                    <div className="flex items-center justify-between text-[8.5px] font-black text-white drop-shadow">
                      <span className="truncate">{h.name}</span>
                      <span className="text-[#5CE7FF]">{hpPct}%</span>
                    </div>
                    <div className="relative h-1.5 w-full overflow-hidden rounded-full border border-black/50 bg-[#090D21]/85">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#22C55E] to-[#3DE0A3] transition-all duration-150"
                        style={{ width: `${hpPct}%` }}
                      />
                      {shPct > 0 && (
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-[#5CE7FF]/80"
                          style={{ width: `${Math.min(100, shPct)}%` }}
                        />
                      )}
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-[#090D21]/80">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#E5B95C] to-[#5CE7FF] transition-all duration-150"
                        style={{ width: `${h.energy}%` }}
                      />
                    </div>
                  </div>

                  {/* Full-Body Pirate Hero Sprite */}
                  <img
                    src={h.fullBody}
                    alt={h.name}
                    style={{
                      filter: h.hitFlash > 0 ? 'brightness(2) saturate(1.4) drop-shadow(0 0 12px #FF4D6D)' : h.skinFilter || undefined,
                      animationDelay: `${hIdx * 0.35}s`,
                    }}
                    className={`rpg-unit pointer-events-none w-auto select-none ${
                      isKeks ? 'h-[76px]' : 'h-[112px]'
                    }`}
                  />
                  {/* Soft ground shadow ellipse */}
                  <div className="-mt-2 h-2.5 w-14 rounded-full bg-black/55 blur-[3px]" />
                </div>
              );
            })}
          </div>

          {/* Right Side: Full-Body Enemies & 1.25x Bosses (facing LEFT!) */}
          <div className="flex flex-col items-center justify-end gap-3">
            {enemies.map((e, eIdx) => {
              const alive = e.hp > 0;
              const hpPct = Math.round((e.hp / Math.max(1, e.maxHp)) * 100);
              const unitFloats = floats.filter((f) => f.unitUid === e.uid);
              return (
                <div
                  key={e.uid}
                  className={`relative flex flex-col items-center transition-all duration-150 ${
                    !alive ? 'opacity-20 grayscale' : e.attackDash > 0 ? '-translate-x-5 scale-105' : ''
                  }`}
                >
                  {/* Floating Damage / Crit Popups */}
                  {unitFloats.map((f) => (
                    <span
                      key={f.id}
                      style={{ color: f.color }}
                      className={`pointer-events-none absolute -top-5 left-1/2 z-30 -translate-x-1/2 animate-bounce whitespace-nowrap font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
                        f.isCrit ? 'text-sm' : 'text-xs'
                      }`}
                    >
                      {f.text}
                    </span>
                  ))}

                  {/* Enemy / Boss Name & HP Bar */}
                  <div className={`mb-1 space-y-0.5 text-center ${e.isBoss ? 'w-[172px]' : 'w-[132px]'}`}>
                    <div className="flex items-center justify-center gap-1">
                      {e.isBoss && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FF4D6D] px-1.5 py-[1px] text-[7.5px] font-black uppercase text-white shadow">
                          <Skull className="h-2.5 w-2.5" /> Босс
                        </span>
                      )}
                      <span className="truncate text-[9.5px] font-black text-white drop-shadow">
                        {e.name}
                      </span>
                    </div>
                    <div className="relative h-2 w-full overflow-hidden rounded-full border border-[#E5B95C]/55 bg-[#090D21]/85">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FF4D6D] to-[#FF6EC7] transition-all duration-150"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    <p className="text-[8.5px] font-bold text-[#B6C8EA]">
                      {e.hp.toLocaleString('ru-RU')} / {e.maxHp.toLocaleString('ru-RU')}
                    </p>
                  </div>

                  {/* Full-Body Enemy / Boss Sprite (Boss scaled 1.25x with .rpg-unit.boss!) */}
                  <div className="relative flex items-end justify-center">
                    {e.isBoss && (
                      <div
                        className="pointer-events-none absolute inset-0 rounded-full opacity-45 blur-2xl"
                        style={{ backgroundColor: '#B06EFF' }}
                      />
                    )}
                    <img
                      src={e.fullBody}
                      alt={e.name}
                      style={{
                        transform: e.isBoss ? 'scale(1.25)' : undefined,
                        filter:
                          e.hitFlash > 0
                            ? 'brightness(2) drop-shadow(0 0 18px #FFE684)'
                            : undefined,
                        animationDelay: `${eIdx * 0.4}s`,
                      }}
                      className={`rpg-unit pointer-events-none relative w-auto select-none ${
                        e.isBoss ? 'boss h-[156px]' : 'h-[118px]'
                      }`}
                    />
                  </div>
                  <div className={`-mt-2 h-3 rounded-full bg-black/60 blur-[4px] ${e.isBoss ? 'w-28' : 'w-16'}`} />
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom Ultimate Deck (Tap Ready Medallions!) */}
      <footer
        style={{ paddingBottom: 'max(14px, var(--app-safe-bottom))' }}
        className="relative z-10 mx-auto w-full max-w-[480px] px-3 pt-2"
      >
        <div className="sn-card-inset grid grid-cols-4 gap-2 rounded-[22px] p-2">
          {heroes.map((h) => {
            const ready = h.hp > 0 && h.energy >= 100;
            const bp = h.heroId ? HERO_BLUEPRINTS[h.heroId] : null;
            return (
              <button
                key={h.uid}
                type="button"
                disabled={!ready}
                onClick={() => castHeroUlt(h)}
                className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 p-1.5 transition-transform active:scale-95 ${
                  ready
                    ? 'animate-pulse border-[#FFF0B3] bg-gradient-to-b from-[#1D4E73] to-[#2B1F5C] shadow-[0_0_18px_rgba(92,231,255,0.65)]'
                    : h.hp <= 0
                    ? 'border-white/10 bg-black/40 opacity-35 grayscale'
                    : 'border-white/15 bg-[#0A1128]/85 opacity-85'
                }`}
              >
                <img src={h.portrait} alt={h.name} className="h-11 w-11 object-contain" />
                <span className="truncate text-[9px] font-black text-[#FFF0B3]">
                  {ready ? 'УЛЬТА!' : `${Math.round(h.energy)}%`}
                </span>
                {bp && h.heroId === 'bron' && h.shield > 0 && (
                  <Shield className="absolute right-1 top-1 h-3 w-3 text-[#5CE7FF]" />
                )}
              </button>
            );
          })}
        </div>
      </footer>

      {/* Story Dialogue Overlay */}
      {showDialogue && stage.dialogue && (
        <StoryDialogueOverlay
          title={`Глава ${chapter.order} · ${stage.title}`}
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
                На карту глав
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
              Усиль снаряжение в Гардеробе или выбей редкий костюм в Рулетке!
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
