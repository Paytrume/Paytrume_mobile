import * as Location from 'expo-location';
import { useErrandsStore } from './errands.store';
import type { RunnerLocationFix } from './errands.types';

/**
 * Live runner tracking for an ACTIVE errand (Anthony, 2026-12-21).
 *
 * Modelled on MOWA's live-gig tracking: while a runner is on a live
 * errand, the app watches the phone's GPS and keeps the latest fix on
 * record for that errand, so the requester and the platform can
 * follow the errand while it is live.
 *
 * SCOPE — the same rule as MOWA, enforced here:
 * - Tracking starts only when an errand enters the `running` state
 *   and the run screen mounts this watcher; it stops the moment the
 *   errand leaves `running` (proof submitted, screen left) — the
 *   subscription is removed, never left running.
 * - Foreground permission only. Nothing is collected in the
 *   background, before the errand starts, or after it ends.
 * - If permission is denied or GPS is unavailable, tracking reports
 *   the failure through onError and the run screen pauses the errand
 *   with a clear warning — the same gentle-warning-and-pause rule as
 *   MOWA's gig pause. There is no silent fallback collection.
 *
 * REPORTING: errands have NO backend endpoints yet (see
 * errands.config.ts), so there is no server to report to today.
 * reportRunnerLocation is the single sink: it records the fix in the
 * errands store, and it is the one place the POST to the future
 * errands location endpoint will go when that endpoint lands.
 */

const reportRunnerLocation = (errandId: string, fix: RunnerLocationFix): void => {
  useErrandsStore.getState().setRunnerLocation(errandId, fix);
};

export type RunnerTrackingError = 'denied' | 'unavailable';

/**
 * Start watching the runner's position for one live errand. Resolves
 * the subscription to stop with, or null after reporting the failure
 * through onError. A fix is recorded at most every 10 seconds or
 * 10 metres of movement, whichever comes first.
 */
export const startRunnerTracking = async (
  errandId: string,
  onError: (reason: RunnerTrackingError) => void,
): Promise<Location.LocationSubscription | null> => {
  let granted = false;
  try {
    const res = await Location.requestForegroundPermissionsAsync();
    granted = res.status === Location.PermissionStatus.GRANTED;
  } catch {
    granted = false;
  }
  if (!granted) {
    onError('denied');
    return null;
  }
  try {
    return await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 10000, distanceInterval: 10 },
      (pos) => {
        reportRunnerLocation(errandId, {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyM: pos.coords.accuracy ?? null,
          updatedAt: Date.now(),
        });
      },
    );
  } catch {
    onError('unavailable');
    return null;
  }
};
