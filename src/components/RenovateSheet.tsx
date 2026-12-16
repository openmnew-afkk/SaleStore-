import React, { useEffect, useRef, useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import { soundEngine } from '../game/soundEngine';
import type { RoomSlotBlueprint, RoomSlotState } from '../types/game';

interface RenovateSheetProps {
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

      {/* 3 Circular Playrix Choice Medallions */}
      <div className="pointer-events-auto flex items-center justify-center gap-3.5">
        {slot.styles.map((style, idx) => {
          const isSelected = selectedStyle.id === style.id;
          const owned = unlockedList.includes(style.id);

          return (
            <button
              key={style.id}
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setSelectedStyleId(style.id);
              }}
              className={`relative flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 transition-all active:scale-90 ${
                isSelected
                  ? 'scale-110 border-[#FFF8DB] bg-gradient-to-b from-[#6B52B5] to-[#34206E] shadow-[0_6px_0_#1A0E3D,0_0_24px_rgba(246,210,139,0.75)]'
                  : 'border-[#F6D28B]/50 bg-[#1D143D]/90 opacity-85 shadow-[0_4px_0_#0D071F]'
              }`}
            >
              <span
                className="h-7 w-7 rounded-full border-2 border-white/85 shadow-inner"
                style={{
                  background: `radial-gradient(circle at 30% 30%, #ffffffaa, ${style.accentHex})`,
                }}
              />
              <span className="mt-1 text-[9px] font-black text-white">
                {owned ? 'Открыто' : `#${idx + 1}`}
              </span>

              {owned ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white shadow">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              ) : (
                <span className="absolute -right-1.5 -top-1.5 inline-flex items-center gap-0.5 rounded-full border border-[#FFF8DB] bg-[#F59E0B] px-1.5 py-0.5 text-[9px] font-black text-[#2C1603] shadow">
                  {style.costStars}★
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Chunky Red Cancel + Green Confirm Buttons */}
      <div className="pointer-events-auto flex w-full max-w-[360px] items-center gap-2.5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Отменить"
          className="playrix-btn-red flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
        >
          <X className="h-5 w-5 stroke-[3.2]" />
        </button>

        {isCurrentActive ? (
          <button
            type="button"
            onClick={onClose}
            className="playrix-btn-green flex h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl text-sm font-black"
          >
            <Check className="h-5 w-5 stroke-[3]" />
            <span>Готово</span>
          </button>
        ) : canAfford ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className="playrix-btn-green game-shimmer flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-black disabled:opacity-60"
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
            className="playrix-btn-amber game-shimmer flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-black"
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
