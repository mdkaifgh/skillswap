import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Clock, GraduationCap, Users } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import type { SessionDuration, SkillCategory, SkillLevel } from '../../types/skillswap';

const CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Media',
  'Communication',
  'Academics',
  'Productivity',
  'Music',
];

const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const MentorDeskView: React.FC = () => {
  const { state, handleCreateOffer, handleCompleteSession } = useSkillSwap();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [duration, setDuration] = useState<SessionDuration>(60);
  const [creditCost, setCreditCost] = useState<number>(3);
  const [slotInput, setSlotInput] = useState<string>(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [slots, setSlots] = useState<string[]>([]);

  const myOffers = state.offers.filter((o) => o.mentorId === state.activeMemberId);
  const mentorBookings = state.bookings
    .filter((b) => b.mentorId === state.activeMemberId)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const addSlot = () => {
    if (!slotInput) return;
    const iso = new Date(slotInput).toISOString();
    if (!slots.includes(iso)) {
      setSlots((prev) => [...prev, iso]);
    }
  };

  const removeSlot = (iso: string) => {
    setSlots((prev) => prev.filter((s) => s !== iso));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = handleCreateOffer({
      title,
      description,
      category,
      level,
      duration,
      creditCost,
      slotStartTimes: slots,
    });
    if (res.ok) {
      setTitle('');
      setDescription('');
      setSlots([]);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Mentor Desk</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Publish skill offers, manage your teaching schedule, and complete sessions to earn credits.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Create Skill Offer Form */}
        <form
          onSubmit={onSubmit}
          className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm space-y-4 self-start"
        >
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-violet-500" />
            <h3 className="font-display font-bold text-base">Create Skill Offer</h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Skill Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., React Performance Optimization"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will students learn in this session?"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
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
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Duration
              </label>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) as SessionDuration)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-sm"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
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

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Add Time Slots
            </label>
            <div className="flex gap-2">
              <input
                type="datetime-local"
                value={slotInput}
                onChange={(e) => setSlotInput(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={addSlot}
                className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {slots.length > 0 && (
              <div className="mt-2.5 space-y-1.5">
                {slots.map((s) => (
                  <div
                    key={s}
                    className="flex items-center justify-between text-xs bg-slate-50 dark:bg-[#111827] px-3 py-1.5 rounded-lg"
                  >
                    <span>{new Date(s).toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => removeSlot(s)}
                      className="text-rose-500 hover:text-rose-400"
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
            className="w-full py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white shadow-lg shadow-violet-500/20"
          >
            Publish Skill Offer
          </button>
        </form>

        {/* Right Column: Bookings for My Offers + My Published Offers */}
        <div className="lg:col-span-3 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-blue-500" />
              <h3 className="font-display font-bold text-base">
                Bookings for Your Offers ({mentorBookings.length})
              </h3>
            </div>

            {mentorBookings.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No learners have booked your offers yet.
              </p>
            ) : (
              <div className="space-y-3">
                {mentorBookings.map((b) => {
                  const learner = state.members.find((m) => m.id === b.learnerId);
                  const hasStarted = Date.now() >= new Date(b.startTime).getTime();

                  return (
                    <div
                      key={b.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-[#111827]/60 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                              b.status === 'Booked'
                                ? 'bg-blue-500/10 text-blue-500'
                                : b.status === 'Completed'
                                  ? 'bg-emerald-500/10 text-emerald-500'
                                  : 'bg-slate-500/10 text-slate-500'
                            }`}
                          >
                            {b.status}
                          </span>
                          <span className="font-semibold text-sm">{b.skillTitle}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Learner: <strong>{learner?.name}</strong> •{' '}
                          {new Date(b.startTime).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-center">
                        <span className="text-xs font-bold text-violet-600 dark:text-violet-400">
                          +{b.creditsPaid} cr
                        </span>
                        {b.status === 'Booked' && (
                          <button
                            onClick={() => handleCompleteSession(b.id)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                              hasStarted
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-500 hover:bg-slate-300 dark:hover:bg-slate-700'
                            }`}
                            title={
                              hasStarted
                                ? 'Mark session completed and claim credits'
                                : 'Can only complete after session start time'
                            }
                          >
                            {hasStarted ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-5 shadow-sm">
            <h3 className="font-display font-bold text-base mb-3">
              Your Published Offers ({myOffers.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {myOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-[#111827]/60 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{offer.title}</span>
                    <span className="text-xs font-bold text-violet-500">{offer.creditCost} cr</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {offer.category} • {offer.level} • {offer.duration}m
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {offer.slots.filter((s) => !s.isBooked).length} / {offer.slots.length} slots open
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
