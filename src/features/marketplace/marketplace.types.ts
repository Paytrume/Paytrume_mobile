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

export type MarketplaceCategoryId = 'food' | 'groceries' | 'retail';

export interface MarketplaceCategory {
  id: MarketplaceCategoryId;
  label: string;
  blurb: string;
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

export interface MarketplaceListing {
  _id: string;
  store_id: string;
  seller_id: string;
  name: string;
  description?: string;
  /** Price in naira. */
  price: number;
  image?: string | null;
  category: MarketplaceCategoryId;
  prep_time_minutes?: number | null;
  available: boolean;
  store_name?: string;
  createdAt?: string;
  updatedAt?: string;
}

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
  | 'disputed';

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
   * delivery side (the MOWA gig). Never part of the seller's release
   * and never commissioned.
   */
  delivery_fee: number;
  /** How the fee was priced: real route distance, or the flat fallback. */
  delivery_fee_basis?: 'mowa-distance' | 'fallback-flat';
  /** Store → customer distance in km when priced by distance. */
  delivery_distance_km?: number | null;
  /** MOWA delivery booking state for this order, when the handoff is on. */
  mowa?: {
    gig_id?: number | null;
    gig_price_naira?: number | null;
    status?: 'not-requested' | 'pending' | 'created' | 'failed' | 'picked-up' | 'delivered';
    attempts?: number;
    last_error?: string | null;
  } | null;
  /** goods_total + service_fee + delivery_fee — the amount paid into escrow. */
  total_amount: number;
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
  mowa_handoff_enabled?: boolean;
  auto_release_hours: Record<MarketplaceCategoryId, number>;
  seller_accept_minutes: Record<MarketplaceCategoryId, number>;
  categories: MarketplaceCategory[];
}

/** Delivery-fee quote from POST /marketplace/orders/quote. */
export interface DeliveryFeeQuote {
  delivery_fee: number;
  delivery_fee_basis: 'mowa-distance' | 'fallback-flat';
  distance_km: number | null;
}
