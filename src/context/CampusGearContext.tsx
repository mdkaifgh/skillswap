import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { CampusGearState, EquipmentCondition } from '../types/campusgear';
import { createCampusGearSeed } from '../data/campusgearSeed';
import {
  bookEquipment,
  cancelRental,
  confirmReturn,
  createEquipmentListing,
  type CreateEquipmentInput,
  rateRental,
  updateEquipmentListing,
} from '../engine/campusgearEngine';

const STORAGE_KEY = 'campusgear_state_v1';
const THEME_KEY = 'campusgear_theme_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface CampusGearContextValue {
  state: CampusGearState;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;
  switchMember: (memberId: string) => void;
  resetDemoData: () => void;
  handleBookEquipment: (equipmentId: string, slotId: string) => { ok: boolean; rentalId?: string; error?: string };
  handleCancelRental: (rentalId: string) => { ok: boolean; error?: string };
  handleConfirmReturn: (rentalId: string) => { ok: boolean; error?: string };
  handleRateRental: (rentalId: string, stars: number) => { ok: boolean; error?: string };
  handleCreateListing: (input: CreateEquipmentInput) => { ok: boolean; error?: string };
  handleUpdateListing: (
    equipmentId: string,
    updates: { name: string; description: string; condition: EquipmentCondition; creditCost: number }
  ) => { ok: boolean; error?: string };
}

const CampusGearContext = createContext<CampusGearContextValue | null>(null);

function loadInitialState(): CampusGearState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CampusGearState;
      if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.equipment)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed
  }
  return createCampusGearSeed();
}

export const CampusGearProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<CampusGearState>(loadInitialState);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const bookingLockRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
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
      const m = state.members.find((x) => x.id === memberId);
      if (m) notify('info', `Switched to ${m.name}`, `${m.department} • ${m.year}`);
    },
    [state.members, notify]
  );

  const resetDemoData = useCallback(() => {
    setState(createCampusGearSeed());
    notify('info', 'Demo data reset', 'All members, equipment, rentals, and wallets restored.');
  }, [notify]);

  const handleBookEquipment = useCallback(
    (equipmentId: string, slotId: string) => {
      if (bookingLockRef.current) {
        return { ok: false, error: 'Booking already in progress.' };
      }
      bookingLockRef.current = true;
      try {
        const res = bookEquipment(state, state.activeMemberId, equipmentId, slotId);
        if (!res.ok || !res.data) {
          notify('error', 'Booking rejected', res.error);
          return { ok: false, error: res.error };
        }
        setState(res.data.state);
        notify(
          'success',
          'Equipment booked!',
          `Rental ID: ${res.data.rental.id} • ${res.data.rental.creditCost} credits deducted.`
        );
        return { ok: true, rentalId: res.data.rental.id };
      } finally {
        bookingLockRef.current = false;
      }
    },
    [state, notify]
  );

  const handleCancelRental = useCallback(
    (rentalId: string) => {
      const res = cancelRental(state, rentalId, state.activeMemberId);
      if (!res.ok || !res.data) {
        notify('error', 'Cancellation failed', res.error);
        return { ok: false, error: res.error };
      }
      setState(res.data.state);
      notify(
        'success',
        'Rental cancelled',
        `Refunded ${res.data.refundAmount} credit(s) (${res.data.fullRefund ? '100%' : '50%'} policy).`
      );
      return { ok: true };
    },
    [state, notify]
  );

  const handleConfirmReturn = useCallback(
    (rentalId: string) => {
      const res = confirmReturn(state, rentalId, state.activeMemberId);
      if (!res.ok || !res.data) {
        notify('error', 'Return confirmation failed', res.error);
        return { ok: false, error: res.error };
      }
      setState(res.data.state);
      notify('success', 'Return confirmed!', 'Rental credits transferred to your wallet.');
      return { ok: true };
    },
    [state, notify]
  );

  const handleRateRental = useCallback(
    (rentalId: string, stars: number) => {
      const res = rateRental(state, rentalId, state.activeMemberId, stars);
      if (!res.ok || !res.data) {
        notify('error', 'Rating failed', res.error);
        return { ok: false, error: res.error };
      }
      setState(res.data.state);
      notify('success', 'Rating submitted!', `You rated this equipment ${stars}★.`);
      return { ok: true };
    },
    [state, notify]
  );

  const handleCreateListing = useCallback(
    (input: CreateEquipmentInput) => {
      const res = createEquipmentListing(state, state.activeMemberId, input);
      if (!res.ok || !res.data) {
        notify('error', 'Invalid listing', res.error);
        return { ok: false, error: res.error };
      }
      setState(res.data.state);
      notify('success', 'Listing published!', `"${res.data.equipment.name}" is now live.`);
      return { ok: true };
    },
    [state, notify]
  );

  const handleUpdateListing = useCallback(
    (
      equipmentId: string,
      updates: { name: string; description: string; condition: EquipmentCondition; creditCost: number }
    ) => {
      const res = updateEquipmentListing(state, state.activeMemberId, equipmentId, updates);
      if (!res.ok || !res.data) {
        notify('error', 'Update failed', res.error);
        return { ok: false, error: res.error };
      }
      setState(res.data.state);
      notify('success', 'Listing updated!');
      return { ok: true };
    },
    [state, notify]
  );

  return (
    <CampusGearContext.Provider
      value={{
        state,
        theme,
        toggleTheme,
        toasts,
        dismissToast,
        notify,
        switchMember,
        resetDemoData,
        handleBookEquipment,
        handleCancelRental,
        handleConfirmReturn,
        handleRateRental,
        handleCreateListing,
        handleUpdateListing,
      }}
    >
      {children}
    </CampusGearContext.Provider>
  );
};

export function useCampusGear() {
  const ctx = useContext(CampusGearContext);
  if (!ctx) throw new Error('useCampusGear must be used inside CampusGearProvider');
  return ctx;
}
