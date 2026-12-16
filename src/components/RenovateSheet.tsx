import React, { useEffect, useRef, useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import {
  DECK_STYLE_IMAGES,
  DECK_ZONE_SPOTS,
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

  // Notify 3D deck scene immediately to live-preview whichever style is selected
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

  const zoneSpot = DECK_ZONE_SPOTS[`${roomId}:${slot.id}`];
  const bgPosX = zoneSpot ? `${Math.round(zoneSpot.nx * 100)}%` : '50%';
  const bgPosY = zoneSpot ? `${Math.round(zoneSpot.ny * 100)}%` : '50%';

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
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 pb-[max(14px,env(safe-area-inset-bottom))]">
      <div className="game-panel relative w-full max-w-[440px] space-y-3 rounded-[30px] p-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Отмена"
          className="game-close-btn absolute -right-1.5 -top-2 z-20"
        >
          <X className="h-4 w-4 stroke-[3]" />
        </button>

        <div className="flex items-center gap-2.5 pr-8">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#F6D28B]/40 bg-black/40">
            <img
              src="/assets/ui/icon_hammer.png"
              alt="Дизайн"
              className="h-7 w-7 object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#F6D28B]">
              Предпросмотр в 3D · Выберите стиль
            </p>
            <h3 className="truncate text-sm font-black text-white">{slot.title}</h3>
          </div>
        </div>

        {/* 3 Real Cropped 3D Style Cards */}
        <div className="grid grid-cols-3 gap-2">
          {slot.styles.map((style) => {
            const isSelected = selectedStyle.id === style.id;
            const owned = unlockedList.includes(style.id);
            const variant = resolveStyleVariant(style.id);
            const thumbUrl = DECK_STYLE_IMAGES[variant];

            return (
              <button
                key={style.id}
                type="button"
                onClick={() => {
                  soundEngine.play('ui_click');
                  setSelectedStyleId(style.id);
                }}
                className={`group flex flex-col overflow-hidden rounded-2xl border-2 text-left transition-all active:scale-95 ${
                  isSelected
                    ? 'border-[#F6D28B] bg-[#36266A] shadow-[0_0_20px_rgba(246,210,139,0.42)]'
                    : 'border-white/15 bg-black/45 opacity-85'
                }`}
              >
                {/* Live Cropped Zone Thumbnail */}
                <div
                  className="relative h-14 w-full bg-cover bg-no-repeat"
                  style={{
                    backgroundImage: `url('${thumbUrl}')`,
                    backgroundPosition: `${bgPosX} ${bgPosY}`,
                    backgroundSize: '360% auto',
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                  <span
                    className="absolute left-1.5 top-1.5 h-3.5 w-3.5 rounded-full ring-2 ring-white/75"
                    style={{ backgroundColor: style.accentHex }}
                  />
                  {owned && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>

                <div className="p-2">
                  <span className="line-clamp-1 text-[11px] font-black text-white">
                    {style.name}
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-bold text-[#F6D28B]">
                    {owned ? (
                      <span className="text-emerald-300">Открыто</span>
                    ) : (
                      <>
                        <span>{style.costStars}</span>
                        <img src="/assets/ui/icon_star.png" alt="★" className="h-3 w-3 object-contain" />
                      </>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-center text-[11px] font-semibold text-white/75">
          {selectedStyle.paletteLabel}
        </p>

        {isCurrentActive ? (
          <button
            type="button"
            onClick={onClose}
            className="game-btn-play flex w-full items-center justify-center gap-1.5 rounded-2xl py-3 text-xs font-black"
          >
            <Check className="h-4 w-4 stroke-[3]" />
            <span>Этот стиль сейчас установлен</span>
          </button>
        ) : canAfford ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className="game-btn-gold game-shimmer flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black disabled:opacity-60"
          >
            <img
              src="/assets/ui/icon_hammer.png"
              alt="Установить"
              className="h-5 w-5 object-contain"
            />
            <span>
              {busy
                ? 'Устанавливаем...'
                : alreadyUnlocked
                ? 'Применить этот стиль'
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
            className="game-btn-play game-shimmer flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-xs font-black"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Нужно {cost} — пройти уровень!</span>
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
