import { isAxiosError } from 'axios';
import { create } from 'zustand';
import { createSellerAccount, getSellerProfile, loginSeller as loginSellerAPI, updateSellerProfile } from '../services/api';
import { getStorageItem, removeStorageItems, setStorageItem } from '../utils/storage';

// Constants for storage keys (alphanumeric, dots, dashes, underscores only)
const TOKEN_KEY = 'paytrume.auth_token';
const USER_KEY = 'paytrume.auth_user';
const PROFILE_KEY = 'paytrume.auth_profile';
// "Keep me signed in" (Anthony, 2026-12-25): the user's choice from
// the sign-in screen. 'true' = the session is persisted on the device
// (SecureStore, the same way MOWA persists its session) and restored
// on the next open; 'false' = the session lives in memory only and
// nothing is left on the device when the app closes.
const KEEP_SIGNED_IN_KEY = 'paytrume.auth_keep_signed_in';

interface SellerSignupData {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  mobile: string;
}

interface SellerLoginData {
  email: string;
  password: string;
  trusted?: boolean;
  /** Authenticator-app TOTP or recovery code, when MFA is enabled. */
  mfa_code?: string;
  /**
   * Client-only: the "keep me signed in" choice. Never sent to the
   * server — loginSeller strips it out of the API payload.
   */
  keep_signed_in?: boolean;
}

export interface SellerProfile {
  _id: string;
  first_name: string;
  last_name: string;
  email: string;
  mobile: string;
  account_number: string | null;
  account_name: string | null;
  isAdmin: boolean;
  verifyAccount: boolean;
  my_products: any[];
  my_tx: any[];
  limit_to_payout: boolean;
  notifications: any[];
  details: any[];
  fingerprints: any[];
  address: {
    city: string;
    state: string;
    country: string;
    streetAddress: string;
    postalCode: string;
  };
  avatar: string | null;
  __v: number;
  [key: string]: any; // Allow additional properties
  createdAt: string;
  updatedAt: string;
}

export interface NetworkError {
  type: 'network';
  message: string;
}

export interface ServerError {
  type: 'server';
  message: string;
  status?: number;
}

export type SignupError = NetworkError | ServerError | null;

interface AuthState {
  user: string | null;
  token: string | null;
  profile: SellerProfile | null;
  loading: boolean;
  error: SignupError;
  isHydrated: boolean;
  /** Whether the current session is persisted on the device. */
  keepSignedIn: boolean;
  /** Credentials held while the login MFA challenge is outstanding. */
  pendingMfa: { email: string; password: string; keep_signed_in?: boolean } | null;
  setPendingMfa: (pending: { email: string; password: string; keep_signed_in?: boolean } | null) => void;
  setUser: (user: string | null) => void;
  signupSeller: (data: SellerSignupData) => Promise<void>;
  loginSeller: (data: SellerLoginData) => Promise<void>;
  fetchSellerProfile: () => Promise<void>;
  updateProfile: (updateData: { first_name?: string; last_name?: string; mobile?: string; account_number?: string; account_name?: string; avatar?: string; address?: any }) => Promise<void>;
  clearError: () => void;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  isSeller: (data: string) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  profile: null,
  loading: false,
  error: null,
  isHydrated: false,
  keepSignedIn: true,

  pendingMfa: null,
  setPendingMfa: (pending) => set({ pendingMfa: pending }),

  setUser: (user) => set({ user }),

  // Load token, user, and profile from storage — but only when the
  // last sign-in chose "keep me signed in". If it did not, any
  // persisted credentials are wiped and the app starts signed out.
  hydrate: async () => {
    try {
      const keepFlag = await getStorageItem(KEEP_SIGNED_IN_KEY);
      if (keepFlag === 'false') {
        await removeStorageItems([TOKEN_KEY, USER_KEY, PROFILE_KEY]);
        set({ isHydrated: true, keepSignedIn: false });
        return;
      }

      const [token, user, profileJson] = await Promise.all([getStorageItem(TOKEN_KEY), getStorageItem(USER_KEY), getStorageItem(PROFILE_KEY)]);

      const profile = profileJson ? JSON.parse(profileJson) : null;

      if (token) {
        set({ token, user, profile, isHydrated: true, keepSignedIn: true });
      } else {
        set({ isHydrated: true, keepSignedIn: true });
      }
    } catch (error) {
      console.error('Failed to hydrate auth store:', error);
      set({ isHydrated: true });
    }
  },

  signupSeller: async (data: SellerSignupData) => {
    set({ loading: true, error: null });
    try {
      const response = await createSellerAccount(data);

      if (response.success) {
        const token = response.data;
        const user = `${data.first_name} ${data.last_name}`;

        // A fresh account stays signed in on this device (the
        // sign-in screen's "keep me signed in" governs later logins).
        await Promise.all([setStorageItem(TOKEN_KEY, token), setStorageItem(USER_KEY, user), setStorageItem(KEEP_SIGNED_IN_KEY, 'true')]);

        set({
          token,
          user,
          keepSignedIn: true,
          loading: false,
        });
      } else {
        set({
          error: {
            type: 'server',
            message: response.message || 'Signup failed',
            status: response.status,
          },
          loading: false,
        });
        throw new Error(response.message || 'Signup failed');
      }
    } catch (error: any) {
      console.log('Signup error:', error);

      // Check if it's a network error (no response from server)
      const isNetworkError = isAxiosError(error) && !error.response;

      if (isNetworkError) {
        // Network error - connection issues, timeout, etc.
        const errorMessage =
          error.code === 'ECONNABORTED'
            ? 'Request timeout. Please check your connection and try again.'
            : error.message === 'Network Error'
              ? 'Unable to connect to the server. Please check your internet connection.'
              : error.message || 'Network connection error';

        set({
          error: {
            type: 'network',
            message: errorMessage,
          },
          loading: false,
        });
        throw error;
      } else {
        // Server error or other error
        const errorMessage = error?.response?.data?.message || error.message || 'An error occurred during signup';
        const status = error?.response?.status;

        set({
          error: {
            type: 'server',
            message: errorMessage,
            status,
          },
          loading: false,
        });
        throw error;
      }
    }
  },

  // Login seller function
  loginSeller: async (data: SellerLoginData) => {
    set({ loading: true, error: null });
    // The keep-signed-in choice is client-only: strip it before the
    // credentials go to the server.
    const { keep_signed_in, ...credentials } = data;
    const keepSignedIn = keep_signed_in ?? true;
    try {
      const response = await loginSellerAPI(credentials);

      if (response.success) {
        const token = response.data;

        // Persist the choice, then persist the session itself only
        // when the user asked to stay signed in; otherwise clear any
        // stored credentials so the session is memory-only.
        await setStorageItem(KEEP_SIGNED_IN_KEY, keepSignedIn ? 'true' : 'false');
        if (keepSignedIn) {
          await setStorageItem(TOKEN_KEY, token);
        } else {
          await removeStorageItems([TOKEN_KEY, USER_KEY, PROFILE_KEY]);
        }

        set({
          token,
          keepSignedIn,
          pendingMfa: null,
          loading: false,
        });

        // Fetch profile after successful login
        const state = useAuthStore.getState();
        await state.fetchSellerProfile();
      } else {
        set({
          error: {
            type: 'server',
            message: response.message || 'Login failed',
            status: response.status,
          },
          loading: false,
        });
        throw new Error(response.message || 'Login failed');
      }
    } catch (error: any) {
      console.log('Login error:', error);

      // Two-factor challenge: the password was right but the account has
      // MFA enabled and no (or a wrong) code was supplied. Keep the
      // credentials so the verify screen can re-submit with the code,
      // and signal the login flow with a coded error.
      if (error?.response?.data?.data?.mfa_required) {
        set({
          pendingMfa: { email: data.email, password: data.password, keep_signed_in: keepSignedIn },
          loading: false,
          error: null,
        });
        const mfaError: any = new Error(error.response.data.message || 'Two-factor authentication required');
        mfaError.code = 'MFA_REQUIRED';
        mfaError.status = error.response.status;
        throw mfaError;
      }

      const isNetworkError = isAxiosError(error) && !error.response;

      if (isNetworkError) {
        const errorMessage =
          error.code === 'ECONNABORTED'
            ? 'Request timeout. Please check your connection and try again.'
            : error.message === 'Network Error'
              ? 'Unable to connect to the server. Please check your internet connection.'
              : error.message || 'Network connection error';

        set({
          error: {
            type: 'network',
            message: errorMessage,
          },
          loading: false,
        });
        throw error;
      } else {
        const errorMessage = error?.response?.data?.message || error.message || 'An error occurred during login';
        const status = error?.response?.status;

        set({
          error: {
            type: 'server',
            message: errorMessage,
            status,
          },
          loading: false,
        });
        throw error;
      }
    }
  },

  // Fetch seller profile function
  fetchSellerProfile: async () => {
    try {
      const response = await getSellerProfile();

      if (response.success && response.data) {
        const profile = response.data;
        const user = `${profile.first_name} ${profile.last_name}`;

        // Save profile to storage — only for a kept session; a
        // memory-only session leaves nothing on the device.
        if (get().keepSignedIn) {
          await Promise.all([setStorageItem(USER_KEY, user), setStorageItem(PROFILE_KEY, JSON.stringify(profile))]);
        }

        set({
          profile,
          user,
        });
      } else {
        console.error('Failed to fetch profile:', response.message);
      }
    } catch (error) {
      console.error('Error fetching seller profile:', error);
    }
  },

  // Update seller profile function
  updateProfile: async (updateData) => {
    try {
      const response = await updateSellerProfile(updateData);

      if (response.success && response.data) {
        const profile = response.data;
        const user = `${profile.first_name} ${profile.last_name}`;

        // Save updated profile to storage (kept sessions only)
        if (get().keepSignedIn) {
          await Promise.all([setStorageItem(USER_KEY, user), setStorageItem(PROFILE_KEY, JSON.stringify(profile))]);
        }

        set({
          profile,
          user,
        });
      } else {
        console.error('Failed to update profile:', response.message);
        throw new Error(response.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating seller profile:', error);
      throw error;
    }
  },

  // its seller
  isSeller: (data) => {
    const { profile } = get();
    return data === profile?.email;
  },

  // Clear token, user, profile and the keep-signed-in choice from
  // both store and storage
  logout: async () => {
    try {
      await removeStorageItems([TOKEN_KEY, USER_KEY, PROFILE_KEY, KEEP_SIGNED_IN_KEY]);
      set({
        token: null,
        user: null,
        profile: null,
        pendingMfa: null,
        keepSignedIn: true,
        error: null,
        loading: false,
      });
      //send to login page on mobile
    } catch (error) {
      console.error('Failed to logout:', error);
    }
  },

  clearError: () => set({ error: null }),
}));
