import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Crown, Skull, Star, Sword, X } from 'lucide-react';
import { useRpg } from '../context/RpgContext';
import {
  getChapterForStage,
  getChapterNodePositions,
  RPG_CHAPTERS,
  RPG_STAGES,
  type RpgStageDef,
} from '../data/rpgCampaign';
import { getEquipmentById } from '../data/rpgItems';
import { soundEngine } from '../game/soundEngine';

interface RpgCampaignMapProps {
  onStartStage: (stageId: number) => void;
  onOpenDaily: () => void;
}

export const RpgCampaignMap: React.FC<RpgCampaignMapProps> = ({
  onStartStage,
  onOpenDaily,
}) => {
  const { profile, rpg, squadPower, isAdmin, dailyReady } = useRpg();
  const [chapterIdx, setChapterIdx] = useState(() => {
    const ch = getChapterForStage(profile.current_level);
    return Math.max(0, ch.order - 1);
  });
  const [selectedStage, setSelectedStage] = useState<RpgStageDef | null>(null);

  useEffect(() => {
    const ch = getChapterForStage(profile.current_level);
    setChapterIdx(Math.max(0, ch.order - 1));
  }, [profile.current_level]);

  const chapter = RPG_CHAPTERS[chapterIdx] ?? RPG_CHAPTERS[0];
  const chapterStages = useMemo(
    () => RPG_STAGES.filter((s) => s.chapterOrder === chapter.order),
    [chapter.order]
  );

  const pathD = useMemo(() => {
    if (chapterStages.length === 0) return '';
    const pts = chapterStages.map((s) => getChapterNodePositions(s.id));
    let d = `M ${pts[0].xPct} ${pts[0].yPct}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const midY = (prev.yPct + curr.yPct) / 2;
      d += ` C ${prev.xPct} ${midY}, ${curr.xPct} ${midY}, ${curr.xPct} ${curr.yPct}`;
    }
    return d;
  }, [chapterStages]);

  const chapterUnlocked = isAdmin || profile.current_level >= chapter.startStage;

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#090D21]">
      <div className="h-full w-full overflow-y-auto overflow-x-hidden no-scrollbar">
        <div className="relative mx-auto h-[100dvh] min-h-[760px] w-full max-w-[480px]">
          <img
            src={chapter.mapImage}
            alt={chapter.title}
            className={`absolute inset-0 h-full w-full object-cover ${chapterUnlocked ? '' : 'brightness-75 saturate-75'}`}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#090D21]/82 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#090D21]/92 to-transparent" />

          {/* Glowing Stardust Campaign Path */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
            <path d={pathD} fill="none" stroke="rgba(229,185,92,0.28)" strokeWidth="2.8" strokeLinecap="round" />
            <path
              d={pathD}
              fill="none"
              stroke={chapter.accentHex}
              strokeWidth="0.9"
              strokeDasharray="2 3"
              strokeLinecap="round"
              className="sn-trail-flow"
            />
          </svg>

          {/* 10 Story Nodes */}
          {chapterStages.map((stage) => {
            const pos = getChapterNodePositions(stage.id);
            const isDone = stage.id < profile.current_level;
            const isActive = stage.id === profile.current_level;
            const isUnlocked = isAdmin || stage.id <= profile.current_level;
            const stars = rpg.stageStars[stage.id] || 0;
            const img = isActive
              ? '/assets/ui/node_active.png'
              : isDone
              ? '/assets/ui/node_done.png'
              : '/assets/ui/node_locked.png';

            return (
              <React.Fragment key={stage.id}>
                {isActive && (
                  <img
                    src="/assets/characters/keks_celebrate.png"
                    alt="Кекс"
                    style={{
                      left: `${pos.xPct > 56 ? pos.xPct - 16 : pos.xPct + 16}%`,
                      top: `${pos.yPct - 1.5}%`,
                    }}
                    className="sn-keks-hover pointer-events-none absolute z-10 h-14 w-14 -translate-x-1/2 -translate-y-1/2 object-contain"
                  />
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('ui_click');
                    setSelectedStage(stage);
                  }}
                  style={{ left: `${pos.xPct}%`, top: `${pos.yPct}%` }}
                  className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center transition-transform active:scale-90 ${
                    isActive ? 'z-10 h-[70px] w-[70px]' : stage.isBoss ? 'h-[66px] w-[66px]' : 'h-[56px] w-[56px]'
                  }`}
                >
                  {isActive && <span className="pointer-events-none absolute inset-0 animate-pulse rounded-full bg-[#5CE7FF]/35 blur-md" />}
                  <img
                    src={img}
                    alt={stage.title}
                    className={`pointer-events-none h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)] ${
                      stage.isBoss && !isActive && !isDone ? 'hue-rotate-[305deg] saturate-125' : ''
                    }`}
                  />
                  <span
                    className={`pointer-events-none absolute font-black text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.92)] ${
                      isDone ? 'pt-1 text-[16px]' : isActive ? 'text-[19px]' : 'text-[15px]'
                    } ${!isUnlocked ? 'opacity-85' : ''}`}
                  >
                    {stage.id}
                  </span>
                  {isActive && (
                    <Crown className="pointer-events-none absolute -top-3.5 h-5 w-5 fill-amber-300 text-amber-100" />
                  )}
                  {stage.isBoss && !isActive && (
                    <span className="pointer-events-none absolute -top-2.5 inline-flex items-center gap-0.5 rounded-full bg-[#E03A4F] px-1.5 py-[1px] text-[7px] font-black uppercase text-white">
                      <Skull className="h-2.5 w-2.5" /> Босс
                    </span>
                  )}
                  {isDone && stars > 0 && (
                    <div className="pointer-events-none absolute -bottom-2 flex gap-0.5">
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`h-2.5 w-2.5 ${stars >= n ? 'fill-amber-300 text-[#693D04]' : 'fill-slate-700 text-slate-500'}`}
                        />
                      ))}
                    </div>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Top Chapter Switcher + Daily Gift */}
      <div
        style={{ top: 'calc(var(--app-safe-top) + 52px)' }}
        className="pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[480px] items-center justify-between gap-2 px-3"
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.play('ui_click');
            onOpenDaily();
          }}
          className={`sn-hud-pill pointer-events-auto relative h-8 gap-1 px-2.5 ${
            dailyReady ? 'border-[#4EE085] shadow-[0_0_12px_rgba(78,224,133,0.65)]' : ''
          }`}
        >
          <img src="/assets/ui/icon_calendar.png" alt="Бонус" className="h-5 w-5 object-contain" />
          <span className="text-[10px] font-black text-white">Бонус</span>
        </button>

        <div className="sn-hud-pill pointer-events-auto flex h-9 items-center gap-0.5 px-1">
          <button
            type="button"
            disabled={chapterIdx <= 0}
            onClick={() => {
              soundEngine.play('ui_click');
              setSelectedStage(null);
              setChapterIdx((i) => Math.max(0, i - 1));
            }}
            className="flex h-7 w-6 items-center justify-center text-[#FFF0B3] disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="max-w-[162px] px-1 text-center leading-tight">
            <p className="truncate text-[10px] font-black text-[#FFF0B3]">
              Гл. {chapter.order}: {chapter.title}
            </p>
            <p className="text-[8px] font-bold text-[#B6C8EA]">
              Этапы {chapter.startStage}–{chapter.endStage}
            </p>
          </div>
          <button
            type="button"
            disabled={chapterIdx >= RPG_CHAPTERS.length - 1}
            onClick={() => {
              soundEngine.play('ui_click');
              setSelectedStage(null);
              setChapterIdx((i) => Math.min(RPG_CHAPTERS.length - 1, i + 1));
            }}
            className="flex h-7 w-6 items-center justify-center text-[#FFF0B3] disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="sn-hud-pill pointer-events-auto gap-1 px-2.5 h-8">
          <Sword className="h-3.5 w-3.5 text-[#5CE7FF]" />
          <span className="text-[10px] font-black text-[#5CE7FF]">
            {squadPower.toLocaleString('ru-RU')}
          </span>
        </div>
      </div>

      {/* Quick Play CTA */}
      {!selectedStage && (
        <div
          style={{ bottom: 'calc(var(--app-safe-bottom) + 88px)' }}
          className="pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[468px] justify-center px-4"
        >
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              onStartStage(profile.current_level);
            }}
            className="sn-btn-img pointer-events-auto"
          >
            <img src="/assets/ui/btn_ru_play.png" alt="ИГРАТЬ" className="h-12 w-auto object-contain" />
          </button>
        </div>
      )}

      {/* Stage Preview Card */}
      {selectedStage && (() => {
        const unlocked = isAdmin || selectedStage.id <= profile.current_level;
        const enoughPower = squadPower >= selectedStage.recommendedPower;
        const dropDef = selectedStage.dropItemId ? getEquipmentById(selectedStage.dropItemId) : null;
        return (
          <div
            style={{ bottom: 'calc(var(--app-safe-bottom) + 88px)' }}
            className="fixed inset-x-0 z-20 mx-auto max-w-[420px] px-3.5"
          >
            <div className="sn-window relative space-y-2.5 p-3.5">
              <button
                type="button"
                onClick={() => setSelectedStage(null)}
                className="sn-circle-btn sn-circle-red absolute -right-2 -top-2 h-7 w-7"
              >
                <X className="h-3.5 w-3.5 stroke-[3]" />
              </button>

              <div className="flex items-start justify-between gap-2 pr-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full border border-[#E5B95C]/70 bg-[#12264A] px-2 py-0.5 text-[9.5px] font-black text-[#FFF0B3]">
                      Этап {selectedStage.id}
                    </span>
                    {selectedStage.isBoss && (
                      <span className="rounded-full bg-[#E03A4F] px-2 py-0.5 text-[8.5px] font-black uppercase text-white">
                        {selectedStage.bossName}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 truncate text-sm font-black text-white">{selectedStage.title}</h3>
                  <p className={`mt-0.5 text-[10px] font-bold ${enoughPower ? 'text-emerald-300' : 'text-amber-300'}`}>
                    Рек. БМ: {selectedStage.recommendedPower.toLocaleString('ru-RU')} (у вас {squadPower.toLocaleString('ru-RU')})
                  </p>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      const sid = selectedStage.id;
                      setSelectedStage(null);
                      onStartStage(sid);
                    }}
                    className="sn-btn-img shrink-0"
                  >
                    <img src="/assets/ui/btn_ru_play.png" alt="ИГРАТЬ" className="h-11 w-auto object-contain" />
                  </button>
                ) : (
                  <span className="rounded-full border border-white/20 bg-slate-800/80 px-3 py-1.5 text-[10px] font-bold text-slate-300">
                    Закрыт
                  </span>
                )}
              </div>

              <div className="sn-card-inset flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[10px] font-bold">
                <span className="text-[#FFF0B3]">+{selectedStage.goldReward} 🪙</span>
                <span className="text-[#5CE7FF]">+{selectedStage.crystalReward} 💎</span>
                {dropDef && (
                  <span className="inline-flex items-center gap-1 truncate text-purple-200">
                    <img src={dropDef.icon} alt="" className="h-4 w-4 object-contain" />
                    {selectedStage.dropChancePct}% {dropDef.name}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
