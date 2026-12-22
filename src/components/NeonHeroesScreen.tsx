import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, Shield, Sparkles, Star, Sword } from 'lucide-react';
import { useHeist } from '../context/HeistContext';
import {
  computeHeistHeroStats,
  getGearTier,
  getGearUpgradeCost,
  getHeroEvolveCost,
  getHeroLevelCost,
  HEIST_HERO_ORDER,
  HEIST_HEROES,
} from '../data/heistData';
import { soundEngine } from '../game/soundEngine';
import { hapticNotification } from '../lib/telegram';
import type { HeistHeroId } from '../types/heist';

export const NeonHeroesScreen: React.FC = () => {
  const { profile, heist, squadPower, isAdmin, levelUpHero, evolveHero, upgradeHeroGear } = useHeist();
  const [selectedId, setSelectedId] = useState<HeistHeroId>('jax');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2000);
  };

  const bp = HEIST_HEROES[selectedId];
  const hero = heist.heroes[selectedId];
  const stats = useMemo(() => computeHeistHeroStats(selectedId, hero), [hero, selectedId]);
  const lvlCost = getHeroLevelCost(hero.level);
  const evoCost = getHeroEvolveCost(hero.stars);
  const gearCost = getGearUpgradeCost(hero.gearLevel);
  const gearTier = getGearTier(hero.gearLevel);

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 56px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 88px)',
      }}
      className="nh-bg h-[100dvh] w-full overflow-y-auto px-3 no-scrollbar"
    >
      <div className="mx-auto max-w-[468px] space-y-3">
        {/* Squad Power + Dust Header */}
        <div className="nh-glass flex items-center justify-between rounded-2xl px-3.5 py-2.5">
          <div className="flex items-center gap-1.5">
            <Sword className="h-4 w-4 text-amber-300" />
            <span className="text-xs font-black uppercase text-amber-200">БМ Банды</span>
            <span className="ml-1 text-sm font-black text-cyan-300">
              {squadPower.toLocaleString('ru-RU')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-fuchsia-400/50 bg-fuchsia-500/20 px-2.5 py-0.5 text-xs font-black text-fuchsia-200">
            <img src="/assets/neon/slot/sym_dust.png" alt="Пыль" className="h-4 w-4 object-contain" />
            {heist.dust.toLocaleString('ru-RU')}
          </div>
        </div>

        {/* 4 Hero Selector */}
        <div className="grid grid-cols-4 gap-2">
          {HEIST_HERO_ORDER.map((hid) => {
            const hbp = HEIST_HEROES[hid];
            const hs = heist.heroes[hid];
            const active = hid === selectedId;
            return (
              <button
                key={hid}
                type="button"
                onClick={() => {
                  soundEngine.play('ui_click');
                  setSelectedId(hid);
                }}
                className={`relative flex flex-col items-center rounded-2xl border-2 p-1.5 transition-transform active:scale-95 ${
                  active
                    ? 'border-amber-300 bg-gradient-to-b from-purple-700/60 to-indigo-950/90 shadow-[0_0_16px_rgba(250,204,21,0.45)]'
                    : 'border-white/15 bg-white/5 opacity-80'
                }`}
              >
                <img src={hbp.sprite} alt={hbp.name} className="h-14 w-14 object-contain" />
                <span className="text-[9.5px] font-black text-white">{hbp.name}</span>
                <span className="text-[8px] font-black text-amber-300">{'★'.repeat(hs.stars)}</span>
                <span className="absolute right-1 top-1 rounded-full bg-black/80 px-1 text-[8px] font-black text-cyan-200">
                  {hs.level}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Hero Podium */}
        <div className="nh-glass relative overflow-hidden rounded-[24px] p-3.5">
          <div
            className="pointer-events-none absolute left-8 top-10 h-32 w-32 rounded-full opacity-35 blur-3xl"
            style={{ backgroundColor: bp.accentHex }}
          />
          <div className="relative flex items-center gap-3">
            <img
              src={bp.sprite}
              alt={bp.name}
              className="nh-unit-idle h-32 w-28 shrink-0 object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,0.85)]"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="nh-neon-text truncate text-base font-black">{bp.name}</h3>
                <span className="text-xs font-black text-amber-300">{'★'.repeat(hero.stars)}</span>
              </div>
              <p className="text-[10px] font-bold text-cyan-200">
                {bp.role} · Ур. {hero.level}
              </p>

              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <div className="rounded-xl bg-black/40 px-2 py-1">
                  <span className="text-slate-400">АТК</span>{' '}
                  <strong className="text-white">{stats.atk}</strong>
                </div>
                <div className="rounded-xl bg-black/40 px-2 py-1">
                  <span className="text-slate-400">ХП</span>{' '}
                  <strong className="text-emerald-300">{stats.maxHp}</strong>
                </div>
                <div className="rounded-xl bg-black/40 px-2 py-1">
                  <span className="text-slate-400">ЗАЩ</span>{' '}
                  <strong className="text-cyan-300">{stats.def}</strong>
                </div>
                <div className="rounded-xl bg-black/40 px-2 py-1">
                  <span className="text-slate-400">КРИТ</span>{' '}
                  <strong className="text-amber-300">{stats.critPct}%</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {toast && (
          <div className="rounded-2xl border border-emerald-300/55 bg-emerald-500/20 px-3 py-1.5 text-center text-xs font-black text-emerald-100">
            {toast}
          </div>
        )}

        {/* 3 Soul Hunters Upgrade Cards */}
        <div className="space-y-2.5">
          {/* 1. Level Up */}
          <div className="nh-glass flex items-center justify-between gap-2 rounded-2xl p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                <ArrowUpCircle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-black text-white">Уровень героя ({hero.level} → {hero.level + 1})</p>
                <p className="text-[9.5px] font-bold text-slate-300">
                  {lvlCost.gold.toLocaleString('ru-RU')} 🪙 · {lvlCost.dust} ✨
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const res = levelUpHero(selectedId);
                if (res.ok) {
                  soundEngine.play('renovate');
                  hapticNotification('success', profile.settings_json.haptics);
                  showToast(`${bp.name} повышен!`);
                } else {
                  soundEngine.play('invalid');
                  showToast(res.error || 'Не хватает ресурсов');
                }
              }}
              className="rounded-xl border border-cyan-200 bg-gradient-to-b from-cyan-400 to-blue-600 px-3.5 py-2 text-[10px] font-black text-white active:scale-95"
            >
              {isAdmin ? 'ADMIN' : 'АП'}
            </button>
          </div>

          {/* 2. Star Evolution (Shards + Dust!) */}
          <div className="nh-glass flex items-center justify-between gap-2 rounded-2xl border-amber-300/60 p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <Star className="h-6 w-6 fill-amber-300" />
              </div>
              <div>
                <p className="text-xs font-black text-white">
                  Эволюция ({hero.stars}★ → {Math.min(5, hero.stars + 1)}★)
                </p>
                <p className="text-[9.5px] font-bold text-amber-200">
                  {hero.stars >= 5
                    ? 'МАКС 5★!'
                    : `Чипы: ${hero.shards}/${evoCost.shards} 🧩 · ${evoCost.dust} ✨`}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={hero.stars >= 5}
              onClick={() => {
                const res = evolveHero(selectedId);
                if (res.ok) {
                  soundEngine.play('jackpot');
                  hapticNotification('success', profile.settings_json.haptics);
                  showToast(`${bp.name} эволюционировал!`);
                } else {
                  soundEngine.play('invalid');
                  showToast(res.error || 'Не хватает чипов/пыли');
                }
              }}
              className="rounded-xl border border-amber-200 bg-gradient-to-b from-amber-300 to-orange-500 px-3 py-2 text-[10px] font-black text-amber-950 active:scale-95 disabled:opacity-45"
            >
              {hero.stars >= 5 ? 'МАКС' : '+28%'}
            </button>
          </div>

          {/* 3. Cyber Gear Enchant */}
          <div
            className="nh-glass flex items-center justify-between gap-2 rounded-2xl p-3"
            style={{ borderColor: gearTier.border, boxShadow: `0 0 18px ${gearTier.glow}` }}
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/20 text-purple-200">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-black text-white">
                  Снаряжение +{hero.gearLevel}{' '}
                  <span style={{ color: gearTier.color }}>({gearTier.label})</span>
                </p>
                <p className="text-[9.5px] font-bold text-slate-300">
                  {hero.gearLevel >= 20
                    ? 'Максимум (+20)!'
                    : `${gearCost.gold.toLocaleString('ru-RU')} 🪙 · ${gearCost.dust} ✨`}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={hero.gearLevel >= 20}
              onClick={() => {
                const res = upgradeHeroGear(selectedId);
                if (res.ok) {
                  soundEngine.play('coin_shower');
                  hapticNotification('success', profile.settings_json.haptics);
                  showToast(`Снаряжение заточено до +${hero.gearLevel + 1}!`);
                } else {
                  soundEngine.play('invalid');
                  showToast(res.error || 'Не хватает пыли/золота');
                }
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-fuchsia-200 bg-gradient-to-b from-fuchsia-500 to-purple-700 px-3 py-2 text-[10px] font-black text-white active:scale-95 disabled:opacity-45"
            >
              <Sparkles className="h-3 w-3" /> +14%
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
