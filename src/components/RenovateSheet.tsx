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
    <div
      style={{ paddingBottom: 'var(--app-safe-bottom)' }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2.5 bg-gradient-to-t from-[#070B1E]/95 via-[#070B1E]/55 to-transparent px-3 pt-8"
    >
      {/* Ornate Gold-Teal Zone Title Plaque */}
      <div className="sn-header-plaque pointer-events-auto py-1 px-4">
        <Sparkles className="h-3.5 w-3.5 text-amber-200" />
        <span className="sn-gold-text text-xs font-black">{slot.title}</span>
        <span className="text-[10.5px] font-bold text-cyan-100">
          · {selectedStyle.name}
        </span>
      </div>

      {/* 3 Gold-Framed Cartoon Style Cards */}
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
              className={`relative flex h-[78px] w-[98px] flex-col overflow-hidden rounded-2xl border-2 transition-all active:scale-95 ${
                isSelected
                  ? 'scale-105 border-[#FFE684] bg-[#163452] shadow-[0_0_20px_rgba(250,204,21,0.55)]'
                  : 'border-[#E5B95C]/45 bg-[#0E2038]/88 opacity-85'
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
              <div className="flex flex-1 items-center justify-center bg-[#0B1C32] px-1">
                <span className="truncate text-[9.5px] font-black text-amber-100">
                  {style.name}
                </span>
              </div>

              {owned ? (
                <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-emerald-200 bg-emerald-500 text-white shadow">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              ) : (
                <span className="absolute right-1.5 top-1.5 inline-flex items-center rounded-full border border-[#F0C76B] bg-[#0B1E34]/90 px-1.5 py-[1px] text-[9px] font-black text-amber-200">
                  {style.costStars}★
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Gold-Teal Action Bar */}
      <div className="sn-window pointer-events-auto flex w-full max-w-[360px] items-center gap-2.5 p-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Отменить"
          className="sn-circle-btn sn-circle-red h-11 w-11 shrink-0"
        >
          <X className="h-5 w-5 stroke-[2.8]" />
        </button>

        {isCurrentActive ? (
          <button
            type="button"
            onClick={onClose}
            className="sn-btn-green flex h-11 flex-1 items-center justify-center gap-1.5 text-sm uppercase"
          >
            <Check className="h-4 w-4 stroke-[3]" />
            <span>Готово</span>
          </button>
        ) : canAfford ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className="sn-btn-green flex h-11 flex-1 items-center justify-center gap-1.5 text-sm uppercase disabled:opacity-60"
          >
            <span>
              {busy
                ? 'Применяем...'
                : alreadyUnlocked
                ? 'Применить'
                : `Установить · ${cost} ★`}
            </span>
            {!busy && <ChevronRight className="h-4 w-4 stroke-[3]" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={onNeedStars}
            className="sn-btn-gold flex h-11 flex-1 items-center justify-center gap-1.5 text-sm uppercase"
          >
            <span>Добыть {cost} ★</span>
            <ChevronRight className="h-4 w-4 stroke-[3]" />
          </button>
        )}
      </div>
    </div>
  );
};
