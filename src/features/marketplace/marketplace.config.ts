import type { MarketplaceCategory, MarketplaceCategoryId, MarketplaceConfig } from './marketplace.types';

/**
 * Marketplace display defaults — Anthony's launch decisions, mirrored from
 * the backend settings (marketplace-backend-changeset, src/config/marketplace.ts).
 *
 * The BACKEND is the source of truth: it snapshots the commission and fees
 * onto every order at checkout, and GET /marketplace/config returns the
 * live values. These local defaults are only used for display estimates
 * (cart totals, auto-release copy) before/without a server round-trip, so
 * changing a number on the server never requires an app release — the app
 * picks the server value up from the config endpoint and from each order.
 *
 * Launch defaults (all Anthony's to change):
 * - Categories: food/local meals, groceries/market items, everyday
 *   retail/pharmacy. Electronics are a later phase.
 * - Commission: 12% of the goods price, taken from the seller's release.
 * - Auto-release after delivery: 24h food & groceries, 48h retail.
 * - Buyer service fee: OFF (₦0) at launch.
 * - Delivery fee (Anthony, 2026-12-06): the CUSTOMER pays it, shown at
 *   checkout. The server prices it to equal the MOWA gig price for the
 *   store → customer route (MOWA formula: base ₦1,500 + ₦320/km, demand
 *   ×1.1, rounded to ₦100); when a route has no coordinates, a flat
 *   fallback fee applies. The cart asks the server for a quote — these
 *   defaults only seed the display before the quote returns.
 * - Pilot city: Lagos.
 */
export const MARKETPLACE_CATEGORIES: MarketplaceCategory[] = [
  { id: 'food', label: 'Food & Local Meals', blurb: 'Prepared dishes from verified kitchens and restaurants' },
  { id: 'groceries', label: 'Groceries & Market Items', blurb: 'Staples, provisions and market goods from named stores' },
  { id: 'retail', label: 'Retail & Pharmacy', blurb: 'Household items, personal care and over-the-counter pharmacy goods' },
];

export const DEFAULT_MARKETPLACE_CONFIG: MarketplaceConfig = {
  enabled: true,
  city: 'Lagos',
  commission_percent: 12,
  service_fee_naira: 0,
  delivery_fee_naira: 3400,
  delivery_pricing: { base_fee_naira: 1500, per_km_naira: 320, demand_multiplier: 1.1, fallback_fee_naira: 3400 },
  mowa_handoff_enabled: false,
  auto_release_hours: { food: 24, groceries: 24, retail: 48 },
  seller_accept_minutes: { food: 10, groceries: 30, retail: 60 },
  categories: MARKETPLACE_CATEGORIES,
};

export const categoryLabel = (id: MarketplaceCategoryId): string => MARKETPLACE_CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const formatNaira = (amount: number): string => `₦${Math.round(amount).toLocaleString()}`;
