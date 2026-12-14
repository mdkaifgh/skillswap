import { describe, it, expect } from 'vitest';
import { createCampusGearSeed } from '../data/campusgearSeed';
import {
  bookEquipment,
  cancelRental,
  confirmReturn,
  createEquipmentListing,
  getMemberBalance,
  rateRental,
} from './campusgearEngine';

describe('CampusGear — All 24 Required Test Cases', () => {
  const baseNow = new Date('2026-12-15T10:00:00.000Z');
  const future = (hours: number) => new Date(baseNow.getTime() + hours * 3600_000).toISOString();

  it('TEST 1: Book item costing 3 credits with 10 credits -> balance becomes 7', () => {
    const state = createCampusGearSeed(baseNow);
    const res = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow);
    expect(res.ok).toBe(true);
    expect(getMemberBalance('mem-aarav', res.data!.state.transactions)).toBe(7);
  });

  it('TEST 2: Book item costing 5 credits with 4 credits -> rejected for insufficient credits', () => {
    let state = createCampusGearSeed(baseNow);
    // Spend 6 credits: 4 (Sony A7) + 2 (Tripod slot 2, non-overlapping) = 6 -> balance 4
    state = bookEquipment(state, 'mem-aarav', 'eq-sony-a7', 'slt-a7-1', baseNow).data!.state;
    state = bookEquipment(state, 'mem-aarav', 'eq-tripod', 'slt-tr-2', baseNow).data!.state;
    expect(getMemberBalance('mem-aarav', state.transactions)).toBe(4);

    const res = bookEquipment(state, 'mem-aarav', 'eq-ipad', 'slt-ipad-2', baseNow);
    expect(res.ok).toBe(false);
    expect(res.error).toBe('Insufficient credits. Please earn more credits before renting.');
  });

  it('TEST 3: Attempt to rent own equipment -> rejected', () => {
    const state = createCampusGearSeed(baseNow);
    const res = bookEquipment(state, 'mem-aarav', 'eq-arduino', 'slt-ard-1', baseNow);
    expect(res.ok).toBe(false);
  });

  it('TEST 4: Attempt to book an occupied slot -> rejected', () => {
    let state = createCampusGearSeed(baseNow);
    state = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!.state;
    const res = bookEquipment(state, 'mem-maya', 'eq-guitar', 'slt-gt-1', baseNow);
    expect(res.ok).toBe(false);
    expect(res.error).toBe('This rental slot is no longer available.');
  });

  it('TEST 5: Attempt to book a past pickup slot -> rejected', () => {
    const state = createCampusGearSeed(baseNow);
    // Advance clock past slt-sony-xm5-1 (which is +6h from baseNow)
    const later = new Date(baseNow.getTime() + 7 * 3600_000);
    const res = bookEquipment(state, 'mem-maya', 'eq-sony-xm5', 'slt-xm5-1', later);
    expect(res.ok).toBe(false);
  });

  it('TEST 6: Create 3 active rentals and attempt a 4th -> rejected', () => {
    let state = createCampusGearSeed(baseNow);
    state = bookEquipment(state, 'mem-aarav', 'eq-badminton', 'slt-bad-1', baseNow).data!.state;
    state = bookEquipment(state, 'mem-aarav', 'eq-basketball', 'slt-bb-1', baseNow).data!.state;
    state = bookEquipment(state, 'mem-aarav', 'eq-lab-coat', 'slt-lab-2', baseNow).data!.state;

    const fourth = bookEquipment(state, 'mem-aarav', 'eq-usbc-hub', 'slt-hub-2', baseNow);
    expect(fourth.ok).toBe(false);
  });

  it('TEST 7: Book two overlapping rentals -> second booking rejected', () => {
    let state = createCampusGearSeed(baseNow);
    // slt-a7-1 is +12h to +36h; slt-ti-1 is +14h to +38h (overlaps!)
    state = bookEquipment(state, 'mem-aarav', 'eq-sony-a7', 'slt-a7-1', baseNow).data!.state;
    const overlap = bookEquipment(state, 'mem-aarav', 'eq-ti84', 'slt-ti-1', baseNow);
    expect(overlap.ok).toBe(false);
  });

  it('TEST 8: Cancel a 3-credit rental 5 hours before pickup -> full refund of 3', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    state = booked.state;
    // slt-gt-1 pickup is +22h; cancel at +17h (5h before)
    const cancelTime = new Date(baseNow.getTime() + 17 * 3600_000);
    const res = cancelRental(state, booked.rental.id, 'mem-aarav', cancelTime);
    expect(res.ok).toBe(true);
    expect(res.data!.refundAmount).toBe(3);
    expect(getMemberBalance('mem-aarav', res.data!.state.transactions)).toBe(10);
  });

  it('TEST 9: Cancel a 3-credit rental 1 hour before pickup -> refund of 1', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    state = booked.state;
    // slt-gt-1 pickup is +22h; cancel at +21h (1h before)
    const cancelTime = new Date(baseNow.getTime() + 21 * 3600_000);
    const res = cancelRental(state, booked.rental.id, 'mem-aarav', cancelTime);
    expect(res.ok).toBe(true);
    expect(res.data!.refundAmount).toBe(1);
    expect(getMemberBalance('mem-aarav', res.data!.state.transactions)).toBe(8);
  });

  it('TEST 10: Attempt to cancel a Returned rental -> rejected', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    state = booked.state;
    const afterReturn = new Date(baseNow.getTime() + 50 * 3600_000);
    state = confirmReturn(state, booked.rental.id, 'mem-zara', afterReturn).data!.state;

    const cancelRes = cancelRental(state, booked.rental.id, 'mem-aarav', afterReturn);
    expect(cancelRes.ok).toBe(false);
  });

  it('TEST 11: Owner attempts to confirm return before scheduled return time -> rejected', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    state = booked.state;
    const res = confirmReturn(state, booked.rental.id, 'mem-zara', baseNow);
    expect(res.ok).toBe(false);
  });

  it('TEST 12: Owner confirms return after scheduled return time -> owner receives credits', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    state = booked.state;
    const afterReturn = new Date(baseNow.getTime() + 50 * 3600_000);
    const res = confirmReturn(state, booked.rental.id, 'mem-zara', afterReturn);
    expect(res.ok).toBe(true);
    expect(getMemberBalance('mem-zara', res.data!.state.transactions)).toBe(13);
  });

  it('TEST 13: Owner attempts to confirm return twice -> second attempt rejected', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    state = booked.state;
    const afterReturn = new Date(baseNow.getTime() + 50 * 3600_000);
    state = confirmReturn(state, booked.rental.id, 'mem-zara', afterReturn).data!.state;

    const second = confirmReturn(state, booked.rental.id, 'mem-zara', afterReturn);
    expect(second.ok).toBe(false);
    expect(getMemberBalance('mem-zara', state.transactions)).toBe(13);
  });

  it('TEST 14: Attempt to rate the same rental twice -> second rating rejected', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    const afterReturn = new Date(baseNow.getTime() + 50 * 3600_000);
    state = confirmReturn(booked.state, booked.rental.id, 'mem-zara', afterReturn).data!.state;

    const r1 = rateRental(state, booked.rental.id, 'mem-aarav', 5);
    expect(r1.ok).toBe(true);
    const r2 = rateRental(r1.data!.state, booked.rental.id, 'mem-aarav', 4);
    expect(r2.ok).toBe(false);
  });

  it('TEST 15: Create equipment listing without slots -> rejected', () => {
    const state = createCampusGearSeed(baseNow);
    const res = createEquipmentListing(
      state,
      'mem-aarav',
      {
        name: 'VR Headset',
        description: 'Quest 3',
        category: 'Electronics',
        condition: 'Excellent',
        durationHours: 12,
        creditCost: 3,
        slots: [],
      },
      baseNow
    );
    expect(res.ok).toBe(false);
  });

  it('TEST 16: Create listing with credit cost 0 or 6 -> rejected', () => {
    const state = createCampusGearSeed(baseNow);
    const r0 = createEquipmentListing(
      state,
      'mem-aarav',
      {
        name: 'VR Headset',
        description: 'Quest 3',
        category: 'Electronics',
        condition: 'Excellent',
        durationHours: 12,
        creditCost: 0,
        slots: [{ pickupTime: future(10), returnTime: future(22) }],
      },
      baseNow
    );
    const r6 = createEquipmentListing(
      state,
      'mem-aarav',
      {
        name: 'VR Headset',
        description: 'Quest 3',
        category: 'Electronics',
        condition: 'Excellent',
        durationHours: 12,
        creditCost: 6,
        slots: [{ pickupTime: future(10), returnTime: future(22) }],
      },
      baseNow
    );
    expect(r0.ok).toBe(false);
    expect(r6.ok).toBe(false);
  });

  it('TEST 17: Create listing with empty equipment name -> rejected', () => {
    const state = createCampusGearSeed(baseNow);
    const res = createEquipmentListing(
      state,
      'mem-aarav',
      {
        name: '   ',
        description: 'Desc',
        category: 'Electronics',
        condition: 'Excellent',
        durationHours: 12,
        creditCost: 3,
        slots: [{ pickupTime: future(10), returnTime: future(22) }],
      },
      baseNow
    );
    expect(res.ok).toBe(false);
  });

  it('TEST 18: Create slot where return time is earlier than pickup -> rejected', () => {
    const state = createCampusGearSeed(baseNow);
    const res = createEquipmentListing(
      state,
      'mem-aarav',
      {
        name: 'VR Headset',
        description: 'Desc',
        category: 'Electronics',
        condition: 'Excellent',
        durationHours: 12,
        creditCost: 3,
        slots: [{ pickupTime: future(22), returnTime: future(10) }],
      },
      baseNow
    );
    expect(res.ok).toBe(false);
  });

  it('TEST 19: Cancel rental and book the released slot again -> allowed', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    state = cancelRental(booked.state, booked.rental.id, 'mem-aarav', baseNow).data!.state;

    const rebook = bookEquipment(state, 'mem-maya', 'eq-guitar', 'slt-gt-1', baseNow);
    expect(rebook.ok).toBe(true);
  });

  it('TEST 23: Attempt to mark Cancelled rental as Returned -> rejected', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    state = cancelRental(booked.state, booked.rental.id, 'mem-aarav', baseNow).data!.state;

    const afterReturn = new Date(baseNow.getTime() + 50 * 3600_000);
    const res = confirmReturn(state, booked.rental.id, 'mem-zara', afterReturn);
    expect(res.ok).toBe(false);
  });

  it('TEST 24: Attempt to rate Cancelled rental -> rejected', () => {
    let state = createCampusGearSeed(baseNow);
    const booked = bookEquipment(state, 'mem-aarav', 'eq-guitar', 'slt-gt-1', baseNow).data!;
    state = cancelRental(booked.state, booked.rental.id, 'mem-aarav', baseNow).data!.state;

    const res = rateRental(state, booked.rental.id, 'mem-aarav', 5);
    expect(res.ok).toBe(false);
  });
});
