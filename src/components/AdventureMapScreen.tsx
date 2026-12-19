import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Crown, Home, Lock, Play, Skull, Star, X } from 'lucide-react';
import { ADVENTURE_CHAPTERS, getChapterForLevel, type AdventureNode } from '../data/adventures';
import { getLevelConfig } from '../data/levels';
import { soundEngine } from '../game/soundEngine';

interface AdventureMapScreenProps {
  currentLevel: number;
  isAdmin: boolean;
  giftAlert: boolean;
  baseReadyCount: number;
  onPlayLevel: (levelNum: number) => void;
  onOpenDaily: () => void;
  onSwitchToBase: () => void;
}

const TWINKLE_STARS = [
  { left: '8%', top: '14%', delay: '0s', size: 4, color: '#FFF4C2' },
  { left: '24%', top: '26%', delay: '0.8s', size: 5, color: '#67E8F9' },
  { left: '78%', top: '18%', delay: '1.4s', size: 4, color: '#FDE68A' },
  { left: '91%', top: '34%', delay: '0.4s', size: 5, color: '#C4B5FD' },
  { left: '14%', top: '48%', delay: '1.9s', size: 4, color: '#FFF4C2' },
  { left: '84%', top: '52%', delay: '1.1s', size: 5, color: '#67E8F9' },
  { left: '12%', top: '72%', delay: '2.3s', size: 4, color: '#FDE68A' },
  { left: '88%', top: '78%', delay: '0.6s', size: 4, color: '#FFF4C2' },
  { left: '46%', top: '12%', delay: '1.7s', size: 3, color: '#67E8F9' },
  { left: '62%', top: '44%', delay: '2.6s', size: 4, color: '#FDE68A' },
  { left: '28%', top: '86%', delay: '0.3s', size: 4, color: '#C4B5FD' },
  { left: '70%', top: '88%', delay: '2.1s', size: 3, color: '#67E8F9' },
];

export const AdventureMapScreen: React.FC<AdventureMapScreenProps> = ({
  currentLevel,
  isAdmin,
  giftAlert,
  baseReadyCount,
  onPlayLevel,
  onOpenDaily,
  onSwitchToBase,
}) => {
  const defaultChapter = getChapterForLevel(currentLevel);
  const [chapterIdx, setChapterIdx] = useState<number>(() =>
    Math.max(0, ADVENTURE_CHAPTERS.findIndex((c) => c.id === defaultChapter.id))
  );
  const [selectedNode, setSelectedNode] = useState<AdventureNode | null>(null);

  useEffect(() => {
    const ch = getChapterForLevel(currentLevel);
    const idx = ADVENTURE_CHAPTERS.findIndex((c) => c.id === ch.id);
    if (idx >= 0) setChapterIdx(idx);
  }, [currentLevel]);

  const chapter = ADVENTURE_CHAPTERS[chapterIdx] ?? ADVENTURE_CHAPTERS[0];
  const chapterUnlocked = isAdmin || currentLevel >= chapter.unlockLevel;
  const selectedMeta = selectedNode ? getLevelConfig(selectedNode.level) : null;
  const selectedUnlocked = selectedNode ? isAdmin || selectedNode.level <= currentLevel : false;
  const trailPoints = chapter.nodes.map((n) => `${n.xPct},${n.yPct}`).join(' ');

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#090B22]">
      {/* === 1. FULLSCREEN EDGE-TO-EDGE SCROLLABLE SAGA MAP === */}
      <div className="h-full w-full overflow-y-auto overflow-x-hidden no-scrollbar">
        <div
          className={`relative mx-auto min-h-[100dvh] w-full max-w-[480px] ${chapter.aspectClass}`}
        >
          {/* Full-Bleed Chapter Artwork */}
          <img
            src={chapter.image}
            alt={chapter.title}
            className={`absolute inset-0 h-full w-full object-cover ${
              chapterUnlocked ? '' : 'brightness-75 saturate-75'
            }`}
          />

          {/* Soft Top & Bottom Edge Gradients so Floating HUD pops cleanly */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#070B1E]/72 via-[#070B1E]/25 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#070B1E]/82 via-[#070B1E]/25 to-transparent" />

          {/* Living Twinkling Starlight Layer */}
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

          {/* Animated Flowing Golden Stardust Trail (Chapters 2-4!) */}
          {!chapter.hasPaintedTrail && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <polyline
                points={trailPoints}
                fill="none"
                stroke="rgba(255, 224, 122, 0.25)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={trailPoints}
                fill="none"
                stroke="#FFF0A6"
                strokeWidth="0.85"
                strokeDasharray="2.2 3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="sn-trail-flow"
              />
            </svg>
          )}

          {/* Subtle Moving Stardust Glow Pulse along Chapter 1 painted trail too */}
          {chapter.hasPaintedTrail && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
            >
              <polyline
                points={trailPoints}
                fill="none"
                stroke="#FFF7CC"
                strokeWidth="0.65"
                strokeDasharray="1.4 6.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="sn-trail-flow"
              />
            </svg>
          )}

          {/* Interactive 3D Level Medallions + Floating Pixar 3D Keks Beside Active Node */}
          {chapter.nodes.map((node) => {
            const isDone = node.level < currentLevel;
            const isActive = node.level === currentLevel;
            const isUnlocked = isAdmin || node.level <= currentLevel;
            const isSelected = selectedNode?.level === node.level;

            const sizeClass = isActive
              ? 'h-[58px] w-[58px]'
              : node.isBoss
              ? 'h-[52px] w-[52px]'
              : 'h-[48px] w-[48px]';

            const skinClass = isActive
              ? 'sn-node-active'
              : node.isBoss && isUnlocked
              ? 'sn-node-boss'
              : isDone
              ? 'sn-node-done'
              : 'sn-node-locked';

            // Place Keks neatly to the side with room to bob
            const keksOnLeft = node.xPct > 55;

            return (
              <React.Fragment key={node.level}>
                {isActive && (
                  <img
                    src="/assets/characters/keks_celebrate.png"
                    alt="Кекс"
                    style={{
                      left: `${keksOnLeft ? node.xPct - 15 : node.xPct + 15}%`,
                      top: `${node.yPct - 3}%`,
                    }}
                    className="sn-keks-hover pointer-events-none absolute z-10 h-14 w-14 -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_6px_14px_rgba(56,242,255,0.65)]"
                  />
                )}

                <button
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
                  className={`absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full transition-transform active:scale-90 ${sizeClass} ${skinClass} ${
                    isSelected ? 'z-20 scale-110 ring-2 ring-white' : isActive ? 'z-10' : 'z-0'
                  }`}
                >
                  {isActive && (
                    <Crown className="pointer-events-none absolute -top-5 h-6 w-6 fill-amber-300 text-amber-100 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
                  )}
                  {!isActive && node.isBoss && (
                    <span className="pointer-events-none absolute -top-3.5 inline-flex items-center gap-0.5 rounded-full border border-amber-200/80 bg-[#7F1D1D] px-1.5 py-[1px] text-[7.5px] font-black uppercase text-amber-100 shadow">
                      <Skull className="h-2.5 w-2.5" />
                      Босс
                    </span>
                  )}

                  <span
                    className={`font-black leading-none drop-shadow ${
                      isActive ? 'text-xl' : 'text-[17px]'
                    }`}
                  >
                    {node.level}
                  </span>

                  {isDone && (
                    <div className="pointer-events-none absolute -bottom-2.5 flex items-center -space-x-0.5">
                      <Star className="h-3.5 w-3.5 fill-amber-300 text-[#693D04] drop-shadow" />
                      <Star className="h-4 w-4 -mb-0.5 fill-amber-300 text-[#693D04] drop-shadow" />
                      <Star className="h-3.5 w-3.5 fill-amber-300 text-[#693D04] drop-shadow" />
                    </div>
                  )}
                  {!isUnlocked && (
                    <span className="pointer-events-none absolute -bottom-2 flex h-5 w-5 items-center justify-center rounded-full border border-slate-300/75 bg-[#222B45] text-amber-200 shadow">
                      <Lock className="h-2.5 w-2.5" />
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* === 2. FLOATING CHAPTER SWITCHER + BONUS + BASE (Overlay on top of fullscreen art!) === */}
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
            giftAlert ? 'border-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.65)]' : ''
          }`}
        >
          <img src="/assets/ui/icon_gift.png" alt="Бонус" className="h-5 w-5 object-contain" />
          <span className="text-[10px] font-black text-white">Бонус</span>
          {giftAlert && (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0B2038]" />
          )}
        </button>

        {/* Chapter Pager */}
        <div className="sn-hud-pill pointer-events-auto flex h-8 items-center gap-0.5 px-1">
          <button
            type="button"
            disabled={chapterIdx <= 0}
            onClick={() => {
              soundEngine.play('ui_click');
              setSelectedNode(null);
              setChapterIdx((i) => Math.max(0, i - 1));
            }}
            aria-label="Предыдущая глава"
            className="flex h-6 w-6 items-center justify-center rounded-full text-amber-200 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="max-w-[144px] px-1 text-center leading-none">
            <p className="truncate text-[10px] font-black text-amber-200">
              Гл. {chapter.order}: {chapter.title}
            </p>
            {!chapterUnlocked && (
              <p className="mt-0.5 text-[7.5px] font-bold text-slate-300">
                С ур. {chapter.unlockLevel}
              </p>
            )}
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
            className="flex h-6 w-6 items-center justify-center rounded-full text-amber-200 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Open Unified 3-Location Base */}
        <button
          type="button"
          onClick={() => {
            soundEngine.play('ui_click');
            onSwitchToBase();
          }}
          className={`sn-hud-pill pointer-events-auto relative h-8 gap-1 px-2.5 ${
            baseReadyCount > 0 ? 'border-emerald-300/85' : ''
          }`}
        >
          <Home className="h-3.5 w-3.5 text-cyan-300" />
          <span className="text-[10px] font-black text-cyan-100">База</span>
          {baseReadyCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-400 px-1 text-[8px] font-black text-[#052e16] shadow">
              {baseReadyCount}
            </span>
          )}
        </button>
      </div>

      {/* Selected Level Launch Popover Card */}
      {selectedNode && selectedMeta && (
        <div
          style={{ bottom: 'calc(var(--app-safe-bottom) + 92px)' }}
          className="fixed inset-x-0 z-20 mx-auto max-w-[400px] px-4"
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

            <div className="flex items-center justify-between gap-3 pr-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border border-[#F0C76B]/65 bg-[#12334C] px-2 py-0.5 text-[9.5px] font-black text-amber-200">
                    Уровень {selectedMeta.level}
                  </span>
                  {selectedNode.isBoss && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-600/85 px-2 py-0.5 text-[9px] font-black uppercase text-white">
                      <Skull className="h-2.5 w-2.5" />
                      {selectedNode.bossName || 'Босс'}
                    </span>
                  )}
                </div>
                <h3 className="mt-1 truncate text-sm font-black text-white">
                  {selectedMeta.title}
                </h3>
                <p className="mt-0.5 inline-flex items-center gap-2 text-[10.5px] font-bold text-cyan-100/85">
                  <span>+{selectedMeta.rewardStars} ★</span>
                  <span>+{selectedMeta.baseCoins} монет</span>
                  <span>{selectedMeta.moves} ходов</span>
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
                  className="sn-btn-green inline-flex h-11 shrink-0 items-center gap-1.5 px-4 text-xs uppercase"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Играть
                </button>
              ) : (
                <span className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full border border-slate-400/45 bg-slate-700/55 px-3 text-[10.5px] font-bold text-slate-200">
                  <Lock className="h-3 w-3" />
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
