import { create } from 'zustand';
import { EXAMPLE_BOOKING } from './rentals.config';
import type { RentalPlan } from './rentals.types';

/**
 * Local rentals UI state for the staged screens.
 *
 * `plan` stands in for the renter's subscription state until the rentals
 * backend exists: the real plan will come from the server (subscription
 * status endpoint — a later step), and choosing a plan here moves NO
 * money. It exists so the tier gating on the item and payment screens can
 * be exercised on a phone during review.
 */
export interface RentalsState {
  plan: RentalPlan;
  setPlan: (plan: RentalPlan) => void;
  bookingDays: number;
  setBookingDays: (days: number) => void;
}

export const useRentalsStore = create<RentalsState>()((set) => ({
  plan: 'per-rental',
  setPlan: (plan) => set({ plan }),
  bookingDays: EXAMPLE_BOOKING.defaultDays,
  setBookingDays: (days) => set({ bookingDays: Math.max(1, Math.min(30, days)) }),
}));
