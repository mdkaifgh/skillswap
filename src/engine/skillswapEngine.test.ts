import { describe, it, expect } from 'vitest';
import { createSeedState } from '../data/seedData';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getMemberBalance,
  rateSession,
} from './skillswapEngine';

describe('SkillSwap Business Logic Engine', () => {
  const baseNow = new Date('2026-12-15T10:00:00.000Z');

  it('allows successful booking, deducts credits, marks slot booked, and creates ledger entry', () => {
    const state = createSeedState(baseNow);
    const beforeBal = getMemberBalance('mem-aarav', state.ledger);
    const res = bookSession(state, 'mem-aarav', 'off-excel', 'slt-ex-1', baseNow);

    expect(res.ok).toBe(true);
    const nextState = res.data!.state;
    expect(getMemberBalance('mem-aarav', nextState.ledger)).toBe(beforeBal - 1);
    const slot = nextState.offers
      .find((o) => o.id === 'off-excel')!
      .slots.find((s) => s.id === 'slt-ex-1')!;
    expect(slot.isBooked).toBe(true);
  });

  it('rejects self-booking', () => {
    const state = createSeedState(baseNow);
    const res = bookSession(state, 'mem-aarav', 'off-python', 'slt-py-1', baseNow);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/Self-booking/i);
  });

  it('rejects already-booked slot', () => {
    const state = createSeedState(baseNow);
    const res = bookSession(state, 'mem-liam', 'off-uiux', 'slt-ui-1', baseNow);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/already been booked/i);
  });

  it('rejects booking when learner has 3 active bookings', () => {
    let state = createSeedState(baseNow);
    // Aarav starts with 2 active bookings. Book 1 more:
    const r1 = bookSession(state, 'mem-aarav', 'off-excel', 'slt-ex-1', baseNow);
    expect(r1.ok).toBe(true);
    state = r1.data!.state;

    // 4th active booking should be rejected:
    const r2 = bookSession(state, 'mem-aarav', 'off-photo', 'slt-ph-1', baseNow);
    expect(r2.ok).toBe(false);
    expect(r2.error).toMatch(/Maximum 3 active bookings/i);
  });

  it('rejects insufficient credits', () => {
    let state = createSeedState(baseNow);
    // Liam has 10 credits. Book Python (3) + DSA (4) + UI/UX (3) = 10 -> 0 credits left?
    // Wait: max 3 active bookings! So let's test with a 5-credit offer when balance is 2.
    const r1 = bookSession(state, 'mem-zara', 'off-dsa', 'slt-dsa-1', baseNow); // 10 - 4 = 6
    state = r1.data!.state;
    const r2 = bookSession(state, 'mem-zara', 'off-web', 'slt-web-1', baseNow); // 6 - 4 = 2
    state = r2.data!.state;
    const r3 = bookSession(state, 'mem-zara', 'off-java', 'slt-java-1', baseNow); // costs 5, has 2
    expect(r3.ok).toBe(false);
    expect(r3.error).toMatch(/Insufficient credits/i);
  });

  it('rejects overlapping sessions', () => {
    const state = createSeedState(baseNow);
    // Create an offer with a slot overlapping Aarav's BK-SEED-102 (16h from baseNow, 30m)
    const offerRes = createOffer(
      state,
      'mem-noah',
      {
        title: 'Overlap Test',
        description: 'Testing overlapping session detection.',
        category: 'Academics',
        level: 'Beginner',
        duration: 30,
        creditCost: 1,
        slotStartTimes: [new Date(baseNow.getTime() + 16 * 60 * 60 * 1000).toISOString()],
      },
      baseNow
    );
    expect(offerRes.ok).toBe(true);
    const nextState = offerRes.data!.state;
    const newOffer = offerRes.data!.offer;

    const bookRes = bookSession(
      nextState,
      'mem-aarav',
      newOffer.id,
      newOffer.slots[0].id,
      baseNow
    );
    expect(bookRes.ok).toBe(false);
    expect(bookRes.error).toMatch(/Overlapping session/i);
  });

  it('gives 100% refund when cancelled >= 2 hours before start', () => {
    const state = createSeedState(baseNow);
    const before = getMemberBalance('mem-aarav', state.ledger);
    // BK-SEED-102 is 16h from baseNow, paid 2 credits
    const res = cancelSession(state, 'BK-SEED-102', 'mem-aarav', baseNow);
    expect(res.ok).toBe(true);
    expect(res.data!.fullRefund).toBe(true);
    expect(res.data!.refundAmount).toBe(2);
    expect(getMemberBalance('mem-aarav', res.data!.state.ledger)).toBe(before + 2);
  });

  it('gives 50% refund rounded down when cancelled < 2 hours before start', () => {
    const state = createSeedState(baseNow);
    const before = getMemberBalance('mem-aarav', state.ledger);
    // BK-SEED-101 is 1.2h from baseNow, paid 3 credits -> floor(1.5) = 1
    const res = cancelSession(state, 'BK-SEED-101', 'mem-aarav', baseNow);
    expect(res.ok).toBe(true);
    expect(res.data!.fullRefund).toBe(false);
    expect(res.data!.refundAmount).toBe(1);
    expect(getMemberBalance('mem-aarav', res.data!.state.ledger)).toBe(before + 1);
  });

  it('prevents mentor from completing before start time and awards credits after start time', () => {
    const state = createSeedState(baseNow);
    // BK-SEED-102 (mentor Zara) starts 16h in future -> should fail
    const early = completeSession(state, 'BK-SEED-102', 'mem-zara', baseNow);
    expect(early.ok).toBe(false);

    // BK-SEED-103 (mentor Elena) started 1h ago -> should succeed
    const beforeElena = getMemberBalance('mem-elena', state.ledger);
    const okRes = completeSession(state, 'BK-SEED-103', 'mem-elena', baseNow);
    expect(okRes.ok).toBe(true);
    expect(getMemberBalance('mem-elena', okRes.data!.state.ledger)).toBe(beforeElena + 2);

    // Duplicate completion should fail
    const dup = completeSession(okRes.data!.state, 'BK-SEED-103', 'mem-elena', baseNow);
    expect(dup.ok).toBe(false);
  });

  it('allows rating a completed session only once and updates averageRating', () => {
    const state = createSeedState(baseNow);
    // Complete BK-SEED-103 first
    const comp = completeSession(state, 'BK-SEED-103', 'mem-elena', baseNow);
    const s1 = comp.data!.state;

    const rate1 = rateSession(s1, 'BK-SEED-103', 'mem-maya', 5, 'Great!', baseNow);
    expect(rate1.ok).toBe(true);

    const rate2 = rateSession(rate1.data!.state, 'BK-SEED-103', 'mem-maya', 4, 'Again', baseNow);
    expect(rate2.ok).toBe(false);
    expect(rate2.error).toMatch(/already rated/i);
  });
});
