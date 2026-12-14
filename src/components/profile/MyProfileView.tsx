import React from 'react';
import { Award, PackageCheck, Wrench } from 'lucide-react';
import { useCampusGear } from '../../context/CampusGearContext';
import { getMemberBalance } from '../../engine/campusgearEngine';

export const MyProfileView: React.FC = () => {
  const { state } = useCampusGear();
  const member = state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const balance = getMemberBalance(member.id, state.transactions);

  const completedBorrowed = state.rentals.filter(
    (r) => r.borrowerId === member.id && r.status === 'Returned'
  ).length;
  const completedLent = state.rentals.filter(
    (r) => r.ownerId === member.id && r.status === 'Returned'
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">My Profile</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          CampusGear member profile and lending impact.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-display font-bold text-white"
            style={{ backgroundColor: member.accentColor }}
          >
            {member.avatarInitials}
          </div>
          <div>
            <h3 className="font-display text-xl font-bold">{member.name}</h3>
            <p className="text-sm text-slate-500">
              {member.department} • {member.year}
            </p>
            <p className="text-xs text-slate-500 mt-1">{member.bio}</p>
          </div>
        </div>
        <div className="px-4 py-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-center">
          <p className="text-[11px] font-semibold uppercase text-blue-500">Balance</p>
          <p className="font-display text-xl font-bold text-blue-500">{balance} cr</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Wrench className="w-4 h-4 text-blue-500" /> Equipment Lent
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{completedLent}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <PackageCheck className="w-4 h-4 text-emerald-500" /> Equipment Borrowed
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{completedBorrowed}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Award className="w-4 h-4 text-amber-500" /> Campus Impact Score
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{completedLent * 25}</p>
        </div>
      </div>
    </div>
  );
};
