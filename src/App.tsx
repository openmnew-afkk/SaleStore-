import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Lock,
  Play,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { LivingRoomScene } from './components/LivingRoomScene';
import { Match3Screen } from './components/Match3Screen';
import { ProfileModal } from './components/ProfileModal';
import { RenovateSheet } from './components/RenovateSheet';
import { ShopModal } from './components/ShopModal';
import { SplashLoader } from './components/SplashLoader';
import { SquadRosterCard } from './components/SquadRosterCard';
import { StoryQuestsModal } from './components/StoryQuestsModal';
import { GameProvider, useGame } from './context/GameContext';
import { getLevelConfig } from './data/levels';
import { MANSION_ROOMS, getRoomBlueprint } from './data/rooms';
import { soundEngine } from './game/soundEngine';
import { hapticImpact, hapticNotification } from './lib/telegram';
import type { RoomSlotBlueprint } from './types/game';

const StarNestGame: React.FC = () => {
  const {
    user,
    profile,
    rooms,
    nextLifeCountdown,
    selectActiveRoom,
    startLevel,
    renovateSlot,
  } = useGame();

  const [showSplash, setShowSplash] = useState(true);
  const [activeScreen, setActiveScreen] = useState<'room' | 'match3'>('room');
  const [playingLevel, setPlayingLevel] = useState<number>(profile.current_level);
  const [launchBusy, setLaunchBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<
    'none' | 'profile' | 'quests' | 'squad' | 'rooms' | 'shop'
  >('none');
  const [shopTab, setShopTab] = useState<'coins' | 'stars'>('coins');
  const [renovateTarget, setRenovateTarget] =
    useState<RoomSlotBlueprint | null>(null);
  const [renovateRoomId, setRenovateRoomId] = useState<string | null>(null);
  const [previewSlot, setPreviewSlot] = useState<{
    roomId: string;
    slotId: string;
    styleId: string;
  } | null>(null);
  const [cameraRoomId, setCameraRoomId] = useState<string>(profile.active_room_id);
  const [visibleRoomId, setVisibleRoomId] = useState<string>(profile.active_room_id);
  const [cameraRequestNonce, setCameraRequestNonce] = useState(0);
  const [focusSlotId, setFocusSlotId] = useState<string | null>(null);
  const [recentRenovatedSlotId, setRecentRenovatedSlotId] = useState<
    string | null
  >(null);

  const jumpCameraToRoom = (roomId: string) => {
    setCameraRoomId(roomId);
    setVisibleRoomId(roomId);
    setCameraRequestNonce((n) => n + 1);
  };

  useEffect(() => {
    soundEngine.initAutoUnlock();
  }, []);

  useEffect(() => {
    soundEngine.setSoundEnabled(profile.settings_json.sound);
    soundEngine.setMusicEnabled(profile.settings_json.music);
  }, [profile.settings_json.sound, profile.settings_json.music]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2800);
  };

  const activeRoomMeta = getRoomBlueprint(profile.active_room_id);
  const activeRoomState = rooms.find(
    (r) => r.room_id === profile.active_room_id
  );
  const isAdmin = user?.role === 'admin';

  const affordableQuestsCount = useMemo(() => {
    const slotsMap = activeRoomState?.slots_json || {};
    return activeRoomMeta.slots.filter((slot) => {
      const done = Boolean(slotsMap[slot.id]?.activeStyle);
      if (done) return false;
      const cost = slot.styles[0].costStars;
      return isAdmin || profile.stars >= cost;
    }).length;
  }, [activeRoomMeta.slots, activeRoomState?.slots_json, isAdmin, profile.stars]);

  const displayName = user?.first_name || 'Капитан';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const handlePlayCurrentLevel = async (targetLevel?: number) => {
    const levelNum = targetLevel ?? profile.current_level;
    if (launchBusy) return;
    soundEngine.unlock();
    soundEngine.play('ui_click');
    setLaunchBusy(true);
    hapticImpact('medium', profile.settings_json.haptics);

    const res = await startLevel(levelNum);
    setLaunchBusy(false);

    if (!res.ok) {
      showToast(res.error || 'Недостаточно жизней. Подождите восстановления!');
      return;
    }

    setActiveModal('none');
    setRenovateTarget(null);
    setPlayingLevel(levelNum);
    setActiveScreen('match3');
  };

  const handleApplyStyle = async (styleId: string, costStars: number) => {
    if (!renovateTarget) return;
    const targetRoomId = renovateRoomId ?? activeRoomMeta.id;
    const slotId = renovateTarget.id;
    const res = await renovateSlot({
      roomId: targetRoomId,
      slotId,
      styleId,
      costStars,
    });

    if (!res.ok) {
      showToast(res.error || 'Не удалось применить дизайн');
      return;
    }

    soundEngine.play('renovate');
    hapticNotification('success', profile.settings_json.haptics);
    const fullKey = `${targetRoomId}:${slotId}`;
    setRecentRenovatedSlotId(fullKey);
    setRenovateTarget(null);
    setRenovateRoomId(null);
    setPreviewSlot(null);
    window.setTimeout(() => {
      setRecentRenovatedSlotId((cur) => (cur === fullKey ? null : cur));
    }, 1400);
  };

  if (activeScreen === 'match3') {
    return (
      <Match3Screen
        levelNumber={playingLevel}
        onExitToLobby={() => setActiveScreen('room')}
        onSwitchLevel={(nextNum) => setPlayingLevel(nextNum)}
      />
    );
  }

  const nextLevelMeta = getLevelConfig(profile.current_level);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0D0A1A]">
      {showSplash && <SplashLoader onComplete={() => setShowSplash(false)} />}

      {/* Fullscreen Interactive 3-Room Panoramic Deck World */}
      <LivingRoomScene
        allRooms={MANSION_ROOMS}
        roomsState={rooms}
        activeRoomId={cameraRoomId}
        cameraRequestNonce={cameraRequestNonce}
        playerStars={profile.stars}
        isAdmin={isAdmin}
        hapticsEnabled={profile.settings_json.haptics}
        focusSlotId={focusSlotId}
        previewSlot={previewSlot}
        recentRenovatedSlotId={recentRenovatedSlotId}
        onVisibleRoomChange={(rid) => setVisibleRoomId(rid)}
        onSelectSlot={(rid, slot) => {
          setFocusSlotId(`${rid}:${slot.id}`);
          setRenovateRoomId(rid);
          setRenovateTarget(slot);
        }}
      />

      {/* Top Floating Game HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 mx-auto flex max-w-[480px] items-center justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        {/* Profile Button Pill */}
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.play('ui_click');
            hapticImpact('light', profile.settings_json.haptics);
            setActiveModal('profile');
          }}
          className="game-pill pointer-events-auto flex min-w-0 items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-2.5 transition-transform active:scale-95"
        >
          {user?.photo_url ? (
            <img
              src={user.photo_url}
              alt={displayName}
              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-2 ring-[#F6D28B]/70"
            />
          ) : (
            <div className="game-btn-gold flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black">
              {initials || 'SN'}
            </div>
          )}

          <div className="min-w-0 text-left">
            <div className="flex items-center gap-1">
              <span className="max-w-[78px] truncate text-xs font-black text-white">
                {displayName}
              </span>
              {isAdmin && <Crown className="h-3 w-3 shrink-0 text-[#F6D28B]" />}
            </div>
            <p className="truncate text-[10px] font-bold text-[#F6D28B]">
              {activeRoomMeta.title}
            </p>
          </div>
        </button>

        {/* Tappable Resources Strip -> Quick Open Shop */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              setShopTab('coins');
              setActiveModal('shop');
            }}
            className="game-pill flex items-center gap-1 rounded-full py-1 pl-2 pr-1.5 text-xs font-black text-rose-200 active:scale-95"
          >
            <img
              src="/assets/ui/icon_heart.png"
              alt="Жизни"
              className="h-4 w-4 shrink-0 object-contain drop-shadow"
            />
            <span>{profile.lives}</span>
            {nextLifeCountdown && (
              <span className="text-[9px] font-semibold opacity-85">
                {nextLifeCountdown}
              </span>
            )}
            <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
              <Plus className="h-2.5 w-2.5 stroke-[3]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              setShopTab('stars');
              setActiveModal('shop');
            }}
            className="game-pill flex items-center gap-1 rounded-full px-2 py-1 text-xs font-black text-[#F6D28B] active:scale-95"
          >
            <img
              src="/assets/ui/icon_star.png"
              alt="Звёзды"
              className="h-4 w-4 shrink-0 object-contain drop-shadow"
            />
            <span>{profile.stars}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              setShopTab('coins');
              setActiveModal('shop');
            }}
            className="game-pill flex items-center gap-1 rounded-full py-1 pl-2 pr-1.5 text-xs font-black text-white active:scale-95"
          >
            <img
              src="/assets/ui/icon_coin.png"
              alt="Монеты"
              className="h-4 w-4 shrink-0 object-contain drop-shadow"
            />
            <span>{profile.coins}</span>
            <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
              <Plus className="h-2.5 w-2.5 stroke-[3]" />
            </span>
          </button>
        </div>
      </header>

      {/* Compact Room Quick-Switcher Bar beneath Top HUD */}
      {!renovateTarget && (
        <div className="pointer-events-none fixed inset-x-0 top-[calc(max(10px,env(safe-area-inset-top))+54px)] z-10 mx-auto flex max-w-[480px] justify-center px-3">
          <div className="game-pill pointer-events-auto inline-flex items-center gap-1 rounded-full p-1">
            {[
              { id: 'living_room', shortLabel: 'Каюта' },
              { id: 'bedroom', shortLabel: 'Оранжерея' },
              { id: 'conservatory', shortLabel: 'Обсерватория' },
            ].map((item) => {
              const roomState = rooms.find((r) => r.room_id === item.id);
              const unlocked = Boolean(roomState?.unlocked) || isAdmin;
              const isCurrent = visibleRoomId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.play('ui_click');
                    hapticImpact('light', profile.settings_json.haptics);
                    jumpCameraToRoom(item.id);
                    if (unlocked) {
                      void selectActiveRoom(item.id);
                    }
                  }}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black transition-all active:scale-95 ${
                    isCurrent
                      ? 'bg-[#F6D28B] text-[#241604] shadow-sm'
                      : unlocked
                      ? 'text-white/85 hover:text-white'
                      : 'text-white/45'
                  }`}
                >
                  {!unlocked && <Lock className="h-2.5 w-2.5 opacity-75" />}
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Subtle Room Interaction Hint / Error Toast */}
      {toastMsg && (
        <div className="pointer-events-none fixed inset-x-0 top-[104px] z-30 flex justify-center px-4">
          <div className="rounded-full border border-[#F6D28B]/40 bg-[#18102B]/90 px-4 py-1.5 text-center text-xs font-bold text-white shadow-xl backdrop-blur-md">
            {toastMsg}
          </div>
        </div>
      )}

      {/* Bottom Floating Game Dock */}
      {!renovateTarget && (
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-[480px] items-end justify-between gap-1.5 px-2.5 pb-[max(14px,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto flex items-center gap-1.5">
            {/* Quests / Story Tablet */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                hapticImpact('light', profile.settings_json.haptics);
                setActiveModal('quests');
              }}
              className="game-btn-dock relative flex h-14 w-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl text-white"
            >
              <img
                src="/assets/ui/icon_quests.png"
                alt="Задания"
                className="h-6 w-6 object-contain drop-shadow"
              />
              <span className="text-[8.5px] font-extrabold leading-none">Задания</span>
              {affordableQuestsCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[9px] font-black text-white shadow-lg ring-2 ring-[#0D0A1A]">
                  {affordableQuestsCount}
                </span>
              )}
            </button>

            {/* Squad / Pets / Guests */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                hapticImpact('light', profile.settings_json.haptics);
                setActiveModal('squad');
              }}
              className="game-btn-dock flex h-14 w-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl text-white"
            >
              <img
                src="/assets/ui/icon_squad.png"
                alt="Команда"
                className="h-6 w-6 object-contain drop-shadow"
              />
              <span className="text-[8.5px] font-extrabold leading-none">Команда</span>
            </button>

            {/* Rooms Map */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                hapticImpact('light', profile.settings_json.haptics);
                setActiveModal('rooms');
              }}
              className="game-btn-dock flex h-14 w-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl text-white"
            >
              <img
                src="/assets/ui/icon_rooms.png"
                alt="Комнаты"
                className="h-6 w-6 object-contain drop-shadow"
              />
              <span className="text-[8.5px] font-extrabold leading-none">Отсеки</span>
            </button>

            {/* Shop */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                hapticImpact('light', profile.settings_json.haptics);
                setShopTab('coins');
                setActiveModal('shop');
              }}
              className="game-btn-dock flex h-14 w-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl text-white"
            >
              <img
                src="/assets/ui/icon_coin.png"
                alt="Магазин"
                className="h-6 w-6 object-contain drop-shadow"
              />
              <span className="text-[8.5px] font-extrabold leading-none">Магазин</span>
            </button>
          </div>

          {/* Primary Play Level CTA */}
          <button
            type="button"
            disabled={launchBusy}
            onClick={() => void handlePlayCurrentLevel(profile.current_level)}
            className="game-btn-play game-shimmer pointer-events-auto flex h-14 min-w-0 flex-1 items-center justify-between rounded-2xl px-3 disabled:opacity-65"
          >
            <div className="flex min-w-0 items-center gap-1.5 text-left">
              <Play className="h-5 w-5 shrink-0 fill-current drop-shadow" />
              <div className="min-w-0">
                <p className="truncate text-[9.5px] font-extrabold uppercase tracking-wide opacity-90">
                  {launchBusy ? 'Запуск...' : 'Три в ряд'}
                </p>
                <p className="truncate text-sm font-black leading-tight drop-shadow">
                  Ур. {profile.current_level}
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-xl bg-black/25 px-2 py-1 text-[11px] font-black text-white">
              +{nextLevelMeta.rewardStars}
              <img
                src="/assets/ui/icon_star.png"
                alt="Звезда"
                className="h-3.5 w-3.5 object-contain"
              />
            </span>
          </button>
        </footer>
      )}

      {/* Renovation Bottom Sheet (when tapping a room zone marker) */}
      {renovateTarget && (
        <RenovateSheet
          roomId={renovateRoomId ?? activeRoomMeta.id}
          slot={renovateTarget}
          slotState={
            rooms.find(
              (r) => r.room_id === (renovateRoomId ?? activeRoomMeta.id)
            )?.slots_json?.[renovateTarget.id]
          }
          playerStars={profile.stars}
          isAdmin={isAdmin}
          onPreviewStyle={(styleId) => {
            const rid = renovateRoomId ?? activeRoomMeta.id;
            setPreviewSlot({ roomId: rid, slotId: renovateTarget.id, styleId });
          }}
          onApplyStyle={handleApplyStyle}
          onNeedStars={() => void handlePlayCurrentLevel(profile.current_level)}
          onClose={() => {
            setRenovateTarget(null);
            setRenovateRoomId(null);
            setPreviewSlot(null);
          }}
        />
      )}

      {/* Shop Modal (Coins + Telegram Stars) */}
      {activeModal === 'shop' && (
        <ShopModal
          initialTab={shopTab}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Profile Modal */}
      {activeModal === 'profile' && (
        <ProfileModal onClose={() => setActiveModal('none')} />
      )}

      {/* Story Quests Tablet */}
      {activeModal === 'quests' && (
        <StoryQuestsModal
          room={activeRoomMeta}
          roomState={activeRoomState}
          playerStars={profile.stars}
          isAdmin={isAdmin}
          onSelectSlotToRenovate={(slot) => {
            soundEngine.play('ui_click');
            setActiveModal('none');
            setFocusSlotId(`${activeRoomMeta.id}:${slot.id}`);
            setRenovateRoomId(activeRoomMeta.id);
            setRenovateTarget(slot);
          }}
          onPlayMatch3={() => void handlePlayCurrentLevel(profile.current_level)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Squad / Pets / Guests Modal */}
      {activeModal === 'squad' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3.5 pt-8 backdrop-blur-md">
          <div className="relative max-h-[86dvh] w-full max-w-[420px]">
            <div className="pointer-events-none absolute inset-x-0 -top-5 z-20 flex justify-center">
              <div className="game-ribbon text-xs font-black uppercase tracking-wider">
                <Sparkles className="h-4 w-4" />
                <span>Экипаж STAR NEST</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              aria-label="Закрыть отряд"
              className="game-close-btn absolute -right-2 -top-2 z-30"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>
            <div className="max-h-[84dvh] overflow-y-auto rounded-[32px] no-scrollbar">
              <SquadRosterCard />
            </div>
          </div>
        </div>
      )}

      {/* Rooms Switcher Modal */}
      {activeModal === 'rooms' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3.5 pt-8 backdrop-blur-md">
          <div className="game-panel relative w-full max-w-[420px] space-y-3 rounded-[32px] px-4 pb-5 pt-7">
            <div className="pointer-events-none absolute inset-x-0 -top-5 flex justify-center">
              <div className="game-ribbon text-xs font-black uppercase tracking-wider">
                <Sparkles className="h-4 w-4" />
                <span>Отсеки корабля</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveModal('none')}
              aria-label="Закрыть комнаты"
              className="game-close-btn absolute -right-2 -top-2 z-20"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>

            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-[#F6D28B]">
                Космо-Дом STAR NEST
              </p>
              <h2 className="text-lg font-black text-white">Локации базы</h2>
            </div>

            <div className="space-y-2">
              {MANSION_ROOMS.map((room) => {
                const state = rooms.find((r) => r.room_id === room.id);
                const unlocked = Boolean(state?.unlocked);
                const selected = profile.active_room_id === room.id;
                const doneCount = room.slots.filter((s) =>
                  Boolean(state?.slots_json?.[s.id]?.activeStyle)
                ).length;

                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('ui_click');
                      jumpCameraToRoom(room.id);
                      if (!unlocked) {
                        showToast(room.unlockRequirementText);
                      } else {
                        void selectActiveRoom(room.id);
                      }
                      setActiveModal('none');
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.98] ${
                      selected
                        ? 'border-[#F6D28B] bg-[#F6D28B]/15'
                        : unlocked
                        ? 'border-white/10 bg-black/35'
                        : 'border-white/5 bg-black/20 opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-[#F6D28B]">
                          #{room.order}
                        </span>
                        <span className="truncate text-sm font-black text-white">
                          {room.title}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--aura-muted)]">
                        {unlocked
                          ? `Отремонтировано: ${doneCount}/${room.slots.length}`
                          : room.unlockRequirementText}
                      </p>
                    </div>

                    {unlocked ? (
                      <CheckCircle2
                        className={`h-5 w-5 shrink-0 ${
                          selected ? 'text-[#F6D28B]' : 'text-emerald-400'
                        }`}
                      />
                    ) : (
                      <Lock className="h-4 w-4 shrink-0 text-[var(--aura-muted)]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <GameProvider>
      <StarNestGame />
    </GameProvider>
  );
};

export default App;
