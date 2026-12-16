import React, { useState } from 'react';
import { CheckCircle2, Lock, Play } from 'lucide-react';
import { GameButton, GameModalFrame } from './ui/GamePrimitives';
import { getCharacterById } from '../data/characters';
import { MANSION_ROOMS } from '../data/rooms';
import { soundEngine } from '../game/soundEngine';
import type {
  RoomBlueprint,
  RoomSlotBlueprint,
  RoomStateRecord,
} from '../types/game';

interface StoryQuestsModalProps {
  room: RoomBlueprint;
  roomState: RoomStateRecord | undefined;
  allRoomsState: RoomStateRecord[];
  playerStars: number;
  isAdmin: boolean;
  onSelectSlotToRenovate: (slot: RoomSlotBlueprint) => void;
  onSelectRoom: (roomId: string) => void;
  onPlayMatch3: () => void;
  onClose: () => void;
}

export const StoryQuestsModal: React.FC<StoryQuestsModalProps> = ({
  room,
  roomState,
  allRoomsState,
  playerStars,
  isAdmin,
  onSelectSlotToRenovate,
  onSelectRoom,
  onPlayMatch3,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<'tasks' | 'rooms'>('tasks');
  const sola = getCharacterById('sola');
  const slotsMap = roomState?.slots_json || {};
  const completedCount = room.slots.filter((s) =>
    Boolean(slotsMap[s.id]?.activeStyle)
  ).length;
  const pct = Math.round((completedCount / room.slots.length) * 100);

  return (
    <GameModalFrame title="Планшет Капитанa" onClose={onClose}>
      <div className="space-y-3">
        {/* Compact Segmented Sub-Tab: Задания / Отсеки */}
        <div className="grid grid-cols-2 gap-2">
          <GameButton
            type="button"
            variant={subTab === 'tasks' ? 'amber' : 'blue'}
            onClick={() => {
              soundEngine.play('ui_click');
              setSubTab('tasks');
            }}
            className={`rounded-2xl py-2 text-xs font-black ${
              subTab === 'tasks' ? '' : 'opacity-65'
            }`}
          >
            Задания отсека
          </GameButton>

          <GameButton
            type="button"
            variant={subTab === 'rooms' ? 'amber' : 'blue'}
            onClick={() => {
              soundEngine.play('ui_click');
              setSubTab('rooms');
            }}
            className={`rounded-2xl py-2 text-xs font-black ${
              subTab === 'rooms' ? '' : 'opacity-65'
            }`}
          >
            Отсеки корабля
          </GameButton>
        </div>

        {subTab === 'tasks' ? (
          <>
            {/* Room Progress Card with Sola Portrait */}
            <div className="playrix-card-inset space-y-2.5 rounded-2xl p-3">
              <div className="flex items-center gap-3">
                {sola.avatar && (
                  <img
                    src={sola.avatar}
                    alt={sola.name}
                    className="h-12 w-12 shrink-0 rounded-2xl object-cover ring-2 ring-[#F59E0B] shadow"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-black uppercase tracking-wider text-[#B45309]">
                    Глава {room.order} · {room.title}
                  </p>
                  <p className="text-xs font-extrabold text-[#2C1D48]">
                    Выполнено {completedCount} из {room.slots.length} задач
                  </p>
                </div>
                <span className="text-sm font-black text-[#B45309]">{pct}%</span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full border border-[#D8C2A2] bg-[#EBDDC2] p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-violet-500 transition-all duration-500"
                  style={{ width: `${Math.max(5, pct)}%` }}
                />
              </div>
            </div>

            {/* Tasks List */}
            <div className="space-y-2">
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
                    className="playrix-card-inset flex items-center justify-between gap-2.5 rounded-2xl p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                          done
                            ? 'border-emerald-300 bg-emerald-100 text-emerald-700'
                            : 'border-[#E2CFA9] bg-[#F5E8CE]'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <img
                            src="/assets/ui/icon_hammer.png"
                            alt="Ремонт"
                            className="h-6 w-6 object-contain"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-black text-[#2C1D48]">
                          {slot.title}
                        </p>
                        <p className="truncate text-[10px] font-bold text-[#6E5C8A]">
                          {done && activeStyleMeta
                            ? `Установлено: ${activeStyleMeta.name}`
                            : `Нужно ${cost} ⭐ ремонта`}
                        </p>
                      </div>
                    </div>

                    {done ? (
                      <GameButton
                        type="button"
                        variant="blue"
                        onClick={() => onSelectSlotToRenovate(slot)}
                        className="shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-black"
                      >
                        Стиль
                      </GameButton>
                    ) : canAfford ? (
                      <GameButton
                        type="button"
                        variant="amber"
                        onClick={() => onSelectSlotToRenovate(slot)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-black"
                      >
                        <span>Починить</span>
                        <span>{cost}★</span>
                      </GameButton>
                    ) : (
                      <GameButton
                        type="button"
                        variant="green"
                        onClick={onPlayMatch3}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-black"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Добыть</span>
                      </GameButton>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="space-y-2.5">
            {MANSION_ROOMS.map((r) => {
              const st = allRoomsState.find((item) => item.room_id === r.id);
              const unlocked = Boolean(st?.unlocked) || isAdmin;
              const selected = room.id === r.id;
              const done = r.slots.filter((s) =>
                Boolean(st?.slots_json?.[s.id]?.activeStyle)
              ).length;

              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    soundEngine.play('ui_click');
                    if (unlocked) {
                      onSelectRoom(r.id);
                    }
                  }}
                  className={`playrix-card-inset flex w-full items-center justify-between gap-3 rounded-2xl p-3 text-left transition-transform active:scale-[0.98] ${
                    selected ? 'ring-2 ring-[#F59E0B]' : ''
                  } ${unlocked ? '' : 'opacity-70'}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-amber-400/30 px-1.5 py-0.5 text-[10px] font-black text-[#B45309]">
                        #{r.order}
                      </span>
                      <span className="truncate text-sm font-black text-[#2C1D48]">
                        {r.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] font-bold text-[#6E5C8A]">
                      {unlocked
                        ? `Готово: ${done}/${r.slots.length} зон`
                        : r.unlockRequirementText}
                    </p>
                  </div>

                  {unlocked ? (
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${
                        selected ? 'text-[#B45309]' : 'text-emerald-600'
                      }`}
                    />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0 text-[#6E5C8A]" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </GameModalFrame>
  );
};
