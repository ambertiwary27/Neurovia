/**
 * Cloudflare Turnstile Server-Side Verification Helper
 * Protects public registration, login, and password-reset endpoints from automated abuse.
 *
 * Endpoint: https://challenges.cloudflare.com/turnstile/v0/siteverify
 */

export interface TurnstileVerificationResult {
  success: boolean;
  error?: string;
  errorCodes?: string[];
  hostname?: string;
  configured: boolean;
}

const FRIENDLY_UNAVAILABLE_MSG =
  "Sign-in is temporarily unavailable. Please try again later.";

export async function verifyTurnstileToken(
  token: string | undefined | null,
  ip?: string
): Promise<TurnstileVerificationResult> {
  if (process.env.TURNSTILE_REQUIRED === "false") {
    console.warn("[Turnstile] TURNSTILE_REQUIRED is false; skipping verification for this request.");
    return {
      success: true,
      configured: false,
    };
  }

  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  // Cloudflare official dummy test keys:
  // Secret: 1x0000000000000000000000000000000AA (Always passes)
  // Secret: 2x0000000000000000000000000000000AA (Always fails)
  // Secret: 3x0000000000000000000000000000000AA (Yields token already spent)

  if (!secretKey) {
    if (process.env.NODE_ENV === "production") {
      console.warn("[Turnstile] TURNSTILE_SECRET_KEY is not set in production.");
      return {
        success: false,
        configured: false,
        error: FRIENDLY_UNAVAILABLE_MSG,
      };
    }

    // In dev / test, if no secret is configured, allow local development flow
    return {
      success: true,
      configured: false,
    };
  }

  if (!token || typeof token !== "string" || !token.trim()) {
    return {
      success: false,
      configured: true,
      error: "Please complete the verification check before continuing.",
    };
  }

  try {
    const params = new URLSearchParams();
    params.append("secret", secretKey.trim());
    params.append("response", token.trim());
    if (ip) {
      params.append("remoteip", ip.trim());
    }

    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
      signal: AbortSignal.timeout(4500),
    });

    if (!response.ok) {
      console.error(`[Turnstile] Cloudflare siteverify HTTP error: ${response.status}`);
      return {
        success: false,
        configured: true,
        error: FRIENDLY_UNAVAILABLE_MSG,
      };
    }

    const outcome = (await response.json()) as {
      success: boolean;
      "error-codes"?: string[];
      hostname?: string;
      challenge_ts?: string;
    };

    if (!outcome.success) {
      const errorCodes = outcome["error-codes"] || [];
      console.warn("[Turnstile] Challenge verification failed:", errorCodes);

      let userError = "Verification failed. Please try again.";
      if (errorCodes.includes("timeout-or-duplicate")) {
        userError = "Verification expired or was already used. Please try again.";
      } else if (errorCodes.includes("invalid-input-response")) {
        userError = "Verification check was invalid. Please try again.";
      } else if (errorCodes.includes("bad-request")) {
        userError = "Invalid verification request. Please try again.";
      }

      return {
        success: false,
        configured: true,
        errorCodes,
        error: userError,
      };
    }

    return {
      success: true,
      configured: true,
      hostname: outcome.hostname,
    };
  } catch (err: unknown) {
    console.error("[Turnstile] Verification request failed:", err);
    return {
      success: false,
      configured: true,
      error: FRIENDLY_UNAVAILABLE_MSG,
    };
  }
}
