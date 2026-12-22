import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Remembered landing section (Anthony, 2026-12-21).
 *
 * The app opens where the user last was among the three activity
 * sections — Shop, Services or Errands — instead of always opening
 * on the Dashboard. The last of those three tabs the user visits is
 * stored on the device; on the next open the tabs layout routes
 * there once. Dashboard, History and Profile visits do not move the
 * remembered section: it only ever holds one of the three.
 */
export type LandingSection = 'marketplace' | 'services' | 'errands';

const STORAGE_KEY = 'paytrume:lastSection';

export const LANDING_SECTIONS: readonly LandingSection[] = ['marketplace', 'services', 'errands'];

export function isLandingSection(value: string | null | undefined): value is LandingSection {
  return value === 'marketplace' || value === 'services' || value === 'errands';
}

export async function getLastSection(): Promise<LandingSection | null> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEY);
    return isLandingSection(value) ? value : null;
  } catch {
    return null;
  }
}

export async function setLastSection(section: LandingSection): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, section);
  } catch {
    // Storage unavailable: the remembered landing simply does not
    // persist for this session; nothing else depends on it.
  }
}
