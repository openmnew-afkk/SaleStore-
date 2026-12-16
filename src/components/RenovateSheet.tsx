import React, { useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import type { RoomSlotBlueprint, RoomSlotState } from '../types/game';

interface RenovateSheetProps {
  slot: RoomSlotBlueprint;
  slotState: RoomSlotState | undefined;
  playerStars: number;
  isAdmin: boolean;
  onApplyStyle: (styleId: string, costStars: number) => Promise<void>;
  onNeedStars: () => void;
  onClose: () => void;
}

export const RenovateSheet: React.FC<RenovateSheetProps> = ({
  slot,
  slotState,
  playerStars,
  isAdmin,
  onApplyStyle,
  onNeedStars,
  onClose,
}) => {
  const [selectedStyleId, setSelectedStyleId] = useState<string>(
    slotState?.activeStyle || slot.styles[1].id
  );
  const [busy, setBusy] = useState(false);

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
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 pb-[max(14px,env(safe-area-inset-bottom))]">
      <div className="aura-card-gold w-full max-w-[440px] space-y-3 rounded-[28px] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F6D28B]/15">
              <img
                src="/assets/ui/icon_hammer.png"
                alt="Дизайн"
                className="h-6 w-6 object-contain"
              />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#F6D28B]">
                Выбор дизайна
              </p>
              <h3 className="text-sm font-black text-white">{slot.title}</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Отмена"
            className="rounded-full bg-white/10 p-1.5 text-white/80 active:scale-90"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Style Options */}
        <div className="grid grid-cols-3 gap-2">
          {slot.styles.map((style) => {
            const isSelected = selectedStyle.id === style.id;
            const owned = unlockedList.includes(style.id);
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => setSelectedStyleId(style.id)}
                className={`flex flex-col items-start rounded-2xl border p-2.5 text-left transition-all active:scale-95 ${
                  isSelected
                    ? 'border-[#F6D28B] bg-[#F6D28B]/20 shadow-[0_0_16px_rgba(246,210,139,0.28)]'
                    : 'border-white/10 bg-black/35'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className="h-4 w-4 rounded-full ring-2 ring-white/25"
                    style={{ backgroundColor: style.accentHex }}
                  />
                  {owned && (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                </div>
                <span className="mt-2 line-clamp-1 text-[11px] font-extrabold text-white">
                  {style.name}
                </span>
                <span className="mt-0.5 line-clamp-1 text-[9px] text-[var(--aura-muted)]">
                  {owned ? 'Открыто' : `${style.costStars} ⭐`}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-center text-[11px] text-[var(--aura-muted)]">
          {selectedStyle.paletteLabel}
        </p>

        {isCurrentActive ? (
          <button
            type="button"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/20 py-3 text-xs font-black text-emerald-200 active:scale-95"
          >
            <Check className="h-4 w-4" />
            <span>Этот стиль уже установлен</span>
          </button>
        ) : canAfford ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className="game-btn-gold flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black disabled:opacity-60"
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
                ? 'Применить стиль'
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
            className="game-btn-play flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-xs font-black"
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
