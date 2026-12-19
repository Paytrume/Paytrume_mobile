import { create } from 'zustand';
import { getMfaStatusAPI, enrolMfaAPI, confirmMfaAPI, disableMfaAPI, getActivityLogsAPI } from '../services/api';
import { SettingsState, ActivityLog } from '../types/settings.types';

const serverMessage = (error: any, fallback: string): string =>
  error?.response?.data?.message || (error instanceof Error ? error.message : fallback);

export const useSettingsStore = create<SettingsState>((set, get) => ({
  activityLogs: [],
  mfaStatus: null,
  mfaEnrolData: null,
  mfaRecoveryCodes: null,
  isLoading: false,
  error: null,

  fetchMfaStatus: async () => {
    try {
      const response = await getMfaStatusAPI();
      if (response.success && response.data) {
        set({ mfaStatus: response.data });
      }
    } catch (error) {
      set({ error: serverMessage(error, 'Failed to fetch two-factor status') });
    }
  },

  enrolMfa: async (password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await enrolMfaAPI(password);
      if (response.success && response.data) {
        set({ mfaEnrolData: response.data, isLoading: false });
        return response.data;
      }
      set({ error: response.message || 'Failed to start two-factor setup', isLoading: false });
      return null;
    } catch (error) {
      set({ error: serverMessage(error, 'Failed to start two-factor setup'), isLoading: false });
      return null;
    }
  },

  confirmMfa: async (code: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await confirmMfaAPI(code);
      if (response.success && response.data?.recovery_codes) {
        set({
          mfaRecoveryCodes: response.data.recovery_codes,
          mfaEnrolData: null,
          mfaStatus: { enabled: true, configured: true },
          isLoading: false,
        });
        return response.data.recovery_codes;
      }
      set({ error: response.message || 'Invalid code', isLoading: false });
      return null;
    } catch (error) {
      set({ error: serverMessage(error, 'Invalid code'), isLoading: false });
      return null;
    }
  },

  disableMfa: async (password: string, code: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await disableMfaAPI(password, code);
      if (response.success) {
        set({
          mfaStatus: { enabled: false, configured: get().mfaStatus?.configured ?? true },
          mfaEnrolData: null,
          mfaRecoveryCodes: null,
          isLoading: false,
        });
        return true;
      }
      set({ error: response.message || 'Failed to turn off two-factor authentication', isLoading: false });
      return false;
    } catch (error) {
      set({ error: serverMessage(error, 'Failed to turn off two-factor authentication'), isLoading: false });
      return false;
    }
  },

  clearMfaEnrol: () => set({ mfaEnrolData: null }),
  clearMfaRecoveryCodes: () => set({ mfaRecoveryCodes: null }),

  getActivityLogs: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await getActivityLogsAPI();
      let logs: ActivityLog[] = [];
      if (response.success && response.data?.logs) {
        logs = response.data.logs;
      } else if (Array.isArray(response.data)) {
        logs = response.data;
      }
      set({ activityLogs: logs, isLoading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch activity logs';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },

  clearError: () => set({ error: null }),

  resetSettings: () => {
    set({
      activityLogs: [],
      mfaStatus: null,
      mfaEnrolData: null,
      mfaRecoveryCodes: null,
      isLoading: false,
      error: null,
    });
  },
}));
