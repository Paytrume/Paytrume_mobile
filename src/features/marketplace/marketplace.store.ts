import { create } from 'zustand';
import {
  MarketplaceNotConfiguredError,
  confirmOrder,
  cancelOrder,
  checkoutOrder,
  fetchListings,
  fetchMarketplaceConfig,
  fetchMyOrders,
  fetchOrder,
  fetchSellerOrders,
  fetchStore,
  fetchStores,
  retryMowaGig,
  sellerOrderAction,
  verifyOrderPayment,
  type SellerOrderAction,
} from './marketplace.api';
import type { MarketplaceConfig, MarketplaceListing, MarketplaceOrder, MarketplaceStore } from './marketplace.types';
import { DEFAULT_MARKETPLACE_CONFIG } from './marketplace.config';

export interface MarketplaceState {
  config: MarketplaceConfig;
  stores: MarketplaceStore[];
  listings: MarketplaceListing[];
  selectedStore: MarketplaceStore | null;
  storeListings: MarketplaceListing[];
  myOrders: MarketplaceOrder[];
  sellerOrders: MarketplaceOrder[];
  selectedOrder: MarketplaceOrder | null;
  isLoading: boolean;
  error: string | null;
  /** True when the backend marketplace change set is not live yet. */
  notConfigured: boolean;

  loadConfig: () => Promise<void>;
  loadBrowse: (params?: { category?: string; search?: string }) => Promise<void>;
  loadStore: (storeId: string) => Promise<void>;
  loadMyOrders: () => Promise<void>;
  loadSellerOrders: () => Promise<void>;
  loadOrder: (orderId: string) => Promise<MarketplaceOrder | null>;
  placeOrder: (payload: {
    items: { listing_id: string; quantity: number }[];
    delivery_address: string;
    delivery_latitude?: number;
    delivery_longitude?: number;
  }) => Promise<MarketplaceOrder>;
  doVerifyOrderPayment: (orderId: string) => Promise<{ order: MarketplaceOrder; message: string }>;
  doSellerAction: (orderId: string, action: SellerOrderAction) => Promise<MarketplaceOrder>;
  doRetryMowaGig: (orderId: string) => Promise<MarketplaceOrder>;
  doConfirmOrder: (orderId: string, confirmationCode: string) => Promise<MarketplaceOrder>;
  doCancelOrder: (orderId: string) => Promise<MarketplaceOrder>;
  clearError: () => void;
}

const errorMessage = (error: unknown, fallback: string): string => (error instanceof Error ? error.message : fallback);

/**
 * One verify-payment request per order at a time. Focus, returning from
 * the external Paystack page, and the manual check button can all ask at
 * once; they share the same in-flight promise instead of sending
 * duplicates. The backend path is idempotent, so checking the same order
 * again after that request finishes is safe.
 */
const paymentVerificationsInFlight = new Map<string, Promise<{ order: MarketplaceOrder; message: string }>>();

export const useMarketplaceStore = create<MarketplaceState>((set, get) => ({
  config: DEFAULT_MARKETPLACE_CONFIG,
  stores: [],
  listings: [],
  selectedStore: null,
  storeListings: [],
  myOrders: [],
  sellerOrders: [],
  selectedOrder: null,
  isLoading: false,
  error: null,
  notConfigured: false,

  loadConfig: async () => {
    const config = await fetchMarketplaceConfig();
    set({ config });
  },

  loadBrowse: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const [stores, listings] = await Promise.all([fetchStores(), fetchListings(params)]);
      set({ stores, listings, isLoading: false, notConfigured: false });
    } catch (error) {
      set({
        isLoading: false,
        notConfigured: error instanceof MarketplaceNotConfiguredError,
        error: error instanceof MarketplaceNotConfiguredError ? null : errorMessage(error, 'Failed to load the marketplace'),
      });
    }
  },

  loadStore: async (storeId) => {
    set({ isLoading: true, error: null });
    try {
      const [store, listings] = await Promise.all([fetchStore(storeId), fetchListings({ store_id: storeId })]);
      set({ selectedStore: store, storeListings: listings, isLoading: false });
    } catch (error) {
      set({
        isLoading: false,
        notConfigured: error instanceof MarketplaceNotConfiguredError,
        error: error instanceof MarketplaceNotConfiguredError ? null : errorMessage(error, 'Failed to load this store'),
      });
    }
  },

  loadMyOrders: async () => {
    set({ isLoading: true, error: null });
    try {
      const myOrders = await fetchMyOrders();
      set({ myOrders, isLoading: false, notConfigured: false });
    } catch (error) {
      set({
        isLoading: false,
        notConfigured: error instanceof MarketplaceNotConfiguredError,
        error: error instanceof MarketplaceNotConfiguredError ? null : errorMessage(error, 'Failed to load your orders'),
      });
    }
  },

  loadSellerOrders: async () => {
    set({ isLoading: true, error: null });
    try {
      const sellerOrders = await fetchSellerOrders();
      set({ sellerOrders, isLoading: false, notConfigured: false });
    } catch (error) {
      set({
        isLoading: false,
        notConfigured: error instanceof MarketplaceNotConfiguredError,
        error: error instanceof MarketplaceNotConfiguredError ? null : errorMessage(error, 'Failed to load seller orders'),
      });
    }
  },

  loadOrder: async (orderId) => {
    set({ isLoading: true, error: null });
    try {
      const order = await fetchOrder(orderId);
      set({ selectedOrder: order, isLoading: false });
      return order;
    } catch (error) {
      set({ isLoading: false, error: errorMessage(error, 'Failed to load this order') });
      return null;
    }
  },

  placeOrder: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const order = await checkoutOrder(payload);
      set({ isLoading: false, selectedOrder: order });
      return order;
    } catch (error) {
      set({ isLoading: false, error: errorMessage(error, 'Checkout failed') });
      throw error;
    }
  },

  doVerifyOrderPayment: (orderId) => {
    const inFlight = paymentVerificationsInFlight.get(orderId);
    if (inFlight) return inFlight;

    const verification = verifyOrderPayment(orderId)
      .then((result) => {
        set({
          selectedOrder: get().selectedOrder?._id === orderId ? result.order : get().selectedOrder,
          myOrders: get().myOrders.map((o) => (o._id === orderId ? result.order : o)),
          sellerOrders: get().sellerOrders.map((o) => (o._id === orderId ? result.order : o)),
        });
        return result;
      })
      .finally(() => {
        paymentVerificationsInFlight.delete(orderId);
      });
    paymentVerificationsInFlight.set(orderId, verification);
    return verification;
  },

  doSellerAction: async (orderId, action) => {
    const order = await sellerOrderAction(orderId, action);
    set({
      selectedOrder: get().selectedOrder?._id === orderId ? order : get().selectedOrder,
      sellerOrders: get().sellerOrders.map((o) => (o._id === orderId ? order : o)),
    });
    return order;
  },

  doRetryMowaGig: async (orderId) => {
    const order = await retryMowaGig(orderId);
    set({
      selectedOrder: get().selectedOrder?._id === orderId ? order : get().selectedOrder,
      sellerOrders: get().sellerOrders.map((o) => (o._id === orderId ? order : o)),
    });
    return order;
  },

  doConfirmOrder: async (orderId, confirmationCode) => {
    const order = await confirmOrder(orderId, confirmationCode);
    set({
      selectedOrder: order,
      myOrders: get().myOrders.map((o) => (o._id === orderId ? order : o)),
    });
    return order;
  },

  doCancelOrder: async (orderId) => {
    const order = await cancelOrder(orderId);
    set({
      selectedOrder: get().selectedOrder?._id === orderId ? order : get().selectedOrder,
      myOrders: get().myOrders.map((o) => (o._id === orderId ? order : o)),
    });
    return order;
  },

  clearError: () => set({ error: null }),
}));
