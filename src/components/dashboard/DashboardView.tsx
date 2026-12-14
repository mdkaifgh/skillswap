import React from 'react';
import {
  Coins,
  PackageCheck,
  CheckCircle2,
  Wrench,
  TrendingUp,
  Calendar,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useCampusGear } from '../../context/CampusGearContext';
import {
  getEquipmentRecommendations,
  getMemberWalletSummary,
} from '../../engine/campusgearEngine';
import type { NavTab } from '../layout/AppShell';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { state } = useCampusGear();
  const member = state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const wallet = getMemberWalletSummary(member.id, state.transactions);

  const myRentals = state.rentals.filter((r) => r.borrowerId === member.id);
  const activeRentals = myRentals.filter((r) => r.status === 'Booked');
  const completedRentals = myRentals.filter((r) => r.status === 'Returned');
  const myListings = state.equipment.filter((e) => e.ownerId === member.id);

  const upcomingPickups = [...activeRentals].sort(
    (a, b) => new Date(a.pickupTime).getTime() - new Date(b.pickupTime).getTime()
  );

  const recommendations = getEquipmentRecommendations(state, member.id, 3);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 sm:p-8 shadow-sm">
        <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Peer-to-Peer Campus Equipment Rental</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {member.name.split(' ')[0]}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            {member.department} • {member.year} — Borrow cameras, lab kits, calculators, and gear using time credits.
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Wallet Balance</span>
            <Coins className="w-4 h-4 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{wallet.balance}</p>
          <p className="text-[11px] text-slate-500 mt-1">credits available</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Active Rentals</span>
            <PackageCheck className="w-4 h-4 text-violet-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{activeRentals.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Max 3 active</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Completed Rentals</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{completedRentals.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Returned on time</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Equipment Listings</span>
            <Wrench className="w-4 h-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{myListings.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Owned by you</p>
        </div>

        <div className="col-span-2 lg:col-span-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Credits Earned</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold text-emerald-500">
            +{wallet.totalEarned}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">From lending gear</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Pickups */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-500" />
                <h3 className="font-display font-bold text-base">Upcoming Pickups</h3>
              </div>
              <button
                onClick={() => onNavigate('rentals')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                My Rentals <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingPickups.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center">
                <p className="text-sm text-slate-500">No upcoming pickups scheduled.</p>
                <button
                  onClick={() => onNavigate('marketplace')}
                  className="mt-3 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-violet-600 text-white"
                >
                  Browse Marketplace
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingPickups.slice(0, 4).map((r) => {
                  const owner = state.members.find((m) => m.id === r.ownerId);
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-[#111827]/60 p-3.5"
                    >
                      <div>
                        <p className="font-semibold text-sm">{r.equipmentName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Owner: {owner?.name} • Pickup:{' '}
                          {new Date(r.pickupTime).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                        {r.creditCost} cr
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Your Campus Activity */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
            <h3 className="font-display font-bold text-base mb-4">Your Campus Activity</h3>
            {wallet.history.length === 0 ? (
              <p className="text-xs text-slate-500">
                Your campus activity timeline will appear here as you rent or lend equipment.
              </p>
            ) : (
              <div className="space-y-3">
                {wallet.history.slice(0, 5).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between text-xs py-1.5 border-b last:border-0 border-slate-100 dark:border-slate-800/60"
                  >
                    <div>
                      <p className="font-medium">{tx.description}</p>
                      <p className="text-[11px] text-slate-400">
                        {new Date(tx.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`font-bold ${
                        tx.amount >= 0 ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} cr
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recommended Equipment */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-blue-500/25 bg-gradient-to-b from-blue-500/5 to-transparent dark:bg-[#0B1120] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-base">Recommended Equipment</h3>
              <button
                onClick={() => onNavigate('marketplace')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                View all
              </button>
            </div>
            <div className="space-y-3">
              {recommendations.map(({ equipment, reasons }) => {
                const owner = state.members.find((m) => m.id === equipment.ownerId);
                return (
                  <div
                    key={equipment.id}
                    onClick={() => onNavigate('marketplace')}
                    className="cursor-pointer rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3 hover:border-blue-500/40 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm truncate">{equipment.name}</span>
                      <span className="text-xs font-bold text-blue-500 shrink-0">
                        {equipment.creditCost} cr
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">by {owner?.name}</p>
                    <p className="text-[11px] text-emerald-500 mt-1.5">• {reasons[0]}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
