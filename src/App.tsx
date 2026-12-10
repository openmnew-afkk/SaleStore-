import React from 'react';
import { FloatingDock } from './components/FloatingDock';
import { ToastContainer } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';
import { CreateScreen } from './screens/CreateScreen';
import { GiveawayDetailScreen } from './screens/GiveawayDetailScreen';
import { GiveawaysScreen } from './screens/GiveawaysScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ProfileScreen } from './screens/ProfileScreen';

const AppShell: React.FC = () => {
  const { activeTab, setActiveTab, selectedGiveaway, toasts, dismissToast } =
    useApp();

  return (
    <div className="app-ambient-bg min-h-screen w-full">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <main className="mx-auto min-h-screen w-full max-w-[460px] px-4 pt-[max(12px,env(safe-area-inset-top))]">
        {selectedGiveaway ? (
          <GiveawayDetailScreen giveaway={selectedGiveaway} />
        ) : (
          <>
            {activeTab === 'home' && <HomeScreen />}
            {activeTab === 'giveaways' && <GiveawaysScreen />}
            {activeTab === 'create' && <CreateScreen />}
            {activeTab === 'profile' && <ProfileScreen />}
          </>
        )}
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
