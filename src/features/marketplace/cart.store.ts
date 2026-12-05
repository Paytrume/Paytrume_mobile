import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CartItem, MarketplaceListing } from './marketplace.types';

/**
 * Cart state. One store per cart (the Phase 1 rule from the marketplace
 * plan): an order is fulfilled by a single store, so adding an item from a
 * different store asks the buyer to start a new cart rather than silently
 * mixing stores into one escrow hold.
 */
export interface CartState {
  items: CartItem[];
  storeId: string | null;
  storeName: string | null;
  /** Returns 'added' | 'different-store' so the UI can confirm a reset. */
  addItem: (listing: MarketplaceListing, quantity?: number) => 'added' | 'different-store';
  replaceWithItem: (listing: MarketplaceListing, quantity?: number) => void;
  setQuantity: (listingId: string, quantity: number) => void;
  removeItem: (listingId: string) => void;
  clear: () => void;
  totalItems: () => number;
  goodsTotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      storeId: null,
      storeName: null,

      addItem: (listing, quantity = 1) => {
        const { items, storeId } = get();
        if (storeId && storeId !== listing.store_id) {
          return 'different-store';
        }
        const existing = items.find((i) => i.listing._id === listing._id);
        const nextItems = existing
          ? items.map((i) => (i.listing._id === listing._id ? { ...i, quantity: i.quantity + quantity } : i))
          : [...items, { listing, quantity }];
        set({ items: nextItems, storeId: listing.store_id, storeName: listing.store_name ?? get().storeName });
        return 'added';
      },

      replaceWithItem: (listing, quantity = 1) => {
        set({ items: [{ listing, quantity }], storeId: listing.store_id, storeName: listing.store_name ?? null });
      },

      setQuantity: (listingId, quantity) => {
        const items = get()
          .items.map((i) => (i.listing._id === listingId ? { ...i, quantity } : i))
          .filter((i) => i.quantity > 0);
        set({ items, ...(items.length === 0 ? { storeId: null, storeName: null } : {}) });
      },

      removeItem: (listingId) => {
        const items = get().items.filter((i) => i.listing._id !== listingId);
        set({ items, ...(items.length === 0 ? { storeId: null, storeName: null } : {}) });
      },

      clear: () => set({ items: [], storeId: null, storeName: null }),

      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      goodsTotal: () => get().items.reduce((sum, i) => sum + i.listing.price * i.quantity, 0),
    }),
    {
      name: 'paytrume.marketplace-cart',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
