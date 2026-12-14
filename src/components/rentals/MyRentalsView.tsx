import React, { useMemo, useState } from 'react';
import { Calendar, List, Star, XCircle, CheckCircle2, Clock } from 'lucide-react';
import { useCampusGear } from '../../context/CampusGearContext';
import type { Rental } from '../../types/campusgear';
import { ConfirmDialog } from '../ui/ConfirmDialog';

type RentalTab = 'All' | 'Upcoming' | 'Active' | 'Returned' | 'Cancelled';

export const MyRentalsView: React.FC = () => {
  const { state, handleCancelRental, handleRateRental } = useCampusGear();
  const [tab, setTab] = useState<RentalTab>('All');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [cancelTarget, setCancelTarget] = useState<Rental | null>(null);
  const [ratingDrafts, setRatingDrafts] = useState<Record<string, number>>({});

  const myRentals = useMemo(
    () =>
      state.rentals
        .filter((r) => r.borrowerId === state.activeMemberId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [state.rentals, state.activeMemberId]
  );

  const filteredRentals = useMemo(() => {
    const now = Date.now();
    return myRentals.filter((r) => {
      if (tab === 'All') return true;
      if (tab === 'Returned') return r.status === 'Returned';
      if (tab === 'Cancelled') return r.status === 'Cancelled';
      if (tab === 'Upcoming') return r.status === 'Booked' && new Date(r.pickupTime).getTime() > now;
      if (tab === 'Active') {
        return (
          r.status === 'Booked' &&
          new Date(r.pickupTime).getTime() <= now &&
          new Date(r.returnTime).getTime() >= now
        );
      }
      return true;
    });
  }, [myRentals, tab]);

  const getRefundPreview = (rental: Rental) => {
    const msUntilPickup = new Date(rental.pickupTime).getTime() - Date.now();
    const isFull = msUntilPickup >= 2 * 60 * 60 * 1000;
    const refund = isFull ? rental.creditCost : Math.floor(rental.creditCost / 2);
    return { isFull, refund };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">My Rentals</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track pickups, returns, cancellations, and rate returned gear.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-1 self-start">
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-slate-500'
            }`}
          >
            <List className="w-3.5 h-3.5" /> List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              viewMode === 'calendar' ? 'bg-blue-600 text-white' : 'text-slate-500'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Calendar
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['All', 'Upcoming', 'Active', 'Returned', 'Cancelled'] as RentalTab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              tab === t
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {filteredRentals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center">
          <p className="text-sm text-slate-500">No rentals found in "{tab}".</p>
        </div>
      ) : viewMode === 'calendar' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRentals.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-4 space-y-2"
            >
              <div className="text-xs font-bold text-blue-500 uppercase">{r.status}</div>
              <p className="font-display font-bold text-base">{r.equipmentName}</p>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Pickup: {new Date(r.pickupTime).toLocaleString()}
              </p>
              <p className="text-xs text-slate-500">
                Return: {new Date(r.returnTime).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRentals.map((rental) => {
            const owner = state.members.find((m) => m.id === rental.ownerId);
            const draftStars = ratingDrafts[rental.id] ?? 5;

            return (
              <div
                key={rental.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          rental.status === 'Booked'
                            ? 'bg-blue-500/10 text-blue-500'
                            : rental.status === 'Returned'
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : 'bg-slate-500/10 text-slate-500'
                        }`}
                      >
                        {rental.status}
                      </span>
                      <span className="font-mono text-xs text-slate-400">{rental.id}</span>
                    </div>
                    <h3 className="font-display font-bold text-lg mt-2">{rental.equipmentName}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Owner: <strong>{owner?.name}</strong> • Pickup:{' '}
                      {new Date(rental.pickupTime).toLocaleString()} • Return:{' '}
                      {new Date(rental.returnTime).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-bold text-blue-500">{rental.creditCost} credits</p>
                      {rental.status === 'Cancelled' && rental.refundAmount !== undefined && (
                        <p className="text-[11px] text-emerald-500">
                          Refunded {rental.refundAmount} cr
                        </p>
                      )}
                    </div>

                    {rental.status === 'Booked' && (
                      <button
                        onClick={() => setCancelTarget(rental)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-500/30 text-rose-500 hover:bg-rose-500/10"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>

                {rental.status === 'Returned' && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                    {rental.rating !== undefined ? (
                      <div className="flex items-center gap-2 text-xs text-emerald-500">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>You rated this equipment {rental.rating}★</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              onClick={() =>
                                setRatingDrafts((prev) => ({ ...prev, [rental.id]: star }))
                              }
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= draftStars
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-slate-300 dark:text-slate-700'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <button
                          onClick={() => handleRateRental(rental.id, draftStars)}
                          className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-violet-600 text-white"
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
          title="Cancel Rental?"
          description={(() => {
            const { isFull, refund } = getRefundPreview(cancelTarget);
            return isFull
              ? `Cancelling "${cancelTarget.equipmentName}" at least 2 hours before pickup gives a 100% refund (${refund} credits).`
              : `Cancelling "${cancelTarget.equipmentName}" less than 2 hours before pickup gives a 50% refund rounded down (${refund} credits).`;
          })()}
          confirmLabel="Confirm Cancellation"
          variant="danger"
          onConfirm={() => {
            handleCancelRental(cancelTarget.id);
            setCancelTarget(null);
          }}
          onCancel={() => setCancelTarget(null)}
        />
      )}
    </div>
  );
};
