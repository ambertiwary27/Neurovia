/**
 * Cloudflare Turnstile Server-Side Verification Helper
 * Protects public registration, login, and contact/feedback endpoints from automated abuse.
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

export async function verifyTurnstileToken(
  token: string | undefined | null,
  ip?: string
): Promise<TurnstileVerificationResult> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  // Cloudflare official dummy test keys:
  // Secret: 1x0000000000000000000000000000000AA (Always passes)
  // Secret: 2x0000000000000000000000000000000AA (Always fails)
  // Secret: 3x0000000000000000000000000000000AA (Yields token already spent)

  // Safe fallback when credentials are not configured in local dev or test environments
  if (!secretKey) {
    if (process.env.NODE_ENV === "production") {
      console.warn("[Turnstile] TURNSTILE_SECRET_KEY is not set in production.");
      return {
        success: false,
        configured: false,
        error: "Bot protection verification is unconfigured. Please configure TURNSTILE_SECRET_KEY.",
      };
    }

    // In dev / test, if no secret is configured, report unconfigured but allow development flow
    return {
      success: true,
      configured: false,
    };
  }

  // Token is required when Turnstile secret is configured
  if (!token || typeof token !== "string" || !token.trim()) {
    return {
      success: false,
      configured: true,
      error: "Bot protection challenge required. Please complete the verification.",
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
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.error(`[Turnstile] Cloudflare siteverify HTTP error: ${response.status}`);
      return {
        success: false,
        configured: true,
        error: "Bot verification service is temporarily unreachable. Please try again.",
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

      let userError = "Security challenge verification failed. Please try again.";
      if (errorCodes.includes("timeout-or-duplicate")) {
        userError = "Verification token expired or has already been used. Please refresh the challenge.";
      } else if (errorCodes.includes("invalid-input-response")) {
        userError = "The security challenge token is invalid. Please retry.";
      } else if (errorCodes.includes("bad-request")) {
        userError = "Invalid challenge request parameters.";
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
      error: "Unable to verify security challenge due to a network connection error. Please try again.",
    };
  }
}
