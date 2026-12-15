import React, { useState } from 'react';
import {
  Coins,
  CheckCircle2,
  BookOpen,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Calendar,
  TrendingUp,
  Award,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  Edit3,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { getMemberWalletSummary, getSmartMatches } from '../../engine/skillswapEngine';
import type { NavTab } from '../layout/AppShell';

interface DashboardViewProps {
  onNavigate: (tab: NavTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { state, setRollNumber } = useSkillSwap();
  const [showTestGuide, setShowTestGuide] = useState(false);

  const member = state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const wallet = getMemberWalletSummary(member.id, state.ledger);

  const myLearnerBookings = state.bookings.filter((b) => b.learnerId === member.id);
  const myMentorBookings = state.bookings.filter((b) => b.mentorId === member.id);

  const activeLearning = myLearnerBookings.filter((b) => b.status === 'Booked');
  const completedLearning = myLearnerBookings.filter((b) => b.status === 'Completed');
  const completedTeaching = myMentorBookings.filter((b) => b.status === 'Completed');
  const myOffers = state.offers.filter((o) => o.mentorId === member.id);

  const totalCompleted = completedLearning.length + completedTeaching.length;
  const communityImpactScore = completedTeaching.length * 25 + completedLearning.length * 10;

  const upcomingSessions = [...activeLearning, ...myMentorBookings.filter((b) => b.status === 'Booked')]
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, 4);

  const smartMatches = getSmartMatches(state, member.id, 3);

  const learningProgressPct = Math.min(
    100,
    Math.round(((completedLearning.length + activeLearning.length) / Math.max(1, member.learningInterests.length + 2)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Hero Welcome & Roll Number */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-6 sm:p-8 shadow-sm">
        <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-violet-600/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-600 dark:text-violet-300 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Your Skills Have Value. Exchange Knowledge, Not Money.</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, {member.name.split(' ')[0]}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
              {member.major} • {member.year} — Exchange skills with peers using time credits, zero money required.
            </p>
          </div>

          {/* Editable Participant Roll Number Placeholder */}
          <div className="shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#111827]/80 p-3.5 min-w-[240px]">
            <label
              htmlFor="roll-number-input"
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5"
            >
              <Edit3 className="w-3 h-3" />
              Participant Roll Number
            </label>
            <input
              id="roll-number-input"
              type="text"
              value={state.participantRollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="Enter your roll number..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3 py-1.5 text-sm font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Credit Balance</span>
            <Coins className="w-4 h-4 text-violet-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{wallet.balance}</p>
          <p className="text-[11px] text-slate-500 mt-1">+{wallet.totalEarned} earned total</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Sessions Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{totalCompleted}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {completedLearning.length} learned • {completedTeaching.length} taught
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Active Learning</span>
            <BookOpen className="w-4 h-4 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{activeLearning.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Max 3 active bookings</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Skills Teaching</span>
            <GraduationCap className="w-4 h-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{myOffers.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Live in marketplace</p>
        </div>

        <div className="col-span-2 lg:col-span-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
            <span>Community Impact</span>
            <Award className="w-4 h-4 text-pink-500" />
          </div>
          <p className="mt-2 text-2xl font-display font-bold">{communityImpactScore}</p>
          <p className="text-[11px] text-slate-500 mt-1">Contribution score</p>
        </div>
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Upcoming Sessions + Your Learning Journey */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Sessions */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-violet-500" />
                <h3 className="font-display font-bold text-base">Upcoming Sessions</h3>
              </div>
              <button
                onClick={() => onNavigate('learning')}
                className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingSessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No upcoming sessions yet. Explore the marketplace to book your next skill!
                </p>
                <button
                  onClick={() => onNavigate('explore')}
                  className="mt-3 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-blue-600 text-white"
                >
                  Explore Skills
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingSessions.map((session) => {
                  const isMentor = session.mentorId === member.id;
                  const peer = state.members.find(
                    (m) => m.id === (isMentor ? session.learnerId : session.mentorId)
                  );
                  return (
                    <div
                      key={session.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-[#111827]/60 p-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase ${
                              isMentor
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                            }`}
                          >
                            {isMentor ? 'Teaching' : 'Learning'}
                          </span>
                          <span className="font-semibold text-sm">{session.skillTitle}</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          with {peer?.name} • {new Date(session.startTime).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 shrink-0">
                        {session.creditsPaid} credits
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Your Learning Journey */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-blue-500" />
                <h3 className="font-display font-bold text-base">Your Learning Journey & Knowledge Impact</h3>
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {learningProgressPct}% Goal Progress
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500 transition-all duration-500"
                style={{ width: `${learningProgressPct}%` }}
              />
            </div>

            <div className="space-y-3">
              {completedLearning.length === 0 && completedTeaching.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Complete your first learning or teaching session to unlock milestones on your timeline.
                </p>
              ) : (
                [...completedLearning, ...completedTeaching]
                  .sort(
                    (a, b) =>
                      new Date(b.completedAt || b.startTime).getTime() -
                      new Date(a.completedAt || a.startTime).getTime()
                  )
                  .slice(0, 4)
                  .map((item) => (
                    <div key={item.id} className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                      <div className="text-xs">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {item.mentorId === member.id ? 'Taught' : 'Completed'} "{item.skillTitle}"
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {new Date(item.completedAt || item.startTime).toLocaleDateString()} •{' '}
                          {item.creditsPaid} credits
                        </p>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Smart Match + Recent Wallet */}
        <div className="space-y-6">
          {/* Smart Match */}
          <div className="rounded-2xl border border-violet-500/25 bg-gradient-to-b from-violet-500/5 to-transparent dark:bg-[#0B1120] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-500" />
                <h3 className="font-display font-bold text-base">Smart Match</h3>
              </div>
              <button
                onClick={() => onNavigate('explore')}
                className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
              >
                Explore
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Rule-based recommendations from your interests & balance:
            </p>
            <div className="space-y-3">
              {smartMatches.map(({ offer, reasons }) => {
                const mentor = state.members.find((m) => m.id === offer.mentorId);
                return (
                  <div
                    key={offer.id}
                    onClick={() => onNavigate('explore')}
                    className="cursor-pointer rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-3 hover:border-violet-500/40 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{offer.title}</span>
                      <span className="text-xs font-bold text-violet-600 dark:text-violet-400">
                        {offer.creditCost} cr
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">by {mentor?.name}</p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1.5">
                      • {reasons[0]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Wallet Transactions */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-base">Recent Transactions</h3>
              <button
                onClick={() => onNavigate('wallet')}
                className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
              >
                Ledger
              </button>
            </div>
            <div className="space-y-2.5">
              {wallet.entries.slice(0, 4).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between text-xs py-1.5 border-b last:border-0 border-slate-100 dark:border-slate-800/60"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-medium truncate">{tx.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`font-bold shrink-0 ${
                      tx.amount >= 0 ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} cr
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Evaluator Demo Mode / Test Scenarios */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
        <button
          onClick={() => setShowTestGuide(!showTestGuide)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-2.5">
            <FlaskConical className="w-4 h-4 text-violet-500" />
            <div>
              <h3 className="font-display font-bold text-sm">
                Demo Mode & Evaluator Test Scenarios
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Quick guide to verify all booking, refund, completion, and ledger rules
              </p>
            </div>
          </div>
          {showTestGuide ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showTestGuide && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#111827]">
              <p className="font-semibold text-slate-900 dark:text-white mb-1">
                1. Test 50% vs 100% Cancellation Refund
              </p>
              <p>
                As <strong>Aarav Sharma</strong>, go to <strong>My Learning</strong>. Cancel{' '}
                <em>UI/UX Design</em> (starts in &lt;2h → 50% refund = 1 cr) or{' '}
                <em>Public Speaking</em> (starts in 16h → 100% refund = 2 cr).
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#111827]">
              <p className="font-semibold text-slate-900 dark:text-white mb-1">
                2. Test Mentor Completion & Earning
              </p>
              <p>
                Switch to <strong>Elena Rostova</strong>, go to <strong>Mentor Desk</strong>, and
                complete the <em>Guitar</em> session (started 1h ago) to earn +2 credits.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#111827]">
              <p className="font-semibold text-slate-900 dark:text-white mb-1">
                3. Test Self-Booking & 3-Booking Limit
              </p>
              <p>
                Try booking your own skill in <strong>Explore Skills</strong> (rejected). Book 1 more
                session as Aarav (reaches 3 active), then try a 4th (rejected).
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#111827]">
              <p className="font-semibold text-slate-900 dark:text-white mb-1">
                4. Test Rating & Persistence
              </p>
              <p>
                Switch to <strong>Maya Patel</strong> → <strong>My Learning</strong> to view her
                rated session, or complete & rate a new one. Refresh page to verify persistence.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
