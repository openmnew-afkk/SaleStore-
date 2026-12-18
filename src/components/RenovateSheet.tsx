import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Sparkles, X } from 'lucide-react';
import {
  CABIN_STYLE_IMAGES,
  DECK_STYLE_IMAGES,
  ROOM_ZONE_SPOTS,
  resolveStyleVariant,
} from '../data/rooms';
import { soundEngine } from '../game/soundEngine';
import type { RoomSlotBlueprint, RoomSlotState } from '../types/game';

interface RenovateSheetProps {
  roomId: string;
  slot: RoomSlotBlueprint;
  slotState: RoomSlotState | undefined;
  playerStars: number;
  isAdmin: boolean;
  onPreviewStyle?: (styleId: string) => void;
  onApplyStyle: (styleId: string, costStars: number) => Promise<void>;
  onNeedStars: () => void;
  onClose: () => void;
}

export const RenovateSheet: React.FC<RenovateSheetProps> = ({
  roomId,
  slot,
  slotState,
  playerStars,
  isAdmin,
  onPreviewStyle,
  onApplyStyle,
  onNeedStars,
  onClose,
}) => {
  const [selectedStyleId, setSelectedStyleId] = useState<string>(
    slotState?.activeStyle || slot.styles[0].id
  );
  const [busy, setBusy] = useState(false);

  const onPreviewRef = useRef(onPreviewStyle);
  onPreviewRef.current = onPreviewStyle;

  useEffect(() => {
    onPreviewRef.current?.(selectedStyleId);
  }, [selectedStyleId]);

  const selectedStyle =
    slot.styles.find((s) => s.id === selectedStyleId) ?? slot.styles[0];
  const unlockedList = slotState?.unlockedStyles || [];
  const alreadyUnlocked = unlockedList.includes(selectedStyle.id);
  const isCurrentActive = slotState?.activeStyle === selectedStyle.id;
  const cost = alreadyUnlocked ? 0 : selectedStyle.costStars;
  const canAfford = isAdmin || playerStars >= cost;

  const handleConfirm = async () => {
    if (busy) return;
    if (!canAfford) {
      onNeedStars();
      return;
    }
    setBusy(true);
    await onApplyStyle(selectedStyle.id, cost);
    setBusy(false);
  };

  const zoneSpot = ROOM_ZONE_SPOTS[`${roomId}:${slot.id}`];
  const bgPosX = zoneSpot ? `${Math.round(zoneSpot.nx * 100)}%` : '50%';
  const bgPosY = zoneSpot ? `${Math.round(zoneSpot.ny * 100)}%` : '50%';
  const styleImages =
    roomId === 'living_room' ? CABIN_STYLE_IMAGES : DECK_STYLE_IMAGES;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2.5 bg-gradient-to-t from-[#090616]/92 via-[#090616]/55 to-transparent px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-8">
      {/* Sleek Cosmic Pill Header */}
      <div className="playrix-hud-pill pointer-events-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1.5">
        <Sparkles className="h-3.5 w-3.5 text-violet-300" />
        <span className="text-xs font-bold text-white">{slot.title}</span>
        <span className="text-[11px] font-medium text-violet-200/80">
          · {selectedStyle.name}
        </span>
      </div>

      {/* 3 Modern Glowing Style Cards */}
      <div className="pointer-events-auto flex items-center justify-center gap-2.5">
        {slot.styles.map((style) => {
          const isSelected = selectedStyle.id === style.id;
          const owned = unlockedList.includes(style.id);
          const variant = resolveStyleVariant(style.id);
          const thumbUrl = styleImages[variant];

          return (
            <button
              key={style.id}
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setSelectedStyleId(style.id);
              }}
              className={`relative flex h-[78px] w-[96px] flex-col overflow-hidden rounded-[20px] border transition-all active:scale-95 ${
                isSelected
                  ? 'scale-105 border-violet-300/90 bg-[#251A52]/95 shadow-[0_0_24px_rgba(167,139,250,0.62)] ring-1 ring-violet-300/60'
                  : 'border-white/15 bg-[#161036]/82 opacity-80 backdrop-blur-md'
              }`}
            >
              <div
                className="h-[52px] w-full bg-no-repeat"
                style={{
                  backgroundImage: `url('${thumbUrl}')`,
                  backgroundPosition: `${bgPosX} ${bgPosY}`,
                  backgroundSize: '260% auto',
                }}
              />
              <div className="flex flex-1 items-center justify-center bg-[#140E30]/95 px-1.5">
                <span className="truncate text-[9.5px] font-semibold text-white">
                  {style.name}
                </span>
              </div>

              {owned ? (
                <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-emerald-200/70 bg-emerald-500 text-white shadow">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              ) : (
                <span className="absolute right-1.5 top-1.5 inline-flex items-center rounded-full border border-white/25 bg-[#120B2E]/85 px-1.5 py-[1px] text-[9px] font-bold text-amber-200 backdrop-blur-md">
                  {style.costStars}★
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Sleek Glass Action Bar */}
      <div className="pointer-events-auto flex w-full max-w-[360px] items-center gap-2.5 rounded-[24px] border border-white/12 bg-[#161036]/78 p-1.5 backdrop-blur-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Отменить"
          className="neo-btn-glass flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[18px] text-violet-100"
        >
          <X className="h-5 w-5 stroke-[2.4]" />
        </button>

        {isCurrentActive ? (
          <button
            type="button"
            onClick={onClose}
            className="playrix-btn-green flex h-[48px] flex-1 items-center justify-center gap-1.5 px-5 text-sm font-bold"
          >
            <Check className="h-4 w-4 stroke-[2.8]" />
            <span>Готово</span>
          </button>
        ) : canAfford ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className="playrix-btn-violet flex h-[48px] flex-1 items-center justify-center gap-2 px-5 text-sm font-bold disabled:opacity-60"
          >
            <span>
              {busy
                ? 'Устанавливаем...'
                : alreadyUnlocked
                ? 'Применить стиль'
                : `Установить · ${cost} ★`}
            </span>
            {!busy && <ChevronRight className="h-4 w-4 stroke-[2.6]" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={onNeedStars}
            className="playrix-btn-amber flex h-[48px] flex-1 items-center justify-center gap-1.5 px-5 text-sm font-bold"
          >
            <span>Добыть {cost} ★</span>
            <ChevronRight className="h-4 w-4 stroke-[2.6]" />
          </button>
        )}
      </div>
    </div>
  );
};
