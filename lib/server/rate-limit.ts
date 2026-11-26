import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

export type RateLimitAction =
  | "sos_min"
  | "sos_day"
  | "location"
  | "state_write"
  | "upload"
  | "assistant"
  | "doctor_connect"
  | "link"
  | "notify"
  | "payment"
  | "webhook"
  | "export";

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number; // timestamp in seconds when limit resets
  retryAfterSeconds: number;
  failOpen: boolean;
}

// Configurable thresholds with production defaults
export function getThresholds() {
  return {
    sos_min: Number(process.env.RL_SOS_PER_MIN) || 1,
    sos_day: Number(process.env.RL_SOS_PER_DAY) || 10,
    location: Number(process.env.RL_LOCATION_PER_MIN) || 12,
    state_write: Number(process.env.RL_STATE_WRITE_PER_MIN) || 60,
    upload: Number(process.env.RL_UPLOAD_PER_HOUR) || 30,
    assistant: Number(process.env.RL_ASSISTANT_PER_MIN) || 10,
    doctor_connect: Number(process.env.RL_DOCTOR_CONNECT_PER_HOUR) || 10,
    link: Number(process.env.RL_LINK_PER_HOUR) || 10,
    notify: Number(process.env.RL_NOTIFY_PER_MIN) || 10,
    payment: Number(process.env.RL_PAYMENT_PER_MIN) || 5,
    webhook: Number(process.env.RL_WEBHOOK_PER_MIN) || 120,
    export: Number(process.env.RL_EXPORT_PER_HOUR) || 2,
  };
}

function getWindowMs(action: RateLimitAction): number {
  if (action === "sos_day") return 24 * 60 * 60 * 1000;
  if (action === "upload" || action === "doctor_connect" || action === "link" || action === "export") {
    return 60 * 60 * 1000;
  }
  return 60 * 1000;
}

// Fallback in-memory sliding window store
const memoryBuckets = new Map<string, number[]>();

function checkMemoryRateLimit(identifier: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  let timestamps = memoryBuckets.get(identifier) || [];
  timestamps = timestamps.filter((t) => t > windowStart);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0];
    const resetMs = oldest + windowMs - now;
    const retryAfter = Math.max(1, Math.ceil(resetMs / 1000));
    return {
      success: false,
      limit,
      remaining: 0,
      reset: Math.ceil((oldest + windowMs) / 1000),
      retryAfterSeconds: retryAfter,
      failOpen: false,
    };
  }

  timestamps.push(now);
  memoryBuckets.set(identifier, timestamps);

  return {
    success: true,
    limit,
    remaining: limit - timestamps.length,
    reset: Math.ceil((now + windowMs) / 1000),
    retryAfterSeconds: 0,
    failOpen: false,
  };
}

let redisClient: Redis | null = null;
let hasWarnedMissingUpstash = false;

function warnInMemoryFallbackOnce() {
  if (hasWarnedMissingUpstash) return;
  hasWarnedMissingUpstash = true;
  console.warn(
    "[RateLimit] UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing; using per-instance in-memory rate-limit fallback (not shared across serverless instances)."
  );
}

function getRedisClient(): Redis | null {
  if (redisClient) return redisClient;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    warnInMemoryFallbackOnce();
    return null;
  }
  try {
    redisClient = new Redis({ url, token });
    return redisClient;
  } catch {
    return null;
  }
}

/**
 * Universal rate limit checker supporting Upstash Redis with resilient local sliding window fallback.
 *
 * SAFETY RULES:
 * 1. SOS rate limiting MUST fail open if Redis/backend fails.
 * 2. Payments and Exports MUST fail closed if Redis/backend fails.
 */
export async function limitAction(
  action: RateLimitAction,
  identifier: string
): Promise<RateLimitResult> {
  const thresholds = getThresholds();
  const limit = thresholds[action];
  const windowMs = getWindowMs(action);
  const key = `ratelimit:${action}:${identifier}`;

  const redis = getRedisClient();

  if (redis) {
    try {
      const windowStr = windowMs >= 86400000 ? "24 h" : windowMs >= 3600000 ? "1 h" : "1 m";
      const ratelimit = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(limit, windowStr as any),
        prefix: "neurovia",
      });

      const result = await ratelimit.limit(key);
      const retryAfter = result.success ? 0 : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));

      return {
        success: result.success,
        limit: result.limit,
        remaining: result.remaining,
        reset: Math.ceil(result.reset / 1000),
        retryAfterSeconds: retryAfter,
        failOpen: false,
      };
    } catch (redisError) {
      console.warn(`Upstash Redis error for action ${action}, evaluating fallback rules:`, redisError);

      // Rule: SOS fails open
      if (action.startsWith("sos")) {
        return {
          success: true,
          limit,
          remaining: 1,
          reset: Math.ceil((Date.now() + windowMs) / 1000),
          retryAfterSeconds: 0,
          failOpen: true,
        };
      }

      // Rule: Payments and Data Exports fail closed
      if (action === "payment" || action === "export") {
        return {
          success: false,
          limit,
          remaining: 0,
          reset: Math.ceil((Date.now() + windowMs) / 1000),
          retryAfterSeconds: 60,
          failOpen: false,
        };
      }
    }
  }

  // Resilient in-memory sliding window when Redis is unconfigured or in development
  return checkMemoryRateLimit(key, limit, windowMs);
}

/**
 * Clears in-memory buckets (useful for test isolation)
 */
export function resetMemoryRateLimits() {
  memoryBuckets.clear();
}
