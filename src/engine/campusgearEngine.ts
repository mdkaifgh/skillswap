import type {
  ActionResult,
  CampusGearState,
  Equipment,
  EquipmentCategory,
  EquipmentCondition,
  EquipmentRecommendation,
  Rental,
  Slot,
  Transaction,
} from '../types/campusgear';

export const INITIAL_CREDITS = 10;
export const MAX_ACTIVE_RENTALS = 3;

let seq = 100;
function nextId(prefix: string): string {
  seq += 1;
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${seq}`;
}

/**
 * Wallet balance = INITIAL_CREDITS (10) + sum of all member's transactions.
 */
export function getMemberBalance(memberId: string, transactions: Transaction[]): number {
  const delta = transactions
    .filter((t) => t.memberId === memberId)
    .reduce((sum, t) => sum + t.amount, 0);
  return INITIAL_CREDITS + delta;
}

export function getMemberWalletSummary(memberId: string, transactions: Transaction[]) {
  const history = transactions
    .filter((t) => t.memberId === memberId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const balance = getMemberBalance(memberId, transactions);
  const totalEarned = history
    .filter((t) => t.type === 'Earning')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalSpent = history
    .filter((t) => t.type === 'Booking')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const totalRefunded = history
    .filter((t) => t.type === 'Refund')
    .reduce((sum, t) => sum + t.amount, 0);

  return { balance, totalEarned, totalSpent, totalRefunded, history };
}

function intervalsOverlap(
  aPickup: string,
  aReturn: string,
  bPickup: string,
  bReturn: string
): boolean {
  const p1 = new Date(aPickup).getTime();
  const r1 = new Date(aReturn).getTime();
  const p2 = new Date(bPickup).getTime();
  const r2 = new Date(bReturn).getTime();
  return p1 < r2 && r1 > p2;
}

/**
 * Centralized Rental Booking Engine.
 * Enforces all 6 validations atomically.
 */
export function bookEquipment(
  state: CampusGearState,
  borrowerId: string,
  equipmentId: string,
  slotId: string,
  now: Date = new Date()
): ActionResult<{ state: CampusGearState; rental: Rental }> {
  const item = state.equipment.find((e) => e.id === equipmentId);
  if (!item) {
    return { ok: false, error: 'Equipment listing not found.' };
  }

  // Validation 6: Self-rental
  if (item.ownerId === borrowerId) {
    return { ok: false, error: 'You cannot rent equipment that you own.' };
  }

  const slot = item.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected rental slot not found.' };
  }

  // Validation 2: Slot already booked
  const activeSlotBooking = state.rentals.some(
    (r) => r.slotId === slotId && r.status === 'Booked'
  );
  if (slot.status === 'booked' || activeSlotBooking) {
    return { ok: false, error: 'This rental slot is no longer available.' };
  }

  // Validation 3: Past pickup time
  if (new Date(slot.pickupTime).getTime() <= now.getTime()) {
    return { ok: false, error: 'Cannot book a slot with a pickup time in the past.' };
  }

  // Validation 4: Max 3 active Booked rentals
  const activeRentals = state.rentals.filter(
    (r) => r.borrowerId === borrowerId && r.status === 'Booked'
  );
  if (activeRentals.length >= MAX_ACTIVE_RENTALS) {
    return {
      ok: false,
      error: `You already have ${MAX_ACTIVE_RENTALS} active rentals. Return or cancel one before booking another.`,
    };
  }

  // Validation 1: Insufficient credits
  const balance = getMemberBalance(borrowerId, state.transactions);
  if (balance < item.creditCost) {
    return {
      ok: false,
      error: 'Insufficient credits. Please earn more credits before renting.',
    };
  }

  // Validation 5: Overlapping rentals
  const overlapping = activeRentals.find((r) =>
    intervalsOverlap(slot.pickupTime, slot.returnTime, r.pickupTime, r.returnTime)
  );
  if (overlapping) {
    return {
      ok: false,
      error: `This slot overlaps with your existing rental "${overlapping.equipmentName}".`,
    };
  }

  const rentalId = nextId('RNT');
  const timestamp = now.toISOString();

  const newRental: Rental = {
    id: rentalId,
    borrowerId,
    ownerId: item.ownerId,
    equipmentId: item.id,
    equipmentName: item.name,
    category: item.category,
    slotId: slot.id,
    pickupTime: slot.pickupTime,
    returnTime: slot.returnTime,
    creditCost: item.creditCost,
    status: 'Booked',
    createdAt: timestamp,
  };

  const bookingTx: Transaction = {
    id: nextId('TX'),
    memberId: borrowerId,
    rentalId,
    type: 'Booking',
    amount: -item.creditCost,
    timestamp,
    description: `Rented "${item.name}"`,
  };

  const nextEquipment = state.equipment.map((e) =>
    e.id === equipmentId
      ? {
          ...e,
          slots: e.slots.map((s) =>
            s.id === slotId ? { ...s, status: 'booked' as const } : s
          ),
        }
      : e
  );

  return {
    ok: true,
    data: {
      rental: newRental,
      state: {
        ...state,
        equipment: nextEquipment,
        rentals: [newRental, ...state.rentals],
        transactions: [bookingTx, ...state.transactions],
      },
    },
  };
}

/**
 * Cancels a Booked rental:
 * - >= 2 hours before pickup: 100% refund
 * - < 2 hours before pickup: Math.floor(cost / 2)
 * - Releases slot & creates Refund transaction
 */
export function cancelRental(
  state: CampusGearState,
  rentalId: string,
  actorId: string,
  now: Date = new Date()
): ActionResult<{ state: CampusGearState; refundAmount: number; fullRefund: boolean }> {
  const rental = state.rentals.find((r) => r.id === rentalId);
  if (!rental) {
    return { ok: false, error: 'Rental not found.' };
  }

  if (rental.borrowerId !== actorId) {
    return { ok: false, error: 'Only the borrower can cancel this rental.' };
  }

  if (rental.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot cancel a rental with status "${rental.status}".`,
    };
  }

  const msUntilPickup = new Date(rental.pickupTime).getTime() - now.getTime();
  const fullRefund = msUntilPickup >= 2 * 60 * 60 * 1000;
  const refundAmount = fullRefund ? rental.creditCost : Math.floor(rental.creditCost / 2);
  const timestamp = now.toISOString();

  const nextRentals = state.rentals.map((r) =>
    r.id === rentalId
      ? {
          ...r,
          status: 'Cancelled' as const,
          cancelledAt: timestamp,
          refundAmount,
        }
      : r
  );

  const nextEquipment = state.equipment.map((e) =>
    e.id === rental.equipmentId
      ? {
          ...e,
          slots: e.slots.map((s) =>
            s.id === rental.slotId ? { ...s, status: 'available' as const } : s
          ),
        }
      : e
  );

  const nextTransactions = [...state.transactions];
  if (refundAmount > 0) {
    nextTransactions.unshift({
      id: nextId('TX'),
      memberId: rental.borrowerId,
      rentalId: rental.id,
      type: 'Refund',
      amount: refundAmount,
      timestamp,
      description: `${fullRefund ? 'Full (100%)' : 'Late (50%)'} refund for "${rental.equipmentName}"`,
    });
  }

  return {
    ok: true,
    data: {
      refundAmount,
      fullRefund,
      state: {
        ...state,
        equipment: nextEquipment,
        rentals: nextRentals,
        transactions: nextTransactions,
      },
    },
  };
}

/**
 * Owner confirms equipment return:
 * - Only owner can confirm
 * - Only Booked rentals
 * - Only at or after scheduled returnTime
 * - Transfers creditCost to owner via Earning transaction
 */
export function confirmReturn(
  state: CampusGearState,
  rentalId: string,
  ownerId: string,
  now: Date = new Date()
): ActionResult<{ state: CampusGearState }> {
  const rental = state.rentals.find((r) => r.id === rentalId);
  if (!rental) {
    return { ok: false, error: 'Rental not found.' };
  }

  if (rental.ownerId !== ownerId) {
    return { ok: false, error: 'Only the equipment owner can confirm return.' };
  }

  if (rental.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot mark a "${rental.status}" rental as Returned.`,
    };
  }

  if (now.getTime() < new Date(rental.returnTime).getTime()) {
    return {
      ok: false,
      error: 'Return can only be confirmed at or after the scheduled return time.',
    };
  }

  const timestamp = now.toISOString();

  const nextRentals = state.rentals.map((r) =>
    r.id === rentalId
      ? { ...r, status: 'Returned' as const, returnedAt: timestamp }
      : r
  );

  const earningTx: Transaction = {
    id: nextId('TX'),
    memberId: ownerId,
    rentalId: rental.id,
    type: 'Earning',
    amount: rental.creditCost,
    timestamp,
    description: `Earned from lending "${rental.equipmentName}"`,
  };

  return {
    ok: true,
    data: {
      state: {
        ...state,
        rentals: nextRentals,
        transactions: [earningTx, ...state.transactions],
      },
    },
  };
}

/**
 * Borrower rates a Returned rental (integer 1-5) once.
 */
export function rateRental(
  state: CampusGearState,
  rentalId: string,
  borrowerId: string,
  stars: number
): ActionResult<{ state: CampusGearState }> {
  const rental = state.rentals.find((r) => r.id === rentalId);
  if (!rental) {
    return { ok: false, error: 'Rental not found.' };
  }

  if (rental.borrowerId !== borrowerId) {
    return { ok: false, error: 'Only the borrower can rate this rental.' };
  }

  if (rental.status !== 'Returned') {
    return { ok: false, error: 'Only Returned rentals can be rated.' };
  }

  if (rental.rating !== undefined) {
    return { ok: false, error: 'You have already rated this rental.' };
  }

  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { ok: false, error: 'Rating must be an integer between 1 and 5.' };
  }

  const nextRentals = state.rentals.map((r) =>
    r.id === rentalId ? { ...r, rating: stars } : r
  );

  const nextEquipment = state.equipment.map((eq) => {
    if (eq.id !== rental.equipmentId) return eq;
    const total = eq.averageRating * eq.ratingCount + stars;
    const nextCount = eq.ratingCount + 1;
    return {
      ...eq,
      averageRating: Number((total / nextCount).toFixed(2)),
      ratingCount: nextCount,
    };
  });

  return {
    ok: true,
    data: {
      state: {
        ...state,
        rentals: nextRentals,
        equipment: nextEquipment,
      },
    },
  };
}

export interface CreateEquipmentInput {
  name: string;
  description: string;
  category: EquipmentCategory;
  condition: EquipmentCondition;
  durationHours: number;
  creditCost: number;
  slots: { pickupTime: string; returnTime: string }[];
}

export function createEquipmentListing(
  state: CampusGearState,
  ownerId: string,
  input: CreateEquipmentInput,
  now: Date = new Date()
): ActionResult<{ state: CampusGearState; equipment: Equipment }> {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: 'Equipment name cannot be empty.' };
  }
  if (!input.category) {
    return { ok: false, error: 'Category is required.' };
  }
  if (!input.condition) {
    return { ok: false, error: 'Condition is required.' };
  }
  if (!Number.isFinite(input.durationHours) || input.durationHours <= 0) {
    return { ok: false, error: 'Rental duration must be valid.' };
  }
  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return { ok: false, error: 'Credit cost must be between 1 and 5.' };
  }
  if (!input.slots || input.slots.length === 0) {
    return { ok: false, error: 'At least one pickup-and-return slot is required.' };
  }

  const equipmentId = nextId('EQ');
  const validatedSlots: Slot[] = [];
  const seenKeys = new Set<string>();

  for (const s of input.slots) {
    const pickup = new Date(s.pickupTime);
    const ret = new Date(s.returnTime);
    if (Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime())) {
      return { ok: false, error: 'Invalid slot date/time.' };
    }
    if (pickup.getTime() <= now.getTime()) {
      return { ok: false, error: 'Pickup time must be in the future.' };
    }
    if (ret.getTime() <= pickup.getTime()) {
      return { ok: false, error: 'Return time must be after pickup time.' };
    }
    const key = `${pickup.toISOString()}|${ret.toISOString()}`;
    if (seenKeys.has(key)) {
      return { ok: false, error: 'Duplicate slots are not allowed.' };
    }
    seenKeys.add(key);

    validatedSlots.push({
      id: nextId('SLT'),
      equipmentId,
      pickupTime: pickup.toISOString(),
      returnTime: ret.toISOString(),
      status: 'available',
    });
  }

  const newEquipment: Equipment = {
    id: equipmentId,
    ownerId,
    name,
    description: input.description.trim() || `${input.condition} condition ${name}`,
    category: input.category,
    condition: input.condition,
    durationHours: input.durationHours,
    creditCost: input.creditCost,
    averageRating: 0,
    ratingCount: 0,
    slots: validatedSlots,
    createdAt: now.toISOString(),
  };

  return {
    ok: true,
    data: {
      equipment: newEquipment,
      state: {
        ...state,
        equipment: [newEquipment, ...state.equipment],
      },
    },
  };
}

export function updateEquipmentListing(
  state: CampusGearState,
  ownerId: string,
  equipmentId: string,
  updates: { name: string; description: string; condition: EquipmentCondition; creditCost: number }
): ActionResult<{ state: CampusGearState }> {
  const item = state.equipment.find((e) => e.id === equipmentId);
  if (!item) return { ok: false, error: 'Equipment not found.' };
  if (item.ownerId !== ownerId) return { ok: false, error: 'Only the owner can edit this listing.' };
  if (!updates.name.trim()) return { ok: false, error: 'Equipment name cannot be empty.' };
  if (!Number.isInteger(updates.creditCost) || updates.creditCost < 1 || updates.creditCost > 5) {
    return { ok: false, error: 'Credit cost must be between 1 and 5.' };
  }

  return {
    ok: true,
    data: {
      state: {
        ...state,
        equipment: state.equipment.map((e) =>
          e.id === equipmentId
            ? {
                ...e,
                name: updates.name.trim(),
                description: updates.description.trim(),
                condition: updates.condition,
                creditCost: updates.creditCost,
              }
            : e
        ),
      },
    },
  };
}

export function getEquipmentRecommendations(
  state: CampusGearState,
  memberId: string,
  limit = 3
): EquipmentRecommendation[] {
  const balance = getMemberBalance(memberId, state.transactions);
  const myRentals = state.rentals.filter((r) => r.borrowerId === memberId);
  const rentedCategories = new Set(myRentals.map((r) => r.category));
  const rentedIds = new Set(myRentals.map((r) => r.equipmentId));

  const recs: EquipmentRecommendation[] = [];

  for (const eq of state.equipment) {
    if (eq.ownerId === memberId) continue;
    const openSlots = eq.slots.filter((s) => s.status === 'available').length;
    if (openSlots === 0) continue;

    let score = 0;
    const reasons: string[] = [];

    if (rentedCategories.has(eq.category) && !rentedIds.has(eq.id)) {
      score += 35;
      reasons.push(`Matches your ${eq.category} rentals`);
    }
    if (eq.creditCost <= balance) {
      score += 25;
      reasons.push(`Affordable (${eq.creditCost} cr) with your ${balance} cr balance`);
    }
    if (eq.averageRating >= 4.7) {
      score += 20;
      reasons.push(`Top-rated (${eq.averageRating}★)`);
    }
    if (reasons.length === 0) {
      score += 10;
      reasons.push(`${openSlots} pickup slots available`);
    }

    recs.push({ equipment: eq, score, reasons });
  }

  return recs.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function exportTransactionsToCsv(transactions: Transaction[]): string {
  const headers = ['Transaction ID', 'Timestamp', 'Type', 'Rental ID', 'Description', 'Amount'];
  const rows = transactions.map((t) => [
    t.id,
    t.timestamp,
    t.type,
    t.rentalId,
    `"${t.description.replace(/"/g, '""')}"`,
    t.amount.toString(),
  ]);
  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
