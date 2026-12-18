import React, { useEffect, useRef, useState } from 'react';
import { Check, Play, X } from 'lucide-react';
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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2.5 bg-gradient-to-t from-[#090516]/90 via-[#090516]/45 to-transparent px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-8">
      {/* Compact Floating Header Pill (keeps ~75% of 3D room unobstructed!) */}
      <div className="playrix-hud-pill pointer-events-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1.5">
        <img
          src="/assets/ui/icon_hammer.png"
          alt="Ремонт"
          className="h-4 w-4 object-contain"
        />
        <span className="text-xs font-black text-white">{slot.title}</span>
        <span className="text-[10px] font-bold text-[#F6D28B]">
          · {selectedStyle.name}
        </span>
      </div>

      {/* 3 Real Cropped 3D Furniture Model Choice Cards */}
      <div className="pointer-events-auto flex items-center justify-center gap-3">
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
              className={`relative flex h-[74px] w-[82px] flex-col overflow-hidden rounded-2xl border-2 transition-all active:scale-90 ${
                isSelected
                  ? 'scale-105 border-[#FFF8DB] bg-[#34206E] shadow-[0_6px_0_#1A0E3D,0_0_24px_rgba(246,210,139,0.85)]'
                  : 'border-[#F6D28B]/55 bg-[#1D143D]/90 opacity-85 shadow-[0_4px_0_#0D071F]'
              }`}
            >
              <div
                className="h-[52px] w-full bg-no-repeat"
                style={{
                  backgroundImage: `url('${thumbUrl}')`,
                  backgroundPosition: `${bgPosX} ${bgPosY}`,
                  backgroundSize: '280% auto',
                }}
              />
              <div className="flex flex-1 items-center justify-center bg-[#1B113A]/95 px-1">
                <span className="truncate text-[8.5px] font-black text-white">
                  {style.name}
                </span>
              </div>

              {owned ? (
                <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-emerald-500 text-white shadow">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              ) : (
                <span className="absolute right-1 top-1 inline-flex items-center rounded-full border border-[#FFF8DB] bg-[#F59E0B] px-1.5 py-[1px] text-[8.5px] font-black text-[#2C1603] shadow">
                  {style.costStars}★
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Chunky 3D Ruby Cancel + Emerald Confirm Buttons */}
      <div className="pointer-events-auto flex w-full max-w-[360px] items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Отменить"
          className="playrix-btn-red flex h-[54px] w-[54px] shrink-0 items-center justify-center pb-1"
        >
          <X className="h-5 w-5 stroke-[3.4] drop-shadow" />
        </button>

        {isCurrentActive ? (
          <button
            type="button"
            onClick={onClose}
            className="playrix-btn-green flex h-[58px] flex-1 items-center justify-center gap-1.5 px-5 pb-1.5 text-sm font-black"
          >
            <Check className="h-5 w-5 stroke-[3]" />
            <span>Готово</span>
          </button>
        ) : canAfford ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className="playrix-btn-green game-shimmer flex h-[58px] flex-1 items-center justify-center gap-2 px-5 pb-1.5 text-sm font-black disabled:opacity-60"
          >
            <Check className="h-5 w-5 stroke-[3]" />
            <span>
              {busy
                ? 'Устанавливаем...'
                : alreadyUnlocked
                ? 'Применить'
                : `Установить за ${cost}`}
            </span>
            {!busy && !alreadyUnlocked && (
              <img
                src="/assets/ui/icon_star.png"
                alt="★"
                className="h-4 w-4 object-contain"
              />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onNeedStars}
            className="playrix-btn-amber game-shimmer flex h-[58px] flex-1 items-center justify-center gap-2 px-5 pb-1.5 text-sm font-black"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Добыть {cost}</span>
            <img
              src="/assets/ui/icon_star.png"
              alt="★"
              className="h-4 w-4 object-contain"
            />
          </button>
        )}
      </div>
    </div>
  );
};
