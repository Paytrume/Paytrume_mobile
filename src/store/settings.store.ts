import { create } from 'zustand';
import { getActivityLogsAPI } from '../services/api';
import { SettingsState, ActivityLog } from '../types/settings.types';

export const useSettingsStore = create<SettingsState>((set, get) => ({
  activityLogs: [],
  isLoading: false,
  error: null,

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
      isLoading: false,
      error: null,
    });
  },
}));
