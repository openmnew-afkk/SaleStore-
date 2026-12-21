import React, { useMemo, useState } from 'react';
import { Crown, Skull, Star, Sword, X } from 'lucide-react';
import { useRpg } from '../context/RpgContext';
import {
  getChapterForStage,
  RPG_CHAPTERS,
  RPG_STAGES,
  type RpgChapterDef,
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
  const currentChapter = useMemo(
    () => getChapterForStage(profile.current_level),
    [profile.current_level]
  );
  const [selectedChapter, setSelectedChapter] = useState<RpgChapterDef | null>(null);
  const [selectedStageId, setSelectedStageId] = useState<number>(profile.current_level);

  const islandPathD = useMemo(() => {
    const pts = RPG_CHAPTERS.map((c) => ({ x: c.mapX, y: c.mapY }));
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const midY = (prev.y + curr.y) / 2;
      d += ` C ${prev.x} ${midY}, ${curr.x} ${midY}, ${curr.x} ${curr.y}`;
    }
    return d;
  }, []);

  const openIsland = (ch: RpgChapterDef) => {
    soundEngine.play('ui_click');
    setSelectedChapter(ch);
    const defaultStage =
      profile.current_level >= ch.startStage && profile.current_level <= ch.endStage
        ? profile.current_level
        : ch.startStage;
    setSelectedStageId(defaultStage);
  };

  const chapterStages = useMemo<RpgStageDef[]>(() => {
    if (!selectedChapter) return [];
    return RPG_STAGES.filter((s) => s.chapterOrder === selectedChapter.order);
  }, [selectedChapter]);

  const activeStageDef = useMemo(
    () => chapterStages.find((s) => s.id === selectedStageId) ?? chapterStages[0],
    [chapterStages, selectedStageId]
  );

  const totalStars = useMemo(
    () => Object.values(rpg.stageStars).reduce((a, b) => a + b, 0),
    [rpg.stageStars]
  );

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#090D21]">
      <div className="h-full w-full overflow-y-auto overflow-x-hidden no-scrollbar">
        <div className="relative mx-auto h-[100dvh] min-h-[700px] w-full max-w-[480px]">
          <img
            src="/assets/rpg/world_map_3d.jpg"
            alt="Карта 5 островов"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#090D21]/80 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#090D21]/92 to-transparent" />

          {/* Golden Curved Energy Trail Between the 5 Islands */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <path
              d={islandPathD}
              fill="none"
              stroke="rgba(229,185,92,0.34)"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d={islandPathD}
              fill="none"
              stroke="#FFE684"
              strokeWidth="0.9"
              strokeDasharray="2 3"
              strokeLinecap="round"
              className="sn-trail-flow"
            />
          </svg>

          {/* 5 Interactive Floating Islands */}
          {RPG_CHAPTERS.map((ch) => {
            const isUnlocked = isAdmin || profile.current_level >= ch.startStage;
            const isCurrent = ch.order === currentChapter.order;
            const isCleared = profile.current_level > ch.endStage;
            const isSelected = selectedChapter?.order === ch.order;
            const chStages = RPG_STAGES.filter((s) => s.chapterOrder === ch.order);
            const chStars = chStages.reduce((sum, s) => sum + (rpg.stageStars[s.id] || 0), 0);

            return (
              <React.Fragment key={ch.id}>
                {isCurrent && (
                  <img
                    src="/assets/characters/keks_celebrate.png"
                    alt="Кекс"
                    style={{
                      left: `${ch.mapX > 55 ? ch.mapX - 17 : ch.mapX + 17}%`,
                      top: `${ch.mapY - 3}%`,
                    }}
                    className="sn-keks-hover pointer-events-none absolute z-10 h-14 w-14 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.85)]"
                  />
                )}

                <button
                  type="button"
                  onClick={() => openIsland(ch)}
                  style={{ left: `${ch.mapX}%`, top: `${ch.mapY}%` }}
                  className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-transform active:scale-95 ${
                    isCurrent || isSelected ? 'z-20' : 'z-10'
                  }`}
                >
                  <div className="relative flex h-14 w-14 items-center justify-center">
                    {(isCurrent || isSelected) && (
                      <span
                        className="pointer-events-none absolute inset-[-6px] animate-pulse rounded-full blur-md"
                        style={{ backgroundColor: `${ch.accentHex}70` }}
                      />
                    )}
                    <div
                      className={`relative flex h-12 w-12 items-center justify-center rounded-full border-2 shadow-[0_6px_18px_rgba(0,0,0,0.8)] ${
                        isCurrent
                          ? 'border-[#FFF0B3] bg-gradient-to-b from-[#295A96] to-[#11244B]'
                          : isCleared
                          ? 'border-[#3DE0A3] bg-gradient-to-b from-[#175B4B] to-[#0C2E28]'
                          : isUnlocked
                          ? 'border-[#E5B95C] bg-gradient-to-b from-[#223466] to-[#101836]'
                          : 'border-white/25 bg-[#11182F]/90'
                      }`}
                    >
                      {isUnlocked ? (
                        <span className="text-lg font-black text-white drop-shadow">
                          {ch.order}
                        </span>
                      ) : (
                        <img
                          src="/assets/rpg/skills/badge_padlock_gold.png"
                          alt="Закрыто"
                          className="h-8 w-8 object-contain"
                        />
                      )}
                    </div>
                    {isCurrent && (
                      <Crown className="pointer-events-none absolute -top-3 h-5 w-5 fill-amber-300 text-amber-100 drop-shadow" />
                    )}
                  </div>

                  {/* Island Title Plate */}
                  <div
                    className={`mt-1 max-w-[132px] rounded-xl border px-2 py-0.5 text-center backdrop-blur-md ${
                      isCurrent || isSelected
                        ? 'border-[#FFF0B3]/80 bg-[#090D21]/90'
                        : 'border-white/20 bg-[#090D21]/78'
                    }`}
                  >
                    <p className="truncate text-[9px] font-black text-white leading-tight">
                      {ch.title}
                    </p>
                    <p className="flex items-center justify-center gap-1 text-[8px] font-bold text-[#FFE684]">
                      <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-200" />
                      {chStars}/{chStages.length * 3}
                    </p>
                  </div>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Top HUD Bar: Daily Gift · Progress/Stars · Squad Power */}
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

        <div className="sn-hud-pill pointer-events-auto h-8 gap-2 px-3">
          <img
            src="/assets/rpg/skills/prop_golden_trophy.png"
            alt=""
            className="h-5 w-5 object-contain"
          />
          <span className="text-[10px] font-black text-[#FFF0B3]">
            Этап {profile.current_level}/40
          </span>
          <span className="flex items-center gap-0.5 text-[9.5px] font-black text-amber-300">
            <Star className="h-3 w-3 fill-amber-300" />
            {totalStars}
          </span>
        </div>

        <div className="sn-hud-pill pointer-events-auto h-8 gap-1 px-2.5">
          <Sword className="h-3.5 w-3.5 text-[#5CE7FF]" />
          <span className="text-[10px] font-black text-[#5CE7FF]">
            {squadPower.toLocaleString('ru-RU')}
          </span>
        </div>
      </div>

      {/* Quick Play CTA when no island sheet is open */}
      {!selectedChapter && (
        <div
          style={{ bottom: 'calc(var(--app-safe-bottom) + 88px)' }}
          className="pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[468px] flex-col items-center gap-1.5 px-4"
        >
          <button
            type="button"
            onClick={() => {
              soundEngine.play('ui_click');
              onStartStage(profile.current_level);
            }}
            className="sn-btn-img pointer-events-auto transition-transform active:scale-95"
          >
            <img
              src="/assets/rpg/ui/btn_mega_battle.png"
              alt="БОЙ"
              className="h-14 w-auto object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.7)]"
            />
          </button>
          <span className="rounded-full border border-white/15 bg-[#090D21]/82 px-3 py-0.5 text-[9.5px] font-bold text-[#D6E4FF] backdrop-blur-md">
            Тапни на любой остров, чтобы выбрать этап (1–8)
          </span>
        </div>
      )}

      {/* Sleek Bottom Island Stage Strip (Stages 1..8) */}
      {selectedChapter && activeStageDef && (() => {
        const unlocked = isAdmin || activeStageDef.id <= profile.current_level;
        const enoughPower = squadPower >= activeStageDef.recommendedPower;
        const dropDef = activeStageDef.dropItemId
          ? getEquipmentById(activeStageDef.dropItemId)
          : null;

        return (
          <div
            style={{ bottom: 'calc(var(--app-safe-bottom) + 86px)' }}
            className="fixed inset-x-0 z-30 mx-auto max-w-[452px] px-3"
          >
            <div className="sn-window relative space-y-2.5 p-3.5">
              <button
                type="button"
                onClick={() => setSelectedChapter(null)}
                aria-label="Закрыть"
                className="sn-circle-btn sn-circle-red absolute -right-2 -top-2 h-7 w-7"
              >
                <X className="h-3.5 w-3.5 stroke-[3]" />
              </button>

              <div className="pr-4">
                <p className="text-[9px] font-black uppercase tracking-wider text-[#5CE7FF]">
                  Остров {selectedChapter.order} · Этапы {selectedChapter.startStage}–{selectedChapter.endStage}
                </p>
                <h3 className="sn-gold-text truncate text-sm font-black">
                  {selectedChapter.title}
                </h3>
              </div>

              {/* 8 Stage Selector Strip */}
              <div className="grid grid-cols-8 gap-1">
                {chapterStages.map((s) => {
                  const sUnlocked = isAdmin || s.id <= profile.current_level;
                  const sDone = s.id < profile.current_level;
                  const sSelected = s.id === activeStageDef.id;
                  const stars = rpg.stageStars[s.id] || 0;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        soundEngine.play('ui_click');
                        setSelectedStageId(s.id);
                      }}
                      className={`relative flex h-11 flex-col items-center justify-center rounded-xl border transition-transform active:scale-90 ${
                        sSelected
                          ? 'border-[#FFF0B3] bg-gradient-to-b from-[#2A5DA0] to-[#172C60] shadow-[0_0_12px_rgba(92,231,255,0.65)]'
                          : sDone
                          ? 'border-emerald-400/55 bg-emerald-500/18'
                          : sUnlocked
                          ? 'border-[#E5B95C]/45 bg-[#122048]/85'
                          : 'border-white/12 bg-[#0A1128]/70 opacity-60'
                      }`}
                    >
                      {s.isBoss && (
                        <img
                          src="/assets/rpg/skills/badge_champion_crown.png"
                          alt="Босс"
                          className="pointer-events-none absolute -top-2.5 h-4 w-4 object-contain"
                        />
                      )}
                      <span className="text-[11px] font-black text-white leading-none">
                        {s.localIndex}
                      </span>
                      {stars > 0 && (
                        <span className="mt-0.5 text-[7px] leading-none text-amber-300">
                          {'★'.repeat(stars)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selected Stage Details + Battle Button */}
              <div className="sn-card-inset flex items-center justify-between gap-2 rounded-2xl p-2.5">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-black text-white truncate">
                      {activeStageDef.id}. {activeStageDef.title}
                    </span>
                    {activeStageDef.isBoss && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FF4D6D] px-1.5 py-[1px] text-[7.5px] font-black uppercase text-white">
                        <Skull className="h-2.5 w-2.5" /> Босс
                      </span>
                    )}
                  </div>
                  <p className={`text-[9.5px] font-bold ${enoughPower ? 'text-emerald-300' : 'text-amber-300'}`}>
                    БМ: {activeStageDef.recommendedPower.toLocaleString('ru-RU')} (у вас {squadPower.toLocaleString('ru-RU')})
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[9.5px] font-bold">
                    <span className="text-[#FFF0B3]">+{activeStageDef.goldReward} 🪙</span>
                    <span className="text-[#5CE7FF]">+{activeStageDef.crystalReward} 💎</span>
                    {dropDef && (
                      <span className="inline-flex items-center gap-1 truncate text-purple-200">
                        <img src={dropDef.icon} alt="" className="h-3.5 w-3.5 object-contain" />
                        {activeStageDef.dropChancePct}%
                      </span>
                    )}
                  </div>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      const sid = activeStageDef.id;
                      setSelectedChapter(null);
                      onStartStage(sid);
                    }}
                    className="sn-btn-img shrink-0 transition-transform active:scale-95"
                  >
                    <img
                      src="/assets/rpg/ui/btn_mega_battle.png"
                      alt="БОЙ"
                      className="h-12 w-auto object-contain"
                    />
                  </button>
                ) : (
                  <div className="flex shrink-0 flex-col items-center gap-0.5 rounded-xl border border-white/15 bg-black/35 px-3 py-1.5">
                    <img
                      src="/assets/rpg/skills/badge_padlock_gold.png"
                      alt=""
                      className="h-5 w-5 object-contain"
                    />
                    <span className="text-[8.5px] font-black text-slate-300">Закрыт</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
