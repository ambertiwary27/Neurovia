import { compareSemver } from "../../../lib/mobile/version.ts";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const clientVersion = url.searchParams.get("clientVersion") || "1.0.0";
  const platform = url.searchParams.get("platform") || "android";

  const minSupportedVersion = process.env.MIN_SUPPORTED_MOBILE_VERSION || "1.0.0";
  const latestVersion = process.env.LATEST_MOBILE_VERSION || "1.0.0";
  const forcedFlag = process.env.FORCE_MOBILE_UPDATE === "true";

  const androidUrl =
    process.env.ANDROID_STORE_URL ||
    "https://play.google.com/store/apps/details?id=com.neurovia.app";
  const iosUrl =
    process.env.IOS_STORE_URL ||
    "https://apps.apple.com/app/neurovia/id0000000000";

  const isBelowMin = compareSemver(clientVersion, minSupportedVersion) < 0;
  const isBelowLatest = compareSemver(clientVersion, latestVersion) < 0;
  const forceUpdate = forcedFlag || isBelowMin;
  const updateRequired = forceUpdate || isBelowLatest;

  return Response.json({
    minSupportedVersion,
    latestVersion,
    clientVersion,
    platform,
    updateRequired,
    forceUpdate,
    title: forceUpdate ? "Critical Update Required" : "Update Available",
    message: forceUpdate
      ? "This version of Neurovia is no longer supported for security reasons. Please update to continue accessing your care space."
      : "A new version of Neurovia with enhanced security and features is available.",
    storeUrls: {
      android: androidUrl,
      ios: iosUrl,
    },
  });
}
