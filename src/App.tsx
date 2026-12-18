import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Palette, Plus, ZoomIn, ZoomOut } from 'lucide-react';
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
import { getRoomBlueprint } from './data/rooms';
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
    'none' | 'profile' | 'quests' | 'squad' | 'shop'
  >('none');
  const [shopTab, setShopTab] = useState<'coins' | 'stars'>('coins');
  const [renovateTarget, setRenovateTarget] =
    useState<RoomSlotBlueprint | null>(null);
  const [previewSlot, setPreviewSlot] = useState<{
    slotId: string;
    styleId: string;
  } | null>(null);
  const [focusSlotId, setFocusSlotId] = useState<string | null>(null);
  const [recentRenovatedSlotId, setRecentRenovatedSlotId] = useState<
    string | null
  >(null);
  const [zoomMode, setZoomMode] = useState<'overview' | 'closeup'>('overview');
  const [designMode, setDesignMode] = useState(false);
  const [activeVideoEpisode, setActiveVideoEpisode] = useState<{
    title: string;
    src: string;
  } | null>(null);

  useEffect(() => {
    soundEngine.initAutoUnlock();
  }, []);

  useEffect(() => {
    soundEngine.setSoundEnabled(profile.settings_json.sound);
    soundEngine.setMusicEnabled(profile.settings_json.music);
  }, [profile.settings_json.sound, profile.settings_json.music]);

  useEffect(() => {
    soundEngine.setIntroSuppressed(showSplash || Boolean(activeVideoEpisode));
  }, [showSplash, activeVideoEpisode]);

  useEffect(() => {
    soundEngine.setMusicScene(activeScreen === 'match3' ? 'match3' : 'cabin');
  }, [activeScreen]);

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
    setPreviewSlot(null);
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
    setPreviewSlot(null);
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
  const roomCompletedCount = activeRoomMeta.slots.filter((s) =>
    Boolean(activeRoomState?.slots_json?.[s.id]?.activeStyle)
  ).length;
  const roomRingPct = Math.round(
    (roomCompletedCount / Math.max(1, activeRoomMeta.slots.length)) * 100
  );
  const ringCircumference = 2 * Math.PI * 22;
  const ringDashOffset =
    ringCircumference - (Math.max(6, roomRingPct) / 100) * ringCircumference;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#090616]">
      {showSplash && (
        <SplashLoader
          soundAllowed={profile.settings_json.music || profile.settings_json.sound}
          onComplete={() => {
            setShowSplash(false);
            soundEngine.setIntroSuppressed(false);
            soundEngine.unlock();
          }}
        />
      )}

      {activeVideoEpisode && (
        <SplashLoader
          soundAllowed={profile.settings_json.music || profile.settings_json.sound}
          videoSrc={activeVideoEpisode.src}
          title={activeVideoEpisode.title}
          closable
          onComplete={() => {
            setActiveVideoEpisode(null);
            soundEngine.setIntroSuppressed(false);
            soundEngine.unlock();
          }}
        />
      )}

      {/* Fullscreen 3D Starlight Sanctuary Scene */}
      <LivingRoomScene
        room={activeRoomMeta}
        roomState={activeRoomState}
        playerStars={profile.stars}
        isAdmin={isAdmin}
        hapticsEnabled={profile.settings_json.haptics}
        focusSlotId={focusSlotId}
        previewSlot={previewSlot}
        recentRenovatedSlotId={recentRenovatedSlotId}
        zoomMode={zoomMode}
        designMode={designMode}
        onZoomModeChange={setZoomMode}
        onSelectSlot={(slot) => {
          setFocusSlotId(slot.id);
          setRenovateTarget(slot);
        }}
      />

      {/* Sleek 2026 Cosmic Neon-Glass Top HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 mx-auto flex max-w-[480px] items-start justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        {/* Left Avatar with Neon Progress Ring + Glass Medallions */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              hapticImpact('light', profile.settings_json.haptics);
              setActiveModal('profile');
            }}
            aria-label="Открыть профиль"
            className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#161036]/80 shadow-[0_8px_24px_rgba(4,2,16,0.72)] backdrop-blur-xl transition-transform active:scale-90"
          >
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              viewBox="0 0 48 48"
            >
              <circle
                cx="24"
                cy="24"
                r="22"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="2.6"
              />
              <circle
                cx="24"
                cy="24"
                r="22"
                fill="none"
                stroke="url(#hudRingGrad)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
              />
              <defs>
                <linearGradient id="hudRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#A78BFA" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
            </svg>
            {user?.photo_url ? (
              <img
                src={user.photo_url}
                alt={displayName}
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : (
              <span className="text-sm font-bold text-white">
                {initials || 'SN'}
              </span>
            )}
            <span className="absolute -bottom-1.5 rounded-full border border-violet-300/40 bg-gradient-to-r from-violet-600 to-fuchsia-600 px-1.5 py-[1px] text-[9px] font-bold leading-none text-white shadow-[0_0_10px_rgba(139,92,246,0.7)]">
              Ур.{profile.current_level}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              hapticImpact('light', profile.settings_json.haptics);
              setActiveModal('squad');
            }}
            aria-label="Открыть отряд"
            className="playrix-hud-pill flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-90"
          >
            <img
              src="/assets/ui/icon_squad.png"
              alt="Экипаж"
              className="h-6 w-6 object-contain"
            />
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              hapticImpact('light', profile.settings_json.haptics);
              setZoomMode((cur) => (cur === 'overview' ? 'closeup' : 'overview'));
            }}
            aria-label={
              zoomMode === 'overview' ? 'Приблизить зал' : 'Отдалить зал'
            }
            className="playrix-hud-pill flex h-10 w-10 items-center justify-center rounded-full text-violet-100 transition-transform active:scale-90"
          >
            {zoomMode === 'overview' ? (
              <ZoomIn className="h-4 w-4 stroke-[2.2]" />
            ) : (
              <ZoomOut className="h-4 w-4 stroke-[2.2]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              hapticImpact('light', profile.settings_json.haptics);
              setDesignMode((cur) => !cur);
            }}
            aria-label="Режим дизайна"
            className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all active:scale-90 ${
              designMode
                ? 'border-violet-300/80 bg-violet-600/90 text-white shadow-[0_0_18px_rgba(168,85,247,0.85)]'
                : 'playrix-hud-pill text-violet-100'
            }`}
          >
            <Palette className="h-4 w-4 stroke-[2.2]" />
          </button>
        </div>

        {/* Right Sleek Frosted Resource Capsules */}
        <div className="pointer-events-auto flex items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              setShopTab('coins');
              setActiveModal('shop');
            }}
            className="playrix-hud-pill flex items-center gap-1 rounded-full py-1.5 pl-2.5 pr-1.5 text-xs font-bold text-white transition-transform active:scale-95"
          >
            <img
              src="/assets/ui/icon_heart.png"
              alt="Жизни"
              className="h-4 w-4 shrink-0 object-contain"
            />
            <span>{profile.lives}</span>
            {nextLifeCountdown && (
              <span className="text-[9px] font-semibold text-rose-200">
                {nextLifeCountdown}
              </span>
            )}
            <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-violet-500/80 text-white">
              <Plus className="h-2.5 w-2.5 stroke-[3]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              setShopTab('coins');
              setActiveModal('shop');
            }}
            className="playrix-hud-pill flex items-center gap-1 rounded-full py-1.5 pl-2.5 pr-1.5 text-xs font-bold text-white transition-transform active:scale-95"
          >
            <img
              src="/assets/ui/icon_coin.png"
              alt="Монеты"
              className="h-4 w-4 shrink-0 object-contain"
            />
            <span>{profile.coins}</span>
            <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-violet-500/80 text-white">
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
            className="playrix-hud-pill flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-amber-200 transition-transform active:scale-95"
          >
            <img
              src="/assets/ui/icon_star.png"
              alt="Звёзды"
              className="h-4 w-4 shrink-0 object-contain"
            />
            <span>{profile.stars}</span>
          </button>
        </div>
      </header>

      {/* Design Mode Helper Pill */}
      {designMode && !renovateTarget && !toastMsg && (
        <div className="pointer-events-none fixed inset-x-0 top-[76px] z-30 flex justify-center px-3">
          <div className="playrix-hud-pill pointer-events-auto flex items-center gap-2 rounded-full py-1 pl-3.5 pr-1.5 text-[11px] font-semibold text-violet-100">
            <span>Режим дизайна · Нажмите на любую зону</span>
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setDesignMode(false);
              }}
              className="rounded-full bg-violet-500/80 px-2.5 py-0.5 text-[10px] font-bold text-white active:scale-95"
            >
              Готово
            </button>
          </div>
        </div>
      )}

      {/* Error / Info Toast */}
      {toastMsg && (
        <div className="pointer-events-none fixed inset-x-0 top-[76px] z-30 flex justify-center px-4">
          <div className="playrix-hud-pill rounded-full px-4 py-1.5 text-center text-xs font-semibold text-white">
            {toastMsg}
          </div>
        </div>
      )}

      {/* Sleek Floating Cosmic Glass Bottom Dock (Reference-inspired Continue > CTA) */}
      {!renovateTarget && (
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[480px] px-3 pb-[max(14px,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto flex items-center justify-between gap-2 rounded-[26px] border border-white/12 bg-[#161036]/78 p-2 shadow-[0_18px_48px_rgba(4,2,16,0.78),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl">
            <div className="flex items-center gap-2">
              {/* Quests / Map Glass Tile */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.play('ui_click');
                    hapticImpact('light', profile.settings_json.haptics);
                    setActiveModal('quests');
                  }}
                  className="playrix-square-btn flex h-[56px] w-[62px] flex-col items-center justify-center gap-0.5 text-violet-50"
                >
                  <img
                    src="/assets/ui/icon_quests.png"
                    alt="Задания"
                    className="h-6 w-6 object-contain"
                  />
                  <span className="text-[9.5px] font-semibold leading-none text-violet-100">
                    Задания
                  </span>
                </button>
                {affordableQuestsCount > 0 && (
                  <span className="pointer-events-none absolute -right-1 -top-1 z-10 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-violet-200/60 bg-gradient-to-r from-violet-500 to-fuchsia-500 px-1 text-[10px] font-bold text-white shadow-[0_0_12px_rgba(168,85,247,0.85)]">
                    {affordableQuestsCount}
                  </span>
                )}
              </div>

              {/* Shop Glass Tile */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play('ui_click');
                  hapticImpact('light', profile.settings_json.haptics);
                  setShopTab('coins');
                  setActiveModal('shop');
                }}
                className="playrix-square-btn flex h-[56px] w-[60px] flex-col items-center justify-center gap-0.5 text-violet-50"
              >
                <img
                  src="/assets/ui/icon_coin.png"
                  alt="Магазин"
                  className="h-6 w-6 object-contain"
                />
                <span className="text-[9.5px] font-semibold leading-none text-violet-100">
                  Магазин
                </span>
              </button>
            </div>

            {/* Primary Glowing Violet Pill CTA (like Continue > in reference) */}
            <button
              type="button"
              disabled={launchBusy}
              onClick={() => void handlePlayCurrentLevel(profile.current_level)}
              className="playrix-btn-violet flex h-[56px] flex-1 items-center justify-between gap-2 px-4 disabled:opacity-65"
            >
              <div className="min-w-0 text-left">
                <p className="text-[10px] font-semibold text-violet-100/85">
                  {launchBusy ? 'Запуск...' : `Уровень ${profile.current_level}`}
                </p>
                <p className="truncate text-[15px] font-bold leading-tight text-white">
                  Играть
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <span className="inline-flex items-center gap-0.5 rounded-full bg-white/18 px-2 py-0.5 text-[11px] font-bold text-white">
                  +{nextLevelMeta.rewardStars}
                  <img
                    src="/assets/ui/icon_star.png"
                    alt="★"
                    className="h-3 w-3 object-contain"
                  />
                </span>
                <ChevronRight className="h-5 w-5 stroke-[2.6] text-white" />
              </div>
            </button>
          </div>
        </footer>
      )}

      {/* Floating Gardenscapes Furniture Picker */}
      {renovateTarget && (
        <RenovateSheet
          roomId={activeRoomMeta.id}
          slot={renovateTarget}
          slotState={activeRoomState?.slots_json?.[renovateTarget.id]}
          playerStars={profile.stars}
          isAdmin={isAdmin}
          onPreviewStyle={(styleId) =>
            setPreviewSlot({ slotId: renovateTarget.id, styleId })
          }
          onApplyStyle={handleApplyStyle}
          onNeedStars={() => void handlePlayCurrentLevel(profile.current_level)}
          onClose={() => {
            setRenovateTarget(null);
            setPreviewSlot(null);
          }}
        />
      )}

      {/* Warm Parchment Playrix Modals */}
      {activeModal === 'shop' && (
        <ShopModal
          initialTab={shopTab}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'profile' && (
        <ProfileModal onClose={() => setActiveModal('none')} />
      )}

      {activeModal === 'quests' && (
        <StoryQuestsModal
          room={activeRoomMeta}
          roomState={activeRoomState}
          allRoomsState={rooms}
          playerStars={profile.stars}
          currentLevel={profile.current_level}
          isAdmin={isAdmin}
          onSelectSlotToRenovate={(slot) => {
            soundEngine.play('ui_click');
            setActiveModal('none');
            setFocusSlotId(slot.id);
            setRenovateTarget(slot);
          }}
          onSelectRoom={(roomId) => {
            void selectActiveRoom(roomId);
            setActiveModal('none');
          }}
          onPlayLevel={(lvl) => void handlePlayCurrentLevel(lvl)}
          onPlayMatch3={() => void handlePlayCurrentLevel(profile.current_level)}
          onWatchEpisode={(ep) => {
            soundEngine.play('ui_click');
            setActiveModal('none');
            setActiveVideoEpisode(ep);
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'squad' && (
        <SquadRosterCard onClose={() => setActiveModal('none')} />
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
