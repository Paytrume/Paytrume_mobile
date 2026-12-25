import { isAxiosError } from 'axios';
import { api } from '@/services/api';
import { DEFAULT_MARKETPLACE_CONFIG } from './marketplace.config';
import type { DeliveryFeeQuote, MarketplaceCategoryId, MarketplaceConfig, MarketplaceListing, MarketplaceOrder, MarketplaceStore } from './marketplace.types';

/**
 * Backend calls for the marketplace (see the backend change set:
 * marketplace-backend-changeset — routes under /marketplace). The axios
 * instance already carries the user's Authorization header via the logger
 * interceptor.
 *
 * Nothing here fakes a response: if the backend change set has not been
 * applied yet, calls fail with MarketplaceNotConfiguredError (503 from the
 * server's fail-closed gate, or a network/404 error before the routes
 * exist) and the screens show a clear "not available yet" state.
 */

export class MarketplaceNotConfiguredError extends Error {
  constructor() {
    super('The marketplace is not available yet');
    this.name = 'MarketplaceNotConfiguredError';
  }
}

const rethrow = (error: unknown): never => {
  if (isAxiosError(error) && (error.response?.status === 503 || error.response?.status === 404)) {
    throw new MarketplaceNotConfiguredError();
  }
  throw error;
};

const data = <T>(response: { data: any }): T => response.data?.data as T;

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

/** Live marketplace settings from the server; falls back to local defaults. */
export const fetchMarketplaceConfig = async (): Promise<MarketplaceConfig> => {
  try {
    const response = await api.get('/marketplace/config');
    const server = data<Partial<MarketplaceConfig>>(response);
    return { ...DEFAULT_MARKETPLACE_CONFIG, ...server };
  } catch {
    return DEFAULT_MARKETPLACE_CONFIG;
  }
};

// ---------------------------------------------------------------------------
// Stores
// ---------------------------------------------------------------------------

export const fetchStores = async (): Promise<MarketplaceStore[]> => {
  try {
    const response = await api.get('/marketplace/stores');
    return data<MarketplaceStore[]>(response) ?? [];
  } catch (error) {
    return rethrow(error);
  }
};

export const fetchStore = async (storeId: string): Promise<MarketplaceStore> => {
  try {
    const response = await api.get(`/marketplace/stores/${storeId}`);
    return data<MarketplaceStore>(response);
  } catch (error) {
    return rethrow(error);
  }
};

export const fetchMyStore = async (): Promise<MarketplaceStore | null> => {
  try {
    const response = await api.get('/marketplace/stores/mine');
    return data<MarketplaceStore | null>(response) ?? null;
  } catch (error) {
    return rethrow(error);
  }
};

export const createStore = async (payload: {
  store_name: string;
  description?: string;
  category: MarketplaceStore['category'];
  /**
   * Every category the seller added at registration (Anthony,
   * 2026-12-25). The backend's store record carries a single
   * `category` today — the first entry here, also sent as `category`
   * above; the full list is sent so the seller's other categories are
   * on the request the moment the backend stores them.
   */
  categories?: MarketplaceCategoryId[];
  streetAddress?: string;
  city?: string;
  state?: string;
  cac_number?: string;
  /** Optional store coordinates — lets delivery be priced by distance. */
  latitude?: number;
  longitude?: number;
}): Promise<MarketplaceStore> => {
  try {
    const response = await api.post('/marketplace/stores', payload);
    return data<MarketplaceStore>(response);
  } catch (error) {
    return rethrow(error);
  }
};

export const updateStore = async (
  storeId: string,
  payload: Partial<{
    store_name: string;
    description: string;
    category: MarketplaceStore['category'];
    cac_number: string;
    streetAddress: string;
    city: string;
    state: string;
    latitude: number;
    longitude: number;
  }>,
): Promise<MarketplaceStore> => {
  try {
    const response = await api.put(`/marketplace/stores/${storeId}`, payload);
    return data<MarketplaceStore>(response);
  } catch (error) {
    return rethrow(error);
  }
};

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

export const fetchListings = async (params: { category?: string; search?: string; store_id?: string; kind?: 'product' | 'service'; page?: number } = {}): Promise<MarketplaceListing[]> => {
  try {
    const response = await api.get('/marketplace/listings', { params });
    return data<MarketplaceListing[]>(response) ?? [];
  } catch (error) {
    return rethrow(error);
  }
};

export const fetchListing = async (listingId: string): Promise<MarketplaceListing> => {
  try {
    const response = await api.get(`/marketplace/listings/${listingId}`);
    return data<MarketplaceListing>(response);
  } catch (error) {
    return rethrow(error);
  }
};

export const fetchMyListings = async (): Promise<MarketplaceListing[]> => {
  try {
    const response = await api.get('/marketplace/listings/mine');
    return data<MarketplaceListing[]>(response) ?? [];
  } catch (error) {
    return rethrow(error);
  }
};

export const createListing = async (payload: {
  store_id: string;
  name: string;
  description?: string;
  /** 'product' (default) or 'service' — the dashboard's two listing actions. */
  kind?: 'product' | 'service';
  /** Services: 'fixed' | 'hourly' | 'quote' (server defaults services to 'quote'). */
  price_model?: 'fixed' | 'hourly' | 'quote';
  /** Required above zero unless price_model is 'quote' (then omit). */
  price?: number;
  image?: string;
  /**
   * The full photo set (at least MIN_LISTING_PHOTOS — enforced in the
   * listing form). Sent alongside `image` (the first photo, kept for
   * the backend's existing single-image field). The backend does not
   * store `images` yet — see the note on MarketplaceListing.images.
   */
  images?: string[];
  category: MarketplaceListing['category'];
  prep_time_minutes?: number;
  /** Services only: free-text availability. */
  availability_note?: string;
}): Promise<MarketplaceListing> => {
  try {
    const response = await api.post('/marketplace/listings', payload);
    return data<MarketplaceListing>(response);
  } catch (error) {
    return rethrow(error);
  }
};

export const updateListing = async (
  listingId: string,
  payload: Partial<{ name: string; description: string; price: number; price_model: 'fixed' | 'hourly' | 'quote'; image: string; images: string[]; category: MarketplaceListing['category']; prep_time_minutes: number; availability_note: string; available: boolean }>,
): Promise<MarketplaceListing> => {
  try {
    const response = await api.put(`/marketplace/listings/${listingId}`, payload);
    return data<MarketplaceListing>(response);
  } catch (error) {
    return rethrow(error);
  }
};

export const deleteListing = async (listingId: string): Promise<void> => {
  try {
    await api.delete(`/marketplace/listings/${listingId}`);
  } catch (error) {
    return rethrow(error);
  }
};

// ---------------------------------------------------------------------------
// Orders — checkout funds the existing escrow flow
// ---------------------------------------------------------------------------

/**
 * Creates an order and its escrow deal on the backend. The response carries
 * the Paystack payment link for the escrow deal; the order only moves to
 * 'payment-in-escrow' once the backend confirms payment, through either
 * the Paystack webhook or verifyOrderPayment below. The seller is not
 * asked to prepare anything before that.
 */
export const checkoutOrder = async (payload: {
  items: { listing_id: string; quantity: number }[];
  delivery_address: string;
  /** Optional delivery coordinates — used to price delivery by distance. */
  delivery_latitude?: number;
  delivery_longitude?: number;
}): Promise<MarketplaceOrder> => {
  try {
    const response = await api.post('/marketplace/orders', payload);
    return data<MarketplaceOrder>(response);
  } catch (error) {
    return rethrow(error);
  }
};

/**
 * Delivery-fee quote for the cart: the server's own computation (the
 * same one checkout snapshots onto the order), so the fee shown before
 * paying is the fee charged. Without coordinates on either end the
 * quote is the flat fallback fee, basis 'fallback-flat'.
 */
export const quoteDeliveryFee = async (payload: {
  store_id: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  /** Cart goods total — lets the server quote the buyer-carried Paystack fee too. */
  goods_total?: number;
}): Promise<DeliveryFeeQuote> => {
  try {
    const response = await api.post('/marketplace/orders/quote', payload);
    return data<DeliveryFeeQuote>(response);
  } catch (error) {
    return rethrow(error);
  }
};

/**
 * Ask the backend to verify this order's Paystack payment directly, so
 * escrow does not depend on the webhook alone. The shared axios instance
 * carries the signed-in user's Authorization header; the endpoint takes
 * no body and the backend allows only the order's buyer, seller or an
 * admin. A successful HTTP response does not by itself mean "paid": an
 * unpaid order comes back still 'awaiting-payment', with the backend's
 * message saying Paystack has not confirmed it yet. Mismatches and other
 * failures throw with the backend's own message.
 */
export const verifyOrderPayment = async (orderId: string): Promise<{ order: MarketplaceOrder; message: string }> => {
  try {
    const response = await api.post(`/marketplace/orders/${orderId}/verify-payment`);
    return {
      order: data<MarketplaceOrder>(response),
      message: typeof response.data?.message === 'string' ? response.data.message : '',
    };
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 503) {
      throw new MarketplaceNotConfiguredError();
    }
    const message = isAxiosError(error) ? error.response?.data?.message : null;
    if (typeof message === 'string' && message.trim()) {
      throw new Error(message);
    }
    throw error;
  }
};

/** Seller retry for a failed MOWA delivery booking on a ready order. */
export const retryMowaGig = async (orderId: string): Promise<MarketplaceOrder> => {
  try {
    const response = await api.put(`/marketplace/orders/${orderId}/mowa-retry`);
    return data<MarketplaceOrder>(response);
  } catch (error) {
    return rethrow(error);
  }
};

export const fetchMyOrders = async (): Promise<MarketplaceOrder[]> => {
  try {
    const response = await api.get('/marketplace/orders/mine');
    return data<MarketplaceOrder[]>(response) ?? [];
  } catch (error) {
    return rethrow(error);
  }
};

export const fetchSellerOrders = async (): Promise<MarketplaceOrder[]> => {
  try {
    const response = await api.get('/marketplace/orders/seller');
    return data<MarketplaceOrder[]>(response) ?? [];
  } catch (error) {
    return rethrow(error);
  }
};

export const fetchOrder = async (orderId: string): Promise<MarketplaceOrder> => {
  try {
    const response = await api.get(`/marketplace/orders/${orderId}`);
    return data<MarketplaceOrder>(response);
  } catch (error) {
    return rethrow(error);
  }
};

export type SellerOrderAction = 'accept' | 'prepare' | 'ready' | 'picked-up' | 'delivered';

export const sellerOrderAction = async (orderId: string, action: SellerOrderAction): Promise<MarketplaceOrder> => {
  try {
    const response = await api.put(`/marketplace/orders/${orderId}/${action}`);
    return data<MarketplaceOrder>(response);
  } catch (error) {
    return rethrow(error);
  }
};

export const cancelOrder = async (orderId: string): Promise<MarketplaceOrder> => {
  try {
    const response = await api.put(`/marketplace/orders/${orderId}/cancel`);
    return data<MarketplaceOrder>(response);
  } catch (error) {
    return rethrow(error);
  }
};

/**
 * Buyer confirms receipt. The backend checks the confirmation code against
 * the escrow deal (same code the existing payment flow emails the buyer),
 * releases the hold minus the order's commission snapshot, and completes
 * the order.
 */
export const confirmOrder = async (orderId: string, confirmationCode: string): Promise<MarketplaceOrder> => {
  try {
    const response = await api.put(`/marketplace/orders/${orderId}/confirm`, { confirmation_code: confirmationCode });
    return data<MarketplaceOrder>(response);
  } catch (error) {
    return rethrow(error);
  }
};
