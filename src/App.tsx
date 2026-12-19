import React, { useEffect, useMemo, useState } from 'react';
import { AdventureMapScreen } from './components/AdventureMapScreen';
import { BaseHubScreen } from './components/BaseHubScreen';
import { BottomNavBar } from './components/BottomNavBar';
import { ChestUnlockModal } from './components/ChestUnlockModal';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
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
  BASE_GENERATORS,
  canClaimDaily,
  CHEST_REWARD,
  countClaimablePassRewards,
  countReadyBaseGenerators,
  getGeneratorRemainingMs,
  getTodayDateKey,
  loadRetentionState,
  saveRetentionState,
  STAR_PASS_PRICE_COINS,
  STAR_PASS_TIERS,
  type BaseGeneratorId,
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
  const [baseLocation, setBaseLocation] = useState<BaseGeneratorId>('sanctuary');
  const [playingLevel, setPlayingLevel] = useState<number>(profile.current_level);
  const [launchBusy, setLaunchBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [viewedRoomId, setViewedRoomId] = useState<string>(profile.active_room_id);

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
  const sanctuaryMeta = getRoomBlueprint('living_room');
  const sanctuaryState = rooms.find((r) => r.room_id === 'living_room');
  const viewedRoomMeta = getRoomBlueprint(viewedRoomId);
  const viewedRoomState = rooms.find((r) => r.room_id === viewedRoomMeta.id);

  const affordableQuestsCount = useMemo(() => {
    const slotsMap = sanctuaryState?.slots_json || {};
    return sanctuaryMeta.slots.filter((slot) => {
      const done = Boolean(slotsMap[slot.id]?.activeStyle);
      if (done) return false;
      return isAdmin || profile.stars >= slot.styles[0].costStars;
    }).length;
  }, [sanctuaryMeta.slots, sanctuaryState?.slots_json, isAdmin, profile.stars]);

  const handleJumpToRoomId = (roomId: string) => {
    const target = MANSION_ROOMS.find((r) => r.id === roomId);
    if (!target) return;
    soundEngine.play('swap');
    setActiveModal('none');
    setHomeView('base');
    if (roomId === 'bedroom') setBaseLocation('greenhouse');
    else if (roomId === 'conservatory') setBaseLocation('observatory');
    else setBaseLocation('sanctuary');
    setRenovateTarget(null);
    setPreviewSlot(null);
    setViewedRoomId(roomId);
    void selectActiveRoom(roomId);
  };

  const handleClaimBaseGenerator = (genId: BaseGeneratorId) => {
    const cfg = BASE_GENERATORS.find((g) => g.id === genId);
    if (!cfg) return;
    if (getGeneratorRemainingMs(retention, genId, Date.now()) > 0) return;

    grantReward(cfg.reward);
    const now = Date.now();
    updateRetention((prev) => ({
      ...prev,
      freeSpins: cfg.bonusSpin ? Math.min(9, prev.freeSpins + 1) : prev.freeSpins,
      baseClaims: {
        ...prev.baseClaims,
        [genId]: now,
      },
    }));
    hapticNotification('success', profile.settings_json.haptics);
    showToast(`${cfg.title}: ${cfg.rewardBadge}!`);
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
      showToast(res.error || 'Недостаточно жизней. Загляни в Оранжерею или Магазин!');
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
    if (!renovateTarget) return;
    const slotId = renovateTarget.id;
    const res = await renovateSlot({
      roomId: 'living_room',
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
  const baseReadyCount = countReadyBaseGenerators(retention);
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

      {/* === PRIMARY WORLD: Fullscreen Living Saga Map OR Unified 3-Location Open Base === */}
      {homeView === 'map' ? (
        <AdventureMapScreen
          currentLevel={profile.current_level}
          isAdmin={isAdmin}
          giftAlert={giftAlert}
          questsBadge={affordableQuestsCount}
          onPlayLevel={(lvl) => void handlePlayCurrentLevel(lvl)}
          onOpenDaily={() => setActiveModal('daily')}
          onOpenQuests={() => {
            setQuestsTab('tasks');
            setActiveModal('quests');
          }}
        />
      ) : (
        <BaseHubScreen
          activeLocation={baseLocation}
          onChangeLocation={setBaseLocation}
          sanctuaryState={sanctuaryState}
          playerStars={profile.stars}
          isAdmin={isAdmin}
          hapticsEnabled={profile.settings_json.haptics}
          focusSlotId={focusSlotId}
          previewSlot={previewSlot}
          recentRenovatedSlotId={recentRenovatedSlotId}
          zoomMode={zoomMode}
          designMode={designMode}
          hideChrome={!showTopChrome}
          retention={retention}
          onToggleZoom={() => setZoomMode((c) => (c === 'overview' ? 'closeup' : 'overview'))}
          onToggleDesign={() => setDesignMode((c) => !c)}
          onSelectSlot={(slot) => {
            setFocusSlotId(slot.id);
            setRenovateTarget(slot);
          }}
          onClaimGenerator={handleClaimBaseGenerator}
          onBackToMap={() => setHomeView('map')}
        />
      )}

      {/* === TOP HEADER BAR (Hidden cleanly when any modal is open!) === */}
      {showTopChrome && (
        <header
          style={{ paddingTop: 'var(--app-safe-top)' }}
          className="sn-top-bar fixed inset-x-0 top-0 z-20 mx-auto max-w-[480px] px-2.5 pb-1.5"
        >
          <div className="flex items-center justify-between gap-1.5">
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

            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setQuestsTab('levels');
                setActiveModal('quests');
              }}
              aria-label="Обзор уровней"
              className="sn-circle-btn sn-circle-teal h-8 w-8 shrink-0"
            >
              <img src="/assets/ui/icon_search.png" alt="Поиск" className="h-[18px] w-[18px] object-contain" />
            </button>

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

      {/* === RU PRO 5-TAB BOTTOM NAVIGATION BAR (МАГАЗИН | КАРТА | ДОМОЙ | КЛАНЫ | ПРОПУСК) === */}
      {!renovateTarget && (
        <BottomNavBar
          activeModal={activeModal}
          homeView={homeView}
          questsBadge={affordableQuestsCount}
          passBadge={passReadyCount}
          baseBadge={baseReadyCount}
          onOpenShop={() => setActiveModal((cur) => (cur === 'shop' ? 'none' : 'shop'))}
          onOpenMap={() => {
            setActiveModal('none');
            setHomeView('map');
          }}
          onOpenHome={() => {
            setActiveModal('none');
            setHomeView('base');
          }}
          onOpenClans={() => setActiveModal((cur) => (cur === 'league' ? 'none' : 'league'))}
          onOpenPass={() => setActiveModal((cur) => (cur === 'pass' ? 'none' : 'pass'))}
        />
      )}

      {/* Floating Style Picker ("До и После") */}
      {renovateTarget && (
        <RenovateSheet
          roomId="living_room"
          slot={renovateTarget}
          slotState={sanctuaryState?.slots_json?.[renovateTarget.id]}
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
            soundEngine.play('ui_click');
            setActiveModal('none');
            setHomeView('base');
            setBaseLocation('sanctuary');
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
