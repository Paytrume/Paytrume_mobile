import type { Errand } from './errands.types';

/**
 * Errand money maths — THE shared helpers. Every screen that shows or
 * charges errand money must go through here so the figures can never
 * drift between screens.
 *
 * Commission — DECIDED by Anthony, 2026-12-19: Paytrume takes 20% of
 * the errand fee, taken from the runner's payment. Commission is never
 * charged on the cost of goods: goods money is the requester's money
 * passing through, not earnings.
 */
export const ERRAND_COMMISSION_PERCENT = 20;

export interface ErrandFeeSplit {
  /** The accepted quoted fee, held in escrow. */
  feeNaira: number;
  /** Paytrume's commission: 20% of the fee, from the runner's payment. */
  commissionNaira: number;
  /** What the runner actually receives on release: fee minus commission. */
  runnerNetNaira: number;
}

export const errandFeeSplit = (feeNaira: number): ErrandFeeSplit => {
  const commissionNaira = Math.round((feeNaira * ERRAND_COMMISSION_PERCENT) / 100);
  return { feeNaira, commissionNaira, runnerNetNaira: feeNaira - commissionNaira };
};

/**
 * Leftover goods money for a shopping errand: the requester prepaid an
 * estimate; the receipt proves the actual spend; whatever is left comes
 * back to the requester on completion (decided 2026-12-19). Never
 * negative — an overspend is a dispute matter, not a silent charge.
 */
export const goodsLeftoverNaira = (errand: Errand, actualSpendNaira: number | null): number | null => {
  if (errand.goodsEstimateNaira === null || actualSpendNaira === null) return null;
  return Math.max(0, errand.goodsEstimateNaira - actualSpendNaira);
};
