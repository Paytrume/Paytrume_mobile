import { formatNaira } from '../marketplace/marketplace.config';

/**
 * Errands access — subscription-only, on BOTH sides (DECIDED by
 * Anthony, 2026-12-19).
 *
 * Only subscribed users can use the errand platform: the requester
 * posting an errand and the runner picking one up must both hold a
 * subscription. There is NO separate errands subscription — the general
 * Paytrume subscription covers rentals and errands together:
 *
 * - Basic: ₦5,000 per month.
 * - Higher tier: ₦10,000 per month.
 *
 * (The same general subscription and prices as the rentals build —
 * see src/features/rentals/subscription.ts. When the subscription
 * backend lands, both features read the one subscription status.)
 */

export type ErrandAccessPlan = 'none' | 'basic' | 'higher';

export interface GeneralSubscriptionTier {
  id: Exclude<ErrandAccessPlan, 'none'>;
  name: string;
  /** Monthly price in naira — decided 2026-12-19. */
  monthlyPriceNaira: number;
}

export const GENERAL_SUBSCRIPTION_TIERS: GeneralSubscriptionTier[] = [
  { id: 'basic', name: 'Basic', monthlyPriceNaira: 5000 },
  { id: 'higher', name: 'Higher tier', monthlyPriceNaira: 10000 },
];

/** True when the plan lets the user post and run errands at all. */
export const canUseErrands = (plan: ErrandAccessPlan): boolean => plan !== 'none';

/** One-line label of what the general subscription costs, for gate copy. */
export const generalSubscriptionLabel = (): string =>
  `Basic ${formatNaira(5000)}/month or Higher tier ${formatNaira(10000)}/month — one subscription covers rentals and errands`;
