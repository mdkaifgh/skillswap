import React, { useState } from 'react';
import { SkillSwapProvider } from './context/SkillSwapContext';
import { AppShell, type NavTab } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { DashboardView } from './components/dashboard/DashboardView';
import { ExploreSkillsView } from './components/marketplace/ExploreSkillsView';
import { MyLearningView } from './components/learning/MyLearningView';
import { MentorDeskView } from './components/mentor/MentorDeskView';
import { CreditWalletView } from './components/wallet/CreditWalletView';
import { LeaderboardView } from './components/leaderboard/LeaderboardView';
import { MyProfileView } from './components/profile/MyProfileView';

const AppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
      {activeTab === 'explore' && <ExploreSkillsView />}
      {activeTab === 'learning' && <MyLearningView />}
      {activeTab === 'mentor' && <MentorDeskView />}
      {activeTab === 'wallet' && <CreditWalletView />}
      {activeTab === 'leaderboard' && <LeaderboardView />}
      {activeTab === 'profile' && <MyProfileView />}
      <ToastContainer />
    </AppShell>
  );
};

export function App() {
  return (
    <SkillSwapProvider>
      <AppContent />
    </SkillSwapProvider>
  );
}

export default App;
