import React, { useMemo, useState } from 'react';
import {
  Search,
  Star,
  Clock,
  Coins,
  Calendar,
  CheckCircle2,
  AlertCircle,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { useCampusGear } from '../../context/CampusGearContext';
import type { Equipment, EquipmentCategory, EquipmentCondition } from '../../types/campusgear';

const CATEGORIES: ('All' | EquipmentCategory)[] = [
  'All',
  'Electronics',
  'Photography',
  'Sports',
  'Academic',
  'Accessories',
  'Musical Instruments',
];

const CONDITIONS: ('All' | EquipmentCondition)[] = ['All', 'Excellent', 'Good', 'Fair'];

export const MarketplaceView: React.FC = () => {
  const { state, handleBookEquipment } = useCampusGear();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | EquipmentCategory>('All');
  const [condition, setCondition] = useState<'All' | EquipmentCondition>('All');
  const [sortBy, setSortBy] = useState<'rating' | 'cost_asc' | 'cost_desc'>('rating');

  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedRentalId, setConfirmedRentalId] = useState<string | null>(null);

  const filteredEquipment = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.equipment
      .filter((eq) => {
        const owner = state.members.find((m) => m.id === eq.ownerId);
        const matchesQuery =
          !q ||
          eq.name.toLowerCase().includes(q) ||
          (owner?.name.toLowerCase().includes(q) ?? false);
        const matchesCat = category === 'All' || eq.category === category;
        const matchesCond = condition === 'All' || eq.condition === condition;
        return matchesQuery && matchesCat && matchesCond;
      })
      .sort((a, b) => {
        if (sortBy === 'cost_asc') return a.creditCost - b.creditCost;
        if (sortBy === 'cost_desc') return b.creditCost - a.creditCost;
        return b.averageRating - a.averageRating;
      });
  }, [state.equipment, state.members, search, category, condition, sortBy]);

  const openModal = (eq: Equipment) => {
    setSelectedEquipment(eq);
    const firstOpen = eq.slots.find((s) => s.status === 'available');
    setSelectedSlotId(firstOpen?.id || '');
    setBookingError(null);
    setConfirmedRentalId(null);
  };

  const submitBooking = () => {
    if (!selectedEquipment || !selectedSlotId) {
      setBookingError('Please select an available rental slot.');
      return;
    }
    setBookingError(null);
    const res = handleBookEquipment(selectedEquipment.id, selectedSlotId);
    if (!res.ok) {
      setBookingError(res.error || 'Booking failed.');
    } else if (res.rentalId) {
      setConfirmedRentalId(res.rentalId);
    }
  };

  const liveEquipment = selectedEquipment
    ? state.equipment.find((e) => e.id === selectedEquipment.id) || selectedEquipment
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Equipment Marketplace</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Search, filter, and book peer-owned campus gear with time credits.
        </p>
      </div>

      {/* Combined Search, Filters & Sort */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by equipment or owner name..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>

          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as 'All' | EquipmentCondition)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm"
          >
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                Condition: {c}
              </option>
            ))}
          </select>

          <div className="relative flex items-center">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'rating' | 'cost_asc' | 'cost_desc')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] pl-9 pr-3 py-2 text-sm"
            >
              <option value="rating">Sort: Highest Rated</option>
              <option value="cost_asc">Sort: Credits (Low → High)</option>
              <option value="cost_desc">Sort: Credits (High → Low)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Equipment Grid */}
      {filteredEquipment.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center">
          <p className="text-sm text-slate-500">No equipment matches your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredEquipment.map((eq) => {
            const owner = state.members.find((m) => m.id === eq.ownerId);
            const openSlots = eq.slots.filter((s) => s.status === 'available').length;
            const isFullyBooked = openSlots === 0;
            const isOwn = eq.ownerId === state.activeMemberId;

            return (
              <div
                key={eq.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm hover:border-blue-500/40 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                      {eq.category}
                    </span>
                    <div className="flex items-center gap-1 text-xs font-semibold text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      <span>{eq.averageRating > 0 ? eq.averageRating.toFixed(1) : 'New'}</span>
                      {eq.ratingCount > 0 && (
                        <span className="text-slate-400 font-normal">({eq.ratingCount})</span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display font-bold text-lg">{eq.name}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {eq.description}
                  </p>

                  <div className="mt-4 flex items-center gap-2.5">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                      style={{ backgroundColor: owner?.accentColor || '#3B82F6' }}
                    >
                      {owner?.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">
                        {owner?.name} {isOwn && '(You)'}
                      </p>
                      <p className="text-[11px] text-slate-400">Condition: {eq.condition}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {eq.durationHours}h
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                      <Coins className="w-3.5 h-3.5" />
                      {eq.creditCost} cr
                    </span>
                  </div>

                  {isFullyBooked ? (
                    <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500">
                      Fully Booked
                    </span>
                  ) : (
                    <button
                      onClick={() => openModal(eq)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white shadow-md shadow-blue-500/20"
                    >
                      Rent ({openSlots} slots)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Equipment Detail & Booking Modal */}
      {liveEquipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-300">
                  {liveEquipment.category} • {liveEquipment.condition}
                </span>
                <h3 className="font-display text-xl font-bold mt-2">{liveEquipment.name}</h3>
              </div>
              <button
                onClick={() => setSelectedEquipment(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 mt-3">
              {liveEquipment.description}
            </p>

            {confirmedRentalId ? (
              <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <h4 className="font-display font-bold text-base text-emerald-500">
                  Rental Confirmed!
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Rental ID: <strong className="font-mono">{confirmedRentalId}</strong>
                </p>
                <button
                  onClick={() => setSelectedEquipment(null)}
                  className="mt-4 px-5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="mt-5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Select Pickup & Return Slot
                  </label>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {liveEquipment.slots.map((slot) => {
                      const isBooked = slot.status === 'booked';
                      const isSelected = selectedSlotId === slot.id;
                      return (
                        <button
                          key={slot.id}
                          disabled={isBooked}
                          onClick={() => {
                            setSelectedSlotId(slot.id);
                            setBookingError(null);
                          }}
                          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
                            isBooked
                              ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 text-slate-400 cursor-not-allowed line-through'
                              : isSelected
                                ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-300'
                                : 'border-slate-200 dark:border-slate-800 hover:border-blue-500/40'
                          }`}
                        >
                          <span>
                            {new Date(slot.pickupTime).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            →{' '}
                            {new Date(slot.returnTime).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span className="text-[11px] font-semibold">
                            {isBooked ? 'Booked' : isSelected ? 'Selected' : 'Available'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {bookingError && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <div className="mt-6 flex items-center justify-end gap-3">
                  <button
                    onClick={() => setSelectedEquipment(null)}
                    className="px-4 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700"
                  >
                    Close
                  </button>
                  <button
                    onClick={submitBooking}
                    className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/20"
                  >
                    Confirm Rental ({liveEquipment.creditCost} cr)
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
