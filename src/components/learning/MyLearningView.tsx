import React, { useState } from 'react';
import { Calendar, List, Star, XCircle, CheckCircle2, Clock } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import type { Booking } from '../../types/skillswap';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export const MyLearningView: React.FC = () => {
  const { state, handleCancelSession, handleRateSession } = useSkillSwap();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [ratingDrafts, setRatingDrafts] = useState<Record<string, { stars: number; comment: string }>>({});

  const myBookings = state.bookings
    .filter((b) => b.learnerId === state.activeMemberId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const getRefundPreview = (booking: Booking) => {
    const msUntilStart = new Date(booking.startTime).getTime() - Date.now();
    const isFull = msUntilStart >= 2 * 60 * 60 * 1000;
    const refund = isFull ? booking.creditsPaid : Math.floor(booking.creditsPaid * 0.5);
    return { isFull, refund };
  };

  const upcomingForCalendar = myBookings
    .filter((b) => b.status === 'Booked')
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">My Learning</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your booked sessions, cancellations, and mentor ratings.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-1 self-start">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'list'
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            Sessions
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'calendar'
                ? 'bg-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Calendar
          </button>
        </div>
      </div>

      {myBookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            You haven't booked any sessions yet. Head to Explore Skills to get started!
          </p>
        </div>
      ) : viewMode === 'calendar' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
          <h3 className="font-display font-bold text-base mb-4">Upcoming Schedule</h3>
          {upcomingForCalendar.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming booked sessions on your calendar.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingForCalendar.map((b) => {
                const mentor = state.members.find((m) => m.id === b.mentorId);
                const d = new Date(b.startTime);
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wider">
                        {d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                      </div>
                      <p className="font-display font-bold text-base mt-1">{b.skillTitle}</p>
                      <p className="text-xs text-slate-500 mt-0.5">Mentor: {mentor?.name}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-violet-500/15 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5 text-violet-500" />
                        {d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{b.id}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {myBookings.map((booking) => {
            const mentor = state.members.find((m) => m.id === booking.mentorId);
            const draft = ratingDrafts[booking.id] || { stars: 5, comment: '' };

            const statusBadge =
              booking.status === 'Booked'
                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                : booking.status === 'Completed'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                  : 'bg-slate-500/10 text-slate-500 border-slate-500/20';

            return (
              <div
                key={booking.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge}`}>
                        {booking.status}
                      </span>
                      <span className="font-mono text-xs text-slate-400">{booking.id}</span>
                    </div>
                    <h3 className="font-display font-bold text-lg mt-2">{booking.skillTitle}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Mentor: <strong className="text-slate-700 dark:text-slate-200">{mentor?.name}</strong> •{' '}
                      {new Date(booking.startTime).toLocaleString([], {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 self-start md:self-center">
                    <div className="text-right">
                      <p className="text-sm font-bold text-violet-600 dark:text-violet-400">
                        {booking.creditsPaid} credits
                      </p>
                      {booking.status === 'Cancelled' && booking.refundAmount !== undefined && (
                        <p className="text-[11px] text-emerald-500">
                          Refunded {booking.refundAmount} cr
                        </p>
                      )}
                    </div>

                    {booking.status === 'Booked' && (
                      <button
                        onClick={() => setCancelTarget(booking)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                {/* Rating Section for Completed Sessions */}
                {booking.status === 'Completed' && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                    {booking.rating ? (
                      <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          You rated this session <strong>{booking.rating.stars}★</strong>
                          {booking.rating.comment ? ` — "${booking.rating.comment}"` : ''}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              onClick={() =>
                                setRatingDrafts((prev) => ({
                                  ...prev,
                                  [booking.id]: { ...draft, stars: star },
                                }))
                              }
                              className="p-0.5"
                              aria-label={`Rate ${star} stars`}
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= draft.stars
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-slate-300 dark:text-slate-700'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={draft.comment}
                          onChange={(e) =>
                            setRatingDrafts((prev) => ({
                              ...prev,
                              [booking.id]: { ...draft, comment: e.target.value },
                            }))
                          }
                          placeholder="Optional feedback..."
                          className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                        />
                        <button
                          onClick={() => handleRateSession(booking.id, draft.stars, draft.comment)}
                          className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-blue-600 text-white"
                        >
                          Submit Rating
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {cancelTarget && (
        <ConfirmDialog
          open={true}
          title="Cancel Session?"
          description={(() => {
            const { isFull, refund } = getRefundPreview(cancelTarget);
            return isFull
              ? `Cancelling "${cancelTarget.skillTitle}" at least 2 hours before start gives you a 100% refund (${refund} credits).`
              : `Cancelling "${cancelTarget.skillTitle}" less than 2 hours before start gives a 50% refund rounded down (${refund} credits).`;
          })()}
          confirmLabel="Confirm Cancellation"
          variant="danger"
          onConfirm={() => {
            handleCancelSession(cancelTarget.id);
            setCancelTarget(null);
          }}
          onCancel={() => setCancelTarget(null)}
        />
      )}
    </div>
  );
};
