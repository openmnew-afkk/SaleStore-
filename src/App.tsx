import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Flame,
  Gift,
  Palette,
  Play,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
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
import { StoryQuestsModal } from './components/StoryQuestsModal';
import { GameProvider, useGame } from './context/GameContext';
import { getLevelConfig } from './data/levels';
import { getRoomBlueprint } from './data/rooms';
import { soundEngine } from './game/soundEngine';
import {
  canClaimDaily,
  CHEST_REWARD,
  getTodayDateKey,
  loadRetentionState,
  saveRetentionState,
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

  const [activeModal, setActiveModal] = useState<
    'none' | 'profile' | 'quests' | 'squad' | 'shop' | 'daily'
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
        };
      }
      return {
        ...prev,
        winStreak: 0,
      };
    });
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

  const roomCompletedCount = activeRoomMeta.slots.filter((s) =>
    Boolean(activeRoomState?.slots_json?.[s.id]?.activeStyle)
  ).length;
  const roomRingPct = Math.round(
    (roomCompletedCount / Math.max(1, activeRoomMeta.slots.length)) * 100
  );
  const ringCircumference = 2 * Math.PI * 19;
  const ringDashOffset =
    ringCircumference - (Math.max(8, roomRingPct) / 100) * ringCircumference;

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

      {/* Floating Framed 3D Starlight Sanctuary Diorama */}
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

      {/* Minimalist Signature Top Bar: 2 Sleek Glass Groups */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 mx-auto flex max-w-[480px] items-center justify-between gap-2 px-3.5 pt-[max(12px,env(safe-area-inset-top))]">
        {/* Left: Unified Captain Capsule */}
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.play('ui_click');
            hapticImpact('light', profile.settings_json.haptics);
            setActiveModal('profile');
          }}
          aria-label="Открыть профиль"
          className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/14 bg-[#140E30]/76 py-1 pl-1 pr-3.5 shadow-[0_10px_28px_rgba(4,2,16,0.65)] backdrop-blur-xl transition-transform active:scale-95"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-full">
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              viewBox="0 0 42 42"
            >
              <circle
                cx="21"
                cy="21"
                r="19"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="2.4"
              />
              <circle
                cx="21"
                cy="21"
                r="19"
                fill="none"
                stroke="url(#hudRingGrad)"
                strokeWidth="2.6"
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
              <span className="text-xs font-bold text-white">
                {initials || 'SN'}
              </span>
            )}
          </div>

          <div className="text-left leading-tight">
            <p className="max-w-[92px] truncate text-xs font-bold text-white">
              {displayName}
            </p>
            <p className="text-[9.5px] font-semibold text-violet-300">
              Уровень {profile.current_level}
            </p>
          </div>
        </button>

        {/* Right: Single Jewel-Like Resource Strip */}
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            soundEngine.play('ui_click');
            setShopTab('coins');
            setActiveModal('shop');
          }}
          aria-label="Открыть магазин и ресурсы"
          className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/14 bg-[#140E30]/76 px-3.5 py-2 shadow-[0_10px_28px_rgba(4,2,16,0.65)] backdrop-blur-xl transition-transform active:scale-95"
        >
          <span className="inline-flex items-center gap-1 text-xs font-bold text-white">
            <img src="/assets/ui/icon_heart.png" alt="Жизни" className="h-3.5 w-3.5 object-contain" />
            {profile.lives}
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <span className="inline-flex items-center gap-1 text-xs font-bold text-white">
            <img src="/assets/ui/icon_coin.png" alt="Монеты" className="h-3.5 w-3.5 object-contain" />
            {profile.coins}
          </span>
          <span className="h-3.5 w-px bg-white/15" />
          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-200">
            <img src="/assets/ui/icon_star.png" alt="Звёзды" className="h-3.5 w-3.5 object-contain" />
            {profile.stars}
          </span>
        </button>
      </header>

      {/* Secondary Action Row Right Under Top Bar (Activities Left | Quiet Scene Controls Right) */}
      {!renovateTarget && (
        <div className="pointer-events-none fixed inset-x-0 top-[max(68px,calc(env(safe-area-inset-top)+56px))] z-20 mx-auto flex max-w-[480px] items-center justify-between gap-2 px-3.5">
          <div className="pointer-events-auto flex items-center gap-2">
            {/* Daily Gifts & Wheel Trigger */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setActiveModal('daily');
              }}
              className={`relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold backdrop-blur-xl transition-transform active:scale-95 ${
                giftAlert
                  ? 'border-emerald-300/60 bg-emerald-500/20 text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                  : 'border-white/12 bg-[#140E30]/65 text-violet-100'
              }`}
            >
              <Gift className="h-3.5 w-3.5" />
              <span>Подарки</span>
              {giftAlert && (
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
              )}
            </button>

            {/* 3-Win Star Chest Trigger */}
            <button
              type="button"
              onClick={handleOpenChest}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold backdrop-blur-xl transition-transform active:scale-95 ${
                chestReady
                  ? 'animate-pulse border-amber-300/80 bg-amber-500/25 text-amber-100 shadow-[0_0_22px_rgba(251,191,36,0.5)]'
                  : 'border-white/12 bg-[#140E30]/65 text-violet-100'
              }`}
            >
              <Trophy className={`h-3.5 w-3.5 ${chestReady ? 'text-amber-300' : 'text-violet-300'}`} />
              <span>{chestReady ? 'Открыть!' : `${retention.chestWins}/3`}</span>
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setZoomMode((cur) => (cur === 'overview' ? 'closeup' : 'overview'));
              }}
              aria-label={zoomMode === 'overview' ? 'Приблизить' : 'Отдалить'}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-[#140E30]/62 text-violet-100 backdrop-blur-xl transition-transform active:scale-90"
            >
              {zoomMode === 'overview' ? (
                <ZoomIn className="h-3.5 w-3.5" />
              ) : (
                <ZoomOut className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setDesignMode((cur) => !cur);
              }}
              aria-label="Режим дизайна"
              className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-xl transition-all active:scale-90 ${
                designMode
                  ? 'border-violet-300/80 bg-violet-600/90 text-white shadow-[0_0_16px_rgba(168,85,247,0.85)]'
                  : 'border-white/12 bg-[#140E30]/62 text-violet-100'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Design Mode Helper or Toast */}
      {toastMsg ? (
        <div className="pointer-events-none fixed inset-x-0 top-[116px] z-30 flex justify-center px-4">
          <div className="rounded-full border border-violet-300/40 bg-[#1B1242]/92 px-4 py-1.5 text-center text-xs font-semibold text-white shadow-[0_10px_28px_rgba(4,2,16,0.72)] backdrop-blur-xl">
            {toastMsg}
          </div>
        </div>
      ) : designMode && !renovateTarget ? (
        <div className="pointer-events-none fixed inset-x-0 top-[114px] z-30 flex justify-center px-3">
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-violet-300/40 bg-[#1A1242]/88 py-1 pl-3.5 pr-1.5 text-[11px] font-semibold text-violet-100 backdrop-blur-xl">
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

      {/* Signature 5-Point Bottom Dock with Elevated Center Play Orb */}
      {!renovateTarget && (
        <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[480px] px-3 pb-[max(14px,env(safe-area-inset-bottom))]">
          <nav className="pointer-events-auto relative grid grid-cols-5 items-center rounded-[28px] border border-white/14 bg-[#120D2D]/84 px-1.5 py-1.5 shadow-[0_20px_54px_rgba(4,2,16,0.88),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl">
            {/* 1. Tasks */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setQuestsTab('tasks');
                setActiveModal('quests');
              }}
              className="relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-violet-200/80 transition-colors active:text-white"
            >
              <Sparkles className="h-5 w-5 stroke-[2]" />
              <span className="text-[9.5px] font-semibold">Задания</span>
              {affordableQuestsCount > 0 && (
                <span className="absolute right-3 top-1 h-2.5 w-2.5 rounded-full bg-fuchsia-400 shadow-[0_0_8px_#E879F9]" />
              )}
            </button>

            {/* 2. Sector Map */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setQuestsTab('map');
                setActiveModal('quests');
              }}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-violet-200/80 transition-colors active:text-white"
            >
              <Compass className="h-5 w-5 stroke-[2]" />
              <span className="text-[9.5px] font-semibold">Карта</span>
            </button>

            {/* 3. Elevated Center Play Orb */}
            <div className="relative flex flex-col items-center justify-center">
              {retention.winStreak > 0 && (
                <span className="pointer-events-none absolute -top-9 z-10 inline-flex items-center gap-0.5 rounded-full border border-amber-300/60 bg-gradient-to-r from-orange-500 to-rose-500 px-2 py-0.5 text-[9.5px] font-extrabold text-white shadow-[0_0_16px_rgba(249,115,22,0.75)]">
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
                <span className="mt-0.5 text-[8.5px] font-bold text-violet-100/90 leading-none">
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
                setActiveModal('squad');
              }}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-violet-200/80 transition-colors active:text-white"
            >
              <Users className="h-5 w-5 stroke-[2]" />
              <span className="text-[9.5px] font-semibold">Экипаж</span>
            </button>

            {/* 5. Shop */}
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.play('ui_click');
                setShopTab('coins');
                setActiveModal('shop');
              }}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-violet-200/80 transition-colors active:text-white"
            >
              <ShoppingBag className="h-5 w-5 stroke-[2]" />
              <span className="text-[9.5px] font-semibold">Магазин</span>
            </button>
          </nav>
        </footer>
      )}

      {/* Floating Style Picker */}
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

      {/* Modern Bottom Sheet Modals */}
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
