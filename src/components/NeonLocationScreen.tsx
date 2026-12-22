import React, { useState } from 'react';
import { Check, Lock, Skull, Sparkles } from 'lucide-react';
import { useHeist } from '../context/HeistContext';
import { getBuildingUpgradeCost, HEIST_LOCATIONS } from '../data/heistData';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact, hapticNotification } from '../lib/telegram';

interface NeonLocationScreenProps {
  onStartBoss: () => void;
}

export const NeonLocationScreen: React.FC<NeonLocationScreenProps> = ({ onStartBoss }) => {
  const { profile, heist, isAdmin, upgradeBuilding } = useHeist();
  const [toast, setToast] = useState<string | null>(null);
  const [busyIdx, setBusyIdx] = useState<number | null>(null);

  const loc = HEIST_LOCATIONS[heist.locationIndex] ?? HEIST_LOCATIONS[0];
  const totalLevels = heist.buildingLevels.reduce((a, b) => a + b, 0);
  const readyForBoss = totalLevels >= 15;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2000);
  };

  const handleUpgrade = async (idx: number) => {
    if (busyIdx !== null) return;
    setBusyIdx(idx);
    soundEngine.unlock();
    const res = await upgradeBuilding(idx);
    setBusyIdx(null);
    if (res.ok) {
      soundEngine.play('renovate');
      hapticNotification('success', profile.settings_json.haptics);
      showToast('Улучшено! +15 ✨ Пыли!');
    } else {
      soundEngine.play('invalid');
      hapticImpact('light', profile.settings_json.haptics);
      showToast(res.error || 'Недостаточно золота');
    }
  };

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 56px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 88px)',
      }}
      className="relative h-[100dvh] w-full overflow-y-auto bg-[#070516] px-3 no-scrollbar"
    >
      <img
        src={loc.bg}
        alt={loc.name}
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#070516]/70 via-[#070516]/55 to-[#070516]/95" />

      <div className="relative z-10 mx-auto max-w-[468px] space-y-3">
        {/* 4 Cities Strip */}
        <div className="grid grid-cols-4 gap-1.5">
          {HEIST_LOCATIONS.map((c) => {
            const active = c.index === loc.index;
            const done = c.index < loc.index;
            return (
              <div
                key={c.id}
                className={`relative flex flex-col items-center overflow-hidden rounded-2xl border p-1 ${
                  active
                    ? 'border-amber-300 bg-amber-500/20 shadow-[0_0_16px_rgba(250,204,21,0.4)]'
                    : done
                    ? 'border-emerald-400/50 bg-emerald-500/15'
                    : 'border-white/15 bg-black/50 opacity-60'
                }`}
              >
                <img src={c.bg} alt={c.name} className="h-10 w-full rounded-xl object-cover" />
                <span className="mt-1 truncate text-[8px] font-black text-white w-full text-center">
                  {c.name}
                </span>
                {!active && !done && (
                  <Lock className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-amber-200 drop-shadow" />
                )}
                {done && (
                  <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-emerald-300 drop-shadow" />
                )}
              </div>
            );
          })}
        </div>

        {/* Current Location Showcase Banner */}
        <div className="nh-glass relative overflow-hidden rounded-[24px] p-3">
          <div className="relative h-32 overflow-hidden rounded-2xl border border-white/15">
            <img src={loc.bg} alt={loc.name} className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070516]/90 via-transparent to-transparent" />
            <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between">
              <div>
                <p className="text-[9px] font-black uppercase text-cyan-300">
                  Локация {loc.index + 1}/4 {heist.prestigeLevel > 0 ? `· Престиж ${heist.prestigeLevel}` : ''}
                </p>
                <h2 className="nh-neon-text text-lg font-black leading-tight">{loc.name}</h2>
              </div>
              <span className="rounded-full border border-amber-300/60 bg-black/75 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
                {totalLevels}/15
              </span>
            </div>
          </div>

          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-black/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 transition-all duration-300"
              style={{ width: `${Math.round((totalLevels / 15) * 100)}%` }}
            />
          </div>
          <p className="mt-1.5 text-center text-[10px] font-semibold text-slate-300">
            Улучши все 5 объектов до Ур. 3, чтобы открыть бой с боссом <strong className="text-rose-300">{loc.boss.name}</strong>!
          </p>
        </div>

        {toast && (
          <div className="rounded-2xl border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-center text-xs font-black text-emerald-200">
            {toast}
          </div>
        )}

        {/* Boss Fight CTA */}
        {(readyForBoss || isAdmin) && (
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              onStartBoss();
            }}
            className="flex w-full items-center justify-between gap-3 rounded-[24px] border-2 border-rose-400 bg-gradient-to-r from-rose-700/90 via-fuchsia-800/90 to-amber-700/90 p-3 shadow-[0_0_28px_rgba(244,63,94,0.55)] transition-transform active:scale-95"
          >
            <div className="flex items-center gap-2.5">
              <img src={loc.boss.sprite} alt={loc.boss.name} className="h-14 w-14 object-contain" />
              <div className="text-left">
                <p className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-amber-200">
                  <Skull className="h-3 w-3" /> {readyForBoss ? 'БОСС ГОТОВ!' : 'ADMIN ДОСТУП'}
                </p>
                <p className="text-sm font-black text-white">{loc.boss.name}</p>
                <p className="text-[9.5px] font-bold text-rose-100">Награда: +240💎 · +360✨ · след. город!</p>
              </div>
            </div>
            <span className="rounded-full bg-amber-300 px-3 py-1.5 text-[10px] font-black text-amber-950">
              БОЙ ›
            </span>
          </button>
        )}

        {/* 5 Upgradeable Structures */}
        <div className="space-y-2">
          {loc.buildings.map((b, idx) => {
            const lv = heist.buildingLevels[idx] ?? 0;
            const maxed = lv >= 3;
            const cost = getBuildingUpgradeCost(b.baseCost, lv, heist.prestigeLevel);
            const canAfford = isAdmin || profile.coins >= cost;

            return (
              <div
                key={b.id}
                className="nh-glass flex items-center gap-3 rounded-2xl p-2.5"
              >
                <img src={b.icon} alt={b.name} className="h-12 w-12 shrink-0 object-contain" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-black text-white">{b.name}</p>
                    <span className="text-[10px] font-black text-amber-300">
                      {'★'.repeat(lv)}
                      {'☆'.repeat(3 - lv)}
                    </span>
                  </div>
                  <p className="text-[9.5px] font-semibold text-cyan-200">
                    {maxed ? 'Построено на максимум!' : 'Бонус апгрейда: +15 ✨ Пыли'}
                  </p>
                </div>
                {maxed ? (
                  <span className="flex h-9 items-center gap-1 rounded-full bg-emerald-500/25 px-3 text-[10px] font-black text-emerald-300">
                    <Check className="h-3.5 w-3.5" /> МАКС
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyIdx !== null}
                    onClick={() => void handleUpgrade(idx)}
                    className={`flex h-9 shrink-0 flex-col items-center justify-center rounded-xl border px-3 text-[9.5px] font-black leading-tight transition-transform active:scale-95 ${
                      canAfford
                        ? 'border-amber-200 bg-gradient-to-b from-amber-300 to-orange-500 text-amber-950'
                        : 'border-white/15 bg-white/10 text-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-0.5">
                      <Sparkles className="h-2.5 w-2.5" /> {isAdmin ? 'FREE' : cost.toLocaleString('ru-RU')}
                    </span>
                    <span className="text-[7.5px]">{isAdmin ? 'ADMIN' : 'ЗОЛОТО'}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
