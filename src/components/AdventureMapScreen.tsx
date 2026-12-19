import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Crown, Flame, Skull, Star, X } from 'lucide-react';
import {
  ADVENTURE_CHAPTERS,
  getChapterForLevel,
  TOTAL_CAMPAIGN_LEVELS,
  type AdventureNode,
} from '../data/adventures';
import { getLevelConfig } from '../data/levels';
import { soundEngine } from '../game/soundEngine';

interface AdventureMapScreenProps {
  currentLevel: number;
  isAdmin: boolean;
  giftAlert: boolean;
  questsBadge: number;
  onPlayLevel: (levelNum: number) => void;
  onOpenDaily: () => void;
  onOpenQuests: () => void;
}

const TWINKLE_STARS = [
  { left: '8%', top: '6%', delay: '0s', size: 4, color: '#FFF0B3' },
  { left: '82%', top: '9%', delay: '0.8s', size: 5, color: '#5CE7FF' },
  { left: '16%', top: '19%', delay: '1.4s', size: 4, color: '#FDE68A' },
  { left: '91%', top: '26%', delay: '0.4s', size: 5, color: '#C4B5FD' },
  { left: '12%', top: '37%', delay: '1.9s', size: 4, color: '#FFF0B3' },
  { left: '86%', top: '44%', delay: '1.1s', size: 5, color: '#5CE7FF' },
  { left: '18%', top: '56%', delay: '2.3s', size: 4, color: '#FDE68A' },
  { left: '88%', top: '63%', delay: '0.6s', size: 4, color: '#FFF0B3' },
  { left: '10%', top: '74%', delay: '1.7s', size: 3, color: '#5CE7FF' },
  { left: '84%', top: '81%', delay: '2.6s', size: 4, color: '#FDE68A' },
  { left: '22%', top: '89%', delay: '0.3s', size: 4, color: '#C4B5FD' },
  { left: '78%', top: '94%', delay: '2.1s', size: 3, color: '#5CE7FF' },
];

function buildSmoothSvgPath(nodes: AdventureNode[]): string {
  if (nodes.length === 0) return '';
  let d = `M ${nodes[0].xPct} ${nodes[0].yPct}`;
  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    const midY = (prev.yPct + curr.yPct) / 2;
    d += ` C ${prev.xPct} ${midY}, ${curr.xPct} ${midY}, ${curr.xPct} ${curr.yPct}`;
  }
  return d;
}

export const AdventureMapScreen: React.FC<AdventureMapScreenProps> = ({
  currentLevel,
  isAdmin,
  giftAlert,
  questsBadge,
  onPlayLevel,
  onOpenDaily,
  onOpenQuests,
}) => {
  const defaultChapter = getChapterForLevel(currentLevel);
  const [chapterIdx, setChapterIdx] = useState<number>(() =>
    Math.max(0, ADVENTURE_CHAPTERS.findIndex((c) => c.id === defaultChapter.id))
  );
  const [selectedNode, setSelectedNode] = useState<AdventureNode | null>(null);
  const nodeRefs = useRef<Map<number, HTMLButtonElement>>(new Map());

  useEffect(() => {
    const ch = getChapterForLevel(currentLevel);
    const idx = ADVENTURE_CHAPTERS.findIndex((c) => c.id === ch.id);
    if (idx >= 0) setChapterIdx(idx);
  }, [currentLevel]);

  const chapter = ADVENTURE_CHAPTERS[chapterIdx] ?? ADVENTURE_CHAPTERS[0];
  const chapterUnlocked = isAdmin || currentLevel >= chapter.unlockLevel;
  const selectedMeta = selectedNode ? getLevelConfig(selectedNode.level) : null;
  const selectedUnlocked = selectedNode ? isAdmin || selectedNode.level <= currentLevel : false;
  const smoothPathD = useMemo(() => buildSmoothSvgPath(chapter.nodes), [chapter.nodes]);

  // Smoothly scroll to current level node whenever switching chapters / opening map
  useEffect(() => {
    const targetLevel =
      currentLevel >= chapter.unlockLevel && currentLevel <= chapter.endLevel
        ? currentLevel
        : chapter.unlockLevel;
    const timer = window.setTimeout(() => {
      const el = nodeRefs.current.get(targetLevel);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [chapter.endLevel, chapter.id, chapter.unlockLevel, currentLevel]);

  const chapterDoneCount = Math.max(
    0,
    Math.min(20, currentLevel - chapter.unlockLevel)
  );

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#090D21]">
      {/* === 1. TALL SCROLLABLE 20-LEVEL SAGA MAP (4 Chapters × 20 = 80 Levels!) === */}
      <div className="h-full w-full overflow-y-auto overflow-x-hidden no-scrollbar">
        <div className="relative mx-auto h-[2220px] w-full max-w-[480px] overflow-hidden bg-[#090D21]">
          {/* Dual Seamless Chapter Artwork Stack (Top + Mirrored Lower Blend for Tall 20-Node Trail) */}
          <div className="pointer-events-none absolute inset-0">
            <img
              src={chapter.image}
              alt={chapter.title}
              className={`absolute inset-x-0 top-0 h-[56%] w-full object-cover object-top ${
                chapterUnlocked ? '' : 'brightness-75 saturate-75'
              }`}
            />
            <img
              src={chapter.image}
              alt=""
              className={`absolute inset-x-0 bottom-0 h-[56%] w-full -scale-y-100 object-cover object-top ${
                chapterUnlocked ? '' : 'brightness-75 saturate-75'
              }`}
            />
            {/* Seamless cosmic mist seam blend at 50% height */}
            <div
              className="absolute inset-x-0 top-[42%] h-[18%]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(9,13,33,0) 0%, rgba(16,22,56,0.82) 50%, rgba(9,13,33,0) 100%)',
              }}
            />
          </div>

          {/* Soft Top & Bottom Vignettes for Floating HUD Readability */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#090D21]/82 via-[#090D21]/30 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#090D21]/92 via-[#090D21]/40 to-transparent" />

          {/* Twinkling Starlight Layer */}
          {TWINKLE_STARS.map((st, idx) => (
            <span
              key={idx}
              style={{
                left: st.left,
                top: st.top,
                width: st.size,
                height: st.size,
                backgroundColor: st.color,
                boxShadow: `0 0 10px ${st.color}`,
                animationDelay: st.delay,
              }}
              className="sn-twinkle pointer-events-none absolute rounded-full"
            />
          ))}

          {/* Flowing Smooth Cubic Bezier Stardust Ribbon */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <path
              d={smoothPathD}
              fill="none"
              stroke="rgba(229, 185, 92, 0.24)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d={smoothPathD}
              fill="none"
              stroke={chapter.accentHex}
              strokeWidth="1.25"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
            <path
              d={smoothPathD}
              fill="none"
              stroke="#FFF0B3"
              strokeWidth="0.7"
              strokeDasharray="1.8 2.8"
              strokeLinecap="round"
              className="sn-trail-flow"
            />
          </svg>

          {/* 20 Interactive RU Pro Enameled Level Medallions */}
          {chapter.nodes.map((node) => {
            const isDone = node.level < currentLevel;
            const isActive = node.level === currentLevel;
            const isUnlocked = isAdmin || node.level <= currentLevel;
            const isSelected = selectedNode?.level === node.level;

            const nodeImg = isActive
              ? '/assets/ui/node_active.png'
              : isDone
              ? '/assets/ui/node_done.png'
              : '/assets/ui/node_locked.png';

            const sizeClass = isActive
              ? 'h-[78px] w-[78px]'
              : node.isBoss
              ? 'h-[72px] w-[72px]'
              : node.isHard
              ? 'h-[66px] w-[66px]'
              : 'h-[60px] w-[60px]';

            const keksOnLeft = node.xPct > 56;

            return (
              <React.Fragment key={node.level}>
                {isActive && (
                  <img
                    src="/assets/characters/keks_celebrate.png"
                    alt="Кекс"
                    style={{
                      left: `${keksOnLeft ? node.xPct - 18 : node.xPct + 18}%`,
                      top: `${node.yPct - 0.5}%`,
                    }}
                    className="sn-keks-hover pointer-events-none absolute z-10 h-16 w-16 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_6px_14px_rgba(92,231,255,0.65)]"
                  />
                )}

                <button
                  ref={(el) => {
                    if (el) nodeRefs.current.set(node.level, el);
                    else nodeRefs.current.delete(node.level);
                  }}
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.play('ui_click');
                    if (isActive && selectedNode?.level === node.level) {
                      onPlayLevel(node.level);
                    } else {
                      setSelectedNode(node);
                    }
                  }}
                  style={{ left: `${node.xPct}%`, top: `${node.yPct}%` }}
                  className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center transition-transform active:scale-90 ${sizeClass} ${
                    isSelected ? 'z-20 scale-110' : isActive ? 'z-10' : 'z-0'
                  }`}
                >
                  {/* Soft Aura Halo on Active / Boss */}
                  {isActive && (
                    <span className="pointer-events-none absolute inset-0 animate-pulse rounded-full bg-[#5CE7FF]/35 blur-md" />
                  )}
                  {node.isBoss && !isActive && (
                    <span className="pointer-events-none absolute inset-1 rounded-full bg-rose-500/35 blur-md" />
                  )}
                  {node.isHard && !isActive && (
                    <span className="pointer-events-none absolute inset-1 rounded-full bg-amber-400/28 blur-md" />
                  )}

                  {/* Re-extracted Pristine 3D Node Medallion */}
                  <img
                    src={nodeImg}
                    alt={`Уровень ${node.level}`}
                    className={`pointer-events-none h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)] ${
                      isSelected ? 'brightness-110 drop-shadow-[0_0_16px_#FFF0B3]' : ''
                    } ${node.isBoss && !isActive && !isDone ? 'hue-rotate-[305deg] saturate-125' : ''}`}
                  />

                  {/* Dynamic Number Centered Cleanly on Blank Medallion Face */}
                  <span
                    className={`pointer-events-none absolute font-black leading-none tracking-tight text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.92)] ${
                      isDone ? 'pt-1.5 text-[18px]' : isActive ? 'text-[22px]' : 'pb-0.5 text-[17px]'
                    } ${!isUnlocked && !isActive ? 'opacity-90' : ''}`}
                  >
                    {node.level}
                  </span>

                  {/* Active Crown / Hard Flame / Boss Skull Badges */}
                  {isActive && (
                    <Crown className="pointer-events-none absolute -top-3.5 h-6 w-6 fill-amber-300 text-amber-100 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
                  )}
                  {!isActive && node.isBoss && (
                    <span className="pointer-events-none absolute -top-2.5 inline-flex items-center gap-0.5 rounded-full border border-[#FFF0B3]/90 bg-[#7F1D1D] px-1.5 py-[1px] text-[7.5px] font-black uppercase text-[#FFF0B3] shadow">
                      <Skull className="h-2.5 w-2.5" />
                      Босс
                    </span>
                  )}
                  {!isActive && node.isHard && !node.isBoss && (
                    <span className="pointer-events-none absolute -top-2.5 inline-flex items-center gap-0.5 rounded-full border border-[#FFF0B3]/90 bg-[#92400E] px-1.5 py-[1px] text-[7px] font-black uppercase text-[#FFF0B3] shadow">
                      <Flame className="h-2.5 w-2.5" />
                      Сложный
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}

          {/* Bottom Chapter Banner Marker */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[164px] flex justify-center">
            <div className="sn-header-plaque px-5 py-1.5 text-center">
              <span className="sn-gold-text text-[11px] font-black uppercase tracking-wider">
                Старт главы · Уровни {chapter.unlockLevel}–{chapter.endLevel}
              </span>
            </div>
          </div>

          {/* Top Chapter Finale Marker */}
          <div className="pointer-events-none absolute inset-x-0 top-[116px] flex justify-center">
            <div className="sn-header-plaque px-5 py-1.5 text-center">
              <span className="sn-gold-text text-[11px] font-black uppercase tracking-wider">
                Босс главы · Уровень {chapter.endLevel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* === 2. FLOATING CHAPTER SWITCHER + BONUS + QUESTS === */}
      <div
        style={{ top: 'calc(var(--app-safe-top) + 52px)' }}
        className="pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[480px] items-center justify-between gap-1.5 px-2.5"
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.play('ui_click');
            onOpenDaily();
          }}
          className={`sn-hud-pill pointer-events-auto relative h-8 gap-1 px-2 ${
            giftAlert ? 'border-emerald-300 shadow-[0_0_12px_rgba(78,224,133,0.65)]' : ''
          }`}
        >
          <img src="/assets/ui/icon_calendar.png" alt="Бонус" className="h-5 w-5 object-contain" />
          <span className="text-[9.5px] font-black text-white">Бонус</span>
          {giftAlert && (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#4EE085] ring-2 ring-[#090D21]" />
          )}
        </button>

        {/* Chapter Pager (4 chapters × 20 levels) */}
        <div className="sn-hud-pill pointer-events-auto flex h-9 items-center gap-0.5 px-1">
          <button
            type="button"
            disabled={chapterIdx <= 0}
            onClick={() => {
              soundEngine.play('ui_click');
              setSelectedNode(null);
              setChapterIdx((i) => Math.max(0, i - 1));
            }}
            aria-label="Предыдущая глава"
            className="flex h-7 w-6 items-center justify-center rounded-full text-[#FFF0B3] disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="max-w-[154px] px-1 text-center leading-tight">
            <p className="truncate text-[10px] font-black text-[#FFF0B3]">
              Гл. {chapter.order}: {chapter.title}
            </p>
            <p className="text-[8px] font-bold text-[#B6C8EA]">
              {chapterUnlocked
                ? `Ур. ${chapter.unlockLevel}–${chapter.endLevel} · ${chapterDoneCount}/20`
                : `Откроется с ур. ${chapter.unlockLevel}`}
            </p>
          </div>

          <button
            type="button"
            disabled={chapterIdx >= ADVENTURE_CHAPTERS.length - 1}
            onClick={() => {
              soundEngine.play('ui_click');
              setSelectedNode(null);
              setChapterIdx((i) => Math.min(ADVENTURE_CHAPTERS.length - 1, i + 1));
            }}
            aria-label="Следующая глава"
            className="flex h-7 w-6 items-center justify-center rounded-full text-[#FFF0B3] disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.play('ui_click');
            onOpenQuests();
          }}
          className="sn-hud-pill pointer-events-auto relative h-8 gap-1 px-2"
        >
          <img src="/assets/ui/icon_quests.png" alt="Задания" className="h-5 w-5 object-contain" />
          <span className="text-[9.5px] font-black text-white">Задания</span>
          {questsBadge > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E03A4F] px-1 text-[8px] font-black text-white shadow">
              {questsBadge}
            </span>
          )}
        </button>
      </div>

      {/* === 3. QUICK-PLAY FLOATING RUSSIAN CTA (When no level popover selected) === */}
      {!selectedNode && (
        <div
          style={{ bottom: 'calc(var(--app-safe-bottom) + 84px)' }}
          className="pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[468px] items-center justify-between px-4"
        >
          <div className="sn-hud-pill pointer-events-auto gap-1.5 px-3 py-1.5">
            <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-200" />
            <span className="text-[10.5px] font-black text-[#FFF0B3]">
              УР. {Math.min(currentLevel, TOTAL_CAMPAIGN_LEVELS)}/{TOTAL_CAMPAIGN_LEVELS}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              onPlayLevel(currentLevel);
            }}
            className="sn-btn-img pointer-events-auto h-12"
            aria-label={`Играть уровень ${currentLevel}`}
          >
            <img
              src="/assets/ui/btn_ru_play.png"
              alt="ИГРАТЬ"
              className="h-12 w-auto object-contain"
            />
          </button>
        </div>
      )}

      {/* === 4. SELECTED LEVEL LAUNCH POPOVER CARD (RU Pro Play Button!) === */}
      {selectedNode && selectedMeta && (
        <div
          style={{ bottom: 'calc(var(--app-safe-bottom) + 88px)' }}
          className="fixed inset-x-0 z-20 mx-auto max-w-[410px] px-3.5"
        >
          <div className="sn-window relative p-3.5">
            <button
              type="button"
              onClick={() => setSelectedNode(null)}
              aria-label="Закрыть карточку уровня"
              className="sn-circle-btn sn-circle-red absolute -right-2 -top-2 h-7 w-7"
            >
              <X className="h-3.5 w-3.5 stroke-[3]" />
            </button>

            <div className="flex items-center justify-between gap-2.5 pr-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-[#E5B95C]/75 bg-[#0F2442] px-2 py-0.5 text-[9.5px] font-black text-[#FFF0B3]">
                    Уровень {selectedMeta.level}
                  </span>
                  {selectedNode.isBoss && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#E03A4F] px-2 py-0.5 text-[8.5px] font-black uppercase text-white">
                      <Skull className="h-2.5 w-2.5" />
                      {selectedNode.bossName || 'Босс'}
                    </span>
                  )}
                  {!selectedNode.isBoss && selectedNode.isHard && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-600 px-2 py-0.5 text-[8.5px] font-black uppercase text-white">
                      <Flame className="h-2.5 w-2.5" />
                      {selectedNode.bossName || 'Сложный'}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 truncate text-sm font-black text-white">
                  {selectedMeta.title}
                </h3>
                <p className="mt-0.5 inline-flex items-center gap-2 text-[10px] font-bold text-[#5CE7FF]">
                  <span>+{selectedMeta.rewardStars} ★</span>
                  <span className="text-[#FFF0B3]">+{selectedMeta.baseCoins} монет</span>
                  <span className="text-[#B6C8EA]">{selectedMeta.moves} ходов</span>
                </p>
              </div>

              {selectedUnlocked ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.play('ui_click');
                    const lvl = selectedMeta.level;
                    setSelectedNode(null);
                    onPlayLevel(lvl);
                  }}
                  className="sn-btn-img shrink-0"
                  aria-label="Играть"
                >
                  <img
                    src="/assets/ui/btn_ru_play.png"
                    alt="ИГРАТЬ"
                    className="h-11 w-auto object-contain"
                  />
                </button>
              ) : (
                <span className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full border border-slate-400/45 bg-slate-700/55 px-3 text-[10.5px] font-bold text-slate-200">
                  Закрыт
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
