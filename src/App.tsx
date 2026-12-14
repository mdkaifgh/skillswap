import React, { useState } from 'react';
import { CampusGearProvider } from './context/CampusGearContext';
import { AppShell, type NavTab } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { DashboardView } from './components/dashboard/DashboardView';
import { MarketplaceView } from './components/marketplace/MarketplaceView';
import { MyRentalsView } from './components/rentals/MyRentalsView';
import { OwnerDeskView } from './components/owner/OwnerDeskView';
import { CreditWalletView } from './components/wallet/CreditWalletView';
import { LeaderboardView } from './components/leaderboard/LeaderboardView';
import { MyProfileView } from './components/profile/MyProfileView';

const AppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
      {activeTab === 'marketplace' && <MarketplaceView />}
      {activeTab === 'rentals' && <MyRentalsView />}
      {activeTab === 'owner' && <OwnerDeskView />}
      {activeTab === 'wallet' && <CreditWalletView />}
      {activeTab === 'leaderboard' && <LeaderboardView />}
      {activeTab === 'profile' && <MyProfileView />}
      <ToastContainer />
    </AppShell>
  );
};

export function App() {
  return (
    <CampusGearProvider>
      <AppContent />
    </CampusGearProvider>
  );
}

export default App;
