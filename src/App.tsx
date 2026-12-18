import React, { useEffect, useMemo, useState } from 'react';
import { Play, Plus, ZoomIn, ZoomOut } from 'lucide-react';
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

  useEffect(() => {
    soundEngine.initAutoUnlock();
  }, []);

  useEffect(() => {
    soundEngine.setSoundEnabled(profile.settings_json.sound);
    soundEngine.setMusicEnabled(profile.settings_json.music);
  }, [profile.settings_json.sound, profile.settings_json.music]);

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

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0D0A1A]">
      {showSplash && <SplashLoader onComplete={() => setShowSplash(false)} />}

      {/* Fullscreen Close-Up 3D Living Cabin Scene */}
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
        onZoomModeChange={setZoomMode}
        onSelectSlot={(slot) => {
          setFocusSlotId(slot.id);
          setRenovateTarget(slot);
        }}
      />

      {/* Airy Gardenscapes Top HUD: Circular Avatar + Squad Left | 3 Resource Pills Right */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 mx-auto flex max-w-[480px] items-start justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))]">
        {/* Left Avatar Medallion + Squad Medallion */}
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
            className="relative flex h-12 w-12 items-center justify-center rounded-full border-[2.5px] border-[#F6D28B] bg-[#2D1F58] shadow-[0_4px_0_#140B30,0_8px_18px_rgba(0,0,0,0.55)] transition-transform active:scale-90"
          >
            {user?.photo_url ? (
              <img
                src={user.photo_url}
                alt={displayName}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <span className="text-sm font-black text-[#FFF8DB]">
                {initials || 'SN'}
              </span>
            )}
            <span className="absolute -bottom-1.5 rounded-full border border-[#FFF8DB] bg-[#F59E0B] px-1.5 py-[1px] text-[9px] font-black leading-none text-[#2C1603] shadow">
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
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#F6D28B]/80 bg-[#2D1F58]/95 shadow-[0_3px_0_#140B30] transition-transform active:scale-90"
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
              zoomMode === 'overview' ? 'Приблизить каюту' : 'Отдалить каюту'
            }
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#F6D28B]/75 bg-[#2D1F58]/95 text-[#FFF8DB] shadow-[0_3px_0_#140B30] transition-transform active:scale-90"
          >
            {zoomMode === 'overview' ? (
              <ZoomIn className="h-4 w-4 stroke-[2.6]" />
            ) : (
              <ZoomOut className="h-4 w-4 stroke-[2.6]" />
            )}
          </button>
        </div>

        {/* Right Compact Resource Capsules */}
        <div className="pointer-events-auto flex items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              setShopTab('coins');
              setActiveModal('shop');
            }}
            className="playrix-hud-pill flex items-center gap-1 rounded-full py-1 pl-2 pr-1 text-xs font-black text-white active:scale-95"
          >
            <img
              src="/assets/ui/icon_heart.png"
              alt="Жизни"
              className="h-4 w-4 shrink-0 object-contain"
            />
            <span className="playrix-text-outline">{profile.lives}</span>
            {nextLifeCountdown && (
              <span className="text-[9px] font-bold text-rose-200">
                {nextLifeCountdown}
              </span>
            )}
            <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
              <Plus className="h-2.5 w-2.5 stroke-[3.2]" />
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
            className="playrix-hud-pill flex items-center gap-1 rounded-full py-1 pl-2 pr-1 text-xs font-black text-white active:scale-95"
          >
            <img
              src="/assets/ui/icon_coin.png"
              alt="Монеты"
              className="h-4 w-4 shrink-0 object-contain"
            />
            <span className="playrix-text-outline">{profile.coins}</span>
            <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
              <Plus className="h-2.5 w-2.5 stroke-[3.2]" />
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
            className="playrix-hud-pill flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-black text-[#FFE885] active:scale-95"
          >
            <img
              src="/assets/ui/icon_star.png"
              alt="Звёзды"
              className="h-4 w-4 shrink-0 object-contain"
            />
            <span className="playrix-text-outline">{profile.stars}</span>
          </button>
        </div>
      </header>

      {/* Error / Info Toast */}
      {toastMsg && (
        <div className="pointer-events-none fixed inset-x-0 top-[76px] z-30 flex justify-center px-4">
          <div className="playrix-hud-pill rounded-full px-4 py-1.5 text-center text-xs font-extrabold text-white">
            {toastMsg}
          </div>
        </div>
      )}

      {/* Clean Gardenscapes Bottom Corner Controls: Quests + Shop Left | Big Play Right */}
      {!renovateTarget && (
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-[480px] items-end justify-between gap-3 px-3 pb-[max(14px,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto flex items-end gap-2">
            {/* Quests Tablet Square 3D Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play('ui_click');
                  hapticImpact('light', profile.settings_json.haptics);
                  setActiveModal('quests');
                }}
                className="playrix-square-btn flex h-[64px] w-[64px] flex-col items-center justify-center gap-0.5 pb-1 text-white"
              >
                <img
                  src="/assets/ui/icon_quests.png"
                  alt="Задания"
                  className="h-8 w-8 object-contain drop-shadow"
                />
                <span className="playrix-text-outline text-[9px] font-black leading-none">
                  Задания
                </span>
              </button>
              {affordableQuestsCount > 0 && (
                <span className="pointer-events-none absolute -right-1 -top-1 z-10 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-emerald-500 px-1 text-[10px] font-black text-white shadow-md">
                  {affordableQuestsCount}
                </span>
              )}
            </div>

            {/* Shop Square 3D Button */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                hapticImpact('light', profile.settings_json.haptics);
                setShopTab('coins');
                setActiveModal('shop');
              }}
              className="playrix-square-btn flex h-[58px] w-[58px] flex-col items-center justify-center gap-0.5 pb-1 text-white"
            >
              <img
                src="/assets/ui/icon_coin.png"
                alt="Магазин"
                className="h-7 w-7 object-contain drop-shadow"
              />
              <span className="playrix-text-outline text-[8.5px] font-black leading-none">
                Магазин
              </span>
            </button>
          </div>

          {/* Primary Play Level 3D CTA */}
          <button
            type="button"
            disabled={launchBusy}
            onClick={() => void handlePlayCurrentLevel(profile.current_level)}
            className="playrix-btn-green game-shimmer pointer-events-auto flex h-[66px] min-w-[182px] items-center justify-between gap-2 px-5 pb-1.5 disabled:opacity-65"
          >
            <div className="flex items-center gap-2 text-left">
              <Play className="h-5 w-5 shrink-0 fill-current drop-shadow" />
              <div>
                <p className="text-[9.5px] font-black uppercase tracking-wide opacity-95">
                  {launchBusy ? 'Запуск...' : 'Играть'}
                </p>
                <p className="text-[15px] font-black leading-tight">
                  Ур. {profile.current_level}
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-xl bg-black/25 px-2 py-1 text-xs font-black text-white">
              +{nextLevelMeta.rewardStars}
              <img
                src="/assets/ui/icon_star.png"
                alt="★"
                className="h-3.5 w-3.5 object-contain"
              />
            </span>
          </button>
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
          onPlayMatch3={() => void handlePlayCurrentLevel(profile.current_level)}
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
