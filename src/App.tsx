import React from 'react';
import { Gift } from 'lucide-react';
import { FloatingDock } from './components/FloatingDock';
import { DetailSkeleton } from './components/Skeletons';
import { Snowfall } from './components/Snowfall';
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
    isLoadingGiveaways,
    toasts,
    dismissToast,
  } = useApp();

  const renderMainContent = () => {
    if (selectedGiveaway) {
      return <GiveawayDetailScreen giveaway={selectedGiveaway} />;
    }

    if (selectedGiveawayId && isLoadingGiveaways) {
      return <DetailSkeleton />;
    }

    if (selectedGiveawayId && !isLoadingGiveaways) {
      return (
        <div className="glass-card mt-6 flex flex-col items-center rounded-3xl p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7C4DFF]/15 text-[#7C4DFF]">
            <Gift className="h-6 w-6" />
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
            className="accent-pill mt-4 rounded-2xl px-5 py-2.5 text-xs font-bold active:scale-95 transition-transform"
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
    <div className="app-ambient-bg relative min-h-[100dvh] w-full">
      {snowEnabled && <Snowfall />}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <main className="relative z-20 mx-auto min-h-[100dvh] w-full max-w-[460px] px-4 pt-[max(12px,env(safe-area-inset-top))]">
        {renderMainContent()}
      </main>

      <FloatingDock activeTab={activeTab} onSelect={setActiveTab} />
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
