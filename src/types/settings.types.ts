export interface ActivityLog {
  _id: string;
  action: string;
  description: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  [key: string]: any;
}

export interface MfaStatus {
  enabled: boolean;
  /** False when the server has no field-encryption key configured. */
  configured: boolean;
}

export interface MfaEnrolData {
  otpauth_url: string;
  secret: string;
  secret_formatted: string;
}

export interface SettingsState {
  activityLogs: ActivityLog[];
  mfaStatus: MfaStatus | null;
  /** Pending enrolment (secret shown once) until confirmed or abandoned. */
  mfaEnrolData: MfaEnrolData | null;
  /** Recovery codes from a successful confirm — shown once, then cleared. */
  mfaRecoveryCodes: string[] | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchMfaStatus: () => Promise<void>;
  enrolMfa: (password: string) => Promise<MfaEnrolData | null>;
  confirmMfa: (code: string) => Promise<string[] | null>;
  disableMfa: (password: string, code: string) => Promise<boolean>;
  clearMfaEnrol: () => void;
  clearMfaRecoveryCodes: () => void;
  getActivityLogs: () => Promise<void>;
  clearError: () => void;
  resetSettings: () => void;
}
