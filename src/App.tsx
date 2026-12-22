import React, { useEffect, useMemo, useState } from 'react';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { NeonBottomNav } from './components/NeonBottomNav';
import { NeonHeroesScreen } from './components/NeonHeroesScreen';
import { NeonLocationScreen } from './components/NeonLocationScreen';
import { NeonLudusArena } from './components/NeonLudusArena';
import { NeonSlotScreen } from './components/NeonSlotScreen';
import { ProfileModal } from './components/ProfileModal';
import { ShopModal } from './components/ShopModal';
import { HeistProvider, useHeist } from './context/HeistContext';
import { getBuildingUpgradeCost, HEIST_LOCATIONS } from './data/heistData';
import { soundEngine } from './game/soundEngine';

const NeonHeistApp: React.FC = () => {
  const { profile, heist, dailyReady } = useHeist();
  const [view, setView] = useState<'slot' | 'location' | 'heroes'>('slot');
  const [arenaMode, setArenaMode] = useState<'raid' | 'boss' | null>(null);
  const [activeModal, setActiveModal] = useState<'none' | 'shop' | 'league' | 'daily' | 'profile'>('none');
  const [shopTab, setShopTab] = useState<'coins' | 'stars'>('stars');

  useEffect(() => {
    soundEngine.initAutoUnlock();
    soundEngine.setIntroSuppressed(false);
  }, []);

  useEffect(() => {
    soundEngine.setSoundEnabled(profile.settings_json.sound);
    soundEngine.setMusicEnabled(profile.settings_json.music);
  }, [profile.settings_json.sound, profile.settings_json.music]);

  useEffect(() => {
    soundEngine.setMusicScene(arenaMode ? 'match3' : 'cabin');
  }, [arenaMode]);

  const upgradeBadge = useMemo(() => {
    const loc = HEIST_LOCATIONS[heist.locationIndex] ?? HEIST_LOCATIONS[0];
    return loc.buildings.some((b, i) => {
      const lv = heist.buildingLevels[i] ?? 0;
      if (lv >= 3) return false;
      return profile.coins >= getBuildingUpgradeCost(b.baseCost, lv, heist.prestigeLevel);
    });
  }, [heist.buildingLevels, heist.locationIndex, heist.prestigeLevel, profile.coins]);

  if (arenaMode) {
    return (
      <NeonLudusArena
        mode={arenaMode}
        onExit={() => setArenaMode(null)}
      />
    );
  }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#070516]">
      {view === 'slot' && (
        <NeonSlotScreen
          onOpenLocation={() => {
            setActiveModal('none');
            setView('location');
          }}
          onOpenShop={(tab = 'stars') => {
            setShopTab(tab);
            setActiveModal('shop');
          }}
          onStartRaid={() => setArenaMode('raid')}
        />
      )}

      {view === 'location' && (
        <NeonLocationScreen onStartBoss={() => setArenaMode('boss')} />
      )}

      {view === 'heroes' && <NeonHeroesScreen />}

      {/* Compact Neon Top Resource Bar */}
      {activeModal === 'none' && (
        <header
          style={{ paddingTop: 'var(--app-safe-top)' }}
          className="fixed inset-x-0 top-0 z-30 mx-auto max-w-[468px] px-2.5 pb-1.5"
        >
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setShopTab('stars');
                setActiveModal('shop');
              }}
              className="nh-glass flex h-8 items-center gap-1 rounded-full px-2 text-[10px] font-black text-cyan-200"
            >
              <img src="/assets/neon/slot/sym_energy.png" alt="⚡" className="h-4 w-4 object-contain" />
              {profile.lives}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setShopTab('coins');
                setActiveModal('shop');
              }}
              className="nh-glass flex h-8 items-center gap-1 rounded-full px-2 text-[10px] font-black text-amber-200"
            >
              <img src="/assets/neon/slot/sym_gold.png" alt="🪙" className="h-4 w-4 object-contain" />
              {profile.coins.toLocaleString('ru-RU')}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setView('heroes');
              }}
              className="nh-glass flex h-8 items-center gap-1 rounded-full px-2 text-[10px] font-black text-fuchsia-200"
            >
              <img src="/assets/neon/slot/sym_dust.png" alt="✨" className="h-4 w-4 object-contain" />
              {heist.dust.toLocaleString('ru-RU')}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setShopTab('stars');
                setActiveModal('shop');
              }}
              className="nh-glass flex h-8 items-center gap-1 rounded-full px-2 text-[10px] font-black text-sky-200"
            >
              <img src="/assets/neon/slot/sym_crystal.png" alt="💎" className="h-4 w-4 object-contain" />
              {profile.stars.toLocaleString('ru-RU')}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setActiveModal('daily');
              }}
              aria-label="Ежедневная награда"
              className={`nh-glass relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                dailyReady ? 'border-emerald-300 shadow-[0_0_12px_rgba(74,222,128,0.65)]' : ''
              }`}
            >
              <img src="/assets/neon/slot/sym_wheel.png" alt="" className="h-5 w-5 object-contain" />
              {dailyReady && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400" />}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('ui_click');
                setActiveModal('profile');
              }}
              aria-label="Профиль"
              className="nh-glass flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-amber-300/70"
            >
              <img src="/assets/neon/heroes/pip.png" alt="Профиль" className="h-6 w-6 object-contain" />
            </button>
          </div>
        </header>
      )}

      <NeonBottomNav
        activeView={view}
        activeModal={activeModal}
        upgradeBadge={upgradeBadge}
        onSelectSlot={() => {
          setActiveModal('none');
          setView('slot');
        }}
        onSelectLocation={() => {
          setActiveModal('none');
          setView('location');
        }}
        onSelectHeroes={() => {
          setActiveModal('none');
          setView('heroes');
        }}
        onOpenShop={() => {
          setShopTab('stars');
          setActiveModal((c) => (c === 'shop' ? 'none' : 'shop'));
        }}
        onOpenLeague={() => setActiveModal((c) => (c === 'league' ? 'none' : 'league'))}
      />

      {activeModal === 'shop' && (
        <ShopModal initialTab={shopTab} onClose={() => setActiveModal('none')} />
      )}
      {activeModal === 'league' && (
        <LeaderboardModal onClose={() => setActiveModal('none')} />
      )}
      {activeModal === 'daily' && (
        <DailyRewardsModal onClose={() => setActiveModal('none')} />
      )}
      {activeModal === 'profile' && (
        <ProfileModal onClose={() => setActiveModal('none')} />
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <HeistProvider>
    <NeonHeistApp />
  </HeistProvider>
);

export default App;
