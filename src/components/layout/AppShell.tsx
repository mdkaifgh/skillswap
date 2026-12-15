import React, { useState } from 'react';
import {
  LayoutDashboard,
  Compass,
  BookOpen,
  GraduationCap,
  Wallet,
  Trophy,
  User,
  Sun,
  Moon,
  RotateCcw,
  Menu,
  X,
  Sparkles,
  ChevronDown,
  Coins,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { getMemberBalance } from '../../engine/skillswapEngine';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export type NavTab =
  | 'dashboard'
  | 'explore'
  | 'learning'
  | 'mentor'
  | 'wallet'
  | 'leaderboard'
  | 'profile';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'explore', label: 'Skill Marketplace', icon: Compass },
  { id: 'learning', label: 'My Sessions', icon: BookOpen },
  { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
  { id: 'wallet', label: 'Credit Wallet', icon: Wallet },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'profile', label: 'My Learning Profile', icon: User },
];

export const AppShell: React.FC<AppShellProps> = ({ activeTab, onSelectTab, children }) => {
  const { state, theme, toggleTheme, switchMember, resetDemoData } = useSkillSwap();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const balance = getMemberBalance(activeMember.id, state.ledger);

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0B1120]/80 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-violet-500/25">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-lg tracking-tight">SkillSwap</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-600 dark:text-violet-300 text-xs font-semibold">
            <Coins className="w-3.5 h-3.5" />
            <span>{balance} cr</span>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 flex flex-col border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0A0F1C] ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-violet-500/25">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg leading-none tracking-tight">
                SkillSwap
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Student Knowledge Network
              </p>
            </div>
          </div>
        </div>

        {/* Member Switcher */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800/80">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
            Active Demo Member
          </label>
          <div className="relative">
            <select
              value={activeMember.id}
              onChange={(e) => switchMember(e.target.value)}
              className="w-full appearance-none rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2.5 pr-8 text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/40 cursor-pointer"
            >
              {state.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({getMemberBalance(m.id, state.ledger)} cr)
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
            <span className="truncate">{activeMember.major}</span>
            <span className="font-semibold text-violet-600 dark:text-violet-400 shrink-0">
              {balance} credits
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/15 to-blue-600/10 text-violet-600 dark:text-violet-300 border border-violet-500/25 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-violet-600 dark:text-violet-400' : ''
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer Controls */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
          >
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            {theme === 'dark' ? (
              <Moon className="w-4 h-4 text-violet-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
          </button>

          <button
            onClick={() => setResetDialogOpen(true)}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium border border-rose-500/20 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <span>Reset Demo Data</span>
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </div>
      </main>

      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset Demo Data?"
        description="This will restore all demo members, skill offers, bookings, and credit ledgers back to their initial state. Any custom offers or bookings you created will be cleared."
        confirmLabel="Reset Everything"
        variant="danger"
        onConfirm={() => {
          resetDemoData();
          setResetDialogOpen(false);
        }}
        onCancel={() => setResetDialogOpen(false)}
      />
    </div>
  );
};
