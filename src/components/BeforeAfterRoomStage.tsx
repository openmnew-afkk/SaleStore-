import React, { useRef, useState } from 'react';
import { MoveHorizontal, Sparkles } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { hapticSelection } from '../lib/telegram';
import type { RoomBlueprint } from '../types/game';

interface BeforeAfterRoomStageProps {
  room: RoomBlueprint;
}

type StyleTabId = 'neo' | 'scandi' | 'luxe';

const STYLE_TABS: Array<{ id: StyleTabId; label: string }> = [
  { id: 'neo', label: 'Неоклассика' },
  { id: 'scandi', label: 'Сканди-Уют' },
  { id: 'luxe', label: 'Тёмный Люкс' },
];

export const BeforeAfterRoomStage: React.FC<BeforeAfterRoomStageProps> = ({
  room,
}) => {
  const { profile } = useGame();
  const hapticsEnabled = profile.settings_json.haptics;

  const [splitPercent, setSplitPercent] = useState(56);
  const [activeStyle, setActiveStyle] = useState<StyleTabId>('neo');
  const [styleNotice, setStyleNotice] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  const beforeSrc = room.beforeImage;
  const afterSrc =
    room.afterImages?.[activeStyle] || room.afterImages?.neo || beforeSrc;

  if (!beforeSrc || !afterSrc) {
    return null;
  }

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(4, Math.min(96, Math.round(pct * 10) / 10)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
    hapticSelection(hapticsEnabled);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleSelectStyle = (id: StyleTabId) => {
    hapticSelection(hapticsEnabled);
    if (room.afterImages?.[id]) {
      setActiveStyle(id);
      setStyleNotice(null);
    } else {
      setStyleNotice(
        'Этот стиль (Nano Banana 3) сгенерируется после сброса квоты — сейчас активна Неоклассика.'
      );
    }
  };

  const cyclePresetSplit = () => {
    hapticSelection(hapticsEnabled);
    if (splitPercent < 25) {
      setSplitPercent(92);
    } else if (splitPercent > 80) {
      setSplitPercent(50);
    } else {
      setSplitPercent(8);
    }
  };

  return (
    <div className="space-y-3">
      {/* Interactive 3:4 Before / After Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ touchAction: 'pan-y' }}
        className="relative aspect-[3/4] w-full cursor-ew-resize select-none overflow-hidden rounded-[26px] border border-[#F6D28B]/30 bg-[#0B0816] shadow-2xl"
      >
        {/* Base Layer: BEFORE */}
        <img
          src={beforeSrc}
          alt={`${room.title} — До ремонта`}
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />

        {/* Top Clipped Layer: AFTER (clipped cleanly on the right side of splitPercent) */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 0 0 ${splitPercent}%)` }}
        >
          <img
            src={afterSrc}
            alt={`${room.title} — После ремонта`}
            draggable={false}
            className="h-full w-full object-cover"
          />

          {/* Warm Living Sunbeam Sparkles on Renovated Side */}
          <span className="aura-mote pointer-events-none absolute left-[28%] top-[34%] h-1.5 w-1.5 rounded-full bg-[#FFF0C2]/80" />
          <span
            className="aura-mote pointer-events-none absolute left-[46%] top-[44%] h-1 w-1 rounded-full bg-[#F6D28B]/75"
            style={{ animationDelay: '1.2s' }}
          />
          <span
            className="aura-mote pointer-events-none absolute left-[68%] top-[58%] h-1.5 w-1.5 rounded-full bg-[#FFF0C2]/70"
            style={{ animationDelay: '2.3s' }}
          />
        </div>

        {/* Top Badges */}
        <div className="pointer-events-none absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/20 bg-black/55 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white/90 backdrop-blur-md">
            До ремонта
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#F6D28B]/45 bg-[#1A1230]/75 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#F6D28B] backdrop-blur-md">
            <Sparkles className="h-3 w-3" />
            После · {STYLE_TABS.find((s) => s.id === activeStyle)?.label}
          </span>
        </div>

        {/* Glowing Champagne-Gold Vertical Divider & Handle */}
        <div
          className="pointer-events-none absolute inset-y-0 z-20 -translate-x-1/2"
          style={{ left: `${splitPercent}%` }}
        >
          <div className="h-full w-[2.5px] bg-gradient-to-b from-[#FFF0C2]/70 via-[#F6D28B] to-[#D49B45]/80 shadow-[0_0_16px_rgba(246,210,139,0.9)]" />
          <div className="aura-gold-pill absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/80 shadow-xl">
            <MoveHorizontal className="h-4 w-4 text-[#1F1406]" />
          </div>
        </div>

        {/* Quick Compare Tap Pill */}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={cyclePresetSplit}
          className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/25 bg-black/55 px-3.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-md transition-transform active:scale-95"
        >
          Потяните шторку ↔ или нажмите для сравнения
        </button>
      </div>

      {/* 3 Interior Style Selector Pills */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-black/30 p-1">
        {STYLE_TABS.map((style) => {
          const isReady = Boolean(room.afterImages?.[style.id]);
          const isSelected = activeStyle === style.id;
          return (
            <button
              key={style.id}
              type="button"
              onClick={() => handleSelectStyle(style.id)}
              className={`flex flex-col items-center justify-center rounded-xl py-2 px-1 text-center transition-all active:scale-95 ${
                isSelected
                  ? 'aura-gold-pill font-black'
                  : isReady
                  ? 'text-white/90 hover:bg-white/5'
                  : 'text-[var(--aura-muted)] opacity-75'
              }`}
            >
              <span className="text-[11px] font-extrabold leading-tight">
                {style.label}
              </span>
              {!isReady && (
                <span className="mt-0.5 text-[9px] font-semibold opacity-80">
                  Скоро
                </span>
              )}
            </button>
          );
        })}
      </div>

      {styleNotice && (
        <p className="rounded-xl border border-[#F6D28B]/25 bg-[#F6D28B]/10 px-3 py-2 text-[11px] leading-snug text-[#F6D28B]">
          {styleNotice}
        </p>
      )}
    </div>
  );
};
