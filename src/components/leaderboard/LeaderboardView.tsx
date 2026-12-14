import React, { useMemo } from 'react';
import { Trophy, Star, Award } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';

export const LeaderboardView: React.FC = () => {
  const { state } = useSkillSwap();

  const rankings = useMemo(() => {
    return state.members
      .map((member) => {
        const completedTaught = state.bookings.filter(
          (b) => b.mentorId === member.id && b.status === 'Completed'
        );
        const completedLearned = state.bookings.filter(
          (b) => b.learnerId === member.id && b.status === 'Completed'
        );
        const memberOffers = state.offers.filter((o) => o.mentorId === member.id);
        const ratedOffers = memberOffers.filter((o) => o.ratingCount > 0);
        const avgRating =
          ratedOffers.length > 0
            ? ratedOffers.reduce((s, o) => s + o.averageRating, 0) / ratedOffers.length
            : 0;

        const impactScore = completedTaught.length * 25 + completedLearned.length * 10;

        return {
          member,
          completedTaughtCount: completedTaught.length,
          offersCount: memberOffers.length,
          avgRating,
          impactScore,
        };
      })
      .sort((a, b) => b.impactScore - a.impactScore || b.completedTaughtCount - a.completedTaughtCount);
  }, [state.members, state.bookings, state.offers]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Mentor Leaderboard</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Top peer mentors ranked by completed teaching sessions and community impact.
        </p>
      </div>

      <div className="space-y-3">
        {rankings.map((row, idx) => {
          const isMe = row.member.id === state.activeMemberId;
          return (
            <div
              key={row.member.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 transition-all ${
                isMe
                  ? 'border-violet-500/40 bg-violet-500/5'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]'
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-display font-bold text-sm shrink-0 ${
                    idx === 0
                      ? 'bg-amber-500/15 text-amber-500'
                      : idx === 1
                        ? 'bg-slate-400/15 text-slate-400'
                        : idx === 2
                          ? 'bg-orange-500/15 text-orange-500'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {idx < 3 ? <Trophy className="w-4 h-4" /> : `#${idx + 1}`}
                </div>

                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: row.member.accentColor }}
                >
                  {row.member.avatarInitials}
                </div>

                <div>
                  <p className="font-display font-bold text-base">
                    {row.member.name} {isMe && <span className="text-xs text-violet-500">(You)</span>}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {row.member.major} • {row.offersCount} active offers
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6 self-start sm:self-center text-xs">
                <div>
                  <p className="text-slate-400">Taught</p>
                  <p className="font-bold text-sm">{row.completedTaughtCount} sessions</p>
                </div>
                <div>
                  <p className="text-slate-400">Avg Rating</p>
                  <p className="font-bold text-sm flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    {row.avgRating > 0 ? row.avgRating.toFixed(1) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">Impact</p>
                  <p className="font-bold text-sm text-violet-600 dark:text-violet-400 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" />
                    {row.impactScore}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
