import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Clock, Wrench, Users } from 'lucide-react';
import { useCampusGear } from '../../context/CampusGearContext';
import type { EquipmentCategory, EquipmentCondition } from '../../types/campusgear';

const CATEGORIES: EquipmentCategory[] = [
  'Electronics',
  'Photography',
  'Sports',
  'Academic',
  'Accessories',
  'Musical Instruments',
];

const CONDITIONS: EquipmentCondition[] = ['Excellent', 'Good', 'Fair'];

export const OwnerDeskView: React.FC = () => {
  const { state, handleCreateListing, handleConfirmReturn } = useCampusGear();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('Electronics');
  const [condition, setCondition] = useState<EquipmentCondition>('Excellent');
  const [durationHours, setDurationHours] = useState(24);
  const [creditCost, setCreditCost] = useState(3);

  const [pickupInput, setPickupInput] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [returnInput, setReturnInput] = useState(() => {
    const d = new Date(Date.now() + 48 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [slots, setSlots] = useState<{ pickupTime: string; returnTime: string }[]>([]);

  const myListings = state.equipment.filter((e) => e.ownerId === state.activeMemberId);
  const incomingRentals = state.rentals
    .filter((r) => r.ownerId === state.activeMemberId)
    .sort((a, b) => new Date(a.pickupTime).getTime() - new Date(b.pickupTime).getTime());

  const addSlot = () => {
    if (!pickupInput || !returnInput) return;
    setSlots((prev) => [
      ...prev,
      {
        pickupTime: new Date(pickupInput).toISOString(),
        returnTime: new Date(returnInput).toISOString(),
      },
    ]);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = handleCreateListing({
      name,
      description,
      category,
      condition,
      durationHours,
      creditCost,
      slots,
    });
    if (res.ok) {
      setName('');
      setDescription('');
      setSlots([]);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Owner Desk</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          List campus equipment, manage slots, and confirm returns to earn credits.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Create Listing Form */}
        <form
          onSubmit={onSubmit}
          className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm space-y-4 self-start"
        >
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-blue-500" />
            <h3 className="font-display font-bold text-base">List New Equipment</h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Equipment Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., DJI Osmo Mobile Gimbal"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Included accessories, pickup notes..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as EquipmentCondition)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm"
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Duration (Hours)
              </label>
              <input
                type="number"
                min={1}
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Credit Cost (1–5)
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={creditCost}
                onChange={(e) => setCreditCost(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-500">
              Add Pickup & Return Slot
            </label>
            <div className="grid grid-cols-1 gap-2">
              <input
                type="datetime-local"
                value={pickupInput}
                onChange={(e) => setPickupInput(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-1.5 text-xs"
              />
              <input
                type="datetime-local"
                value={returnInput}
                onChange={(e) => setReturnInput(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={addSlot}
                className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Slot
              </button>
            </div>
            {slots.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {slots.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-[11px] bg-slate-50 dark:bg-[#111827] px-3 py-1.5 rounded-lg"
                  >
                    <span>
                      {new Date(s.pickupTime).toLocaleDateString()} →{' '}
                      {new Date(s.returnTime).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSlots((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/20"
          >
            Publish Equipment
          </button>
        </form>

        {/* Incoming Bookings & My Listings */}
        <div className="lg:col-span-3 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-violet-500" />
              <h3 className="font-display font-bold text-base">
                Incoming Rentals ({incomingRentals.length})
              </h3>
            </div>

            {incomingRentals.length === 0 ? (
              <p className="text-sm text-slate-500">No incoming rentals yet.</p>
            ) : (
              <div className="space-y-3">
                {incomingRentals.map((r) => {
                  const borrower = state.members.find((m) => m.id === r.borrowerId);
                  const canReturn = Date.now() >= new Date(r.returnTime).getTime();

                  return (
                    <div
                      key={r.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-[#111827]/60 p-4"
                    >
                      <div>
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500">
                          {r.status}
                        </span>
                        <p className="font-semibold text-sm mt-1">{r.equipmentName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Borrower: <strong>{borrower?.name}</strong> • Return:{' '}
                          {new Date(r.returnTime).toLocaleString()}
                        </p>
                      </div>

                      {r.status === 'Booked' && (
                        <button
                          onClick={() => handleConfirmReturn(r.id)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                            canReturn
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {canReturn ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          Confirm Return (+{r.creditCost} cr)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
            <h3 className="font-display font-bold text-base mb-3">
              My Equipment ({myListings.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {myListings.map((eq) => (
                <div
                  key={eq.id}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-[#111827]/60 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm truncate">{eq.name}</span>
                    <span className="text-xs font-bold text-blue-500">{eq.creditCost} cr</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {eq.category} • {eq.condition}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
