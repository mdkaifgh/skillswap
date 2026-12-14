import type {
  ActionResult,
  AppState,
  Booking,
  LedgerEntry,
  SessionDuration,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SmartMatchRecommendation,
  TimeSlot,
} from '../types/skillswap';

export const INITIAL_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;

let idCounter = 1000;
function generateId(prefix: string): string {
  idCounter += 1;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${idCounter}-${rand}`;
}

/**
 * Derives a member's current credit balance strictly from the ledger.
 * Every member starts with 0 in ledger + INITIAL_GRANT of 10, so sum of all
 * ledger entries for the member equals their exact balance.
 */
export function getMemberBalance(memberId: string, ledger: LedgerEntry[]): number {
  return ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
}

export function getMemberWalletSummary(memberId: string, ledger: LedgerEntry[]) {
  const entries = ledger
    .filter((e) => e.memberId === memberId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const balance = entries.reduce((sum, e) => sum + e.amount, 0);
  const totalEarned = entries
    .filter((e) => e.type === 'MENTOR_EARNING' || e.type === 'INITIAL_GRANT')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalSpent = entries
    .filter((e) => e.type === 'BOOKING_DEBIT')
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);
  const totalRefunded = entries
    .filter((e) => e.type === 'CANCELLATION_REFUND')
    .reduce((sum, e) => sum + e.amount, 0);

  return {
    balance,
    totalEarned,
    totalSpent,
    totalRefunded,
    entries,
  };
}

function slotsOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const s1 = new Date(aStart).getTime();
  const e1 = new Date(aEnd).getTime();
  const s2 = new Date(bStart).getTime();
  const e2 = new Date(bEnd).getTime();
  return s1 < e2 && s2 < e1;
}

/**
 * Books a session with strict validation:
 * 1. Self-booking prevention
 * 2. Slot exists & not already booked
 * 3. Slot not in the past
 * 4. Max 3 active (Booked) bookings per learner
 * 5. Sufficient credits
 * 6. No overlapping active sessions for learner
 */
export function bookSession(
  state: AppState,
  learnerId: string,
  offerId: string,
  slotId: string,
  now: Date = new Date()
): ActionResult<{ state: AppState; booking: Booking }> {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer not found.' };
  }

  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      error: 'Self-booking is not allowed. You cannot book your own skill offer.',
    };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found.' };
  }

  const hasActiveBookingOnSlot = state.bookings.some(
    (b) => b.slotId === slotId && b.status === 'Booked'
  );
  if (slot.isBooked || hasActiveBookingOnSlot) {
    return {
      ok: false,
      error: 'This time slot has already been booked by another student.',
    };
  }

  if (new Date(slot.startTime).getTime() <= now.getTime()) {
    return {
      ok: false,
      error: 'Cannot book a time slot in the past.',
    };
  }

  const activeLearnerBookings = state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked'
  );
  if (activeLearnerBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Maximum ${MAX_ACTIVE_BOOKINGS} active bookings allowed per learner. Complete or cancel an existing session first.`,
    };
  }

  const balance = getMemberBalance(learnerId, state.ledger);
  if (balance < offer.creditCost) {
    return {
      ok: false,
      error: `Insufficient credits. This session costs ${offer.creditCost} credits, but you only have ${balance}.`,
    };
  }

  const overlapping = activeLearnerBookings.find((b) =>
    slotsOverlap(b.startTime, b.endTime, slot.startTime, slot.endTime)
  );
  if (overlapping) {
    return {
      ok: false,
      error: `Overlapping session detected with "${overlapping.skillTitle}" (${new Date(
        overlapping.startTime
      ).toLocaleString()}).`,
    };
  }

  const bookingId = generateId('BK');
  const createdAt = now.toISOString();

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    skillTitle: offer.title,
    category: offer.category,
    startTime: slot.startTime,
    endTime: slot.endTime,
    creditsPaid: offer.creditCost,
    status: 'Booked',
    createdAt,
  };

  const debitEntry: LedgerEntry = {
    id: generateId('TX'),
    memberId: learnerId,
    type: 'BOOKING_DEBIT',
    amount: -offer.creditCost,
    description: `Booked "${offer.title}"`,
    relatedBookingId: bookingId,
    relatedSkillTitle: offer.title,
    createdAt,
  };

  const nextOffers = state.offers.map((o) =>
    o.id === offerId
      ? {
          ...o,
          slots: o.slots.map((s) => (s.id === slotId ? { ...s, isBooked: true } : s)),
        }
      : o
  );

  return {
    ok: true,
    data: {
      booking: newBooking,
      state: {
        ...state,
        offers: nextOffers,
        bookings: [newBooking, ...state.bookings],
        ledger: [debitEntry, ...state.ledger],
      },
    },
  };
}

/**
 * Cancels a Booked session:
 * - Only Booked sessions can be cancelled
 * - >= 2 hours before start: 100% refund
 * - < 2 hours before start: 50% refund, rounded down
 * - Releases the slot
 * - Creates a ledger entry for any refund > 0
 */
export function cancelSession(
  state: AppState,
  bookingId: string,
  actorId: string,
  now: Date = new Date()
): ActionResult<{ state: AppState; refundAmount: number; fullRefund: boolean }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (booking.learnerId !== actorId) {
    return { ok: false, error: 'Only the learner who booked this session can cancel it.' };
  }

  if (booking.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot cancel a session with status "${booking.status}". Only Booked sessions can be cancelled.`,
    };
  }

  const msUntilStart = new Date(booking.startTime).getTime() - now.getTime();
  const twoHoursMs = 2 * 60 * 60 * 1000;
  const fullRefund = msUntilStart >= twoHoursMs;
  const refundAmount = fullRefund
    ? booking.creditsPaid
    : Math.floor(booking.creditsPaid * 0.5);

  const cancelledAt = now.toISOString();

  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: 'Cancelled' as const,
          cancelledAt,
          refundAmount,
        }
      : b
  );

  const nextOffers = state.offers.map((o) =>
    o.id === booking.offerId
      ? {
          ...o,
          slots: o.slots.map((s) =>
            s.id === booking.slotId ? { ...s, isBooked: false } : s
          ),
        }
      : o
  );

  const nextLedger = [...state.ledger];
  if (refundAmount > 0) {
    nextLedger.unshift({
      id: generateId('TX'),
      memberId: booking.learnerId,
      type: 'CANCELLATION_REFUND',
      amount: refundAmount,
      description: `${fullRefund ? 'Full (100%)' : 'Late (50%)'} refund for "${booking.skillTitle}"`,
      relatedBookingId: booking.id,
      relatedSkillTitle: booking.skillTitle,
      createdAt: cancelledAt,
    });
  }

  return {
    ok: true,
    data: {
      refundAmount,
      fullRefund,
      state: {
        ...state,
        offers: nextOffers,
        bookings: nextBookings,
        ledger: nextLedger,
      },
    },
  };
}

/**
 * Completes a Booked session by its mentor:
 * - Only Booked sessions can be completed
 * - Only after session startTime
 * - Adds creditsPaid to mentor via MENTOR_EARNING ledger entry
 */
export function completeSession(
  state: AppState,
  bookingId: string,
  mentorId: string,
  now: Date = new Date()
): ActionResult<{ state: AppState }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (booking.mentorId !== mentorId) {
    return { ok: false, error: 'Only the assigned mentor can complete this session.' };
  }

  if (booking.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot complete a session that is already "${booking.status}".`,
    };
  }

  if (now.getTime() < new Date(booking.startTime).getTime()) {
    return {
      ok: false,
      error: 'A session can only be marked as completed after its scheduled start time.',
    };
  }

  const completedAt = now.toISOString();

  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: 'Completed' as const,
          completedAt,
        }
      : b
  );

  const earningEntry: LedgerEntry = {
    id: generateId('TX'),
    memberId: mentorId,
    type: 'MENTOR_EARNING',
    amount: booking.creditsPaid,
    description: `Taught "${booking.skillTitle}"`,
    relatedBookingId: booking.id,
    relatedSkillTitle: booking.skillTitle,
    createdAt: completedAt,
  };

  return {
    ok: true,
    data: {
      state: {
        ...state,
        bookings: nextBookings,
        ledger: [earningEntry, ...state.ledger],
      },
    },
  };
}

/**
 * Rates a Completed session (1-5 stars) once, and updates offer averageRating immediately.
 */
export function rateSession(
  state: AppState,
  bookingId: string,
  learnerId: string,
  stars: number,
  comment?: string,
  now: Date = new Date()
): ActionResult<{ state: AppState }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (booking.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner can rate this session.' };
  }

  if (booking.status !== 'Completed') {
    return { ok: false, error: 'Only completed sessions can be rated.' };
  }

  if (booking.rating) {
    return { ok: false, error: 'You have already rated this session.' };
  }

  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { ok: false, error: 'Rating must be between 1 and 5 stars.' };
  }

  const ratedAt = now.toISOString();
  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          rating: { stars, comment: comment?.trim() || undefined, ratedAt },
        }
      : b
  );

  const nextOffers = state.offers.map((offer) => {
    if (offer.id !== booking.offerId) return offer;
    const totalScore = offer.averageRating * offer.ratingCount + stars;
    const nextCount = offer.ratingCount + 1;
    return {
      ...offer,
      averageRating: Number((totalScore / nextCount).toFixed(2)),
      ratingCount: nextCount,
    };
  });

  return {
    ok: true,
    data: {
      state: {
        ...state,
        bookings: nextBookings,
        offers: nextOffers,
      },
    },
  };
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number;
  slotStartTimes: string[];
}

export function createOffer(
  state: AppState,
  mentorId: string,
  input: CreateOfferInput,
  now: Date = new Date()
): ActionResult<{ state: AppState; offer: SkillOffer }> {
  const title = input.title.trim();
  const description = input.description.trim();

  if (title.length < 3) {
    return { ok: false, error: 'Skill title must be at least 3 characters.' };
  }
  if (description.length < 10) {
    return { ok: false, error: 'Description must be at least 10 characters.' };
  }
  if (input.creditCost < 1 || input.creditCost > 5 || !Number.isInteger(input.creditCost)) {
    return { ok: false, error: 'Credit cost must be a whole number between 1 and 5.' };
  }
  if (input.duration !== 30 && input.duration !== 60) {
    return { ok: false, error: 'Session duration must be 30 or 60 minutes.' };
  }
  if (!input.slotStartTimes || input.slotStartTimes.length === 0) {
    return { ok: false, error: 'Please add at least one valid future time slot.' };
  }

  const offerId = generateId('OFF');
  const slots: TimeSlot[] = [];

  for (const startIso of input.slotStartTimes) {
    const startDate = new Date(startIso);
    if (Number.isNaN(startDate.getTime()) || startDate.getTime() <= now.getTime()) {
      return { ok: false, error: 'All time slots must be valid dates in the future.' };
    }
    const endDate = new Date(startDate.getTime() + input.duration * 60 * 1000);
    slots.push({
      id: generateId('SLT'),
      offerId,
      startTime: startDate.toISOString(),
      endTime: endDate.toISOString(),
      isBooked: false,
    });
  }

  const newOffer: SkillOffer = {
    id: offerId,
    mentorId,
    title,
    description,
    category: input.category,
    level: input.level,
    duration: input.duration,
    creditCost: input.creditCost,
    averageRating: 0,
    ratingCount: 0,
    slots,
    createdAt: now.toISOString(),
  };

  return {
    ok: true,
    data: {
      offer: newOffer,
      state: {
        ...state,
        offers: [newOffer, ...state.offers],
      },
    },
  };
}

/**
 * Transparent rule-based Smart Match recommendation engine.
 */
export function getSmartMatches(
  state: AppState,
  memberId: string,
  limit = 4
): SmartMatchRecommendation[] {
  const member = state.members.find((m) => m.id === memberId);
  if (!member) return [];

  const balance = getMemberBalance(memberId, state.ledger);
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const bookedCategories = new Set(memberBookings.map((b) => b.category));
  const bookedOfferIds = new Set(memberBookings.map((b) => b.offerId));

  const recommendations: SmartMatchRecommendation[] = [];

  for (const offer of state.offers) {
    if (offer.mentorId === memberId) continue;
    const availableSlots = offer.slots.filter((s) => !s.isBooked);
    if (availableSlots.length === 0) continue;

    let score = 0;
    const reasons: string[] = [];

    const interestMatch = member.learningInterests.some(
      (interest) =>
        offer.title.toLowerCase().includes(interest.toLowerCase()) ||
        offer.category.toLowerCase().includes(interest.toLowerCase()) ||
        offer.description.toLowerCase().includes(interest.toLowerCase())
    );
    if (interestMatch) {
      score += 40;
      reasons.push('Matches your learning interests');
    }

    if (bookedCategories.has(offer.category) && !bookedOfferIds.has(offer.id)) {
      score += 25;
      reasons.push(`Builds on your ${offer.category} bookings`);
    }

    if (offer.creditCost <= balance) {
      score += 20;
      reasons.push(`Affordable (${offer.creditCost} cr) with your ${balance} cr balance`);
    }

    if (offer.averageRating >= 4.7) {
      score += 15;
      reasons.push(`Top-rated mentor (${offer.averageRating}★)`);
    }

    if (reasons.length === 0) {
      reasons.push(`Popular ${offer.category} skill with ${availableSlots.length} open slots`);
      score += 10;
    }

    recommendations.push({ offer, score, reasons });
  }

  return recommendations.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function exportLedgerToCsv(_memberName: string, entries: LedgerEntry[]): string {
  const headers = ['Transaction ID', 'Date', 'Type', 'Description', 'Related Skill', 'Amount (Credits)'];
  const rows = entries.map((e) => [
    e.id,
    new Date(e.createdAt).toISOString(),
    e.type,
    `"${e.description.replace(/"/g, '""')}"`,
    `"${(e.relatedSkillTitle || '').replace(/"/g, '""')}"`,
    e.amount.toString(),
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
