import React, { useEffect, useRef } from 'react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { LuxuryGiftIcon } from './components/AppIcons';
import { FloatingDock } from './components/FloatingDock';
import { LuckyWheelModal } from './components/LuckyWheelModal';
import { PaymentModal } from './components/PaymentModal';
import { DetailSkeleton } from './components/Skeletons';
import { Snowfall } from './components/Snowfall';
import { SplashLoader } from './components/SplashLoader';
import { SupportModal } from './components/SupportModal';
import { ToastContainer } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { CreateScreen } from './screens/CreateScreen';
import { GiveawayDetailScreen } from './screens/GiveawayDetailScreen';
import { GiveawaysScreen } from './screens/GiveawaysScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ProfileScreen } from './screens/ProfileScreen';

const AppShell: React.FC = () => {
  const { snowEnabled } = useTheme();
  const {
    activeTab,
    setActiveTab,
    selectedGiveawayId,
    selectedGiveaway,
    closeGiveaway,
    isAuthLoading,
    isLoadingGiveaways,
    toasts,
    dismissToast,
  } = useApp();

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab, selectedGiveawayId]);

  const renderMainContent = () => {
    if (selectedGiveaway) {
      return <GiveawayDetailScreen giveaway={selectedGiveaway} />;
    }

    if (selectedGiveawayId && isLoadingGiveaways) {
      return <DetailSkeleton />;
    }

    if (selectedGiveawayId && !isLoadingGiveaways) {
      return (
        <div className="prism-card mt-6 flex flex-col items-center rounded-3xl p-8 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#7C4DFF]/12">
            <LuxuryGiftIcon className="h-12 w-12" />
          </div>
          <h2 className="mt-3 text-base font-bold tracking-tight">
            Розыгрыш не найден
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Возможно, он был удалён или ссылка устарела.
          </p>
          <button
            type="button"
            onClick={closeGiveaway}
            className="glow-cta mt-4 rounded-2xl px-5 py-2.5 text-xs font-bold active:scale-95 transition-transform"
          >
            На главную
          </button>
        </div>
      );
    }

    return (
      <>
        {activeTab === 'home' && <HomeScreen />}
        {activeTab === 'giveaways' && <GiveawaysScreen />}
        {activeTab === 'create' && <CreateScreen />}
        {activeTab === 'profile' && <ProfileScreen />}
      </>
    );
  };

  return (
    <div className="app-ambient-bg relative w-full">
      <div className="app-glow-backdrop" aria-hidden="true" />
      <SplashLoader isReady={!isAuthLoading} />
      {snowEnabled && <Snowfall />}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <div ref={scrollRef} className="app-scroll-container relative z-20">
        <main className="mx-auto min-h-full w-full max-w-[460px] overflow-x-hidden px-4 pt-[max(12px,env(safe-area-inset-top))]">
          <div
            key={selectedGiveawayId || activeTab}
            className="page-transition-enter"
          >
            {renderMainContent()}
          </div>
        </main>
      </div>

      <FloatingDock activeTab={activeTab} onSelect={setActiveTab} />
      <LuckyWheelModal />
      <PaymentModal />
      <SupportModal />
      <AdminPanelModal />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ThemeProvider>
  );
};

export default App;
