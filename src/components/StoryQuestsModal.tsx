import React, { useState } from 'react';
import { CheckCircle2, ChevronRight, Lock, Sparkles, Star } from 'lucide-react';
import { GameButton, GameModalFrame } from './ui/GamePrimitives';
import { getCharacterById } from '../data/characters';
import { getLevelConfig, HANDCRAFTED_LEVELS } from '../data/levels';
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
  currentLevel: number;
  isAdmin: boolean;
  onSelectSlotToRenovate: (slot: RoomSlotBlueprint) => void;
  onSelectRoom: (roomId: string) => void;
  onPlayLevel: (levelNum: number) => void;
  onPlayMatch3: () => void;
  onClose: () => void;
}

export const StoryQuestsModal: React.FC<StoryQuestsModalProps> = ({
  room,
  roomState,
  allRoomsState,
  playerStars,
  currentLevel,
  isAdmin,
  onSelectSlotToRenovate,
  onSelectRoom,
  onPlayLevel,
  onPlayMatch3,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<'tasks' | 'map' | 'rooms'>('tasks');
  const [selectedLevel, setSelectedLevel] = useState<number>(currentLevel);
  const sola = getCharacterById('sola');
  const slotsMap = roomState?.slots_json || {};
  const completedCount = room.slots.filter((s) =>
    Boolean(slotsMap[s.id]?.activeStyle)
  ).length;
  const pct = Math.round((completedCount / Math.max(1, room.slots.length)) * 100);

  const ringR = 24;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC - (Math.max(4, pct) / 100) * ringC;

  const activeLevelMeta = getLevelConfig(selectedLevel);
  const selectedUnlocked = isAdmin || selectedLevel <= currentLevel;

  return (
    <GameModalFrame title="Путь STAR NEST" onClose={onClose}>
      <div className="space-y-3.5">
        {/* Progress Ring Hero Card (matching reference 47% card) */}
        <div className="playrix-card-inset flex items-center gap-3.5 rounded-[22px] p-3.5">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 56 56">
              <circle
                cx="28"
                cy="28"
                r={ringR}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="5"
              />
              <circle
                cx="28"
                cy="28"
                r={ringR}
                fill="none"
                stroke="url(#questRingGrad)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringC}
                strokeDashoffset={ringOffset}
              />
              <defs>
                <linearGradient id="questRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#A78BFA" />
                  <stop offset="55%" stopColor="#E879F9" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute text-xs font-extrabold text-white">
              {pct}%
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-bold text-white">
                {completedCount} / {room.slots.length} зон · {room.title}
              </p>
              {sola.avatar && (
                <img
                  src={sola.avatar}
                  alt={sola.name}
                  className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-violet-300/60"
                />
              )}
            </div>
            <p className="text-[10.5px] font-medium text-violet-200/75">
              Глава {room.order} · Уровень {currentLevel} из {HANDCRAFTED_LEVELS.length}
            </p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 transition-all duration-500"
                style={{ width: `${Math.max(5, pct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Sleek Glass Segmented Switcher */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">
          {(
            [
              { id: 'tasks', label: 'Задания' },
              { id: 'map', label: 'Карта' },
              { id: 'rooms', label: 'Отсеки' },
            ] as const
          ).map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.play('ui_click');
                  setSubTab(tab.id);
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-b from-violet-500 to-violet-700 text-white shadow-[0_6px_16px_-4px_rgba(124,58,237,0.75)]'
                    : 'text-violet-200/70 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {subTab === 'tasks' && (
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
                          ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                          : 'border-violet-400/30 bg-violet-500/15 text-violet-200'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Sparkles className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">
                        {slot.title}
                      </p>
                      <p className="truncate text-[10.5px] font-medium text-violet-200/70">
                        {done && activeStyleMeta
                          ? `Стиль: ${activeStyleMeta.name}`
                          : `Нужно ${cost} ★ энергии`}
                      </p>
                    </div>
                  </div>

                  {done ? (
                    <GameButton
                      type="button"
                      variant="glass"
                      onClick={() => onSelectSlotToRenovate(slot)}
                      className="shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-semibold"
                    >
                      Стиль
                    </GameButton>
                  ) : canAfford ? (
                    <GameButton
                      type="button"
                      variant="violet"
                      onClick={() => onSelectSlotToRenovate(slot)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold"
                    >
                      <span>{cost}★</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </GameButton>
                  ) : (
                    <GameButton
                      type="button"
                      variant="green"
                      onClick={onPlayMatch3}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold"
                    >
                      <span>Добыть</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </GameButton>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {subTab === 'map' && (
          <div className="space-y-3">
            {/* Soft 3D Neon Level Tiles Path (inspired by reference ring) */}
            <div className="grid grid-cols-5 gap-2.5 pt-2">
              {Array.from({ length: HANDCRAFTED_LEVELS.length }, (_, i) => {
                const lvl = i + 1;
                const isDone = lvl < currentLevel;
                const isCurrent = lvl === currentLevel;
                const isSelected = lvl === selectedLevel;
                const unlocked = isAdmin || lvl <= currentLevel;

                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      soundEngine.play('ui_click');
                      setSelectedLevel(lvl);
                    }}
                    className={`relative flex aspect-square flex-col items-center justify-center transition-transform active:scale-90 ${
                      isCurrent
                        ? 'neo-level-node-current scale-105'
                        : isDone
                        ? 'neo-level-node-done'
                        : 'neo-level-node-locked'
                    } ${isSelected && !isCurrent ? 'ring-2 ring-cyan-300/80' : ''}`}
                  >
                    {isCurrent && (
                      <span className="absolute -top-2.5 h-0 w-0 border-x-[5px] border-t-[7px] border-x-transparent border-t-amber-300 drop-shadow-[0_0_6px_rgba(252,211,77,0.9)]" />
                    )}
                    <span className="text-sm font-extrabold leading-none">
                      {lvl}
                    </span>
                    {isDone ? (
                      <div className="mt-1 flex items-center gap-[1px]">
                        <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                        <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                        <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                      </div>
                    ) : !unlocked ? (
                      <Lock className="mt-1 h-2.5 w-2.5 opacity-75" />
                    ) : (
                      <span className="mt-1 text-[8px] font-bold uppercase tracking-wider text-violet-100/90">
                        {getLevelConfig(lvl).rewardStars}★
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Level Action Card (like Lesson 15 · Continue >) */}
            <div className="playrix-card-inset flex items-center justify-between gap-3 rounded-[22px] p-3.5">
              <div className="min-w-0">
                <span className="inline-flex rounded-full border border-violet-300/30 bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-200">
                  Уровень {activeLevelMeta.level}
                </span>
                <p className="mt-1 truncate text-sm font-bold text-white">
                  {activeLevelMeta.title}
                </p>
                <p className="text-[11px] font-medium text-violet-200/70">
                  Награда: +{activeLevelMeta.rewardStars} ★ · +{activeLevelMeta.baseCoins} монет
                </p>
              </div>

              <GameButton
                type="button"
                variant={selectedUnlocked ? 'violet' : 'glass'}
                disabled={!selectedUnlocked}
                onClick={() => onPlayLevel(activeLevelMeta.level)}
                className="inline-flex h-11 shrink-0 items-center gap-1 px-4 text-xs font-bold disabled:opacity-50"
              >
                <span>{selectedUnlocked ? 'Играть' : 'Закрыт'}</span>
                {selectedUnlocked ? (
                  <ChevronRight className="h-4 w-4 stroke-[2.5]" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
              </GameButton>
            </div>
          </div>
        )}

        {subTab === 'rooms' && (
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
                  className={`playrix-card-inset flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-left transition-transform active:scale-[0.98] ${
                    selected ? 'border-violet-400/60 shadow-[0_0_20px_rgba(139,92,246,0.3)]' : ''
                  } ${unlocked ? '' : 'opacity-65'}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-violet-300/30 bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-200">
                        #{r.order}
                      </span>
                      <span className="truncate text-sm font-bold text-white">
                        {r.title}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] font-medium text-violet-200/70">
                      {unlocked
                        ? `Готово: ${done} / ${r.slots.length} зон`
                        : r.unlockRequirementText}
                    </p>
                  </div>

                  {unlocked ? (
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${
                        selected ? 'text-violet-300' : 'text-emerald-400'
                      }`}
                    />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0 text-violet-200/50" />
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
