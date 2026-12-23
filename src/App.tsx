import React, { useState } from 'react';
import { BattlePassTab } from './components/BattlePassTab';
import { BottomNavBar } from './components/BottomNavBar';
import { CampaignMapTab } from './components/CampaignMapTab';
import { EventModals } from './components/EventModals';
import { GearSkillsTab } from './components/GearSkillsTab';
import { ShopTab } from './components/ShopTab';
import { SlotBattleTab } from './components/SlotBattleTab';
import { TopHudBar } from './components/TopHudBar';
import { BobGameProvider, useBobGame } from './context/BobGameContext';
import type { TabId } from './types/bobGame';

const BobGameShell: React.FC = () => {
  const { toast } = useBobGame();
  const [tab, setTab] = useState<TabId>('slot');

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0B4F9E]">
      <TopHudBar onNavigate={setTab} />

      {tab === 'battle' && <CampaignMapTab onNavigate={setTab} />}
      {tab === 'slot' && <SlotBattleTab />}
      {tab === 'gear' && <GearSkillsTab />}
      {tab === 'pass' && <BattlePassTab />}
      {tab === 'shop' && <ShopTab />}

      {toast && (
        <div
          style={{ top: 'calc(var(--app-safe-top) + 56px)' }}
          className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
        >
          <div className="bob-pill bg-gradient-to-b from-[#FDE047] to-[#F59E0B] px-4 py-1.5 text-center text-xs font-black text-[#3D1C02]">
            {toast}
          </div>
        </div>
      )}

      <BottomNavBar activeTab={tab} onChangeTab={setTab} />
      <EventModals onNavigate={setTab} />
    </div>
  );
};

export const App: React.FC = () => (
  <BobGameProvider>
    <BobGameShell />
  </BobGameProvider>
);

export default App;
