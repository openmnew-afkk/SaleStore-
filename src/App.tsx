import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Map as MapIcon,
  Palette,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AdventureMapScreen } from './components/AdventureMapScreen';
import { ChestUnlockModal } from './components/ChestUnlockModal';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LivingRoomScene } from './components/LivingRoomScene';
import { Match3Screen } from './components/Match3Screen';
import { ProfileModal } from './components/ProfileModal';
import { RenovateSheet } from './components/RenovateSheet';
import { ShopModal } from './components/ShopModal';
import { SplashLoader } from './components/SplashLoader';
import { StarPassModal } from './components/StarPassModal';
import { StoryQuestsModal } from './components/StoryQuestsModal';
import { GameProvider, useGame } from './context/GameContext';
import { getRoomBlueprint, MANSION_ROOMS } from './data/rooms';
import { soundEngine } from './game/soundEngine';
import {
  canClaimDaily,
  CHEST_REWARD,
  countClaimablePassRewards,
  getTodayDateKey,
  loadRetentionState,
  saveRetentionState,
  STAR_PASS_PRICE_COINS,
  STAR_PASS_TIERS,
  type RetentionState,
  type RewardPayload,
} from './lib/retentionState';
import { hapticImpact, hapticNotification } from './lib/telegram';
import type { RoomSlotBlueprint } from './types/game';

const StarNestGame: React.FC = () => {
  const {
    user,
    profile,
    rooms,
    selectActiveRoom,
    startLevel,
    renovateSlot,
    grantReward,
  } = useGame();

  const userKey = String(user?.telegram_id || user?.id || 'guest');

  const [showSplash, setShowSplash] = useState(true);
  const [activeScreen, setActiveScreen] = useState<'home' | 'match3'>('home');
  const [homeView, setHomeView] = useState<'map' | 'base'>('map');
  const [playingLevel, setPlayingLevel] = useState<number>(profile.current_level);
  const [launchBusy, setLaunchBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [viewedRoomId, setViewedRoomId] = useState<string>(profile.active_room_id);
  const [roomTransitionDir, setRoomTransitionDir] = useState<-1 | 0 | 1>(0);

  const [activeModal, setActiveModal] = useState<
    'none' | 'profile' | 'quests' | 'league' | 'shop' | 'daily' | 'pass' | 'chest'
  >('none');
  const [profileTab, setProfileTab] = useState<'profile' | 'settings'>('profile');
  const [questsTab, setQuestsTab] = useState<'tasks' | 'map' | 'levels' | 'stories'>('tasks');
  const [shopTab, setShopTab] = useState<'coins' | 'stars'>('stars');
  const [renovateTarget, setRenovateTarget] = useState<RoomSlotBlueprint | null>(null);
  const [previewSlot, setPreviewSlot] = useState<{ slotId: string; styleId: string } | null>(null);
  const [focusSlotId, setFocusSlotId] = useState<string | null>(null);
  const [recentRenovatedSlotId, setRecentRenovatedSlotId] = useState<string | null>(null);
  const [zoomMode, setZoomMode] = useState<'overview' | 'closeup'>('overview');
  const [designMode, setDesignMode] = useState(false);
  const [activeVideoEpisode, setActiveVideoEpisode] = useState<{ title: string; src: string } | null>(null);

  const [retention, setRetention] = useState<RetentionState>(() =>
    loadRetentionState(userKey)
  );

  useEffect(() => {
    setViewedRoomId(profile.active_room_id);
  }, [profile.active_room_id]);

  useEffect(() => {
    setRetention(loadRetentionState(userKey));
  }, [userKey]);

  const updateRetention = (updater: (prev: RetentionState) => RetentionState) => {
    setRetention((prev) => {
      const next = updater(prev);
      saveRetentionState(userKey, next);
      return next;
    });
  };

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
    }, 3000);
  };

  const isAdmin = user?.role === 'admin';
  const viewedRoomIdx = Math.max(0, MANSION_ROOMS.findIndex((r) => r.id === viewedRoomId));
  const viewedRoomMeta = getRoomBlueprint(viewedRoomId);
  const viewedRoomState = rooms.find((r) => r.room_id === viewedRoomMeta.id);
  const isViewedRoomLocked =
    !isAdmin && viewedRoomMeta.order > 1 && !viewedRoomState?.unlocked;
  const prevRoomMeta = viewedRoomIdx > 0 ? MANSION_ROOMS[viewedRoomIdx - 1] : null;
  const nextRoomMeta =
    viewedRoomIdx < MANSION_ROOMS.length - 1 ? MANSION_ROOMS[viewedRoomIdx + 1] : null;

  const affordableQuestsCount = useMemo(() => {
    const slotsMap = viewedRoomState?.slots_json || {};
    if (isViewedRoomLocked) return 0;
    return viewedRoomMeta.slots.filter((slot) => {
      const done = Boolean(slotsMap[slot.id]?.activeStyle);
      if (done) return false;
      return isAdmin || profile.stars >= slot.styles[0].costStars;
    }).length;
  }, [viewedRoomMeta.slots, viewedRoomState?.slots_json, isAdmin, isViewedRoomLocked, profile.stars]);

  const handleNavigateRoom = (dir: -1 | 1) => {
    const nextIdx = viewedRoomIdx + dir;
    if (nextIdx < 0 || nextIdx >= MANSION_ROOMS.length) return;
    const targetRoom = MANSION_ROOMS[nextIdx];
    const targetState = rooms.find((r) => r.room_id === targetRoom.id);
    const unlocked = isAdmin || targetRoom.order === 1 || Boolean(targetState?.unlocked);
    soundEngine.unlock();
    soundEngine.play('swap');
    hapticImpact('light', profile.settings_json.haptics);
    setRoomTransitionDir(dir);
    setRenovateTarget(null);
    setPreviewSlot(null);
    setDesignMode(false);
    setViewedRoomId(targetRoom.id);
    if (unlocked) void selectActiveRoom(targetRoom.id);
  };

  const handleJumpToRoomId = (roomId: string) => {
    const targetIdx = MANSION_ROOMS.findIndex((r) => r.id === roomId);
    if (targetIdx < 0) return;
    const dir: -1 | 0 | 1 = targetIdx > viewedRoomIdx ? 1 : targetIdx < viewedRoomIdx ? -1 : 0;
    const targetRoom = MANSION_ROOMS[targetIdx];
    const targetState = rooms.find((r) => r.room_id === roomId);
    const unlocked = isAdmin || targetRoom.order === 1 || Boolean(targetState?.unlocked);
    soundEngine.play('swap');
    setRoomTransitionDir(dir);
    setActiveModal('none');
    setHomeView('base');
    setRenovateTarget(null);
    setPreviewSlot(null);
    setViewedRoomId(roomId);
    if (unlocked) void selectActiveRoom(roomId);
  };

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
      showToast(res.error || 'Недостаточно жизней. Загляни в Магазин!');
      return;
    }

    setActiveModal('none');
    setRenovateTarget(null);
    setPreviewSlot(null);
    setDesignMode(false);
    setPlayingLevel(levelNum);
    setActiveScreen('match3');
  };

  const handleLevelOutcome = (won: boolean) => {
    updateRetention((prev) => {
      if (won) {
        const nextChest = Math.min(3, prev.chestWins + 1);
        const earnedSpin = nextChest === 3 && prev.chestWins < 3 ? 1 : 0;
        return {
          ...prev,
          winStreak: prev.winStreak + 1,
          chestWins: nextChest,
          freeSpins: Math.min(9, prev.freeSpins + earnedSpin),
          passXp: prev.passXp + 1,
        };
      }
      return { ...prev, winStreak: 0 };
    });
  };

  const handleActivatePass = () => {
    if (retention.passPremium) return;
    if (isAdmin) {
      updateRetention((prev) => ({ ...prev, passPremium: true }));
      hapticNotification('success', profile.settings_json.haptics);
      showToast('STAR PASS VIP активирован (ADMIN)!');
      return;
    }
    if (profile.coins < STAR_PASS_PRICE_COINS) {
      showToast(`Нужно ${STAR_PASS_PRICE_COINS} монет (у вас ${profile.coins}).`);
      return;
    }
    grantReward({ coins: -STAR_PASS_PRICE_COINS });
    updateRetention((prev) => ({ ...prev, passPremium: true }));
    hapticNotification('success', profile.settings_json.haptics);
    showToast('STAR PASS VIP активирован! Забирайте золотые награды!');
  };

  const handleClaimPassTier = (tier: number, track: 'free' | 'premium', reward: RewardPayload) => {
    grantReward(reward);
    updateRetention((prev) => {
      if (track === 'free') {
        if (prev.claimedFreeTiers.includes(tier)) return prev;
        return { ...prev, claimedFreeTiers: [...prev.claimedFreeTiers, tier] };
      }
      if (prev.claimedPremiumTiers.includes(tier)) return prev;
      return { ...prev, claimedPremiumTiers: [...prev.claimedPremiumTiers, tier] };
    });
    hapticNotification('success', profile.settings_json.haptics);
    showToast(`Награда уровня ${tier} получена!`);
  };

  const handleClaimAllPassRewards = () => {
    const agg: RewardPayload = {};
    const nextFree = [...retention.claimedFreeTiers];
    const nextPrem = [...retention.claimedPremiumTiers];
    let claimedAny = 0;
    const merge = (r: RewardPayload) => {
      if (r.coins) agg.coins = (agg.coins || 0) + r.coins;
      if (r.stars) agg.stars = (agg.stars || 0) + r.stars;
      if (r.hammer) agg.hammer = (agg.hammer || 0) + r.hammer;
      if (r.glove) agg.glove = (agg.glove || 0) + r.glove;
      if (r.shuffle) agg.shuffle = (agg.shuffle || 0) + r.shuffle;
      if (r.refillLives) agg.refillLives = true;
    };
    for (const t of STAR_PASS_TIERS) {
      if (retention.passXp < t.xpRequired) continue;
      if (!nextFree.includes(t.tier)) {
        nextFree.push(t.tier);
        merge(t.free.reward);
        claimedAny += 1;
      }
      if (retention.passPremium && !nextPrem.includes(t.tier)) {
        nextPrem.push(t.tier);
        merge(t.premium.reward);
        claimedAny += 1;
      }
    }
    if (claimedAny === 0) return;
    grantReward(agg);
    updateRetention((prev) => ({
      ...prev,
      claimedFreeTiers: nextFree,
      claimedPremiumTiers: nextPrem,
    }));
    hapticNotification('success', profile.settings_json.haptics);
    showToast(`Получено наград STAR PASS: ${claimedAny}!`);
  };

  const handleOpenChest = () => {
    if (retention.chestWins < 3) return;
    grantReward(CHEST_REWARD);
    updateRetention((prev) => ({
      ...prev,
      chestWins: 0,
      freeSpins: Math.min(9, prev.freeSpins + 1),
    }));
    hapticNotification('success', profile.settings_json.haptics);
    showToast('Сундук открыт: +250 монет, +1 ★, +1 Молоток и +1 Спин!');
  };

  const handleClaimDaily = (reward: RewardPayload) => {
    grantReward(reward);
    updateRetention((prev) => ({
      ...prev,
      dailyDayIndex: (prev.dailyDayIndex + 1) % 7,
      lastDailyClaimDate: getTodayDateKey(),
    }));
  };

  const handleConsumeSpin = (reward: RewardPayload) => {
    grantReward(reward);
    updateRetention((prev) => ({
      ...prev,
      freeSpins: Math.max(0, prev.freeSpins - 1),
    }));
  };

  const handleApplyStyle = async (styleId: string, costStars: number) => {
    if (!renovateTarget || isViewedRoomLocked) return;
    const slotId = renovateTarget.id;
    const res = await renovateSlot({
      roomId: viewedRoomMeta.id,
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
    updateRetention((prev) => ({ ...prev, passXp: prev.passXp + 1 }));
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
        winStreak={retention.winStreak}
        chestWins={retention.chestWins}
        onLevelOutcome={handleLevelOutcome}
        onExitToLobby={() => setActiveScreen('home')}
        onSwitchLevel={(nextNum) => setPlayingLevel(nextNum)}
      />
    );
  }

  const dailyReady = canClaimDaily(retention);
  const giftAlert = dailyReady || retention.freeSpins > 0;
  const chestReady = retention.chestWins >= 3;
  const passReadyCount = countClaimablePassRewards(retention);
  const showTopChrome = activeModal === 'none' && !renovateTarget;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#090B22]">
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

      {/* === PRIMARY HOME WORLD: Cartoon Saga Map OR Living 3D Sanctuary ("До и После") === */}
      {homeView === 'map' ? (
        <AdventureMapScreen
          currentLevel={profile.current_level}
          isAdmin={isAdmin}
          giftAlert={giftAlert}
          onPlayLevel={(lvl) => void handlePlayCurrentLevel(lvl)}
          onOpenDaily={() => setActiveModal('daily')}
          onSwitchToBase={() => setHomeView('base')}
        />
      ) : (
        <>
          <LivingRoomScene
            room={viewedRoomMeta}
            roomState={viewedRoomState}
            playerStars={profile.stars}
            isAdmin={isAdmin}
            hapticsEnabled={profile.settings_json.haptics}
            focusSlotId={focusSlotId}
            previewSlot={previewSlot}
            recentRenovatedSlotId={recentRenovatedSlotId}
            zoomMode={zoomMode}
            designMode={designMode}
            transitionDir={roomTransitionDir}
            isLockedPreview={isViewedRoomLocked}
            onEdgeSwipe={handleNavigateRoom}
            onZoomModeChange={setZoomMode}
            onSelectSlot={(slot) => {
              if (isViewedRoomLocked) {
                showToast(viewedRoomMeta.unlockRequirementText);
                return;
              }
              setFocusSlotId(slot.id);
              setRenovateTarget(slot);
            }}
          />

          {/* Base Room Arrows */}
          {showTopChrome && (
            <>
              {prevRoomMeta && (
                <button
                  type="button"
                  onClick={() => handleNavigateRoom(-1)}
                  aria-label="Предыдущая комната"
                  className="sn-circle-btn sn-circle-teal fixed left-2 top-1/2 z-20 h-9 w-9 -translate-y-1/2"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {nextRoomMeta && (
                <button
                  type="button"
                  onClick={() => handleNavigateRoom(1)}
                  aria-label="Следующая комната"
                  className="sn-circle-btn sn-circle-teal fixed right-2 top-1/2 z-20 h-9 w-9 -translate-y-1/2"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </>
          )}

          {/* Base Sub-Row Controls (Back to Map | Room Name | Zoom & Design) */}
          {showTopChrome && (
            <div
              style={{ top: 'calc(var(--app-safe-top) + 56px)' }}
              className="pointer-events-none fixed inset-x-0 z-20 mx-auto flex max-w-[480px] items-center justify-between gap-2 px-3"
            >
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('ui_click');
                  setHomeView('map');
                }}
                className="sn-hud-pill pointer-events-auto h-8 gap-1 px-2.5"
              >
                <MapIcon className="h-3.5 w-3.5 text-amber-200" />
                <span className="text-[10px] font-black text-white">Карта</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.play('ui_click');
                  setQuestsTab('tasks');
                  setActiveModal('quests');
                }}
                className="sn-hud-pill pointer-events-auto h-8 gap-1.5 px-3"
              >
                <span className="max-w-[110px] truncate text-[10px] font-black text-amber-200">
                  {viewedRoomMeta.title.split(' ')[1] || viewedRoomMeta.title}
                </span>
                {affordableQuestsCount > 0 && (
                  <span className="rounded-full bg-emerald-400 px-1.5 text-[8.5px] font-black text-[#052e16]">
                    {affordableQuestsCount}
                  </span>
                )}
              </button>

              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('ui_click');
                    setZoomMode((c) => (c === 'overview' ? 'closeup' : 'overview'));
                  }}
                  aria-label="Масштаб"
                  className="sn-circle-btn sn-circle-teal h-8 w-8"
                >
                  {zoomMode === 'overview' ? (
                    <ZoomIn className="h-3.5 w-3.5" />
                  ) : (
                    <ZoomOut className="h-3.5 w-3.5" />
                  )}
                </button>
                {!isViewedRoomLocked && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('ui_click');
                      setDesignMode((c) => !c);
                    }}
                    aria-label="Режим дизайна"
                    className={`sn-circle-btn h-8 w-8 ${
                      designMode ? 'sn-circle-purple ring-2 ring-amber-200' : 'sn-circle-teal'
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Locked Room Preview Banner */}
          {isViewedRoomLocked && showTopChrome && (
            <div
              style={{ bottom: 'calc(var(--app-safe-bottom) + 86px)' }}
              className="fixed inset-x-0 z-20 flex justify-center px-4"
            >
              <div className="sn-window flex max-w-[380px] items-center gap-2.5 px-3.5 py-2">
                <Lock className="h-4 w-4 shrink-0 text-amber-300" />
                <p className="min-w-0 flex-1 text-[10.5px] font-bold text-cyan-50">
                  {viewedRoomMeta.unlockRequirementText}
                </p>
                <button
                  type="button"
                  onClick={() => handleJumpToRoomId('living_room')}
                  className="sn-btn-gold shrink-0 px-3 py-1 text-[10px]"
                >
                  На базу
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* === PHOTO 3 TOP HEADER BAR (Hidden cleanly when any modal is open!) === */}
      {showTopChrome && (
        <header
          style={{ paddingTop: 'var(--app-safe-top)' }}
          className="sn-top-bar fixed inset-x-0 top-0 z-20 mx-auto max-w-[480px] px-2.5 pb-2"
        >
          <div className="flex items-center justify-between gap-1.5">
            {/* Lives */}
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setShopTab('coins');
                setActiveModal('shop');
              }}
              className="sn-hud-pill"
            >
              <img src="/assets/ui/icon_heart.png" alt="Жизни" className="h-5 w-5 object-contain" />
              <span className="text-[11px] font-black text-white">{profile.lives}/5</span>
              <span className="hud-plus-dot h-4 w-4 text-[11px] ml-0.5">+</span>
            </button>

            {/* Coins */}
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setShopTab('coins');
                setActiveModal('shop');
              }}
              className="sn-hud-pill"
            >
              <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-5 w-5 object-contain" />
              <span className="text-[11px] font-black text-white">
                {profile.coins.toLocaleString('ru-RU')}
              </span>
              <span className="hud-plus-dot h-4 w-4 text-[11px] ml-0.5">+</span>
            </button>

            {/* Stars */}
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setShopTab('stars');
                setActiveModal('shop');
              }}
              className="sn-hud-pill pr-2"
            >
              <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-5 w-5 object-contain" />
              <span className="text-[11px] font-black text-amber-200">{profile.stars}</span>
            </button>

            {/* Chest Progress Button */}
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setActiveModal('chest');
              }}
              className={`sn-hud-pill pr-2 ${
                chestReady ? 'animate-pulse border-[#FFE684] shadow-[0_0_12px_rgba(250,204,21,0.7)]' : ''
              }`}
            >
              <img src="/assets/ui/shop_chest.png" alt="Сундук" className="h-5 w-5 object-contain" />
              <span className="text-[10.5px] font-black text-amber-200">
                {chestReady ? '!' : `${retention.chestWins}/3`}
              </span>
            </button>

            {/* Settings Gear Button */}
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setProfileTab('settings');
                setActiveModal('profile');
              }}
              aria-label="Настройки и профиль"
              className="sn-circle-btn sn-circle-teal h-8 w-8 shrink-0"
            >
              <img src="/assets/ui/icon_settings.png" alt="Настройки" className="h-5 w-5 object-contain" />
            </button>
          </div>
        </header>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div
          style={{ top: 'calc(var(--app-safe-top) + 96px)' }}
          className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
        >
          <div className="sn-header-plaque py-1.5 px-4 text-center text-xs font-extrabold text-amber-100">
            {toastMsg}
          </div>
        </div>
      )}

      {/* === EXACT PHOTO 1 WINGED GOLD BOTTOM NAVIGATION BAR === */}
      {!renovateTarget && (
        <footer
          style={{ paddingBottom: 'var(--app-safe-bottom)' }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] px-2.5"
        >
          <nav className="sn-bottom-dock pointer-events-auto relative grid grid-cols-5 items-stretch">
            {/* 1. Shop */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setActiveModal((cur) => (cur === 'shop' ? 'none' : 'shop'));
              }}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 transition-transform active:scale-90 ${
                activeModal === 'shop' ? 'bg-amber-400/15' : ''
              }`}
            >
              <img src="/assets/ui/nav_shop.png" alt="Магазин" className="h-7 w-7 object-contain drop-shadow" />
              <span className="text-[9.5px] font-black uppercase tracking-tight text-amber-200">
                Магазин
              </span>
            </button>

            {/* 2. Map / Quests */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setQuestsTab('tasks');
                setActiveModal((cur) => (cur === 'quests' ? 'none' : 'quests'));
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 transition-transform active:scale-90 ${
                activeModal === 'quests' ? 'bg-cyan-400/15' : ''
              }`}
            >
              <img src="/assets/ui/nav_map.png" alt="Задания" className="h-7 w-7 object-contain drop-shadow" />
              <span className="text-[9.5px] font-black uppercase tracking-tight text-amber-200">
                Миссии
              </span>
              {affordableQuestsCount > 0 && (
                <span className="absolute right-2 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[8.5px] font-black text-white shadow">
                  {affordableQuestsCount}
                </span>
              )}
            </button>

            {/* 3. Protruding Center Golden Star CTA: HOME / PLAY */}
            <button
              type="button"
              disabled={launchBusy}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                if (activeModal !== 'none') {
                  setActiveModal('none');
                  return;
                }
                void handlePlayCurrentLevel(profile.current_level);
              }}
              className="sn-home-star-tab relative flex flex-col items-center justify-end pb-1.5 transition-transform active:scale-95"
            >
              <img
                src="/assets/ui/nav_home_star.png"
                alt="Играть"
                className="pointer-events-none absolute -top-6 h-14 w-14 object-contain drop-shadow-[0_0_18px_rgba(250,204,21,0.75)]"
              />
              <span className="sn-gold-text mt-8 text-[10px] font-black uppercase tracking-wide leading-none">
                {activeModal !== 'none' ? 'ДОМ' : `УР. ${profile.current_level}`}
              </span>
            </button>

            {/* 4. Clans / Leaderboard + Crew */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setActiveModal((cur) => (cur === 'league' ? 'none' : 'league'));
              }}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 transition-transform active:scale-90 ${
                activeModal === 'league' ? 'bg-violet-400/20' : ''
              }`}
            >
              <img src="/assets/ui/nav_clans.png" alt="Лига" className="h-7 w-7 object-contain drop-shadow" />
              <span className="text-[9.5px] font-black uppercase tracking-tight text-amber-200">
                Лига
              </span>
            </button>

            {/* 5. Star Pass */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setActiveModal((cur) => (cur === 'pass' ? 'none' : 'pass'));
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 transition-transform active:scale-90 ${
                activeModal === 'pass' ? 'bg-amber-400/18' : ''
              }`}
            >
              <img src="/assets/ui/nav_pass.png" alt="Пропуск" className="h-7 w-7 object-contain drop-shadow" />
              <span className="text-[9.5px] font-black uppercase tracking-tight text-amber-200">
                Пропуск
              </span>
              {passReadyCount > 0 && (
                <span className="absolute right-2 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-400 px-1 text-[8.5px] font-black text-[#052e16] shadow">
                  {passReadyCount}
                </span>
              )}
            </button>
          </nav>
        </footer>
      )}

      {/* Floating Style Picker ("До и После") */}
      {renovateTarget && (
        <RenovateSheet
          roomId={viewedRoomMeta.id}
          slot={renovateTarget}
          slotState={viewedRoomState?.slots_json?.[renovateTarget.id]}
          playerStars={profile.stars}
          isAdmin={isAdmin}
          onPreviewStyle={(styleId) => setPreviewSlot({ slotId: renovateTarget.id, styleId })}
          onApplyStyle={handleApplyStyle}
          onNeedStars={() => void handlePlayCurrentLevel(profile.current_level)}
          onClose={() => {
            setRenovateTarget(null);
            setPreviewSlot(null);
          }}
        />
      )}

      {/* === MODALS === */}
      {activeModal === 'pass' && (
        <StarPassModal
          retention={retention}
          playerCoins={profile.coins}
          isAdmin={isAdmin}
          onActivatePass={handleActivatePass}
          onClaimTier={handleClaimPassTier}
          onClaimAll={handleClaimAllPassRewards}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'chest' && (
        <ChestUnlockModal
          chestWins={retention.chestWins}
          onOpenChest={handleOpenChest}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'daily' && (
        <DailyRewardsModal
          retention={retention}
          onClaimDaily={handleClaimDaily}
          onConsumeSpin={handleConsumeSpin}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'shop' && (
        <ShopModal initialTab={shopTab} onClose={() => setActiveModal('none')} />
      )}

      {activeModal === 'profile' && (
        <ProfileModal
          initialTab={profileTab}
          winStreak={retention.winStreak}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'league' && (
        <LeaderboardModal onClose={() => setActiveModal('none')} />
      )}

      {activeModal === 'quests' && (
        <StoryQuestsModal
          initialTab={questsTab}
          room={viewedRoomMeta}
          roomState={viewedRoomState}
          allRoomsState={rooms}
          playerStars={profile.stars}
          currentLevel={profile.current_level}
          passXp={retention.passXp}
          boostersTotal={
            (profile.boosters_json.hammer ?? 0) +
            (profile.boosters_json.glove ?? 0) +
            (profile.boosters_json.shuffle ?? 0)
          }
          isAdmin={isAdmin}
          onSelectSlotToRenovate={(slot) => {
            if (isViewedRoomLocked) {
              showToast(viewedRoomMeta.unlockRequirementText);
              return;
            }
            soundEngine.play('ui_click');
            setActiveModal('none');
            setHomeView('base');
            setFocusSlotId(slot.id);
            setRenovateTarget(slot);
          }}
          onSelectRoom={handleJumpToRoomId}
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
