/**
 * Neurovia Centralized Rate Limiting Engine
 *
 * Implements granular rate limiting appropriate to each endpoint type:
 * 1. Authentication routes (e.g. login, signup, password reset):
 *    - Strict limits with a combination of per-IP and per-account tracking.
 *    - Exponential backoff rather than a hard lockout.
 * 2. Public endpoints (e.g. order creation, public queries):
 *    - Moderate limits per IP.
 * 3. Authenticated user actions (e.g. cognitive telemetry, state, assistant):
 *    - Looser limits per user ID (with fallback to client IP).
 *
 * All thresholds and intervals are fully configurable via environment variables
 * with sensible, production-ready fallbacks.
 */

export interface RateLimitConfig {
  // Auth routes (per-IP limits)
  authIpMax: number;
  authIpWindowSeconds: number;

  // Auth routes (per-account limits & exponential backoff)
  authAccountMax: number;
  authAccountWindowSeconds: number;
  authBackoffBaseSeconds: number;
  authBackoffFactor: number;
  authBackoffMaxSeconds: number;

  // Public endpoints (per-IP)
  publicMax: number;
  publicWindowSeconds: number;

  // Authenticated user endpoints (per-user)
  authedMax: number;
  authedWindowSeconds: number;
}

export type EndpointCategory = "auth" | "public" | "authed";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number; // Unix timestamp in seconds
  retryAfter?: number; // In seconds
  error?: string;
  headers: Record<string, string>;
  backoffActive?: boolean;
}

interface WindowRecord {
  timestamps: number[];
}

interface AccountRecord {
  failures: number;
  lastFailureAt: number;
  backoffUntil: number; // Timestamp in ms
  attemptTimestamps: number[];
}

// In-memory stores
const ipStores: Map<string, WindowRecord> = new Map();
const accountStores: Map<string, AccountRecord> = new Map();
const userStores: Map<string, WindowRecord> = new Map();
let warnedInMemoryMode = false;

export function warnIfInMemoryFallback(): void {
  if (warnedInMemoryMode) return;
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    warnedInMemoryMode = true;
    console.warn(
      "[RateLimit] Upstash Redis credentials (UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN) are missing; auth and middleware rate limiting are running in single-instance in-memory fallback mode."
    );
  }
}

/**
 * Returns dynamic rate limit configuration parsed from environment variables
 * with sensible defaults.
 */
export function getRateLimitConfig(): RateLimitConfig {
  return {
    authIpMax: Math.max(1, Number(process.env.RATE_LIMIT_AUTH_IP_MAX ?? 10)),
    authIpWindowSeconds: Math.max(1, Number(process.env.RATE_LIMIT_AUTH_IP_WINDOW_SECONDS ?? 60)),

    authAccountMax: Math.max(1, Number(process.env.RATE_LIMIT_AUTH_ACCOUNT_MAX ?? 5)),
    authAccountWindowSeconds: Math.max(1, Number(process.env.RATE_LIMIT_AUTH_ACCOUNT_WINDOW_SECONDS ?? 300)),
    authBackoffBaseSeconds: Math.max(1, Number(process.env.RATE_LIMIT_AUTH_BACKOFF_BASE_SECONDS ?? 15)),
    authBackoffFactor: Math.max(1.1, Number(process.env.RATE_LIMIT_AUTH_BACKOFF_FACTOR ?? 2)),
    authBackoffMaxSeconds: Math.max(1, Number(process.env.RATE_LIMIT_AUTH_BACKOFF_MAX_SECONDS ?? 900)),

    publicMax: Math.max(1, Number(process.env.RATE_LIMIT_PUBLIC_MAX ?? 60)),
    publicWindowSeconds: Math.max(1, Number(process.env.RATE_LIMIT_PUBLIC_WINDOW_SECONDS ?? 60)),

    authedMax: Math.max(1, Number(process.env.RATE_LIMIT_AUTHED_MAX ?? 240)),
    authedWindowSeconds: Math.max(1, Number(process.env.RATE_LIMIT_AUTHED_WINDOW_SECONDS ?? 60)),
  };
}

/**
 * Normalizes an account identifier (e.g. email address or username).
 */
export function normalizeAccount(account?: string | null): string {
  if (!account) return "";
  return account.trim().toLowerCase();
}

/**
 * Extracts the real client IP from standard proxy headers with localhost fallback.
 */
export function getClientIp(request: Request | { headers: Headers | Record<string, string | string[] | undefined> }): string {
  let headerMap: { get: (name: string) => string | null };

  if ("headers" in request && typeof (request.headers as Headers).get === "function") {
    headerMap = request.headers as Headers;
  } else {
    const raw = (request as { headers: Record<string, string | string[] | undefined> }).headers || {};
    headerMap = {
      get: (name: string) => {
        const val = raw[name.toLowerCase()] || raw[name];
        if (Array.isArray(val)) return val[0] || null;
        return val ? String(val) : null;
      },
    };
  }

  const xForwardedFor = headerMap.get("x-forwarded-for");
  if (xForwardedFor) {
    const firstIp = xForwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const xRealIp = headerMap.get("x-real-ip");
  if (xRealIp) return xRealIp.trim();

  const cfConnectingIp = headerMap.get("cf-connecting-ip");
  if (cfConnectingIp) return cfConnectingIp.trim();

  if ("ip" in request && typeof (request as { ip?: string }).ip === "string") {
    return (request as { ip?: string }).ip!;
  }

  return "127.0.0.1";
}

/**
 * Calculates exponential backoff delay in milliseconds.
 *
 * Formula:
 * delay = min(maxSeconds, baseSeconds * (factor ^ (failures - threshold)))
 */
export function calculateBackoffMs(
  failures: number,
  threshold: number,
  baseSeconds: number,
  factor: number,
  maxSeconds: number
): number {
  if (failures < threshold) return 0;
  const exponent = failures - threshold;
  const delaySeconds = baseSeconds * Math.pow(factor, exponent);
  return Math.min(delaySeconds, maxSeconds) * 1000;
}

/**
 * Evaluates a sliding window rate limit for an identifier.
 */
function evaluateSlidingWindow(
  store: Map<string, WindowRecord>,
  key: string,
  maxAllowed: number,
  windowSeconds: number,
  now: number
): { allowed: boolean; remaining: number; resetAt: number; retryAfter?: number } {
  const windowMs = windowSeconds * 1000;
  let record = store.get(key);
  if (!record) {
    record = { timestamps: [] };
    store.set(key, record);
  }

  // Filter timestamps within current sliding window
  const windowStart = now - windowMs;
  record.timestamps = record.timestamps.filter((ts) => ts > windowStart);

  if (record.timestamps.length >= maxAllowed) {
    const oldestTimestamp = record.timestamps[0] || (now - windowMs);
    const resetTimeMs = oldestTimestamp + windowMs;
    const retryAfter = Math.max(1, Math.ceil((resetTimeMs - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      resetAt: Math.ceil(resetTimeMs / 1000),
      retryAfter,
    };
  }

  record.timestamps.push(now);
  const remaining = Math.max(0, maxAllowed - record.timestamps.length);
  const resetAt = Math.ceil((now + windowMs) / 1000);

  return {
    allowed: true,
    remaining,
    resetAt,
  };
}

/**
 * Checks rate limits on authentication routes.
 * Combines stricter per-IP limits AND per-account limits with exponential backoff.
 */
export function checkAuthRateLimit(params: {
  ip: string;
  account?: string | null;
  now?: number;
}): RateLimitResult {
  warnIfInMemoryFallback();
  const now = params.now ?? Date.now();
  const config = getRateLimitConfig();
  const ipKey = `auth:ip:${params.ip}`;
  const accountKey = normalizeAccount(params.account);

  // 1. Check Account-level Exponential Backoff (if account identifier is present)
  if (accountKey) {
    const accountData = accountStores.get(accountKey);
    if (accountData) {
      // Check if backoff window is currently active
      if (now < accountData.backoffUntil) {
        const retryAfter = Math.max(1, Math.ceil((accountData.backoffUntil - now) / 1000));
        const resetAt = Math.ceil(accountData.backoffUntil / 1000);
        return {
          allowed: false,
          limit: config.authAccountMax,
          remaining: 0,
          resetAt,
          retryAfter,
          backoffActive: true,
          error: `Too many failed attempts for account '${accountKey}'. Exponential backoff active. Please wait ${retryAfter} second${retryAfter === 1 ? "" : "s"} before trying again.`,
          headers: {
            "Retry-After": String(retryAfter),
            "X-RateLimit-Limit": String(config.authAccountMax),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(resetAt),
            "X-RateLimit-Backoff": "active",
          },
        };
      }

      // Check account-level attempt velocity within the window
      const windowStart = now - config.authAccountWindowSeconds * 1000;
      accountData.attemptTimestamps = accountData.attemptTimestamps.filter((ts) => ts > windowStart);

      if (accountData.attemptTimestamps.length >= config.authAccountMax) {
        const backoffMs = calculateBackoffMs(
          accountData.failures || config.authAccountMax,
          config.authAccountMax,
          config.authBackoffBaseSeconds,
          config.authBackoffFactor,
          config.authBackoffMaxSeconds
        );
        accountData.backoffUntil = now + backoffMs;
        const retryAfter = Math.max(1, Math.ceil(backoffMs / 1000));
        const resetAt = Math.ceil(accountData.backoffUntil / 1000);

        return {
          allowed: false,
          limit: config.authAccountMax,
          remaining: 0,
          resetAt,
          retryAfter,
          backoffActive: true,
          error: `Too many attempts for account '${accountKey}'. Please wait ${retryAfter} second${retryAfter === 1 ? "" : "s"} before trying again.`,
          headers: {
            "Retry-After": String(retryAfter),
            "X-RateLimit-Limit": String(config.authAccountMax),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(resetAt),
            "X-RateLimit-Backoff": "active",
          },
        };
      }
    }
  }

  // 2. Check IP-level Rate Limit
  const ipResult = evaluateSlidingWindow(
    ipStores,
    ipKey,
    config.authIpMax,
    config.authIpWindowSeconds,
    now
  );

  if (!ipResult.allowed) {
    return {
      allowed: false,
      limit: config.authIpMax,
      remaining: 0,
      resetAt: ipResult.resetAt,
      retryAfter: ipResult.retryAfter,
      error: `Too many authentication attempts from this IP address. Please wait ${ipResult.retryAfter} second${ipResult.retryAfter === 1 ? "" : "s"} before retrying.`,
      headers: {
        "Retry-After": String(ipResult.retryAfter),
        "X-RateLimit-Limit": String(config.authIpMax),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(ipResult.resetAt),
      },
    };
  }

  // Record this attempt timestamp against the account
  if (accountKey) {
    let accountData = accountStores.get(accountKey);
    if (!accountData) {
      accountData = {
        failures: 0,
        lastFailureAt: 0,
        backoffUntil: 0,
        attemptTimestamps: [],
      };
      accountStores.set(accountKey, accountData);
    }
    accountData.attemptTimestamps.push(now);
  }

  return {
    allowed: true,
    limit: config.authIpMax,
    remaining: ipResult.remaining,
    resetAt: ipResult.resetAt,
    headers: {
      "X-RateLimit-Limit": String(config.authIpMax),
      "X-RateLimit-Remaining": String(ipResult.remaining),
      "X-RateLimit-Reset": String(ipResult.resetAt),
    },
  };
}

/**
 * Records an authentication failure (e.g. invalid password or invalid OTP).
 * Increments the failure count and advances the exponential backoff window.
 */
export function recordAuthFailure(account?: string | null, _ip?: string, now = Date.now()): {
  failures: number;
  backoffActive: boolean;
  backoffUntil: number;
  retryAfterSeconds: number;
} {
  const accountKey = normalizeAccount(account);
  if (!accountKey) {
    return { failures: 0, backoffActive: false, backoffUntil: 0, retryAfterSeconds: 0 };
  }

  const config = getRateLimitConfig();
  let data = accountStores.get(accountKey);
  if (!data) {
    data = {
      failures: 0,
      lastFailureAt: 0,
      backoffUntil: 0,
      attemptTimestamps: [],
    };
    accountStores.set(accountKey, data);
  }

  data.failures += 1;
  data.lastFailureAt = now;

  // Apply exponential backoff when failure count reaches or exceeds threshold
  if (data.failures >= config.authAccountMax) {
    const backoffMs = calculateBackoffMs(
      data.failures,
      config.authAccountMax,
      config.authBackoffBaseSeconds,
      config.authBackoffFactor,
      config.authBackoffMaxSeconds
    );
    data.backoffUntil = now + backoffMs;
    const retryAfterSeconds = Math.max(1, Math.ceil(backoffMs / 1000));
    return {
      failures: data.failures,
      backoffActive: true,
      backoffUntil: data.backoffUntil,
      retryAfterSeconds,
    };
  }

  return {
    failures: data.failures,
    backoffActive: false,
    backoffUntil: 0,
    retryAfterSeconds: 0,
  };
}

/**
 * Records an authentication success.
 * Clears failures and removes any active backoff for the account.
 */
export function recordAuthSuccess(account?: string | null, _ip?: string): void {
  const accountKey = normalizeAccount(account);
  if (!accountKey) return;

  const data = accountStores.get(accountKey);
  if (data) {
    data.failures = 0;
    data.backoffUntil = 0;
  }
}

/**
 * Checks moderate rate limit for public endpoints.
 */
export function checkPublicRateLimit(ip: string, now = Date.now()): RateLimitResult {
  const config = getRateLimitConfig();
  const key = `pub:${ip}`;
  const result = evaluateSlidingWindow(
    ipStores,
    key,
    config.publicMax,
    config.publicWindowSeconds,
    now
  );

  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(config.publicMax),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(result.resetAt),
  };

  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfter);
    return {
      allowed: false,
      limit: config.publicMax,
      remaining: 0,
      resetAt: result.resetAt,
      retryAfter: result.retryAfter,
      error: `Public endpoint rate limit exceeded. Please wait ${result.retryAfter} second${result.retryAfter === 1 ? "" : "s"} before retrying.`,
      headers,
    };
  }

  return {
    allowed: true,
    limit: config.publicMax,
    remaining: result.remaining,
    resetAt: result.resetAt,
    headers,
  };
}

/**
 * Checks looser rate limit for authenticated user actions.
 */
export function checkAuthedRateLimit(userIdOrIp: string, now = Date.now()): RateLimitResult {
  const config = getRateLimitConfig();
  const key = `usr:${userIdOrIp}`;
  const result = evaluateSlidingWindow(
    userStores,
    key,
    config.authedMax,
    config.authedWindowSeconds,
    now
  );

  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(config.authedMax),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(result.resetAt),
  };

  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfter);
    return {
      allowed: false,
      limit: config.authedMax,
      remaining: 0,
      resetAt: result.resetAt,
      retryAfter: result.retryAfter,
      error: `User action limit exceeded. Please wait ${result.retryAfter} second${result.retryAfter === 1 ? "" : "s"} before retrying.`,
      headers,
    };
  }

  return {
    allowed: true,
    limit: config.authedMax,
    remaining: result.remaining,
    resetAt: result.resetAt,
    headers,
  };
}

/**
 * Classifies an incoming request into its endpoint category:
 * - "auth": login, signup, password reset, or OTP verification
 * - "authed": requests with confirmed user session or Bearer authorization
 * - "public": unauthenticated public endpoints
 */
export function classifyEndpoint(
  pathname: string,
  method = "GET",
  isAuthenticated = false
): EndpointCategory {
  if (pathname.startsWith("/api/auth")) {
    return "auth";
  }

  if (pathname === "/auth" || pathname.startsWith("/auth/")) {
    return method.toUpperCase() === "POST" ? "auth" : "public";
  }

  if (isAuthenticated) {
    return "authed";
  }

  // Dashboard endpoints belong to authenticated user space
  if (pathname.startsWith("/dashboard")) {
    return "authed";
  }

  return "public";
}

/**
 * Master rate limiter entrypoint for middleware or handlers.
 */
export function checkRequestRateLimit(params: {
  pathname: string;
  method?: string;
  ip: string;
  userId?: string | null;
  account?: string | null;
  isAuthenticated?: boolean;
  now?: number;
}): RateLimitResult {
  warnIfInMemoryFallback();
  const category = classifyEndpoint(params.pathname, params.method || "GET", params.isAuthenticated);

  if (category === "auth") {
    return checkAuthRateLimit({
      ip: params.ip,
      account: params.account,
      now: params.now,
    });
  }

  if (category === "authed") {
    const subject = params.userId || params.ip;
    return checkAuthedRateLimit(subject, params.now);
  }

  return checkPublicRateLimit(params.ip, params.now);
}

/**
 * Resets all in-memory rate limiting stores (useful for test isolation).
 */
export function resetRateLimits(): void {
  ipStores.clear();
  accountStores.clear();
  userStores.clear();
}
