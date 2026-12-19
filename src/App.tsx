import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Flame,
  Lock,
  Palette,
  Play,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { LivingRoomScene } from './components/LivingRoomScene';
import { Match3Screen } from './components/Match3Screen';
import { ProfileModal } from './components/ProfileModal';
import { RenovateSheet } from './components/RenovateSheet';
import { ShopModal } from './components/ShopModal';
import { SplashLoader } from './components/SplashLoader';
import { SquadRosterCard } from './components/SquadRosterCard';
import { StarPassModal } from './components/StarPassModal';
import { StoryQuestsModal } from './components/StoryQuestsModal';
import { GameProvider, useGame } from './context/GameContext';
import { getLevelConfig } from './data/levels';
import { getRoomBlueprint, MANSION_ROOMS } from './data/rooms';
import { soundEngine } from './game/soundEngine';
import {
  canClaimDaily,
  CHEST_REWARD,
  countClaimablePassRewards,
  getTodayDateKey,
  loadRetentionState,
  saveRetentionState,
  STAR_PASS_PRICE_STARS,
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
  const [activeScreen, setActiveScreen] = useState<'room' | 'match3'>('room');
  const [playingLevel, setPlayingLevel] = useState<number>(profile.current_level);
  const [launchBusy, setLaunchBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [viewedRoomId, setViewedRoomId] = useState<string>(profile.active_room_id);
  const [roomTransitionDir, setRoomTransitionDir] = useState<-1 | 0 | 1>(0);

  const [activeModal, setActiveModal] = useState<
    'none' | 'profile' | 'quests' | 'squad' | 'shop' | 'daily' | 'pass'
  >('none');
  const [questsTab, setQuestsTab] = useState<'tasks' | 'map' | 'levels' | 'stories'>('tasks');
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
  const viewedRoomIdx = Math.max(
    0,
    MANSION_ROOMS.findIndex((r) => r.id === viewedRoomId)
  );
  const viewedRoomMeta = getRoomBlueprint(viewedRoomId);
  const viewedRoomState = rooms.find((r) => r.room_id === viewedRoomMeta.id);
  const isViewedRoomLocked =
    !isAdmin && viewedRoomMeta.order > 1 && !viewedRoomState?.unlocked;

  const prevRoomMeta = viewedRoomIdx > 0 ? MANSION_ROOMS[viewedRoomIdx - 1] : null;
  const nextRoomMeta =
    viewedRoomIdx < MANSION_ROOMS.length - 1
      ? MANSION_ROOMS[viewedRoomIdx + 1]
      : null;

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

    if (unlocked) {
      void selectActiveRoom(targetRoom.id);
    }
  };

  const handleJumpToRoomId = (roomId: string) => {
    const targetIdx = MANSION_ROOMS.findIndex((r) => r.id === roomId);
    if (targetIdx < 0) return;
    const dir: -1 | 0 | 1 =
      targetIdx > viewedRoomIdx ? 1 : targetIdx < viewedRoomIdx ? -1 : 0;
    const targetRoom = MANSION_ROOMS[targetIdx];
    const targetState = rooms.find((r) => r.room_id === roomId);
    const unlocked = isAdmin || targetRoom.order === 1 || Boolean(targetState?.unlocked);

    soundEngine.play('swap');
    setRoomTransitionDir(dir);
    setActiveModal('none');
    setRenovateTarget(null);
    setPreviewSlot(null);
    setViewedRoomId(roomId);
    if (unlocked) {
      void selectActiveRoom(roomId);
    }
  };

  const affordableQuestsCount = useMemo(() => {
    const slotsMap = viewedRoomState?.slots_json || {};
    if (isViewedRoomLocked) return 0;
    return viewedRoomMeta.slots.filter((slot) => {
      const done = Boolean(slotsMap[slot.id]?.activeStyle);
      if (done) return false;
      const cost = slot.styles[0].costStars;
      return isAdmin || profile.stars >= cost;
    }).length;
  }, [
    viewedRoomMeta.slots,
    viewedRoomState?.slots_json,
    isAdmin,
    isViewedRoomLocked,
    profile.stars,
  ]);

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
      showToast(res.error || 'Недостаточно жизней. Загляни в Магазин или подожди!');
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
      return {
        ...prev,
        winStreak: 0,
      };
    });
  };

  const handleActivatePass = () => {
    if (retention.passPremium) return;
    if (isAdmin) {
      updateRetention((prev) => ({ ...prev, passPremium: true }));
      hapticNotification('success', profile.settings_json.haptics);
      showToast('STAR PASS активирован (ADMIN)!');
      return;
    }
    if (profile.stars < STAR_PASS_PRICE_STARS) {
      showToast(
        `Нужно ${STAR_PASS_PRICE_STARS} ★ энергии (у вас ${profile.stars} ★). Проходите уровни!`
      );
      return;
    }
    grantReward({ stars: -STAR_PASS_PRICE_STARS });
    updateRetention((prev) => ({ ...prev, passPremium: true }));
    hapticNotification('success', profile.settings_json.haptics);
    showToast('STAR PASS активирован! Забирайте золотые награды!');
  };

  const handleClaimPassTier = (
    tier: number,
    track: 'free' | 'premium',
    reward: RewardPayload
  ) => {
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
    if (retention.chestWins < 3) {
      showToast(`Сундук: осталось ${3 - retention.chestWins} побед до награды!`);
      return;
    }
    soundEngine.unlock();
    soundEngine.play('win');
    hapticNotification('success', profile.settings_json.haptics);
    grantReward(CHEST_REWARD);
    updateRetention((prev) => ({
      ...prev,
      chestWins: 0,
      freeSpins: Math.min(9, prev.freeSpins + 1),
    }));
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
        onExitToLobby={() => setActiveScreen('room')}
        onSwitchLevel={(nextNum) => setPlayingLevel(nextNum)}
      />
    );
  }

  const nextLevelMeta = getLevelConfig(profile.current_level);
  const dailyReady = canClaimDaily(retention);
  const giftAlert = dailyReady || retention.freeSpins > 0;
  const chestReady = retention.chestWins >= 3;
  const passReadyCount = countClaimablePassRewards(retention);

  const roomCompletedCount = viewedRoomMeta.slots.filter((s) =>
    Boolean(viewedRoomState?.slots_json?.[s.id]?.activeStyle)
  ).length;
  const roomRingPct = Math.round(
    (roomCompletedCount / Math.max(1, viewedRoomMeta.slots.length)) * 100
  );
  const ringCircumference = 2 * Math.PI * 20;
  const ringDashOffset =
    ringCircumference - (Math.max(8, roomRingPct) / 100) * ringCircumference;

  const isQuestsActive = activeModal === 'quests' && questsTab !== 'map';
  const isMapActive = activeModal === 'quests' && questsTab === 'map';
  const isSquadActive = activeModal === 'squad';
  const isShopActive = activeModal === 'shop';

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

      {/* Fullscreen Edge-to-Edge Living 3D World with Smooth Room Transitions */}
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

      {/* Left / Right Smooth Room Transition Arrows */}
      {activeModal === 'none' && !renovateTarget && (
        <>
          {prevRoomMeta && (
            <button
              type="button"
              onClick={() => handleNavigateRoom(-1)}
              aria-label={`Предыдущая локация: ${prevRoomMeta.title}`}
              className="fixed left-2 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-0.5 rounded-2xl border border-white/18 bg-[#140E30]/72 px-1.5 py-2.5 text-white shadow-[0_6px_20px_rgba(4,2,16,0.72)] backdrop-blur-xl transition-transform active:scale-90"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          {nextRoomMeta && (
            <button
              type="button"
              onClick={() => handleNavigateRoom(1)}
              aria-label={`Следующая локация: ${nextRoomMeta.title}`}
              className="fixed right-2 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-0.5 rounded-2xl border border-white/18 bg-[#140E30]/72 px-1.5 py-2.5 text-white shadow-[0_6px_20px_rgba(4,2,16,0.72)] backdrop-blur-xl transition-transform active:scale-90"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </>
      )}

      {/* Top HUD — Strictly below Telegram native buttons via var(--app-safe-top) */}
      <div
        style={{ paddingTop: 'var(--app-safe-top)' }}
        className="pointer-events-none fixed inset-x-0 top-0 z-20 mx-auto max-w-[480px] space-y-2 px-3"
      >
        <header className="flex items-center justify-between gap-2">
          {/* Left: Clean Frameless Captain Avatar with Progress Ring */}
          <button
            type="button"
            onClick={() => {
              soundEngine.unlock();
              soundEngine.play('ui_click');
              hapticImpact('light', profile.settings_json.haptics);
              setActiveModal((cur) => (cur === 'profile' ? 'none' : 'profile'));
            }}
            aria-label="Открыть профиль"
            className="pointer-events-auto relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#120A2C]/65 shadow-[0_6px_18px_rgba(4,2,16,0.72)] backdrop-blur-md transition-transform active:scale-90"
          >
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              viewBox="0 0 46 46"
            >
              <circle
                cx="23"
                cy="23"
                r="20"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="2.8"
              />
              <circle
                cx="23"
                cy="23"
                r="20"
                fill="none"
                stroke="url(#hudRingGrad)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
              />
              <defs>
                <linearGradient id="hudRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#C084FC" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
            </svg>
            {user?.photo_url ? (
              <img
                src={user.photo_url}
                alt={displayName}
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <span className="text-[11px] font-black text-white">
                {initials || 'SN'}
              </span>
            )}
            <span className="absolute -bottom-1 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-1.5 py-[1px] text-[8.5px] font-black leading-none text-white shadow">
              {profile.current_level}
            </span>
          </button>

          {/* Right: 3 Separate Frameless Floating Resource Capsules */}
          <div className="pointer-events-auto flex items-center gap-3 pl-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setShopTab('coins');
                setActiveModal('shop');
              }}
              aria-label="Жизни"
              className="hud-res-pill"
            >
              <img src="/assets/ui/icon_heart.png" alt="Жизни" className="hud-res-icon" />
              <span className="text-[12.5px] font-black tracking-tight text-white">
                {profile.lives}
              </span>
              <span className="hud-plus-dot">+</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setShopTab('coins');
                setActiveModal('shop');
              }}
              aria-label="Монеты"
              className="hud-res-pill"
            >
              <img src="/assets/ui/icon_coin.png" alt="Монеты" className="hud-res-icon" />
              <span className="text-[12.5px] font-black tracking-tight text-white">
                {profile.coins}
              </span>
              <span className="hud-plus-dot">+</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setShopTab('stars');
                setActiveModal('shop');
              }}
              aria-label="Звёзды"
              className="hud-res-pill pr-2.5"
            >
              <img src="/assets/ui/icon_star.png" alt="Звёзды" className="hud-res-icon" />
              <span className="text-[12.5px] font-black tracking-tight text-amber-200">
                {profile.stars}
              </span>
            </button>
          </div>
        </header>

        {/* Sub-row: STAR PASS & Gifts Left | Room Dots Pill Center | Quiet Scene Controls Right */}
        {activeModal === 'none' && !renovateTarget && (
          <div className="flex items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play('ui_click');
                  setActiveModal('pass');
                }}
                className="relative inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2E5BFF] via-[#7C3AED] to-[#D97706] px-2.5 py-1 text-[10px] font-black tracking-wide text-amber-100 shadow-[0_6px_16px_-4px_rgba(124,58,237,0.85)] transition-transform active:scale-95"
              >
                <Crown className="h-3 w-3 fill-amber-200 text-amber-200" />
                <span>PASS</span>
                {passReadyCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-400 px-1 text-[8.5px] font-black text-[#052e16] shadow">
                    {passReadyCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play('ui_click');
                  setActiveModal('daily');
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold backdrop-blur-md transition-transform active:scale-95 ${
                  giftAlert
                    ? 'border border-amber-200/70 bg-emerald-500/85 text-white shadow-[0_0_14px_rgba(52,211,153,0.55)]'
                    : 'bg-[#120A2C]/66 text-violet-100'
                }`}
              >
                <img src="/assets/ui/icon_gift.png" alt="Подарки" className="h-4 w-4 object-contain" />
                <span className="hidden min-[380px]:inline">Подарки</span>
              </button>

              <button
                type="button"
                onClick={handleOpenChest}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold backdrop-blur-md transition-transform active:scale-95 ${
                  chestReady
                    ? 'animate-pulse border border-amber-200/80 bg-amber-500/85 text-[#261202] shadow-[0_0_16px_rgba(251,191,36,0.65)]'
                    : 'bg-[#120A2C]/66 text-violet-100'
                }`}
              >
                <img src="/assets/ui/icon_trophy.png" alt="Сундук" className="h-4 w-4 object-contain" />
                <span>{chestReady ? '!' : `${retention.chestWins}/3`}</span>
              </button>
            </div>

            {/* Room Location Switcher Pill */}
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setQuestsTab('map');
                setActiveModal('quests');
              }}
              className="pointer-events-auto inline-flex min-w-0 items-center gap-1.5 rounded-full border border-violet-300/24 bg-[#140E30]/72 px-2.5 py-1 backdrop-blur-xl active:scale-95"
            >
              <span className="truncate max-w-[96px] text-[10px] font-bold text-white">
                {viewedRoomMeta.title.split(' ')[1] || viewedRoomMeta.title}
              </span>
              <div className="flex items-center gap-1">
                {MANSION_ROOMS.map((r) => (
                  <span
                    key={r.id}
                    className={`h-1.5 rounded-full transition-all ${
                      r.id === viewedRoomMeta.id
                        ? 'w-3.5 bg-violet-300 shadow-[0_0_8px_#C4B5FD]'
                        : 'w-1.5 bg-white/28'
                    }`}
                  />
                ))}
              </div>
            </button>

            <div className="pointer-events-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.play('ui_click');
                  setZoomMode((cur) => (cur === 'overview' ? 'closeup' : 'overview'));
                }}
                aria-label={zoomMode === 'overview' ? 'Приблизить' : 'Отдалить'}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/16 bg-[#140E30]/68 text-violet-100 backdrop-blur-xl active:scale-90"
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
                    soundEngine.unlock();
                    soundEngine.play('ui_click');
                    setDesignMode((cur) => !cur);
                  }}
                  aria-label="Режим дизайна"
                  className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-xl transition-all active:scale-90 ${
                    designMode
                      ? 'border-violet-300/80 bg-violet-600/90 text-white shadow-[0_0_14px_rgba(168,85,247,0.85)]'
                      : 'border-white/16 bg-[#140E30]/68 text-violet-100'
                  }`}
                >
                  <Palette className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Toast / Design Mode Helper */}
        {toastMsg ? (
          <div className="flex justify-center pt-1">
            <div className="rounded-full border border-violet-300/40 bg-[#1B1242]/92 px-4 py-1.5 text-center text-xs font-semibold text-white shadow-[0_10px_28px_rgba(4,2,16,0.72)] backdrop-blur-xl">
              {toastMsg}
            </div>
          </div>
        ) : designMode && !renovateTarget && activeModal === 'none' ? (
          <div className="flex justify-center pt-1">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-violet-300/40 bg-[#1A1242]/90 py-1 pl-3.5 pr-1.5 text-[11px] font-semibold text-violet-100 backdrop-blur-xl">
              <span>Нажмите на любую зону для смены стиля</span>
              <button
                type="button"
                onClick={() => setDesignMode(false)}
                className="rounded-full bg-violet-500 px-2.5 py-0.5 text-[10px] font-bold text-white"
              >
                Готово
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Locked Room Preview Banner */}
      {isViewedRoomLocked && activeModal === 'none' && !renovateTarget && (
        <div
          style={{ bottom: 'calc(var(--app-safe-bottom) + 96px)' }}
          className="fixed inset-x-0 z-20 flex justify-center px-4"
        >
          <div className="game-dock-bar flex max-w-[380px] items-center gap-3 px-4 py-2.5">
            <Lock className="h-4 w-4 shrink-0 text-amber-300" />
            <p className="min-w-0 flex-1 text-[11px] font-semibold text-violet-100">
              {viewedRoomMeta.unlockRequirementText}
            </p>
            <button
              type="button"
              onClick={() => handleJumpToRoomId('living_room')}
              className="shrink-0 rounded-xl bg-violet-500/85 px-3 py-1.5 text-[10.5px] font-bold text-white active:scale-95"
            >
              На базу
            </button>
          </div>
        </div>
      )}

      {/* Persistent Always-Available 3D Game Bottom Dock (z-40 — stays above submenu backdrop!) */}
      {!renovateTarget && (
        <footer
          style={{ paddingBottom: 'var(--app-safe-bottom)' }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] px-3"
        >
          <nav className="game-dock-bar pointer-events-auto relative grid grid-cols-5 items-center px-1.5 py-1.5">
            {/* 1. Tasks */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                if (isQuestsActive) {
                  setActiveModal('none');
                } else {
                  setQuestsTab('tasks');
                  setActiveModal('quests');
                }
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1 transition-all active:scale-90 ${
                isQuestsActive
                  ? 'bg-violet-500/25 text-white ring-1 ring-violet-300/45'
                  : 'text-violet-200/85'
              }`}
            >
              <img
                src="/assets/ui/icon_quests.png"
                alt="Задания"
                className="h-7 w-7 object-contain drop-shadow"
              />
              <span className="text-[9.5px] font-bold leading-none">Задания</span>
              {affordableQuestsCount > 0 && !isQuestsActive && (
                <span className="absolute right-2.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 px-1 text-[9px] font-bold text-white shadow-[0_0_10px_#E879F9]">
                  {affordableQuestsCount}
                </span>
              )}
            </button>

            {/* 2. Map */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                if (isMapActive) {
                  setActiveModal('none');
                } else {
                  setQuestsTab('map');
                  setActiveModal('quests');
                }
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1 transition-all active:scale-90 ${
                isMapActive
                  ? 'bg-violet-500/25 text-white ring-1 ring-violet-300/45'
                  : 'text-violet-200/85'
              }`}
            >
              <img
                src="/assets/ui/icon_rooms.png"
                alt="Карта"
                className="h-7 w-7 object-contain drop-shadow"
              />
              <span className="text-[9.5px] font-bold leading-none">Карта</span>
            </button>

            {/* 3. Elevated Center 3D Play Orb */}
            <div className="relative flex flex-col items-center justify-center">
              {retention.winStreak > 0 && (
                <span className="pointer-events-none absolute -top-9 z-10 inline-flex items-center gap-0.5 rounded-full border border-amber-300/65 bg-gradient-to-r from-orange-500 to-rose-500 px-2 py-0.5 text-[9.5px] font-extrabold text-white shadow-[0_0_16px_rgba(249,115,22,0.8)]">
                  <Flame className="h-2.5 w-2.5 fill-current" />
                  ×{retention.winStreak}
                </span>
              )}
              <button
                type="button"
                disabled={launchBusy}
                onClick={() => void handlePlayCurrentLevel(profile.current_level)}
                className="neo-play-cta -mt-6 flex h-[68px] w-[72px] flex-col items-center justify-center rounded-[24px] text-white disabled:opacity-65"
              >
                <Play className="h-5 w-5 fill-white drop-shadow" />
                <span className="mt-0.5 text-[11px] font-extrabold leading-none">
                  Ур. {profile.current_level}
                </span>
                <span className="mt-0.5 text-[8.5px] font-bold leading-none text-violet-100/95">
                  +{nextLevelMeta.rewardStars}★
                </span>
              </button>
            </div>

            {/* 4. Crew */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setActiveModal((cur) => (cur === 'squad' ? 'none' : 'squad'));
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1 transition-all active:scale-90 ${
                isSquadActive
                  ? 'bg-cyan-500/25 text-white ring-1 ring-cyan-300/45'
                  : 'text-violet-200/85'
              }`}
            >
              <img
                src="/assets/ui/icon_squad.png"
                alt="Экипаж"
                className="h-7 w-7 object-contain drop-shadow"
              />
              <span className="text-[9.5px] font-bold leading-none">Экипаж</span>
            </button>

            {/* 5. Shop */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                if (isShopActive) {
                  setActiveModal('none');
                } else {
                  setShopTab('coins');
                  setActiveModal('shop');
                }
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1 transition-all active:scale-90 ${
                isShopActive
                  ? 'bg-amber-500/25 text-white ring-1 ring-amber-300/45'
                  : 'text-violet-200/85'
              }`}
            >
              <img
                src="/assets/ui/icon_coin.png"
                alt="Магазин"
                className="h-7 w-7 object-contain drop-shadow"
              />
              <span className="text-[9.5px] font-bold leading-none">Магазин</span>
            </button>
          </nav>
        </footer>
      )}

      {/* Floating Style Picker */}
      {renovateTarget && (
        <RenovateSheet
          roomId={viewedRoomMeta.id}
          slot={renovateTarget}
          slotState={viewedRoomState?.slots_json?.[renovateTarget.id]}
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

      {/* Sculpted Game Console Submenus (leave bottom dock visible!) */}
      {activeModal === 'pass' && (
        <StarPassModal
          retention={retention}
          playerStars={profile.stars}
          isAdmin={isAdmin}
          onActivatePass={handleActivatePass}
          onClaimTier={handleClaimPassTier}
          onClaimAll={handleClaimAllPassRewards}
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
