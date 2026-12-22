import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Lock, Skull, Sparkles, TrendingUp } from 'lucide-react';
import { useHeist } from '../context/HeistContext';
import { getBuildingUpgradeCost, HEIST_LOCATIONS } from '../data/heistData';
import { soundEngine } from '../game/soundEngine';
import { hapticImpact, hapticNotification } from '../lib/telegram';

interface NeonLocationScreenProps {
  onStartBoss: () => void;
}

interface BuildBurst {
  id: number;
  x: number;
  y: number;
  label: string;
}

interface BuildSpark {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  rot: number;
  icon: string;
}

export const NeonLocationScreen: React.FC<NeonLocationScreenProps> = ({ onStartBoss }) => {
  const { profile, heist, isAdmin, upgradeBuilding } = useHeist();
  const activeLoc = HEIST_LOCATIONS[heist.locationIndex] ?? HEIST_LOCATIONS[0];
  const [viewedIndex, setViewedIndex] = useState<number>(activeLoc.index);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [poppingIdx, setPoppingIdx] = useState<number | null>(null);
  const [bursts, setBursts] = useState<BuildBurst[]>([]);
  const [sparks, setSparks] = useState<BuildSpark[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [busyIdx, setBusyIdx] = useState<number | null>(null);
  const seqRef = useRef(1);

  const viewedLoc = HEIST_LOCATIONS[viewedIndex] ?? activeLoc;
  const isViewingActive = viewedLoc.index === activeLoc.index;
  const isViewingCleared = viewedLoc.index < activeLoc.index;
  const totalLevels = heist.buildingLevels.reduce((a, b) => a + b, 0);
  const readyForBoss = totalLevels >= 15;

  // Sync viewed city when player progresses to next city
  useEffect(() => {
    setViewedIndex(activeLoc.index);
  }, [activeLoc.index]);

  // Auto-select cheapest affordable unmaxed building on mount
  const findBestBuildingIdx = useMemo(() => {
    let bestIdx = 0;
    let bestCost = Infinity;
    activeLoc.buildings.forEach((b, idx) => {
      const lv = heist.buildingLevels[idx] ?? 0;
      if (lv >= 3) return;
      const cost = getBuildingUpgradeCost(b.baseCost, lv, heist.prestigeLevel);
      if (cost < bestCost) {
        bestCost = cost;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [activeLoc.buildings, heist.buildingLevels, heist.prestigeLevel]);

  useEffect(() => {
    if ((heist.buildingLevels[selectedIdx] ?? 0) >= 3) {
      setSelectedIdx(findBestBuildingIdx);
    }
  }, [findBestBuildingIdx, heist.buildingLevels, selectedIdx]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 1900);
  };

  const spawnBuildVfx = (x: number, y: number, nextLv: number) => {
    const bId = seqRef.current++;
    setBursts((prev) => [...prev.slice(-4), { id: bId, x, y, label: `+15 ✨ · УР. ${nextLv}!` }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== bId));
    }, 950);

    const created: BuildSpark[] = Array.from({ length: 8 }, (_, i) => ({
      id: seqRef.current++,
      x,
      y,
      tx: Math.round(Math.cos((i / 8) * Math.PI * 2) * (46 + Math.random() * 24)),
      ty: Math.round(Math.sin((i / 8) * Math.PI * 2) * (46 + Math.random() * 24)) - 14,
      rot: Math.round((Math.random() - 0.5) * 320),
      icon: i % 2 === 0 ? '/assets/neon/slot/sym_gold.png' : '/assets/neon/slot/sym_dust.png',
    }));
    setSparks((prev) => [...prev.slice(-16), ...created]);
    window.setTimeout(() => {
      const ids = new Set(created.map((s) => s.id));
      setSparks((prev) => prev.filter((s) => !ids.has(s.id)));
    }, 980);
  };

  const handleUpgrade = async (idx: number) => {
    if (busyIdx !== null || !isViewingActive) return;
    const bDef = activeLoc.buildings[idx];
    const curLv = heist.buildingLevels[idx] ?? 0;
    if (!bDef || curLv >= 3) return;

    setBusyIdx(idx);
    soundEngine.unlock();
    const res = await upgradeBuilding(idx);
    setBusyIdx(null);

    if (res.ok) {
      soundEngine.play('renovate');
      hapticNotification('success', profile.settings_json.haptics);
      setPoppingIdx(idx);
      spawnBuildVfx(bDef.mapX, bDef.mapY, curLv + 1);
      window.setTimeout(() => setPoppingIdx((c) => (c === idx ? null : c)), 480);
      showToast(`${bDef.name}: ${bDef.tiers[curLv]}! (+15 ✨)`);
    } else {
      soundEngine.play('invalid');
      hapticImpact('light', profile.settings_json.haptics);
      showToast(res.error || 'Недостаточно золота');
    }
  };

  const selBuilding = viewedLoc.buildings[selectedIdx] ?? viewedLoc.buildings[0];
  const selLv = isViewingCleared ? 3 : isViewingActive ? (heist.buildingLevels[selectedIdx] ?? 0) : 0;
  const selMaxed = selLv >= 3;
  const selCost = getBuildingUpgradeCost(selBuilding.baseCost, selLv, heist.prestigeLevel);
  const selCanAfford = isAdmin || profile.coins >= selCost;
  const currentTierLabel = selLv === 0 ? 'Не построено' : selBuilding.tiers[selLv - 1];
  const nextTierLabel = selMaxed ? 'МАКСИМУМ' : selBuilding.tiers[selLv];
  const missingGold = Math.max(0, selCost - profile.coins);

  return (
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 52px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 84px)',
      }}
      className="nh-bg h-[100dvh] w-full overflow-y-auto px-3 no-scrollbar"
    >
      <div className="mx-auto flex max-w-[468px] flex-col gap-2.5">
        {/* Interactive 4-City Selector Strip */}
        <div className="grid grid-cols-4 gap-1.5">
          {HEIST_LOCATIONS.map((c) => {
            const isSelectedCity = c.index === viewedLoc.index;
            const isCurrent = c.index === activeLoc.index;
            const isDone = c.index < activeLoc.index;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  soundEngine.play('ui_click');
                  setViewedIndex(c.index);
                }}
                className={`relative flex flex-col items-center overflow-hidden rounded-2xl border-2 p-1 transition-transform active:scale-95 ${
                  isSelectedCity
                    ? 'border-amber-300 bg-amber-500/20 shadow-[0_0_16px_rgba(250,204,21,0.45)]'
                    : isCurrent
                    ? 'border-cyan-300/70 bg-cyan-500/15'
                    : isDone
                    ? 'border-emerald-400/50 bg-emerald-500/15'
                    : 'border-white/15 bg-black/50 opacity-75'
                }`}
              >
                <img src={c.bg} alt={c.name} className="h-9 w-full rounded-xl object-cover" />
                <span className="mt-0.5 w-full truncate text-center text-[8px] font-black text-white">
                  {c.name}
                </span>
                {!isCurrent && !isDone && (
                  <Lock className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-amber-200 drop-shadow" />
                )}
                {isDone && (
                  <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-emerald-300 drop-shadow" />
                )}
              </button>
            );
          })}
        </div>

        {/* Panoramic Interactive City Diorama */}
        <div className="nh-glass relative h-[335px] overflow-hidden rounded-[26px] border-2 border-cyan-300/45 shadow-[0_16px_38px_rgba(0,0,0,0.85)]">
          <img
            src={viewedLoc.bg}
            alt={viewedLoc.name}
            className={`h-full w-full object-cover transition-all duration-300 ${
              !isViewingActive && !isViewingCleared ? 'saturate-75 brightness-75' : ''
            }`}
          />
          <div className="nh-spotlight-sweep" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070516]/65 via-transparent to-[#070516]/85" />

          {/* Top-Left City Title */}
          <div className="absolute left-3 top-2.5 z-10 rounded-full border border-white/20 bg-black/65 px-2.5 py-0.5 backdrop-blur-md">
            <span className="text-[9.5px] font-black uppercase text-white">
              {viewedLoc.index + 1}/4 · {viewedLoc.name}
            </span>
          </div>

          {/* Preview Back Button if viewing another city */}
          {!isViewingActive && (
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setViewedIndex(activeLoc.index);
              }}
              className="absolute right-2.5 top-2 z-20 inline-flex items-center gap-1 rounded-full border border-amber-300 bg-[#1B0D3A]/90 px-2.5 py-1 text-[9px] font-black text-amber-200 active:scale-95"
            >
              <ArrowLeft className="h-3 w-3" /> В мой город
            </button>
          )}

          {/* Floating Boss Medallion Top-Center */}
          <button
            type="button"
            disabled={!isViewingActive || (!readyForBoss && !isAdmin)}
            onClick={() => {
              soundEngine.play('ui_click');
              onStartBoss();
            }}
            style={{ left: '50%', top: '16%' }}
            className={`absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border-2 px-2.5 py-1 backdrop-blur-md transition-transform active:scale-95 ${
              isViewingActive && (readyForBoss || isAdmin)
                ? 'animate-pulse border-rose-300 bg-rose-700/90 shadow-[0_0_24px_rgba(244,63,94,0.85)]'
                : 'border-white/25 bg-[#09051A]/80'
            }`}
          >
            <img src={viewedLoc.boss.sprite} alt={viewedLoc.boss.name} className="h-8 w-8 rounded-full object-contain" />
            <div className="text-left leading-none pr-1">
              <p className="inline-flex items-center gap-0.5 text-[7.5px] font-black uppercase text-amber-200">
                <Skull className="h-2.5 w-2.5 text-rose-300" /> {viewedLoc.boss.name}
              </p>
              <p className="text-[8.5px] font-black text-white">
                {isViewingCleared
                  ? 'ПОВЕРЖЕН ✓'
                  : !isViewingActive
                  ? 'ЗАКРЫТ'
                  : readyForBoss
                  ? 'В БОЙ!'
                  : `${totalLevels}/15`}
              </p>
            </div>
          </button>

          {/* 5 Interactive Landmark Pins on the Skyline */}
          {viewedLoc.buildings.map((b, idx) => {
            const lv = isViewingCleared ? 3 : isViewingActive ? (heist.buildingLevels[idx] ?? 0) : 0;
            const maxed = lv >= 3;
            const cost = getBuildingUpgradeCost(b.baseCost, lv, heist.prestigeLevel);
            const affordable = isViewingActive && !maxed && (isAdmin || profile.coins >= cost);
            const isSel = idx === selectedIdx;
            const isPop = poppingIdx === idx;

            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  soundEngine.play('ui_click');
                  hapticImpact('light', profile.settings_json.haptics);
                  setSelectedIdx(idx);
                }}
                style={{ left: `${b.mapX}%`, top: `${b.mapY}%` }}
                className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform active:scale-90 ${
                  isSel ? 'z-20' : 'z-10'
                } ${isPop ? 'nh-build-pop' : ''}`}
              >
                <div className="relative flex h-12 w-12 items-center justify-center">
                  {(affordable || isSel) && (
                    <span
                      className={`pointer-events-none absolute inset-[-4px] rounded-full ${
                        isSel
                          ? 'bg-amber-300/35 blur-md'
                          : 'animate-pulse bg-emerald-400/35 blur-md'
                      }`}
                    />
                  )}
                  <div
                    className={`relative flex h-11 w-11 items-center justify-center rounded-2xl border-2 backdrop-blur-md ${
                      isSel
                        ? 'border-amber-200 bg-[#25124B]/92 shadow-[0_0_16px_rgba(250,204,21,0.75)]'
                        : maxed
                        ? 'border-emerald-300/80 bg-emerald-950/85'
                        : affordable
                        ? 'border-amber-300 bg-[#181038]/88'
                        : 'border-white/25 bg-[#0A061C]/80'
                    }`}
                  >
                    <img
                      src={b.icon}
                      alt={b.name}
                      className={`h-7 w-7 object-contain ${lv === 0 && !isSel ? 'opacity-65 grayscale-[30%]' : ''}`}
                    />
                    {affordable && (
                      <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-emerald-400 text-[9px] font-black text-emerald-950">
                        +
                      </span>
                    )}
                  </div>
                </div>
                <span className="mt-0.5 rounded-full bg-black/80 px-1.5 py-[1px] text-[7.5px] font-black leading-none text-amber-300">
                  {'★'.repeat(lv)}
                  {'☆'.repeat(3 - lv)}
                </span>
                {isSel && (
                  <span className="mt-0.5 max-w-[96px] truncate rounded-md border border-amber-300/60 bg-[#0A061C]/92 px-1.5 py-[1px] text-[8px] font-black text-white">
                    {b.name}
                  </span>
                )}
              </button>
            );
          })}

          {/* Construction Shockwave Rings + Floating +15 Dust Labels */}
          {bursts.map((br) => (
            <React.Fragment key={br.id}>
              <div style={{ left: `${br.x}%`, top: `${br.y}%` }} className="nh-build-ring z-30" />
              <span
                style={{ left: `${br.x}%`, top: `${br.y - 8}%` }}
                className="nh-coin-fly pointer-events-none absolute z-30 whitespace-nowrap rounded-full border border-amber-300/70 bg-black/85 px-2 py-0.5 text-[9.5px] font-black text-amber-200"
              >
                {br.label}
              </span>
            </React.Fragment>
          ))}

          {/* Radial Construction Sparks */}
          {sparks.map((sp) => (
            <img
              key={sp.id}
              src={sp.icon}
              alt=""
              style={
                {
                  left: `${sp.x}%`,
                  top: `${sp.y}%`,
                  ['--tx' as string]: `${sp.tx}px`,
                  ['--ty' as string]: `${sp.ty}px`,
                  ['--rot' as string]: `${sp.rot}deg`,
                } as React.CSSProperties
              }
              className="nh-particle-arc pointer-events-none absolute z-30 h-5 w-5 object-contain"
            />
          ))}

          {/* Locked Preview Badge */}
          {!isViewingActive && !isViewingCleared && (
            <div className="pointer-events-none absolute inset-x-3 bottom-2.5 z-20 flex justify-center">
              <div className="rounded-full border border-amber-300/60 bg-black/85 px-3 py-1 text-[9px] font-black text-amber-200">
                Предпросмотр · Откроется после победы над боссом
              </div>
            </div>
          )}
        </div>

        {toast && (
          <div className="rounded-2xl border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-center text-xs font-black text-emerald-200">
            {toast}
          </div>
        )}

        {/* Selected Landmark Build Deck */}
        <div className="nh-glass space-y-2.5 rounded-[24px] p-3">
          <div className="flex items-center gap-3">
            <img src={selBuilding.icon} alt={selBuilding.name} className="h-12 w-12 shrink-0 object-contain" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-black text-white">{selBuilding.name}</p>
                <span className="text-xs font-black text-amber-300">
                  {'★'.repeat(selLv)}
                  {'☆'.repeat(3 - selLv)}
                </span>
              </div>
              <p className="text-[10px] font-bold text-cyan-200">
                {selMaxed ? `Макс: ${currentTierLabel}` : `${currentTierLabel} → ${nextTierLabel} (+15 ✨)`}
              </p>
            </div>
          </div>

          {!isViewingActive ? (
            <div className="rounded-2xl border border-white/15 bg-white/5 py-2.5 text-center text-xs font-black text-slate-300">
              {isViewingCleared ? 'Город полностью захвачен ✓' : 'Сначала пройди текущий город'}
            </div>
          ) : selMaxed ? (
            <div className="flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/50 bg-emerald-500/20 text-xs font-black text-emerald-200">
              <Check className="h-4 w-4" /> МАКС ★★★
            </div>
          ) : (
            <button
              type="button"
              disabled={busyIdx !== null}
              onClick={() => void handleUpgrade(selectedIdx)}
              className={`flex h-11 w-full items-center justify-center gap-2 rounded-2xl text-xs font-black uppercase transition-transform active:scale-95 disabled:opacity-55 ${
                selCanAfford
                  ? 'nh-btn-spin nh-shimmer'
                  : 'border border-white/15 bg-white/10 text-slate-300'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {selLv === 0 ? 'ПОСТРОИТЬ' : 'УЛУЧШИТЬ'} ·{' '}
                {isAdmin ? 'ADMIN FREE' : `${selCost.toLocaleString('ru-RU')} 🪙`}
              </span>
              {!selCanAfford && !isAdmin && (
                <span className="text-[9.5px] font-bold text-rose-300">
                  (нужно +{missingGold.toLocaleString('ru-RU')})
                </span>
              )}
            </button>
          )}

          {/* 5-Building Quick-Switch Strip */}
          <div className="grid grid-cols-5 gap-1.5">
            {viewedLoc.buildings.map((b, idx) => {
              const lv = isViewingCleared ? 3 : isViewingActive ? (heist.buildingLevels[idx] ?? 0) : 0;
              const cost = getBuildingUpgradeCost(b.baseCost, lv, heist.prestigeLevel);
              const affordable = isViewingActive && lv < 3 && (isAdmin || profile.coins >= cost);
              const isSel = idx === selectedIdx;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    soundEngine.play('ui_click');
                    setSelectedIdx(idx);
                  }}
                  className={`relative flex flex-col items-center rounded-xl border py-1 transition-transform active:scale-95 ${
                    isSel
                      ? 'border-amber-300 bg-amber-500/20'
                      : 'border-white/15 bg-white/5'
                  }`}
                >
                  <img src={b.icon} alt="" className="h-6 w-6 object-contain" />
                  <span className="text-[7.5px] font-black text-amber-300">
                    {lv}/3
                  </span>
                  {affordable && (
                    <span className="absolute -right-0.5 -top-0.5 h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clear Economic Goal / Boss CTA */}
        {isViewingActive && (readyForBoss || isAdmin) ? (
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              onStartBoss();
            }}
            className="flex w-full items-center justify-between gap-2 rounded-2xl border-2 border-rose-400 bg-gradient-to-r from-rose-700 via-fuchsia-800 to-amber-700 px-3.5 py-2.5 shadow-[0_0_24px_rgba(244,63,94,0.55)] active:scale-95"
          >
            <div className="flex items-center gap-2 text-left">
              <Skull className="h-5 w-5 text-amber-200" />
              <div>
                <p className="text-xs font-black uppercase text-white">АТАКОВАТЬ БОССА: {activeLoc.boss.name}</p>
                <p className="text-[9.5px] font-bold text-rose-100">Победа → след. город и +45% к выплатам слота!</p>
              </div>
            </div>
            <span className="rounded-full bg-amber-300 px-3 py-1 text-[10px] font-black text-amber-950">БОЙ</span>
          </button>
        ) : (
          <div className="nh-glass flex items-center gap-2 rounded-2xl px-3 py-2 text-[10px] font-bold text-cyan-100">
            <TrendingUp className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              Прогресс: <strong className="text-amber-200">{totalLevels}/15</strong> → Босс «{activeLoc.boss.name}» →{' '}
              <strong className="text-emerald-300">+45% к выплатам слота!</strong>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
