import type {
  MarketplaceCategory,
  MarketplaceCategoryId,
  MarketplaceCategoryTypeNode,
  MarketplaceConfig,
  MarketplaceIndustryNode,
} from './marketplace.types';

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
 * - Categories: the server catalogue tree (industries → goods/service
 *   types) is the source of truth; the launch-enabled leaves are the
 *   pilot three — food/local meals, groceries/market items, everyday
 *   retail/pharmacy. Electronics and the other branches are catalogued
 *   on the server but disabled until their phase.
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

/**
 * Offline fallback for the category catalogue tree. The SERVER tree
 * (GET /marketplace/config → category_tree) is the full catalogue —
 * industries → goods/service types, most branches disabled until
 * launch. This fallback carries only the pilot branches (the three
 * launch-enabled categories under their industries), which is all a
 * device without a server round-trip may offer for selection anyway.
 */
export const MARKETPLACE_CATEGORY_TREE: MarketplaceIndustryNode[] = [
  {
    id: 'food-agriculture',
    label: 'Food, Agriculture & Drinks',
    blurb: 'Prepared food, market staples, farm produce and drinks',
    kind: 'both',
    enabled: true,
    types: [
      { id: 'food', label: 'Food & Local Meals', blurb: 'Prepared dishes from verified kitchens and restaurants', kind: 'goods', enabled: true },
      { id: 'groceries', label: 'Groceries & Market Items', blurb: 'Staples, provisions and market goods from named stores', kind: 'goods', enabled: true },
    ],
  },
  {
    id: 'retail-household',
    label: 'Retail, Household & Pharmacy',
    blurb: 'Everyday retail, household essentials and pharmacy goods',
    kind: 'both',
    enabled: true,
    types: [
      { id: 'retail', label: 'Retail & Pharmacy', blurb: 'Household items, personal care and over-the-counter pharmacy goods', kind: 'goods', enabled: true },
    ],
  },
];

/** The catalogue tree to use: the server's when loaded, else the fallback. */
export const categoryTree = (config: MarketplaceConfig): MarketplaceIndustryNode[] =>
  config.category_tree && config.category_tree.length > 0 ? config.category_tree : MARKETPLACE_CATEGORY_TREE;

/** An enabled leaf type, annotated with its industry for picker UIs. */
export interface EnabledCategoryType extends MarketplaceCategoryTypeNode {
  industry_id: string;
  industry_label: string;
}

/** All launch-enabled (selectable) category types in the tree. */
export const enabledCategoryTypes = (config: MarketplaceConfig): EnabledCategoryType[] =>
  categoryTree(config).flatMap((industry) =>
    industry.types
      .filter((type) => type.enabled)
      .map((type) => ({ ...type, industry_id: industry.id, industry_label: industry.label })),
  );

/** Industries that have at least one enabled (selectable) type. */
export const selectableIndustries = (config: MarketplaceConfig): MarketplaceIndustryNode[] =>
  categoryTree(config)
    .map((industry) => ({ ...industry, types: industry.types.filter((type) => type.enabled) }))
    .filter((industry) => industry.types.length > 0);

/** Flat enabled category list in the legacy {id,label,blurb} shape (browse chips). */
export const enabledCategories = (config: MarketplaceConfig): MarketplaceCategory[] => {
  const fromTree = enabledCategoryTypes(config).map(({ id, label, blurb }) => ({ id, label, blurb }));
  return fromTree.length > 0 ? fromTree : config.categories.length > 0 ? config.categories : MARKETPLACE_CATEGORIES;
};

/** Label for any category id: server tree first, then flat lists, then the fallback catalogue. */
export const labelForCategory = (config: MarketplaceConfig, id: MarketplaceCategoryId): string => {
  for (const industry of categoryTree(config)) {
    const hit = industry.types.find((type) => type.id === id);
    if (hit) return hit.label;
  }
  return config.categories.find((c) => c.id === id)?.label ?? MARKETPLACE_CATEGORIES.find((c) => c.id === id)?.label ?? id;
};

export const DEFAULT_MARKETPLACE_CONFIG: MarketplaceConfig = {
  enabled: true,
  city: 'Lagos',
  commission_percent: 12,
  service_fee_naira: 0,
  delivery_fee_naira: 3400,
  delivery_pricing: { base_fee_naira: 1500, per_km_naira: 320, demand_multiplier: 1.1, fallback_fee_naira: 3400 },
  paystack_fee: { passing_enabled: true, percent: 1.5, flat_naira: 100, cap_naira: 2000 },
  mowa_handoff_enabled: false,
  auto_release_hours: { food: 24, groceries: 24, retail: 48 },
  seller_accept_minutes: { food: 10, groceries: 30, retail: 60 },
  categories: MARKETPLACE_CATEGORIES,
  category_tree: MARKETPLACE_CATEGORY_TREE,
};

/** Label lookup against the offline fallback catalogue (prefer labelForCategory with live config). */
export const categoryLabel = (id: MarketplaceCategoryId): string => labelForCategory(DEFAULT_MARKETPLACE_CONFIG, id);

export const formatNaira = (amount: number): string => `₦${Math.round(amount).toLocaleString()}`;

/**
 * Display estimate of the buyer-carried Paystack fee, mirroring the
 * server formula (percent of the collected amount + flat, capped,
 * whole naira). Used only for the cart display before checkout — the
 * server quotes it with the delivery quote and snapshots the exact
 * figure onto the order (paystack_fee_naira), which always wins.
 */
export const estimatePaystackFeeNaira = (config: MarketplaceConfig, collectedAmountNaira: number): number => {
  const fee = config.paystack_fee;
  if (!fee?.passing_enabled || collectedAmountNaira <= 0) return 0;
  return Math.round(Math.min(fee.cap_naira, (collectedAmountNaira * fee.percent) / 100 + fee.flat_naira));
};
