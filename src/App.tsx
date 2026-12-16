import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Lock,
  Play,
  X,
} from 'lucide-react';
import { LivingRoomScene } from './components/LivingRoomScene';
import { Match3Screen } from './components/Match3Screen';
import { ProfileModal } from './components/ProfileModal';
import { RenovateSheet } from './components/RenovateSheet';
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
    'none' | 'profile' | 'quests' | 'squad' | 'rooms'
  >('none');
  const [renovateTarget, setRenovateTarget] =
    useState<RoomSlotBlueprint | null>(null);
  const [focusSlotId, setFocusSlotId] = useState<string | null>(null);
  const [recentRenovatedSlotId, setRecentRenovatedSlotId] = useState<
    string | null
  >(null);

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
    const slotId = renovateTarget.id;
    const res = await renovateSlot({
      roomId: activeRoomMeta.id,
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
    setRecentRenovatedSlotId(slotId);
    setRenovateTarget(null);
    window.setTimeout(() => {
      setRecentRenovatedSlotId((cur) => (cur === slotId ? null : cur));
    }, 1200);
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

      {/* Fullscreen Interactive 2.5D Living Room World */}
      <LivingRoomScene
        room={activeRoomMeta}
        roomState={activeRoomState}
        playerStars={profile.stars}
        isAdmin={isAdmin}
        hapticsEnabled={profile.settings_json.haptics}
        focusSlotId={focusSlotId}
        recentRenovatedSlotId={recentRenovatedSlotId}
        onSelectSlot={(slot) => {
          setFocusSlotId(slot.id);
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
          className="aura-card pointer-events-auto flex min-w-0 items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-3 transition-transform active:scale-95"
        >
          {user?.photo_url ? (
            <img
              src={user.photo_url}
              alt={displayName}
              className="h-9 w-9 shrink-0 rounded-xl object-cover ring-2 ring-[#F6D28B]/45"
            />
          ) : (
            <div className="aura-gold-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black">
              {initials || 'SN'}
            </div>
          )}

          <div className="min-w-0 text-left">
            <div className="flex items-center gap-1">
              <span className="max-w-[84px] truncate text-xs font-extrabold text-white">
                {displayName}
              </span>
              {isAdmin && <Crown className="h-3 w-3 shrink-0 text-[#F6D28B]" />}
            </div>
            <p className="truncate text-[10px] font-bold text-[#F6D28B]">
              {activeRoomMeta.title}
            </p>
          </div>
        </button>

        {/* Resources Strip */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
          <div className="game-pill flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold text-rose-200">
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
          </div>

          <div className="game-pill flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold text-[#F6D28B]">
            <img
              src="/assets/ui/icon_star.png"
              alt="Звёзды"
              className="h-4 w-4 shrink-0 object-contain drop-shadow"
            />
            <span>{profile.stars}</span>
          </div>

          <div className="game-pill flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold text-white">
            <img
              src="/assets/ui/icon_coin.png"
              alt="Монеты"
              className="h-4 w-4 shrink-0 object-contain drop-shadow"
            />
            <span>{profile.coins}</span>
          </div>
        </div>
      </header>

      {/* Subtle Room Interaction Hint / Error Toast */}
      {toastMsg && (
        <div className="pointer-events-none fixed inset-x-0 top-[76px] z-30 flex justify-center px-4">
          <div className="rounded-full border border-[#F6D28B]/40 bg-[#18102B]/90 px-4 py-1.5 text-center text-xs font-bold text-white shadow-xl backdrop-blur-md">
            {toastMsg}
          </div>
        </div>
      )}

      {/* Bottom Floating Game Dock */}
      {!renovateTarget && (
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-[480px] items-end justify-between gap-2 px-3 pb-[max(14px,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto flex items-center gap-2">
            {/* Quests / Story Tablet */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                hapticImpact('light', profile.settings_json.haptics);
                setActiveModal('quests');
              }}
              className="game-btn-dock relative flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-white"
            >
              <img
                src="/assets/ui/icon_quests.png"
                alt="Задания"
                className="h-7 w-7 object-contain drop-shadow"
              />
              <span className="text-[9px] font-extrabold leading-none">Задания</span>
              {affordableQuestsCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-black text-white shadow-lg ring-2 ring-[#0D0A1A]">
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
              className="game-btn-dock flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-white"
            >
              <img
                src="/assets/ui/icon_squad.png"
                alt="Команда"
                className="h-7 w-7 object-contain drop-shadow"
              />
              <span className="text-[9px] font-extrabold leading-none">Команда</span>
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
              className="game-btn-dock flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-white"
            >
              <img
                src="/assets/ui/icon_rooms.png"
                alt="Комнаты"
                className="h-7 w-7 object-contain drop-shadow"
              />
              <span className="text-[9px] font-extrabold leading-none">Комнаты</span>
            </button>
          </div>

          {/* Primary Play Level CTA */}
          <button
            type="button"
            disabled={launchBusy}
            onClick={() => void handlePlayCurrentLevel(profile.current_level)}
            className="game-btn-play pointer-events-auto flex h-14 flex-1 items-center justify-between rounded-2xl px-3.5 disabled:opacity-65"
          >
            <div className="flex items-center gap-2 text-left">
              <Play className="h-5 w-5 shrink-0 fill-current drop-shadow" />
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wide opacity-90">
                  {launchBusy ? 'Запуск...' : 'Три в ряд'}
                </p>
                <p className="text-sm font-black leading-tight drop-shadow">
                  Уровень {profile.current_level}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 rounded-xl bg-black/25 px-2 py-1 text-[11px] font-black text-white">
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
          slot={renovateTarget}
          slotState={activeRoomState?.slots_json?.[renovateTarget.id]}
          playerStars={profile.stars}
          isAdmin={isAdmin}
          onApplyStyle={handleApplyStyle}
          onNeedStars={() => void handlePlayCurrentLevel(profile.current_level)}
          onClose={() => setRenovateTarget(null)}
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
            setFocusSlotId(slot.id);
            setRenovateTarget(slot);
          }}
          onPlayMatch3={() => void handlePlayCurrentLevel(profile.current_level)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Squad / Pets / Guests Modal */}
      {activeModal === 'squad' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="relative max-h-[88dvh] w-full max-w-[420px] overflow-y-auto rounded-3xl no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              aria-label="Закрыть отряд"
              className="absolute right-3 top-3 z-20 rounded-full bg-black/70 p-2 text-white backdrop-blur-md active:scale-90"
            >
              <X className="h-4 w-4" />
            </button>
            <SquadRosterCard />
          </div>
        </div>
      )}

      {/* Rooms Switcher Modal */}
      {activeModal === 'rooms' && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 p-3 backdrop-blur-md sm:items-center">
          <div className="aura-card-gold relative w-full max-w-[420px] space-y-3 rounded-[30px] p-5">
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              aria-label="Закрыть комнаты"
              className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-white/80 active:scale-90"
            >
              <X className="h-4 w-4" />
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
                      if (!unlocked) {
                        showToast(room.unlockRequirementText);
                        return;
                      }
                      void selectActiveRoom(room.id);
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
