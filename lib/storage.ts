/**
 * lib/storage.ts
 *
 * Privacy-compliant client storage manager for Neurovia.
 * Ensures sensitive patient health records, locations, and personal identifiers
 * are never permanently persisted in unencrypted browser storage (localStorage/sessionStorage).
 */

export const SENSITIVE_STORAGE_KEYS = [
  "neurovia_cached_state",
  "neurovia_subscription",
  "neurovia_daily_streak",
  "neurovia_offline_essentials",
  "neurovia_offline_done_queue",
] as const;

/**
 * Completely purges all sensitive patient, caregiver, and subscription state
 * from both localStorage and sessionStorage.
 * Must be executed upon SIGNED_OUT events, session expiry, and explicit logout.
 */
export function clearLocalUserData(): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    for (const key of SENSITIVE_STORAGE_KEYS) {
      if (typeof localStorage !== "undefined") localStorage.removeItem(key);
      if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(key);
    }
  } catch (err) {
    console.warn("Could not clear local user data:", err);
  }
}

/**
 * Persists only non-sensitive user display preferences (e.g. language, theme).
 */
export function saveDisplayPreferences(prefs: { language?: string; theme?: string; lowData?: boolean }): void {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return;
  try {
    localStorage.setItem("neurovia_display_prefs", JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function getDisplayPreferences(): { language?: string; theme?: string; lowData?: boolean } | null {
  if (typeof window === "undefined" && typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem("neurovia_display_prefs");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
