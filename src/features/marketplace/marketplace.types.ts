/**
 * Marketplace types.
 *
 * The marketplace is an ordering front end on Paytrume's existing escrow
 * core: checkout creates one escrow deal (Product + Transaction) per order
 * on the backend, the buyer pays into the hold through the existing
 * Paystack payment page, and funds release on buyer confirmation — or
 * automatically after the category auto-release window. See the backend
 * change set: marketplace-backend-changeset.
 */

/**
 * A category id is a leaf id from the server catalogue
 * (GET /marketplace/config → category_tree). It is deliberately a
 * plain string, not a closed union: the catalogue is server data, and
 * new branches must not need an app release. The launch-enabled
 * leaves are the pilot categories 'food' | 'groceries' | 'retail'.
 */
export type MarketplaceCategoryId = string;

export interface MarketplaceCategory {
  id: MarketplaceCategoryId;
  label: string;
  blurb: string;
}

export type CategoryKind = 'goods' | 'service' | 'both';

/** A selectable category type (leaf) in the catalogue tree. */
export interface MarketplaceCategoryTypeNode {
  id: string;
  label: string;
  blurb: string;
  kind: CategoryKind;
  /** Only enabled leaves are selectable for new stores/listings. */
  enabled: boolean;
}

/** A top-level industry branch in the catalogue tree. */
export interface MarketplaceIndustryNode {
  id: string;
  label: string;
  blurb: string;
  kind: CategoryKind;
  enabled: boolean;
  types: MarketplaceCategoryTypeNode[];
}

export type StoreStatus = 'pending' | 'approved' | 'suspended';

export interface MarketplaceStore {
  _id: string;
  owner_id: string;
  store_name: string;
  description?: string;
  category: MarketplaceCategoryId;
  address?: {
    streetAddress?: string;
    city?: string;
    state?: string;
    /** Optional store coordinates — used to price delivery by distance. */
    latitude?: number | null;
    longitude?: number | null;
  };
  logo?: string | null;
  cac_number?: string | null;
  status: StoreStatus;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * What a listing offers (dashboard listing, Anthony 2026-12-08):
 * 'product' = a good sold by the store; 'service' = work to be rendered.
 * Listings created before the field existed are products — the backend
 * defaults them, and the UI treats a missing kind as 'product' too.
 */
export type ListingKind = 'product' | 'service';

/**
 * How a listing is priced. Products are always 'fixed'. Services can be
 * 'fixed' (per job), 'hourly' (per hour) or 'quote' (quote-first — no
 * public price; the backend stores price 0).
 */
export type PriceModel = 'fixed' | 'hourly' | 'quote';

/**
 * Listing photos (Anthony, 2026-12-21): every listing must carry at
 * least MIN_LISTING_PHOTOS photos — the form blocks publishing below
 * that. MAX_LISTING_PHOTOS caps the set at ten: enough angles to sell
 * the item without making the seller upload (and the buyer download)
 * an album over a mobile connection.
 */
export const MIN_LISTING_PHOTOS = 5;
export const MAX_LISTING_PHOTOS = 10;

export interface MarketplaceListing {
  _id: string;
  store_id: string;
  seller_id: string;
  name: string;
  description?: string;
  kind?: ListingKind;
  price_model?: PriceModel;
  /** Price in naira. 0 for quote-first services. */
  price: number;
  /** Legacy single cover photo. New listings also carry `images`. */
  image?: string | null;
  /**
   * The listing's photo set (Anthony, 2026-12-21 — at least
   * MIN_LISTING_PHOTOS on new listings). The first entry is the cover.
   * NOTE: the backend Listing model still stores only the single
   * `image` field — until the backend accepts `images`, listings read
   * back from the server expose just the cover here. See
   * listingImages() for the one place views resolve the gallery.
   */
  images?: string[] | null;
  category: MarketplaceCategoryId;
  prep_time_minutes?: number | null;
  /** Free-text availability for services (e.g. "Weekdays, Lagos Island"). */
  availability_note?: string | null;
  available: boolean;
  store_name?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * The photos a view should show for a listing, in display order: the
 * `images` array when the listing carries one, otherwise the legacy
 * single `image` as a one-photo gallery, otherwise nothing.
 */
export const listingImages = (listing: Pick<MarketplaceListing, 'image' | 'images'>): string[] => {
  if (Array.isArray(listing.images) && listing.images.length > 0) return listing.images.filter(Boolean);
  return listing.image ? [listing.image] : [];
};

export type MarketplaceOrderStatus =
  | 'awaiting-payment'
  | 'payment-in-escrow'
  | 'accepted'
  | 'preparing'
  | 'ready-for-pickup'
  | 'picked-up'
  | 'delivered'
  | 'complete'
  | 'cancelled'
  | 'refunded'
  | 'disputed'
  | 'admin-review';

/**
 * How the backend priced delivery. Road distance and the straight-line
 * haversine fallback are different things and must never share a label;
 * the flat fallback has no priced distance at all.
 */
export type DeliveryFeeBasis = 'mowa-road-distance' | 'mowa-haversine-fallback' | 'fallback-flat';

export interface MarketplaceOrderItem {
  listing_id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface MarketplaceOrder {
  _id: string;
  buyer_id: string;
  seller_id: string;
  store_id: string;
  store_name?: string;
  items: MarketplaceOrderItem[];
  category: MarketplaceCategoryId;
  /** Goods subtotal in naira. */
  goods_total: number;
  service_fee: number;
  /**
   * Delivery fee in naira — paid by the customer, belongs to the
   * delivery side (the MOWA gig); the driver keeps 100% of it. Never
   * part of the seller's release and never commissioned.
   */
  delivery_fee: number;
  /**
   * MOWA's 10% delivery service fee in naira (Anthony, 2026-12-11),
   * snapshotted by the server as round(delivery_fee * 0.10) and
   * charged ON TOP of the delivery fee, like a normal MOWA gig. It
   * sits INSIDE the escrow hold (total_amount) and in the Paystack
   * fee base. Absent on orders placed before the field existed —
   * those were never charged it, so display treats absent as ₦0.
   */
  mowa_service_fee?: number | null;
  /**
   * How the fee was priced. 'mowa-distance' appears only on older orders
   * recorded before road and straight-line fallback were distinguished.
   */
  delivery_fee_basis?: DeliveryFeeBasis | 'mowa-distance';
  /** Store → customer km actually priced; null for the flat fee. */
  delivery_distance_km?: number | null;
  /** MOWA delivery booking state for this order, when the handoff is on. */
  mowa?: {
    gig_id?: number | null;
    gig_price_naira?: number | null;
    status?: 'not-requested' | 'pending' | 'created' | 'failed' | 'picked-up' | 'delivered';
    attempts?: number;
    last_error?: string | null;
  } | null;
  /**
   * goods_total + service_fee + delivery_fee + mowa_service_fee — the
   * escrow hold (legacy orders without mowa_service_fee hold only the
   * first three). The Paystack fee is NOT in here.
   */
  total_amount: number;
  /**
   * Paystack transaction fee carried by the buyer (Anthony, 2026-12-06),
   * snapshotted by the server at checkout. Charged ON TOP of the hold:
   * the buyer actually pays total_amount + paystack_fee_naira. Never
   * part of the escrow, never commissioned, never the seller's money.
   */
  paystack_fee_naira?: number;
  /** Commission snapshot taken at checkout (percent of goods_total). */
  commission_percent: number;
  commission_amount: number;
  /** What the seller receives on release: goods_total - commission_amount. */
  seller_amount: number;
  status: MarketplaceOrderStatus;
  /** The escrow deal (existing Product) that holds this order's money. */
  escrow_product_id: string;
  payment_link?: string;
  delivery_address?: string;
  seller_accept_deadline?: string | null;
  delivered_at?: string | null;
  /** When the hold auto-releases to the seller if the buyer does nothing. */
  auto_release_at?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  listing: MarketplaceListing;
  quantity: number;
}

/** Server-provided marketplace settings (GET /marketplace/config). */
export interface MarketplaceConfig {
  enabled: boolean;
  city: string;
  commission_percent: number;
  service_fee_naira: number;
  /** Flat fallback delivery fee (routes without coordinates). */
  delivery_fee_naira: number;
  /** Distance pricing mirroring the MOWA gig price (server-side truth). */
  delivery_pricing?: {
    base_fee_naira: number;
    per_km_naira: number;
    demand_multiplier: number;
    fallback_fee_naira: number;
  };
  /** Paystack fee passing — the buyer carries Paystack's transaction fee (server-side truth). */
  paystack_fee?: {
    passing_enabled: boolean;
    percent: number;
    flat_naira: number;
    cap_naira: number;
  };
  mowa_handoff_enabled?: boolean;
  /** Keyed by behaviour-profile (pilot) category id — see backend config. */
  auto_release_hours: Record<string, number>;
  seller_accept_minutes: Record<string, number>;
  /** Flat list of launch-enabled categories (legacy field). */
  categories: MarketplaceCategory[];
  /** The full catalogue tree (industries → types) from the server. */
  category_tree?: MarketplaceIndustryNode[];
}

/** Delivery-fee quote from POST /marketplace/orders/quote. */
export interface DeliveryFeeQuote {
  delivery_fee: number;
  /**
   * Server-quoted MOWA 10% delivery service fee,
   * round(delivery_fee * 0.10), on top of the delivery fee and inside
   * the escrow hold. Absent only from a backend that predates the
   * field — the client then shows what that backend will charge (₦0),
   * never an invented fee.
   */
  mowa_service_fee?: number | null;
  delivery_fee_basis: DeliveryFeeBasis;
  distance_km: number | null;
  /** Server-quoted buyer-carried Paystack fee, when the cart goods total was sent. */
  paystack_fee_naira?: number | null;
}
