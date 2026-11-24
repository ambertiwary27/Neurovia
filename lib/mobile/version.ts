import { getAppPlatform, isNativeApp } from "./nativeBridge.ts";

export interface MobileVersionCheckResult {
  updateRequired: boolean;
  forceUpdate: boolean;
  currentVersion: string;
  minSupportedVersion: string;
  latestVersion: string;
  title: string;
  message: string;
  storeUrl: string;
}

/**
 * Semver comparison utility
 * Returns:
 * -1 if v1 < v2
 *  0 if v1 === v2
 *  1 if v1 > v2
 */
export function compareSemver(v1: string, v2: string): number {
  const clean = (v: string) =>
    (v || "0.0.0")
      .replace(/^[v^~]/, "")
      .trim()
      .split(".")
      .map((part) => parseInt(part, 10) || 0);

  const [maj1 = 0, min1 = 0, patch1 = 0] = clean(v1);
  const [maj2 = 0, min2 = 0, patch2 = 0] = clean(v2);

  if (maj1 !== maj2) return maj1 > maj2 ? 1 : -1;
  if (min1 !== min2) return min1 > min2 ? 1 : -1;
  if (patch1 !== patch2) return patch1 > patch2 ? 1 : -1;
  return 0;
}

export const CURRENT_CLIENT_VERSION = "1.0.0";

/**
 * Checks backend for minimum required version.
 * Fails open on network errors to avoid locking out offline or flaky mobile users.
 */
export async function checkAppVersion(
  clientVersion: string = CURRENT_CLIENT_VERSION
): Promise<MobileVersionCheckResult> {
  const platform = isNativeApp() ? getAppPlatform() : "web";
  const defaultFallback: MobileVersionCheckResult = {
    updateRequired: false,
    forceUpdate: false,
    currentVersion: clientVersion,
    minSupportedVersion: "1.0.0",
    latestVersion: "1.0.0",
    title: "Update Available",
    message: "A new version of Neurovia is available.",
    storeUrl: "https://play.google.com/store/apps/details?id=com.neurovia.app",
  };

  try {
    const res = await fetch(
      `/api/version?clientVersion=${encodeURIComponent(clientVersion)}&platform=${platform}`,
      {
        signal: AbortSignal.timeout(4000),
      }
    );

    if (!res.ok) {
      console.warn(`[MobileVersion] API returned status ${res.status}, failing open.`);
      return defaultFallback;
    }

    const data = await res.json();
    return {
      updateRequired: Boolean(data.updateRequired),
      forceUpdate: Boolean(data.forceUpdate),
      currentVersion: clientVersion,
      minSupportedVersion: data.minSupportedVersion || "1.0.0",
      latestVersion: data.latestVersion || "1.0.0",
      title: data.title || "Update Required",
      message: data.message || "A new version of Neurovia is required to continue.",
      storeUrl:
        platform === "ios"
          ? data.storeUrls?.ios || defaultFallback.storeUrl
          : data.storeUrls?.android || defaultFallback.storeUrl,
    };
  } catch (err) {
    console.warn("[MobileVersion] Check failed (network/timeout), failing open:", err);
    return defaultFallback;
  }
}
