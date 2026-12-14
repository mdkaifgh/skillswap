import React, { useMemo, useState } from 'react';
import {
  Search,
  Star,
  Clock,
  Coins,
  Sparkles,
  Calendar,
  CheckCircle2,
  AlertCircle,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { getSmartMatches } from '../../engine/skillswapEngine';
import type { SkillCategory, SkillLevel, SkillOffer } from '../../types/skillswap';

const CATEGORIES: ('All' | SkillCategory)[] = [
  'All',
  'Programming',
  'Design',
  'Media',
  'Communication',
  'Academics',
  'Productivity',
  'Music',
];

const LEVELS: ('All' | SkillLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export const ExploreSkillsView: React.FC = () => {
  const { state, handleBookSession } = useSkillSwap();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | SkillCategory>('All');
  const [level, setLevel] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<'rating' | 'cost_asc' | 'cost_desc'>('rating');

  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBookingId, setConfirmedBookingId] = useState<string | null>(null);

  const smartMatches = useMemo(
    () => getSmartMatches(state, state.activeMemberId, 3),
    [state]
  );

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.offers
      .filter((offer) => {
        const mentor = state.members.find((m) => m.id === offer.mentorId);
        const matchesQuery =
          !q ||
          offer.title.toLowerCase().includes(q) ||
          (mentor?.name.toLowerCase().includes(q) ?? false) ||
          offer.description.toLowerCase().includes(q);
        const matchesCat = category === 'All' || offer.category === category;
        const matchesLvl = level === 'All' || offer.level === level;
        return matchesQuery && matchesCat && matchesLvl;
      })
      .sort((a, b) => {
        if (sortBy === 'cost_asc') return a.creditCost - b.creditCost;
        if (sortBy === 'cost_desc') return b.creditCost - a.creditCost;
        return b.averageRating - a.averageRating;
      });
  }, [state.offers, state.members, search, category, level, sortBy]);

  const openModal = (offer: SkillOffer) => {
    setSelectedOffer(offer);
    const firstAvailable = offer.slots.find((s) => !s.isBooked);
    setSelectedSlotId(firstAvailable?.id || '');
    setBookingError(null);
    setConfirmedBookingId(null);
  };

  const submitBooking = () => {
    if (!selectedOffer || !selectedSlotId) {
      setBookingError('Please select an available time slot.');
      return;
    }
    setBookingError(null);
    const res = handleBookSession(selectedOffer.id, selectedSlotId);
    if (!res.ok) {
      setBookingError(res.error || 'Booking failed.');
    } else if (res.bookingId) {
      setConfirmedBookingId(res.bookingId);
    }
  };

  // Keep modal offer in sync with state
  const liveSelectedOffer = selectedOffer
    ? state.offers.find((o) => o.id === selectedOffer.id) || selectedOffer
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Explore Skills</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Discover peer-led sessions and book with your time credits.
        </p>
      </div>

      {/* Smart Match Strip */}
      {smartMatches.length > 0 && (
        <div className="rounded-2xl border border-violet-500/25 bg-gradient-to-r from-violet-600/10 via-blue-600/5 to-transparent p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-violet-500" />
            <h3 className="font-display font-bold text-sm">Smart Match For You</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {smartMatches.map(({ offer, reasons }) => {
              const mentor = state.members.find((m) => m.id === offer.mentorId);
              return (
                <button
                  key={offer.id}
                  onClick={() => openModal(offer)}
                  className="text-left rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-[#0B1120]/90 p-3.5 hover:border-violet-500/50 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">{offer.title}</span>
                    <span className="text-xs font-bold text-violet-600 dark:text-violet-400 shrink-0">
                      {offer.creditCost} cr
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{mentor?.name}</p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-2 truncate">
                    ✓ {reasons[0]}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by skill title or mentor name..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>

          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as 'All' | SkillLevel)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
          >
            {LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                Level: {lvl}
              </option>
            ))}
          </select>

          <div className="relative flex items-center">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'rating' | 'cost_asc' | 'cost_desc')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            >
              <option value="rating">Sort: Highest Rated</option>
              <option value="cost_asc">Sort: Credits (Low → High)</option>
              <option value="cost_desc">Sort: Credits (High → Low)</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Skill Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            No skill offers match your current filters.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setCategory('All');
              setLevel('All');
            }}
            className="mt-3 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredOffers.map((offer) => {
            const mentor = state.members.find((m) => m.id === offer.mentorId);
            const openSlots = offer.slots.filter((s) => !s.isBooked).length;
            const isFullyBooked = openSlots === 0;
            const isOwnOffer = offer.mentorId === state.activeMemberId;

            return (
              <div
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm hover:border-violet-500/40 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                      {offer.category}
                    </span>
                    <div className="flex items-center gap-1 text-xs font-semibold text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      <span>{offer.averageRating > 0 ? offer.averageRating.toFixed(1) : 'New'}</span>
                      {offer.ratingCount > 0 && (
                        <span className="text-slate-400 font-normal">({offer.ratingCount})</span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    {offer.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {offer.description}
                  </p>

                  <div className="mt-4 flex items-center gap-2.5">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                      style={{ backgroundColor: mentor?.accentColor || '#7C3AED' }}
                    >
                      {mentor?.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {mentor?.name} {isOwnOffer && '(You)'}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">{offer.level}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {offer.duration}m
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-violet-600 dark:text-violet-400">
                      <Coins className="w-3.5 h-3.5" />
                      {offer.creditCost} cr
                    </span>
                  </div>

                  {isFullyBooked ? (
                    <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500">
                      Fully Booked
                    </span>
                  ) : (
                    <button
                      onClick={() => openModal(offer)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white shadow-md shadow-violet-500/20 transition-all"
                    >
                      View & Book ({openSlots})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Skill Detail & Booking Modal */}
      {liveSelectedOffer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-violet-500/10 text-violet-600 dark:text-violet-300">
                  {liveSelectedOffer.category} • {liveSelectedOffer.level}
                </span>
                <h3 className="font-display text-xl font-bold mt-2">{liveSelectedOffer.title}</h3>
              </div>
              <button
                onClick={() => setSelectedOffer(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              {liveSelectedOffer.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#111827] p-3 rounded-xl">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-500" />
                {liveSelectedOffer.duration} minutes
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-violet-600 dark:text-violet-400">
                <Coins className="w-4 h-4" />
                {liveSelectedOffer.creditCost} credits
              </span>
              <span className="flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                {liveSelectedOffer.averageRating > 0
                  ? `${liveSelectedOffer.averageRating} (${liveSelectedOffer.ratingCount} reviews)`
                  : 'No reviews yet'}
              </span>
            </div>

            {confirmedBookingId ? (
              <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <h4 className="font-display font-bold text-base text-emerald-600 dark:text-emerald-400">
                  Booking Confirmed!
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  Booking ID: <strong className="font-mono">{confirmedBookingId}</strong>
                </p>
                <button
                  onClick={() => setSelectedOffer(null)}
                  className="mt-4 px-5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="mt-5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Select an Available Time Slot
                  </label>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {liveSelectedOffer.slots.map((slot) => {
                      const isSelected = selectedSlotId === slot.id;
                      return (
                        <button
                          key={slot.id}
                          disabled={slot.isBooked}
                          onClick={() => {
                            setSelectedSlotId(slot.id);
                            setBookingError(null);
                          }}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-all ${
                            slot.isBooked
                              ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 text-slate-400 cursor-not-allowed line-through'
                              : isSelected
                                ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                                : 'border-slate-200 dark:border-slate-800 hover:border-violet-500/40'
                          }`}
                        >
                          <span>
                            {new Date(slot.startTime).toLocaleString([], {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span className="text-[11px] font-semibold">
                            {slot.isBooked ? 'Booked' : isSelected ? 'Selected' : 'Available'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {bookingError && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <div className="mt-6 flex items-center justify-end gap-3">
                  <button
                    onClick={() => setSelectedOffer(null)}
                    className="px-4 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submitBooking}
                    className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white shadow-lg shadow-violet-500/20"
                  >
                    Confirm Booking ({liveSelectedOffer.creditCost} cr)
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
