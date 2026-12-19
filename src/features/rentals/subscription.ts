import { formatNaira } from '../marketplace/marketplace.config';
import type { RentalCategoryId, RentalItem, RentalPlan } from './rentals.types';

/**
 * Rental subscription tiers — added by Anthony, 2026-12-19.
 *
 * BOTH payment options stay: pay per rental for casual one-time renters,
 * and a monthly subscription for regular, heavy day-to-day renters (the
 * examples Anthony named: party cooks, electricians and plumbers).
 *
 * A subscription is a MEMBERSHIP, not a fee replacement (pricing model
 * settled by Anthony, 2026-12-19): the tier decides which items a renter
 * may rent under their plan, AND subscribers get 10% off the rental fee.
 * The rental fee itself is still charged on every rental, on every plan —
 * the fee is what pays the owner each time, so the plan never covers it.
 * The refundable deposit is unchanged and still applies to every rental
 * on every plan — the deposit protects the owner from damage; the plan
 * does not replace it. See deposit.ts.
 *
 * Prices — DECIDED by Anthony, 2026-12-19 (revised the same day when the
 * model changed from fee-covering to membership):
 * - Basic: ₦5,000 per month. Unlocks the regular basic rental items
 *   (tools, books, party gear — the standard-deposit items).
 * - Higher tier: ₦10,000 per month. Unlocks the more expensive items,
 *   including household electronics and bigger, higher-value items.
 * - Subscriber discount: 10% off the rental fee on rentals the plan
 *   covers (SUBSCRIBER_FEE_DISCOUNT_PERCENT below, applied through
 *   rentalFeeQuote — the shared pricing helper).
 *
 * Limits — each tier carries an active-rentals limit and a monthly value
 * cap so heavy users cannot drain owners:
 * - Basic active-rentals limit: 2 at a time (Anthony's starting limit).
 * - Higher-tier active-rentals limit: 5 at a time — STARTING VALUE ONLY,
 *   marked in code; the exact higher-tier limits are Anthony's to set.
 * - Monthly value caps: NOT decided for either tier. Null on purpose —
 *   the UI shows "to be decided"; never invent a figure here.
 */

export type SubscriptionTierId = 'basic' | 'higher';

export interface SubscriptionTier {
  id: SubscriptionTierId;
  name: string;
  /** Monthly price in naira — decided 2026-12-19 (see header). */
  monthlyPriceNaira: number;
  /** Categories this tier unlocks under the plan. */
  coversCategories: RentalCategoryId[];
  /** What the tier unlocks, in words for the tiers screen. */
  coversLabel: string;
  /** How many rentals may be out at once under this tier. */
  activeRentalsLimit: number;
  /**
   * Monthly cap on the total value of items out under this tier.
   * UNDECIDED for both tiers — null until Anthony sets it.
   */
  monthlyValueCapNaira: number | null;
}

export const SUBSCRIPTION_TIERS: SubscriptionTier[] = [
  {
    id: 'basic',
    name: 'Basic',
    monthlyPriceNaira: 5000,
    coversCategories: ['tools', 'books', 'party-gear'],
    coversLabel: 'Tools, books and party gear — the regular basic items',
    // Anthony's starting limit for the entry tier: two active rentals.
    activeRentalsLimit: 2,
    monthlyValueCapNaira: null,
  },
  {
    id: 'higher',
    name: 'Higher tier',
    monthlyPriceNaira: 10000,
    coversCategories: ['tools', 'books', 'party-gear', 'electronics'],
    coversLabel: 'Everything in Basic, plus household electronics and bigger, higher-value items',
    // STARTING VALUE — larger than Basic, as directed; the exact
    // higher-tier limits are Anthony's to set. Not a decided figure.
    activeRentalsLimit: 5,
    monthlyValueCapNaira: null,
  },
];

export const tierById = (id: SubscriptionTierId): SubscriptionTier =>
  SUBSCRIPTION_TIERS.find((t) => t.id === id) as SubscriptionTier;

/**
 * The lowest plan tier that covers an item under a subscription.
 * Electronics and higher-value items need the higher tier; the basic
 * categories are covered by Basic. (When real listings carry declared
 * values, a value threshold can join this category rule — the deposit
 * helper already reads item values.)
 */
export const requiredTierForItem = (item: RentalItem): SubscriptionTierId =>
  item.category === 'electronics' ? 'higher' : 'basic';

/** True when the renter's current plan covers this item under subscription. */
export const planCoversItem = (plan: RentalPlan, item: RentalItem): boolean => {
  if (plan === 'per-rental') return false;
  return tierById(plan).coversCategories.includes(item.category);
};

/**
 * Subscriber discount on the rental fee — DECIDED by Anthony, 2026-12-19:
 * 10% off the rental fee on rentals the subscriber's plan covers. The fee
 * itself is always charged (it pays the owner); the discount never touches
 * the deposit or delivery.
 */
export const SUBSCRIBER_FEE_DISCOUNT_PERCENT = 10;

export interface RentalFeeQuote {
  /** Full rental fee for the period, before any discount. */
  feeNaira: number;
  /** Subscriber discount amount (10% of the fee), or 0 when none applies. */
  discountNaira: number;
  /** What the renter actually pays as the rental fee: fee minus discount. */
  netFeeNaira: number;
  /** True when the subscriber discount was applied to this quote. */
  discountApplied: boolean;
}

/**
 * THE shared rental-fee pricing helper. Every screen that shows or charges
 * the rental fee (booking, payment) must go through here so the fee maths —
 * and the subscriber discount — can never drift between screens.
 *
 * The discount applies only when the renter holds a subscription plan AND
 * the plan covers the item. A subscriber renting an item above their tier
 * per rental pays the full fee, like any per-rental renter.
 */
export const rentalFeeQuote = (plan: RentalPlan, item: RentalItem, days: number): RentalFeeQuote => {
  const feeNaira = days * item.dailyPriceNaira;
  const discountApplied = planCoversItem(plan, item);
  const discountNaira = discountApplied ? Math.round((feeNaira * SUBSCRIBER_FEE_DISCOUNT_PERCENT) / 100) : 0;
  return { feeNaira, discountNaira, netFeeNaira: feeNaira - discountNaira, discountApplied };
};

/** Display label for a monthly value cap: a figure, or the honest placeholder. */
export const monthlyValueCapLabel = (tier: SubscriptionTier): string =>
  tier.monthlyValueCapNaira === null ? 'To be decided' : `Up to ${formatNaira(tier.monthlyValueCapNaira)} a month`;
