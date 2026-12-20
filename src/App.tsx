import React, { useEffect, useState } from 'react';
import { BottomNavBar } from './components/BottomNavBar';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { ProfileModal } from './components/ProfileModal';
import { RpgBattleScreen } from './components/RpgBattleScreen';
import { RpgCampaignMap } from './components/RpgCampaignMap';
import { RpgGachaModal } from './components/RpgGachaModal';
import { RpgHeroesScreen } from './components/RpgHeroesScreen';
import { ShopModal } from './components/ShopModal';
import { SplashLoader } from './components/SplashLoader';
import { RpgProvider, useRpg } from './context/RpgContext';
import { soundEngine } from './game/soundEngine';

const StarNestRpg: React.FC = () => {
  const { profile, rpg, dailyReady, startBattle } = useRpg();
  const [showSplash, setShowSplash] = useState(true);
  const [view, setView] = useState<'map' | 'heroes'>('map');
  const [battleStageId, setBattleStageId] = useState<number | null>(null);
  const [activeModal, setActiveModal] = useState<'none' | 'shop' | 'gacha' | 'league' | 'daily' | 'profile'>('none');
  const [shopTab, setShopTab] = useState<'coins' | 'stars'>('stars');
  const [profileTab, setProfileTab] = useState<'profile' | 'settings'>('profile');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    soundEngine.initAutoUnlock();
  }, []);

  useEffect(() => {
    soundEngine.setSoundEnabled(profile.settings_json.sound);
    soundEngine.setMusicEnabled(profile.settings_json.music);
  }, [profile.settings_json.sound, profile.settings_json.music]);

  useEffect(() => {
    soundEngine.setIntroSuppressed(showSplash);
  }, [showSplash]);

  useEffect(() => {
    soundEngine.setMusicScene(battleStageId ? 'match3' : 'cabin');
  }, [battleStageId]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 2800);
  };

  const handleStartStage = async (stageId: number) => {
    soundEngine.unlock();
    const res = await startBattle(stageId);
    if (!res.ok) {
      showToast(res.error || 'Недостаточно энергии');
      setShopTab('coins');
      setActiveModal('shop');
      return;
    }
    setActiveModal('none');
    setBattleStageId(stageId);
  };

  if (battleStageId !== null) {
    return (
      <RpgBattleScreen
        stageId={battleStageId}
        onExit={() => setBattleStageId(null)}
        onOpenHeroes={() => {
          setBattleStageId(null);
          setView('heroes');
        }}
        onNextStage={(nextId) => void handleStartStage(nextId)}
      />
    );
  }

  const showTopChrome = activeModal === 'none';

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#090D21]">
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

      {view === 'map' ? (
        <RpgCampaignMap
          onStartStage={(sid) => void handleStartStage(sid)}
          onOpenDaily={() => setActiveModal('daily')}
        />
      ) : (
        <RpgHeroesScreen onOpenGacha={() => setActiveModal('gacha')} />
      )}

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
              <img src="/assets/ui/icon_heart.png" alt="Энергия" className="h-5 w-5 object-contain" />
              <span className="text-[11px] font-black text-white">{profile.lives}/5</span>
              <span className="hud-plus-dot ml-0.5 h-4 w-4 text-[11px]">+</span>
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
              <img src="/assets/ui/icon_coin.png" alt="Золото" className="h-5 w-5 object-contain" />
              <span className="text-[11px] font-black text-white">
                {profile.coins.toLocaleString('ru-RU')}
              </span>
              <span className="hud-plus-dot ml-0.5 h-4 w-4 text-[11px]">+</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setShopTab('stars');
                setActiveModal('shop');
              }}
              className="sn-hud-pill"
            >
              <img src="/assets/ui/icon_gem.png" alt="Кристаллы" className="h-5 w-5 object-contain" />
              <span className="text-[11px] font-black text-[#5CE7FF]">
                {profile.stars.toLocaleString('ru-RU')}
              </span>
              <span className="hud-plus-dot ml-0.5 h-4 w-4 text-[11px]">+</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setProfileTab('profile');
                setActiveModal('profile');
              }}
              aria-label="Профиль"
              className="sn-circle-btn sn-circle-teal h-8 w-8 shrink-0"
            >
              <img src="/assets/ui/icon_settings.png" alt="Настройки" className="h-5 w-5 object-contain" />
            </button>
          </div>
        </header>
      )}

      {toast && (
        <div
          style={{ top: 'calc(var(--app-safe-top) + 96px)' }}
          className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
        >
          <div className="sn-header-plaque px-4 py-1.5 text-center text-xs font-extrabold text-[#FFF0B3]">
            {toast}
          </div>
        </div>
      )}

      <BottomNavBar
        activeView={view}
        activeModal={activeModal}
        dailyBadge={dailyReady}
        ticketBadge={rpg.tickets}
        onOpenShop={() => setActiveModal((c) => (c === 'shop' ? 'none' : 'shop'))}
        onOpenMap={() => {
          setActiveModal('none');
          setView('map');
        }}
        onOpenHeroes={() => {
          setActiveModal('none');
          setView('heroes');
        }}
        onOpenGacha={() => setActiveModal((c) => (c === 'gacha' ? 'none' : 'gacha'))}
        onOpenLeague={() => setActiveModal((c) => (c === 'league' ? 'none' : 'league'))}
      />

      {activeModal === 'shop' && (
        <ShopModal initialTab={shopTab} onClose={() => setActiveModal('none')} />
      )}
      {activeModal === 'gacha' && (
        <RpgGachaModal
          onClose={() => setActiveModal('none')}
          onOpenShop={() => {
            setShopTab('stars');
            setActiveModal('shop');
          }}
        />
      )}
      {activeModal === 'league' && (
        <LeaderboardModal onClose={() => setActiveModal('none')} />
      )}
      {activeModal === 'daily' && (
        <DailyRewardsModal onClose={() => setActiveModal('none')} />
      )}
      {activeModal === 'profile' && (
        <ProfileModal initialTab={profileTab} onClose={() => setActiveModal('none')} />
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <RpgProvider>
    <StarNestRpg />
  </RpgProvider>
);

export default App;
