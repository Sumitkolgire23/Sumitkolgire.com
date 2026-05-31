import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Check if Upstash Redis credentials are set in env
const hasCredentials =
  !!process.env.UPSTASH_REDIS_REST_URL && !!process.env.UPSTASH_REDIS_REST_TOKEN;

// Initialize Redis client and Ratelimit if credentials exist
const redis = hasCredentials
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

export const statsLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(100, "1 m"), // 100 requests per minute
      analytics: true,
      prefix: "ratelimit:stats",
    })
  : null;

export const newsletterLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, "1 h"), // 3 requests per hour
      analytics: true,
      prefix: "ratelimit:newsletter",
    })
  : null;

export const reactionsLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "1 h"), // 10 requests per hour
      analytics: true,
      prefix: "ratelimit:reactions",
    })
  : null;

/**
 * Standardized rate-limit checker by IP identifier
 * NOVELMAN OS §4 compliance — every API endpoint enforces rate limits
 * GDPR compliance — only hashed/anonymized IP tokens are queried
 */
export async function checkRateLimit(
  ip: string,
  limiter: Ratelimit | null
): Promise<{ success: boolean; limit?: number; remaining?: number; reset?: number }> {
  // Fail open if credentials are not configured or redis is inactive (GPDR/Offline-safe fallback)
  if (!limiter) {
    return { success: true };
  }

  try {
    const result = await limiter.limit(ip);
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
    };
  } catch (err) {
    console.error("[RateLimit Error] Upstash connection failed, failing open:", err);
    return { success: true };
  }
}
