import React from 'react';
import { Dna, GraduationCap, BookOpen, Award, CheckCircle2 } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { getMemberBalance } from '../../engine/skillswapEngine';

export const MyProfileView: React.FC = () => {
  const { state } = useSkillSwap();
  const member = state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const balance = getMemberBalance(member.id, state.ledger);

  const completedLearning = state.bookings.filter(
    (b) => b.learnerId === member.id && b.status === 'Completed'
  );
  const completedTeaching = state.bookings.filter(
    (b) => b.mentorId === member.id && b.status === 'Completed'
  );
  const completedCategories = Array.from(new Set(completedLearning.map((b) => b.category)));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">My Profile & Skill DNA</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Your peer-learning identity, teaching contributions, and skill growth.
        </p>
      </div>

      {/* Profile Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-display font-bold text-white shadow-lg"
            style={{ backgroundColor: member.accentColor }}
          >
            {member.avatarInitials}
          </div>
          <div>
            <h3 className="font-display text-xl font-bold">{member.name}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {member.major} • {member.year}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-xl">{member.bio}</p>
          </div>
        </div>
        <div className="px-4 py-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-center shrink-0">
          <p className="text-[11px] font-semibold uppercase text-violet-500">Wallet Balance</p>
          <p className="font-display text-xl font-bold text-violet-600 dark:text-violet-300">
            {balance} cr
          </p>
        </div>
      </div>

      {/* Skill DNA Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <GraduationCap className="w-4 h-4 text-amber-500" />
            <h4 className="font-display font-bold text-base">Skills I Teach</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {member.skillsToTeach.map((skill) => (
              <span
                key={skill}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="w-4 h-4 text-blue-500" />
            <h4 className="font-display font-bold text-base">Learning Interests</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {member.learningInterests.map((interest) => (
              <span
                key={interest}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
              >
                {interest}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Dna className="w-4 h-4 text-violet-500" />
            <h4 className="font-display font-bold text-base">Completed Learning Categories</h4>
          </div>
          {completedCategories.length === 0 ? (
            <p className="text-xs text-slate-500">
              Complete a learning session to unlock category badges.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {completedCategories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {cat}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-pink-500" />
            <h4 className="font-display font-bold text-base">Contribution Summary</h4>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-400">Sessions Taught</p>
              <p className="font-display font-bold text-xl">{completedTeaching.length}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Sessions Learned</p>
              <p className="font-display font-bold text-xl">{completedLearning.length}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
