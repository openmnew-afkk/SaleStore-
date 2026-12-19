import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Crown, Home, Lock, Play, Skull, Star, X } from 'lucide-react';
import { ADVENTURE_CHAPTERS, getChapterForLevel, type AdventureNode } from '../data/adventures';
import { getLevelConfig } from '../data/levels';
import { soundEngine } from '../game/soundEngine';

interface AdventureMapScreenProps {
  currentLevel: number;
  isAdmin: boolean;
  giftAlert: boolean;
  onPlayLevel: (levelNum: number) => void;
  onOpenDaily: () => void;
  onSwitchToBase: () => void;
}

export const AdventureMapScreen: React.FC<AdventureMapScreenProps> = ({
  currentLevel,
  isAdmin,
  giftAlert,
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
    <div
      style={{
        paddingTop: 'calc(var(--app-safe-top) + 56px)',
        paddingBottom: 'calc(var(--app-safe-bottom) + 74px)',
      }}
      className="relative h-[100dvh] w-full overflow-hidden bg-[#090B22]"
    >
      {/* Chapter Floating Header Switcher */}
      <div className="pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[480px] items-center justify-between gap-2 px-3 pt-1.5">
        <button
          type="button"
          onClick={() => {
            soundEngine.play('ui_click');
            onOpenDaily();
          }}
          className={`sn-hud-pill pointer-events-auto relative h-8 gap-1.5 px-2.5 ${
            giftAlert ? 'border-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.65)]' : ''
          }`}
        >
          <img src="/assets/ui/icon_gift.png" alt="Подарки" className="h-5 w-5 object-contain" />
          <span className="text-[10px] font-black text-white">Бонус</span>
          {giftAlert && (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0B2038]" />
          )}
        </button>

        {/* Chapter Pager */}
        <div className="sn-hud-pill pointer-events-auto flex h-8 items-center gap-1 px-1.5">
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

          <div className="max-w-[140px] px-1 text-center leading-none">
            <p className="truncate text-[10px] font-black text-amber-200">
              Гл. {chapter.order}: {chapter.title}
            </p>
            {!chapterUnlocked && (
              <p className="mt-0.5 text-[8px] font-bold text-slate-300">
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

        {/* Toggle to 3D Living Sanctuary ("До и После") */}
        <button
          type="button"
          onClick={() => {
            soundEngine.play('ui_click');
            onSwitchToBase();
          }}
          className="sn-hud-pill pointer-events-auto h-8 gap-1 px-2.5"
        >
          <Home className="h-3.5 w-3.5 text-cyan-300" />
          <span className="text-[10px] font-black text-cyan-100">База</span>
        </button>
      </div>

      {/* Scrollable Cartoon Saga Map Canvas */}
      <div className="h-full w-full overflow-y-auto no-scrollbar">
        <div className={`relative mx-auto w-full max-w-[480px] ${chapter.aspectClass}`}>
          <img
            src={chapter.image}
            alt={chapter.title}
            className={`h-full w-full object-cover ${
              chapterUnlocked ? '' : 'brightness-75 saturate-75'
            }`}
          />

          {/* Subtle Golden Stardust Gradient Overlays for Chapters 2-4 */}
          {!chapter.hasPaintedTrail && (
            <>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#090B22]/30 via-transparent to-[#090B22]/55" />
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <polyline
                  points={trailPoints}
                  fill="none"
                  stroke="rgba(255, 224, 122, 0.35)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={trailPoints}
                  fill="none"
                  stroke="#FFE88A"
                  strokeWidth="0.9"
                  strokeDasharray="1.8 2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </>
          )}

          {/* Interactive 3D Level Medallions */}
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

            return (
              <button
                key={node.level}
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
                {/* Floating Crown on Active Level OR Skull on Boss */}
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

                {/* Bottom Stars (Done) OR Lock (Locked) */}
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
            );
          })}
        </div>
      </div>

      {/* Selected Level Launch Popover Card */}
      {selectedNode && selectedMeta && (
        <div
          style={{ bottom: 'calc(var(--app-safe-bottom) + 84px)' }}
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
