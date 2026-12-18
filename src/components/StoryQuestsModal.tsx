import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Film,
  Lock,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import { GameButton, GameModalFrame } from './ui/GamePrimitives';
import { getLevelConfig, HANDCRAFTED_LEVELS } from '../data/levels';
import {
  CABIN_STYLE_IMAGES,
  DECK_STYLE_IMAGES,
  MANSION_ROOMS,
  ROOM_ZONE_SPOTS,
} from '../data/rooms';
import { soundEngine } from '../game/soundEngine';
import type {
  RoomBlueprint,
  RoomSlotBlueprint,
  RoomStateRecord,
} from '../types/game';

interface StoryQuestsModalProps {
  initialTab?: 'tasks' | 'map' | 'levels' | 'stories';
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
  onWatchEpisode: (ep: { title: string; src: string }) => void;
  onClose: () => void;
}

interface SectorPin {
  id: string;
  title: string;
  xPct: number;
  yPct: number;
  subtitle: string;
  roomId?: string;
  color: string;
}

const SECTOR_PINS: SectorPin[] = [
  {
    id: 'living_room',
    roomId: 'living_room',
    title: 'Звёздное Святилище',
    xPct: 22,
    yPct: 68,
    subtitle: 'Купольный зал экипажа: свет, голо-люстра, парящий диван и очаг-портал.',
    color: '#A78BFA',
  },
  {
    id: 'bedroom',
    roomId: 'bedroom',
    title: 'Био-Оранжерея',
    xPct: 41,
    yPct: 36,
    subtitle: 'Светящиеся джунгли, водопады и лаборатория астро-ботаника Доктора Октава.',
    color: '#2DD4BF',
  },
  {
    id: 'conservatory',
    roomId: 'conservatory',
    title: 'Лунная Обсерватория',
    xPct: 66,
    yPct: 63,
    subtitle: 'Серебряный купол с телескопом и сценой галактической дивы Леди Нимбы.',
    color: '#38BDF8',
  },
  {
    id: 'bridge',
    title: 'Кристальный Мостик',
    xPct: 80,
    yPct: 24,
    subtitle: 'Тайная цитадель навигации — откроется в следующем крупном обновлении.',
    color: '#FBBF24',
  },
];

const STORY_EPISODES = [
  {
    id: 'ep1',
    num: 1,
    title: 'Прибытие в Святилище',
    subtitle: 'Команда Солы, Квинта и Брона открывает дремлющий купол STAR NEST.',
    poster: '/assets/rooms/living_room/base_v3_nebula.jpg',
    videoSrc: '/assets/video/intro_loading.mp4',
    unlocked: true,
    duration: '0:10',
  },
  {
    id: 'ep2',
    num: 2,
    title: 'Пробуждение Био-Оранжереи',
    subtitle: 'Включаем купольные водопады и встречаем Доктора Октава.',
    poster: '/assets/rooms/sector_map_3d.jpg',
    videoSrc: '',
    unlocked: false,
    duration: 'Скоро',
  },
  {
    id: 'ep3',
    num: 3,
    title: 'Тайна Лунного Купола',
    subtitle: 'Сигнал из далёкой туманности и концерт Леди Нимбы.',
    poster: '/assets/rooms/living_room/base_v3_aurora.jpg',
    videoSrc: '',
    unlocked: false,
    duration: 'Скоро',
  },
];

function getZoneThumbStyle(roomId: string, slotId: string): React.CSSProperties {
  const spot = ROOM_ZONE_SPOTS[`${roomId}:${slotId}`];
  const img =
    roomId === 'living_room'
      ? CABIN_STYLE_IMAGES.scandi
      : DECK_STYLE_IMAGES.scandi;
  const px = spot ? `${Math.round(spot.nx * 100)}%` : '50%';
  const py = spot ? `${Math.round(spot.ny * 100)}%` : '50%';
  return {
    backgroundImage: `url('${img}')`,
    backgroundPosition: `${px} ${py}`,
    backgroundSize: '250% auto',
  };
}

export const StoryQuestsModal: React.FC<StoryQuestsModalProps> = ({
  initialTab = 'tasks',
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
  onWatchEpisode,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<'tasks' | 'map' | 'levels' | 'stories'>(
    initialTab
  );
  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);
  const [selectedLevel, setSelectedLevel] = useState<number>(currentLevel);
  const [selectedPinId, setSelectedPinId] = useState<string>(room.id);

  const slotsMap = roomState?.slots_json || {};
  const completedCount = room.slots.filter((s) =>
    Boolean(slotsMap[s.id]?.activeStyle)
  ).length;
  const pct = Math.round((completedCount / Math.max(1, room.slots.length)) * 100);

  const ringR = 23;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC - (Math.max(4, pct) / 100) * ringC;

  const nextGoalSlot = room.slots.find((s) => !slotsMap[s.id]?.activeStyle);
  const activeLevelMeta = getLevelConfig(selectedLevel);
  const selectedUnlocked = isAdmin || selectedLevel <= currentLevel;

  const activePin =
    SECTOR_PINS.find((p) => p.id === selectedPinId) ?? SECTOR_PINS[0];
  const pinRoomMeta = activePin.roomId
    ? MANSION_ROOMS.find((r) => r.id === activePin.roomId)
    : undefined;
  const pinRoomState = pinRoomMeta
    ? allRoomsState.find((st) => st.room_id === pinRoomMeta.id)
    : undefined;
  const pinUnlocked = Boolean(
    pinRoomMeta && (pinRoomState?.unlocked || isAdmin)
  );
  const pinDoneCount = pinRoomMeta
    ? pinRoomMeta.slots.filter((s) =>
        Boolean(pinRoomState?.slots_json?.[s.id]?.activeStyle)
      ).length
    : 0;

  return (
    <GameModalFrame
      title="Навигатор STAR NEST"
      subtitle="Задачи, карта миров, уровни и видео-истории"
      accent="violet"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        {/* Progress Ring + Reward Prism Card */}
        <div className="playrix-card-inset flex items-center gap-3 rounded-[22px] p-3">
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

          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-xs font-bold text-white">
              {completedCount} / {room.slots.length} · {room.title}
            </p>
            <p className="text-[10px] font-medium text-violet-200/70">
              Глава {room.order} · Уровень {currentLevel} из {HANDCRAFTED_LEVELS.length}
            </p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 transition-all duration-500"
                style={{ width: `${Math.max(5, pct)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col items-center gap-0.5 rounded-2xl border border-white/10 bg-white/5 px-2 py-1.5">
            <img
              src="/assets/match3/star_booster_rainbow.png"
              alt="Награда"
              className="h-8 w-8 object-contain"
            />
            <span className="text-[8px] font-bold text-amber-200">100%</span>
          </div>
        </div>

        {/* 4-Tab Glass Segmented Control */}
        <div className="grid grid-cols-4 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">
          {(
            [
              { id: 'tasks', label: 'Задания' },
              { id: 'map', label: 'Карта' },
              { id: 'levels', label: 'Уровни' },
              { id: 'stories', label: 'Истории' },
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
                className={`rounded-xl py-2 text-[11px] font-semibold transition-all ${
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

        {/* TAB 1: Visual Zone Cards (Next Goal Hero + 2-Col Grid) */}
        {subTab === 'tasks' && (
          <div className="space-y-3">
            {nextGoalSlot && (
              <div className="overflow-hidden rounded-[22px] border border-violet-300/35 bg-gradient-to-br from-[#34206D]/90 to-[#1A1342]/92 shadow-[0_14px_34px_-12px_rgba(124,58,237,0.55)]">
                <div className="relative h-24 w-full overflow-hidden">
                  <div
                    className="h-full w-full bg-no-repeat"
                    style={getZoneThumbStyle(room.id, nextGoalSlot.id)}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1A1342] via-[#1A1342]/35 to-transparent" />
                  <span className="absolute left-3 top-2.5 inline-flex items-center gap-1 rounded-full border border-violet-200/40 bg-violet-600/80 px-2.5 py-0.5 text-[9.5px] font-bold text-white backdrop-blur-md">
                    <Sparkles className="h-2.5 w-2.5" />
                    Следующая цель
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 px-3.5 pb-3.5 pt-1">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                      {nextGoalSlot.title}
                    </p>
                    <p className="text-[10.5px] font-medium text-violet-200/75">
                      3 стиля на выбор · {nextGoalSlot.styles[0].costStars} ★
                    </p>
                  </div>
                  <GameButton
                    type="button"
                    variant={
                      isAdmin || playerStars >= nextGoalSlot.styles[0].costStars
                        ? 'violet'
                        : 'green'
                    }
                    onClick={() =>
                      isAdmin || playerStars >= nextGoalSlot.styles[0].costStars
                        ? onSelectSlotToRenovate(nextGoalSlot)
                        : onPlayMatch3()
                    }
                    className="inline-flex h-10 shrink-0 items-center gap-1 px-3.5 text-xs font-bold"
                  >
                    <span>
                      {isAdmin || playerStars >= nextGoalSlot.styles[0].costStars
                        ? 'Преобразить'
                        : 'Добыть ★'}
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </GameButton>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {room.slots.map((slot) => {
                const st = slotsMap[slot.id];
                const done = Boolean(st?.activeStyle);
                const activeStyleMeta = slot.styles.find(
                  (s) => s.id === st?.activeStyle
                );
                const cost = slot.styles[0].costStars;
                const canAfford = isAdmin || playerStars >= cost;

                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('ui_click');
                      if (done || canAfford) onSelectSlotToRenovate(slot);
                      else onPlayMatch3();
                    }}
                    className={`playrix-card-inset group overflow-hidden rounded-[20px] text-left transition-transform active:scale-95 ${
                      done ? 'border-emerald-400/30' : ''
                    }`}
                  >
                    <div className="relative h-16 w-full overflow-hidden">
                      <div
                        className="h-full w-full bg-no-repeat"
                        style={getZoneThumbStyle(room.id, slot.id)}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#18113A] via-transparent to-transparent" />
                      {done ? (
                        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-emerald-500/90 px-1.5 py-0.5 text-[8.5px] font-bold text-white">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Готово
                        </span>
                      ) : (
                        <span className="absolute right-1.5 top-1.5 rounded-full border border-white/25 bg-[#120B2E]/85 px-1.5 py-0.5 text-[8.5px] font-bold text-amber-200 backdrop-blur-md">
                          {cost}★
                        </span>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="truncate text-[11px] font-bold text-white">
                        {slot.title}
                      </p>
                      <p className="mt-0.5 truncate text-[9.5px] font-medium text-violet-200/70">
                        {done
                          ? `${activeStyleMeta?.name || 'Готово'} · Сменить`
                          : canAfford
                          ? 'Нажмите для выбора'
                          : 'Собрать звёзды'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Interactive 3D Sector Map */}
        {subTab === 'map' && (
          <div className="space-y-3">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] border border-violet-300/25 bg-[#0C0720] shadow-[0_14px_34px_rgba(4,2,16,0.65)]">
              <img
                src="/assets/rooms/sector_map_3d.jpg"
                alt="Карта сектора STAR NEST"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0822]/60 via-transparent to-transparent" />

              {SECTOR_PINS.map((pin) => {
                const isSelected = pin.id === activePin.id;
                const isCurrentRoom = pin.roomId === room.id;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('ui_click');
                      setSelectedPinId(pin.id);
                    }}
                    style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform active:scale-90 ${
                      isSelected ? 'z-20 scale-110' : 'z-10'
                    }`}
                  >
                    <span
                      className="pointer-events-none absolute -inset-2 animate-ping rounded-full opacity-35"
                      style={{
                        backgroundColor: isCurrentRoom ? pin.color : 'transparent',
                      }}
                    />
                    <span
                      className="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-white/90 shadow-[0_0_18px_rgba(0,0,0,0.65)]"
                      style={{ backgroundColor: pin.color }}
                    >
                      {pin.roomId ? (
                        <Sparkles className="h-3.5 w-3.5 text-[#120B2E]" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-[#120B2E]" />
                      )}
                    </span>
                    <span className="mt-1 block whitespace-nowrap rounded-full bg-[#0E0824]/88 px-2 py-0.5 text-[8.5px] font-bold text-white backdrop-blur-md">
                      {pin.title.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="playrix-card-inset space-y-2.5 rounded-[22px] p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: activePin.color }}
                    />
                    <h3 className="truncate text-sm font-bold text-white">
                      {activePin.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-[11px] font-medium leading-snug text-violet-200/75">
                    {activePin.subtitle}
                  </p>
                </div>
                {pinRoomMeta && (
                  <span className="shrink-0 rounded-full border border-white/15 bg-white/8 px-2.5 py-0.5 text-[10px] font-bold text-violet-100">
                    {pinDoneCount}/{pinRoomMeta.slots.length}
                  </span>
                )}
              </div>

              {pinRoomMeta ? (
                <GameButton
                  type="button"
                  variant={pinUnlocked ? 'violet' : 'glass'}
                  disabled={!pinUnlocked}
                  onClick={() => onSelectRoom(pinRoomMeta.id)}
                  className="flex h-10 w-full items-center justify-center gap-1 text-xs font-bold disabled:opacity-60"
                >
                  {pinUnlocked ? (
                    <>
                      <span>
                        {pinRoomMeta.id === room.id
                          ? 'Вы сейчас здесь'
                          : 'Перейти в сектор'}
                      </span>
                      <ChevronRight className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      <span>{pinRoomMeta.unlockRequirementText}</span>
                    </>
                  )}
                </GameButton>
              ) : (
                <div className="rounded-xl border border-white/10 bg-white/5 py-2 text-center text-[11px] font-semibold text-amber-200">
                  В разработке · Следите за обновлениями
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: 3D Level Tiles Path */}
        {subTab === 'levels' && (
          <div className="space-y-3">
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

        {/* TAB 4: Video Story Episodes */}
        {subTab === 'stories' && (
          <div className="space-y-2.5">
            {STORY_EPISODES.map((ep) => (
              <div
                key={ep.id}
                className={`playrix-card-inset flex items-center gap-3 overflow-hidden rounded-[22px] p-2.5 ${
                  ep.unlocked ? '' : 'opacity-70'
                }`}
              >
                <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl border border-white/15">
                  <img
                    src={ep.poster}
                    alt={ep.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                    {ep.unlocked ? (
                      <Play className="h-6 w-6 fill-white text-white drop-shadow" />
                    ) : (
                      <Lock className="h-5 w-5 text-white/80" />
                    )}
                  </div>
                  <span className="absolute bottom-1 right-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[8.5px] font-bold text-white">
                    {ep.duration}
                  </span>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <span className="inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-violet-300">
                    <Film className="h-3 w-3" />
                    Эпизод {ep.num}
                  </span>
                  <h4 className="truncate text-xs font-bold text-white">
                    {ep.title}
                  </h4>
                  <p className="line-clamp-2 text-[10px] font-medium leading-snug text-violet-200/70">
                    {ep.subtitle}
                  </p>
                  {ep.unlocked && (
                    <button
                      type="button"
                      onClick={() =>
                        onWatchEpisode({
                          title: `Эпизод ${ep.num} · ${ep.title}`,
                          src: ep.videoSrc,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-violet-500/25 px-2.5 py-1 text-[10px] font-bold text-violet-100 ring-1 ring-violet-300/35 active:scale-95"
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      <span>Смотреть</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </GameModalFrame>
  );
};
