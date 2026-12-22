import * as Location from 'expo-location';
import type { ErrandCoordinate } from '@/features/errands/errands.types';

/**
 * Device location for Paytrume (Anthony, 2026-12-21).
 *
 * Paytrume is a movement product like MOWA: the errand map must centre
 * on where the user actually is, and while a runner is on a live
 * errand the platform must know where they are. This service is the
 * one place that talks to the phone's GPS (expo-location).
 *
 * SCOPE — foreground only, always:
 * - Only FOREGROUND permission is ever requested. Paytrume declares
 *   no background location (see app.json: the expo-location plugin is
 *   configured with background location off on both platforms, and no
 *   ACCESS_BACKGROUND_LOCATION is declared on Android).
 * - One-shot fixes happen only when the user taps My Location.
 * - Continuous watching exists only in the errand runner tracking
 *   (features/errands/runner-tracking.ts), which runs only while an
 *   errand is live and is always stopped when the errand leaves the
 *   running state.
 *
 * Denial is a normal outcome, never a crash: every function here
 * resolves to a value the caller can fall back on (the Lagos Island
 * pilot area for the map).
 */

/** Ask for foreground location permission. Resolves true when granted. */
export const requestLocationPermission = async (): Promise<boolean> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === Location.PermissionStatus.GRANTED;
  } catch {
    return false;
  }
};

/** Current foreground permission state without prompting. */
export const hasLocationPermission = async (): Promise<boolean> => {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    return status === Location.PermissionStatus.GRANTED;
  } catch {
    return false;
  }
};

/**
 * One GPS fix. Asks for permission first (the My Location tap is the
 * user asking, so the prompt belongs here). Resolves null when
 * permission is denied or no fix is available, so the caller can fall
 * back to the pilot area and say so.
 */
export const getCurrentPosition = async (): Promise<ErrandCoordinate | null> => {
  try {
    const granted = await requestLocationPermission();
    if (!granted) return null;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
  } catch {
    return null;
  }
};
