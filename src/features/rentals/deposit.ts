import { formatNaira } from '../marketplace/marketplace.config';
import type { RentalCategoryId, RentalItem } from './rentals.types';

/**
 * THE refundable deposit rule — decided by Anthony, 2026-12-19.
 *
 * This is the ONE shared helper for the deposit. Every screen that shows,
 * charges or releases a deposit (payment, release, item detail, browse)
 * must go through here so the rule can never drift between screens.
 *
 * The rule, exactly as decided:
 * - 30% of the item's value for a standard item.
 * - Electronics: 40% of the item's value (they are easy to damage).
 * - Cheap items (books, party gear): a small FLAT amount instead of a
 *   percentage. The flat amount itself is NOT decided yet — see
 *   FLAT_DEPOSIT_AMOUNT_NAIRA below. The UI must show "to be decided"
 *   for these categories and never an invented figure.
 * - The full deposit comes back to the renter after a clean inspection.
 *
 * The deposit is never Paytrume's money and is never commission-bearing:
 * it is only touched through a settled dispute (damage / late / no return).
 */

export const DEPOSIT_PERCENT_STANDARD = 30;
export const DEPOSIT_PERCENT_ELECTRONICS = 40;

/** Categories that use the flat deposit instead of a percentage. */
export const FLAT_DEPOSIT_CATEGORIES: RentalCategoryId[] = ['books', 'party-gear'];

/**
 * UNDECIDED — Anthony has not set the flat deposit amount for cheap items
 * (books, party gear). Null on purpose: the UI shows "to be decided".
 * Do not put a number here without his decision.
 */
export const FLAT_DEPOSIT_AMOUNT_NAIRA: number | null = null;

export interface DepositQuote {
  kind: 'percentage' | 'flat';
  /** Percentage of item value, for kind 'percentage'. Null for flat. */
  percent: number | null;
  /**
   * Deposit amount in naira. Null when it cannot be stated honestly:
   * the item carries no declared value yet, or the flat amount is undecided.
   */
  amountNaira: number | null;
  /** The rule in words, e.g. '30% of item value'. */
  ruleLabel: string;
  /** What the UI shows on a deposit line. Never an invented figure. */
  displayLabel: string;
}

export const depositForItem = (item: RentalItem): DepositQuote => {
  if (FLAT_DEPOSIT_CATEGORIES.includes(item.category)) {
    return {
      kind: 'flat',
      percent: null,
      amountNaira: FLAT_DEPOSIT_AMOUNT_NAIRA,
      ruleLabel: 'Flat deposit',
      displayLabel:
        FLAT_DEPOSIT_AMOUNT_NAIRA === null
          ? 'Flat amount — to be decided'
          : formatNaira(FLAT_DEPOSIT_AMOUNT_NAIRA),
    };
  }

  const percent = item.category === 'electronics' ? DEPOSIT_PERCENT_ELECTRONICS : DEPOSIT_PERCENT_STANDARD;
  const ruleLabel = `${percent}% of item value`;
  const amountNaira = item.itemValueNaira === null ? null : Math.round((item.itemValueNaira * percent) / 100);
  return {
    kind: 'percentage',
    percent,
    amountNaira,
    ruleLabel,
    displayLabel: amountNaira === null ? ruleLabel : `${ruleLabel} — ${formatNaira(amountNaira)}`,
  };
};

/** Browse-card deposit line, matching the mockup copy shape. */
export const depositCardLabel = (item: RentalItem): string => {
  const quote = depositForItem(item);
  if (quote.kind === 'flat') return `Deposit: ${quote.displayLabel.toLowerCase()}`;
  return `Deposit: ${quote.percent}% of the item's value (40% for electronics)`;
};
