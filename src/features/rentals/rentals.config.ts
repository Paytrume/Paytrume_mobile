import type { RentalCategory, RentalItem } from './rentals.types';

/**
 * Rentals display config and placeholder content.
 *
 * The example item below is the mockups' own example content (Paytrume
 * space, Rentals design mockups, 2026-12-19) — placeholder content for the
 * staged screens, clearly marked as example in the UI, NOT a live listing
 * and NOT a real catalogue. When the rentals backend lands, listings come
 * from the server and this example goes away.
 */

export const RENTAL_CATEGORIES: RentalCategory[] = [
  { id: 'tools', label: 'Tools' },
  { id: 'party-gear', label: 'Party gear' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'books', label: 'Books' },
];

/** The mockups' example item. Prices carry the "(example)" marker in the UI. */
export const EXAMPLE_RENTAL_ITEM: RentalItem = {
  id: 'example-cordless-drill',
  title: 'Cordless drill — 18V, two batteries',
  shortTitle: 'Cordless drill — 18V',
  category: 'tools',
  dailyPriceNaira: 2500,
  priceIsExample: true,
  description:
    'Brushless drill/driver with charger and carry case. Light scuffs from normal use are fine — the listing says what counts as damage before you book.',
  availableLabel: 'Fri – Sun',
  ownerCardLabel: 'Verified owner · Ikeja · ★ 4.9',
  ownerBookingLabel: 'Owner in Ikeja · ★ 4.9 · verified',
  itemValueNaira: null,
};

/**
 * Example booking dates, as shown in the mockups. A real date picker and
 * live availability arrive with the rentals backend; until then the
 * booking screen carries the mockups' example dates as labels.
 */
export const EXAMPLE_BOOKING = {
  startDateLabel: 'Fri 19 Dec',
  returnDateLabel: 'Sun 21 Dec',
  returnDueLabel: 'Sun 21 Dec, 6:00 PM',
  defaultDays: 3,
};
