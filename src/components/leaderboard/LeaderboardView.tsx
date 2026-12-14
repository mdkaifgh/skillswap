import React, { useMemo } from 'react';
import { Trophy, Award } from 'lucide-react';
import { useCampusGear } from '../../context/CampusGearContext';
import { getMemberWalletSummary } from '../../engine/campusgearEngine';

export const LeaderboardView: React.FC = () => {
  const { state } = useCampusGear();

  const rankings = useMemo(() => {
    return state.members
      .map((member) => {
        const completedLent = state.rentals.filter(
          (r) => r.ownerId === member.id && r.status === 'Returned'
        ).length;
        const wallet = getMemberWalletSummary(member.id, state.transactions);
        const impactScore = completedLent * 25 + wallet.totalEarned * 5;
        return {
          member,
          completedLent,
          creditsEarned: wallet.totalEarned,
          impactScore,
        };
      })
      .sort((a, b) => b.impactScore - a.impactScore || b.completedLent - a.completedLent);
  }, [state.members, state.rentals, state.transactions]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Owner Leaderboard</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Top campus lenders ranked by completed rentals, credits earned, and Campus Impact Score.
        </p>
      </div>

      <div className="space-y-3">
        {rankings.map((row, idx) => (
          <div
            key={row.member.id}
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 ${
              row.member.id === state.activeMemberId
                ? 'border-blue-500/40 bg-blue-500/5'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]'
            }`}
          >
            <div className="flex items-center gap-4">
              <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-sm">
                {idx < 3 ? <Trophy className="w-4 h-4 text-amber-500" /> : `#${idx + 1}`}
              </div>
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white"
                style={{ backgroundColor: row.member.accentColor }}
              >
                {row.member.avatarInitials}
              </div>
              <div>
                <p className="font-display font-bold text-base">{row.member.name}</p>
                <p className="text-xs text-slate-500">{row.member.department}</p>
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs">
              <div>
                <p className="text-slate-400">Completed</p>
                <p className="font-bold text-sm">{row.completedLent}</p>
              </div>
              <div>
                <p className="text-slate-400">Earned</p>
                <p className="font-bold text-sm text-emerald-500">+{row.creditsEarned} cr</p>
              </div>
              <div>
                <p className="text-slate-400">Impact</p>
                <p className="font-bold text-sm text-blue-500 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" /> {row.impactScore}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
