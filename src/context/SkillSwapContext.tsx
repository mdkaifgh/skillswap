import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { AppState } from '../types/skillswap';
import { createSeedState } from '../data/seedData';
import {
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  type CreateOfferInput,
  rateSession,
} from '../engine/skillswapEngine';

const STORAGE_KEY = 'skillswap_app_state_v1';
const THEME_KEY = 'skillswap_theme_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface SkillSwapContextValue {
  state: AppState;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;
  switchMember: (memberId: string) => void;
  setRollNumber: (rollNumber: string) => void;
  resetDemoData: () => void;
  handleBookSession: (offerId: string, slotId: string) => { ok: boolean; bookingId?: string; error?: string };
  handleCancelSession: (bookingId: string) => { ok: boolean; error?: string };
  handleCompleteSession: (bookingId: string) => { ok: boolean; error?: string };
  handleRateSession: (bookingId: string, stars: number, comment?: string) => { ok: boolean; error?: string };
  handleCreateOffer: (input: CreateOfferInput) => { ok: boolean; error?: string };
}

const SkillSwapContext = createContext<SkillSwapContextValue | null>(null);

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.offers)) {
        return {
          ...parsed,
          participantRollNumber: parsed.participantRollNumber || '2601030147',
        };
      }
    }
  } catch {
    // Fallback to seed state if localStorage is corrupted
  }
  return createSeedState();
}

export const SkillSwapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const bookingLockRef = useRef<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme);
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((type: ToastMessage['type'], title: string, description?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const switchMember = useCallback(
    (memberId: string) => {
      setState((prev) => ({ ...prev, activeMemberId: memberId }));
      const member = state.members.find((m) => m.id === memberId);
      if (member) {
        notify('info', `Switched to ${member.name}`, `${member.major} • ${member.year}`);
      }
    },
    [state.members, notify]
  );

  const setRollNumber = useCallback((participantRollNumber: string) => {
    setState((prev) => ({ ...prev, participantRollNumber }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    setState(fresh);
    notify('info', 'Demo data reset', 'All wallets, offers, and bookings restored to initial state.');
  }, [notify]);

  const handleBookSession = useCallback(
    (offerId: string, slotId: string) => {
      if (bookingLockRef.current) {
        return { ok: false, error: 'Booking in progress, please wait.' };
      }
      bookingLockRef.current = true;
      try {
        const res = bookSession(state, state.activeMemberId, offerId, slotId);
        if (!res.ok || !res.data) {
          notify('error', 'Booking rejected', res.error);
          return { ok: false, error: res.error };
        }
        setState(res.data.state);
        notify(
          'success',
          'Session booked!',
          `Booking ID: ${res.data.booking.id} • ${res.data.booking.creditsPaid} credits deducted.`
        );
        return { ok: true, bookingId: res.data.booking.id };
      } finally {
        bookingLockRef.current = false;
      }
    },
    [state, notify]
  );

  const handleCancelSession = useCallback(
    (bookingId: string) => {
      const res = cancelSession(state, bookingId, state.activeMemberId);
      if (!res.ok || !res.data) {
        notify('error', 'Cancellation failed', res.error);
        return { ok: false, error: res.error };
      }
      setState(res.data.state);
      notify(
        'success',
        'Session cancelled',
        res.data.refundAmount > 0
          ? `${res.data.refundAmount} credit(s) refunded (${res.data.fullRefund ? '100%' : '50%'} policy).`
          : 'No credits refunded (late cancellation).'
      );
      return { ok: true };
    },
    [state, notify]
  );

  const handleCompleteSession = useCallback(
    (bookingId: string) => {
      const res = completeSession(state, bookingId, state.activeMemberId);
      if (!res.ok || !res.data) {
        notify('error', 'Cannot complete session', res.error);
        return { ok: false, error: res.error };
      }
      setState(res.data.state);
      notify('success', 'Session completed!', 'Teaching credits have been added to your wallet.');
      return { ok: true };
    },
    [state, notify]
  );

  const handleRateSession = useCallback(
    (bookingId: string, stars: number, comment?: string) => {
      const res = rateSession(state, bookingId, state.activeMemberId, stars, comment);
      if (!res.ok || !res.data) {
        notify('error', 'Rating failed', res.error);
        return { ok: false, error: res.error };
      }
      setState(res.data.state);
      notify('success', 'Thank you for your rating!', `Submitted ${stars}★ review.`);
      return { ok: true };
    },
    [state, notify]
  );

  const handleCreateOffer = useCallback(
    (input: CreateOfferInput) => {
      const res = createOffer(state, state.activeMemberId, input);
      if (!res.ok || !res.data) {
        notify('error', 'Invalid skill offer', res.error);
        return { ok: false, error: res.error };
      }
      setState(res.data.state);
      notify('success', 'Skill offer published!', `"${res.data.offer.title}" is now live in the marketplace.`);
      return { ok: true };
    },
    [state, notify]
  );

  return (
    <SkillSwapContext.Provider
      value={{
        state,
        theme,
        toggleTheme,
        toasts,
        dismissToast,
        notify,
        switchMember,
        setRollNumber,
        resetDemoData,
        handleBookSession,
        handleCancelSession,
        handleCompleteSession,
        handleRateSession,
        handleCreateOffer,
      }}
    >
      {children}
    </SkillSwapContext.Provider>
  );
};

export function useSkillSwap() {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) throw new Error('useSkillSwap must be used inside SkillSwapProvider');
  return ctx;
}
