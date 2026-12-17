import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Check if Upstash Redis credentials exist in env
const hasCredentials =
  Boolean(process.env.UPSTASH_REDIS_REST_URL) &&
  Boolean(process.env.UPSTASH_REDIS_REST_TOKEN);

// Lazy-initialize Redis
let redisClient: Redis | null = null;
function getRedis(): Redis | null {
  if (!hasCredentials) return null;
  if (!redisClient) {
    redisClient = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });
  }
  return redisClient;
}

// In-memory sliding window cache fallback when Redis is unconfigured or unavailable
const memoryRateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkMemoryRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { success: boolean; remaining: number; reset: number } {
  const now = Date.now();
  const entry = memoryRateLimitMap.get(key);

  if (!entry || now > entry.resetTime) {
    memoryRateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return { success: true, remaining: limit - 1, reset: Math.ceil((now + windowMs) / 1000) };
  }

  if (entry.count >= limit) {
    return { success: false, remaining: 0, reset: Math.ceil(entry.resetTime / 1000) };
  }

  entry.count += 1;
  return {
    success: true,
    remaining: limit - entry.count,
    reset: Math.ceil(entry.resetTime / 1000),
  };
}

// Preconfigured rate limiters
export const rateLimits = {
  subscribe: () => {
    const r = getRedis();
    if (!r) return null;
    return new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(3, "1 h"),
      prefix: "rl:subscribe",
    });
  },

  reactions: () => {
    const r = getRedis();
    if (!r) return null;
    return new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(10, "1 h"),
      prefix: "rl:reactions",
    });
  },

  views: () => {
    const r = getRedis();
    if (!r) return null;
    return new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(1, "1 h"),
      prefix: "rl:views",
    });
  },

  login: () => {
    const r = getRedis();
    if (!r) return null;
    return new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(5, "15 m"),
      prefix: "rl:login",
    });
  },

  stats: () => {
    const r = getRedis();
    if (!r) return null;
    return new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(100, "1 m"),
      prefix: "rl:stats",
    });
  },

  ai: () => {
    const r = getRedis();
    if (!r) return null;
    return new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(20, "1 h"),
      prefix: "rl:ai",
    });
  },
};

export const statsLimiter = rateLimits.stats();
export const newsletterLimiter = rateLimits.subscribe();
export const reactionsLimiter = rateLimits.reactions();

export interface RateLimitResult {
  success: boolean;
  limit?: number;
  remaining?: number;
  reset?: number;
}

/**
 * Universal rate limit checker.
 * Flexibly accepts (limiter, identifier) OR (identifier, limiter).
 * Fails safely with in-memory sliding window when Redis is offline.
 */
export async function checkRateLimit(
  arg1: any,
  arg2: any,
  options?: { failClosedForAI?: boolean; windowMs?: number; maxRequests?: number }
): Promise<RateLimitResult> {
  let limiter: Ratelimit | null = null;
  let identifier = "unknown";

  if (typeof arg1 === "string") {
    identifier = arg1;
    limiter = arg2 as Ratelimit | null;
  } else {
    limiter = arg1 as Ratelimit | null;
    identifier = typeof arg2 === "string" ? arg2 : "unknown";
  }

  // 1. If Redis limiter is active, try it
  if (limiter) {
    try {
      const res = await limiter.limit(identifier);
      return {
        success: res.success,
        limit: res.limit,
        remaining: res.remaining,
        reset: res.reset,
      };
    } catch (redisErr) {
      console.warn("[RateLimit] Upstash Redis call failed, using in-memory fallback:", redisErr);
    }
  }

  // 2. In-memory fallback
  const windowMs = options?.windowMs ?? 60 * 1000;
  const maxRequests = options?.maxRequests ?? 60;
  const mem = checkMemoryRateLimit(identifier, maxRequests, windowMs);

  return {
    success: mem.success,
    limit: maxRequests,
    remaining: mem.remaining,
    reset: mem.reset,
  };
}
