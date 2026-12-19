/**
 * Rentals types.
 *
 * Rentals are Paytrume's peer-to-peer rental flow (Anthony, 2026-12-18):
 * users rent physical items from each other instead of buying. Rentals ride
 * on the existing escrow pattern — the renter's money (rental fee plus a
 * refundable deposit) sits in one escrow hold, MOWA moves the item both
 * ways, and nothing releases until the item comes back and the owner's
 * inspection closes. Rental state is its own thing, separate from product
 * and service listings.
 *
 * Pilot scope: physical items only. Digital rentals are NOT built here —
 * the design sketch recommends physical first (a file cannot be taken back
 * once it leaves the app, and re-renting digital files raises rights
 * questions). See paytrume-rentals-flow-sketch.md, section 4.
 */

/** Pilot rental categories (from the design sketch's pilot picks). */
export type RentalCategoryId = 'tools' | 'party-gear' | 'electronics' | 'books';

export interface RentalCategory {
  id: RentalCategoryId;
  label: string;
}

export interface RentalItem {
  id: string;
  title: string;
  /** Shorter title used on the booking screen, as in the mockups. */
  shortTitle: string;
  category: RentalCategoryId;
  /** Daily rental price in naira. */
  dailyPriceNaira: number;
  /** True when the price is placeholder example content, not a live listing. */
  priceIsExample: boolean;
  description: string;
  /** Availability label as the owner states it, e.g. 'Fri – Sun'. */
  availableLabel: string;
  /** Owner line for the browse card, e.g. 'Verified owner · Ikeja · ★ 4.9'. */
  ownerCardLabel: string;
  /** Owner line for the booking screen, e.g. 'Owner in Ikeja · ★ 4.9 · verified'. */
  ownerBookingLabel: string;
  /**
   * The owner's declared value of the item, used to size the refundable
   * deposit. Null when the listing carries no declared value yet — the
   * deposit is then shown as the rule text (e.g. '30% of item value'),
   * exactly as the design mockups show it.
   */
  itemValueNaira: number | null;
}

/** The two ways to rent: pay per rental, or hold a subscription plan. */
export type RentalPlan = 'per-rental' | 'basic' | 'higher';

/** Outcome carried from the inspection screen to the release screen. */
export type RentalReleaseOutcome = 'ok' | 'settled';
