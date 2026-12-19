import { useSettingsStore } from '../store/settings.store';

export const useSettings = () => {
  const {
    activityLogs,
    mfaStatus,
    mfaEnrolData,
    mfaRecoveryCodes,
    isLoading,
    error,
    fetchMfaStatus,
    enrolMfa,
    confirmMfa,
    disableMfa,
    clearMfaEnrol,
    clearMfaRecoveryCodes,
    getActivityLogs,
    clearError,
    resetSettings,
  } = useSettingsStore();

  return {
    activityLogs,
    mfaStatus,
    mfaEnrolData,
    mfaRecoveryCodes,
    isLoading,
    error,
    fetchMfaStatus,
    enrolMfa,
    confirmMfa,
    disableMfa,
    clearMfaEnrol,
    clearMfaRecoveryCodes,
    getActivityLogs,
    clearError,
    resetSettings,
  };
};
