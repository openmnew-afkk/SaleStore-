import React from 'react';
import { CheckCircle2, Play, Sparkles, X } from 'lucide-react';
import { getCharacterById } from '../data/characters';
import type {
  RoomBlueprint,
  RoomSlotBlueprint,
  RoomStateRecord,
} from '../types/game';

interface StoryQuestsModalProps {
  room: RoomBlueprint;
  roomState: RoomStateRecord | undefined;
  playerStars: number;
  isAdmin: boolean;
  onSelectSlotToRenovate: (slot: RoomSlotBlueprint) => void;
  onPlayMatch3: () => void;
  onClose: () => void;
}

export const StoryQuestsModal: React.FC<StoryQuestsModalProps> = ({
  room,
  roomState,
  playerStars,
  isAdmin,
  onSelectSlotToRenovate,
  onPlayMatch3,
  onClose,
}) => {
  const sola = getCharacterById('sola');
  const slotsMap = roomState?.slots_json || {};
  const completedCount = room.slots.filter((s) =>
    Boolean(slotsMap[s.id]?.activeStyle)
  ).length;
  const pct = Math.round((completedCount / room.slots.length) * 100);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3.5 pt-8 backdrop-blur-md">
      <div className="game-panel relative flex max-h-[84dvh] w-full max-w-[420px] flex-col rounded-[32px] px-4 pb-5 pt-7">
        {/* Top Overlapping Sculpted Ribbon */}
        <div className="pointer-events-none absolute inset-x-0 -top-5 flex justify-center">
          <div className="game-ribbon text-xs font-black uppercase tracking-wider">
            <Sparkles className="h-4 w-4" />
            <span>Задания отсека</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть задания"
          className="game-close-btn absolute -right-2 -top-2 z-20"
        >
          <X className="h-4 w-4 stroke-[3]" />
        </button>

        {/* Chapter Header */}
        <div className="flex items-center gap-3 pr-8">
          {sola.avatar && (
            <img
              src={sola.avatar}
              alt={sola.name}
              className="h-12 w-12 shrink-0 rounded-2xl object-cover ring-2 ring-[#F6D28B]/50"
            />
          )}
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#F6D28B]">
              <Sparkles className="h-3 w-3" />
              Глава {room.order} · План ремонта
            </span>
            <h2 className="truncate text-lg font-black text-white">
              {room.title}
            </h2>
          </div>
        </div>

        {/* Room Progress Bar */}
        <div className="mt-3 space-y-1.5 rounded-2xl border border-white/10 bg-black/30 p-3">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-white/90">
              Готовность: {completedCount} из {room.slots.length} зон
            </span>
            <span className="text-[#F6D28B]">{pct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/60 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-[#F6D28B] to-violet-400 transition-all duration-500"
              style={{ width: `${Math.max(4, pct)}%` }}
            />
          </div>
        </div>

        {/* Scrollable Quests List */}
        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1 no-scrollbar">
          {room.slots.map((slot) => {
            const slotState = slotsMap[slot.id];
            const done = Boolean(slotState?.activeStyle);
            const activeStyleMeta = slot.styles.find(
              (st) => st.id === slotState?.activeStyle
            );
            const cost = slot.styles[0].costStars;
            const canAfford = isAdmin || playerStars >= cost;

            return (
              <div
                key={slot.id}
                className={`flex items-center justify-between gap-2.5 rounded-2xl border p-3 ${
                  done
                    ? 'border-emerald-400/30 bg-emerald-500/10'
                    : 'border-white/10 bg-black/30'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      done
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-[#F6D28B]/15 text-[#F6D28B]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <img
                        src="/assets/ui/icon_hammer.png"
                        alt="Ремонт"
                        className="h-5 w-5 object-contain"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-white">
                      {slot.title}
                    </p>
                    <p className="truncate text-[10px] text-[var(--aura-muted)]">
                      {done && activeStyleMeta
                        ? `Установлено: ${activeStyleMeta.name}`
                        : `Требуется ${cost} ⭐ ремонта`}
                    </p>
                  </div>
                </div>

                {done ? (
                  <button
                    type="button"
                    onClick={() => onSelectSlotToRenovate(slot)}
                    className="shrink-0 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white active:scale-95"
                  >
                    Стиль
                  </button>
                ) : canAfford ? (
                  <button
                    type="button"
                    onClick={() => onSelectSlotToRenovate(slot)}
                    className="game-btn-gold inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-black"
                  >
                    <span>Починить</span>
                    <span className="inline-flex items-center gap-0.5">
                      {cost}
                      <img
                        src="/assets/ui/icon_star.png"
                        alt="★"
                        className="h-3.5 w-3.5 object-contain"
                      />
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onPlayMatch3}
                    className="game-btn-play inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-black"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Добыть</span>
                    <img
                      src="/assets/ui/icon_star.png"
                      alt="★"
                      className="h-3.5 w-3.5 object-contain"
                    />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
