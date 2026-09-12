export type GeofenceState = {
  inside: boolean;
  outsideStreak: number;
  outsideSince: string | null;
  shouldAlert: boolean;
  status: "inside" | "checking" | "outside" | "low_accuracy";
  samplesRemaining: number;
};

type GeofenceInput = {
  distanceMeters: number;
  radiusMeters: number;
  accuracyMeters: number;
  previousInside?: boolean;
  previousOutsideStreak?: number;
  previousOutsideSince?: string | null;
  now: string;
};

const REQUIRED_OUTSIDE_SAMPLES = 3;
const REQUIRED_OUTSIDE_DURATION_MS = 10_000;
const MAX_RELIABLE_ACCURACY_METERS = 250;

/**
 * Conservative geofence evaluation.
 *
 * A boundary exit is confirmed only after multiple reliable readings remain
 * clearly beyond the zone. This avoids alarming a caregiver because of one
 * noisy GPS fix, especially when the device has just started locating itself.
 */
export function evaluateGeofence(input: GeofenceInput): GeofenceState {
  const accuracy = Math.max(0, Number.isFinite(input.accuracyMeters) ? input.accuracyMeters : 0);
  const previousInside = input.previousInside ?? true;

  if (accuracy > MAX_RELIABLE_ACCURACY_METERS) {
    return {
      inside: previousInside,
      outsideStreak: 0,
      outsideSince: null,
      shouldAlert: false,
      status: "low_accuracy",
      samplesRemaining: REQUIRED_OUTSIDE_SAMPLES,
    };
  }

  const accuracyMargin = Math.max(25, Math.min(accuracy, 200));
  const clearlyOutside = input.distanceMeters > input.radiusMeters + accuracyMargin + 25;
  if (!clearlyOutside) {
    return {
      inside: true,
      outsideStreak: 0,
      outsideSince: null,
      shouldAlert: false,
      status: "inside",
      samplesRemaining: 0,
    };
  }

  const outsideSince = input.previousOutsideSince || input.now;
  const outsideStreak = Math.min(REQUIRED_OUTSIDE_SAMPLES, Math.max(0, input.previousOutsideStreak || 0) + 1);
  const elapsed = Math.max(0, Date.parse(input.now) - Date.parse(outsideSince));
  const confirmed = outsideStreak >= REQUIRED_OUTSIDE_SAMPLES && elapsed >= REQUIRED_OUTSIDE_DURATION_MS;

  return {
    inside: confirmed ? false : previousInside,
    outsideStreak,
    outsideSince,
    shouldAlert: confirmed && previousInside,
    status: confirmed ? "outside" : "checking",
    samplesRemaining: Math.max(0, REQUIRED_OUTSIDE_SAMPLES - outsideStreak),
  };
}
