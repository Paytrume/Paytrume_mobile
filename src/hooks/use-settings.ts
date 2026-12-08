import { useSettingsStore } from '../store/settings.store';

export const useSettings = () => {
  const { activityLogs, isLoading, error, getActivityLogs, clearError, resetSettings } = useSettingsStore();

  return {
    activityLogs,
    isLoading,
    error,
    getActivityLogs,
    clearError,
    resetSettings,
  };
};
