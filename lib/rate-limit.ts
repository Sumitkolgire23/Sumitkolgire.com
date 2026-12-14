import "server-only";
import { NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const hasUpstashConfig =
  Boolean(process.env.UPSTASH_REDIS_REST_URL) &&
  Boolean(process.env.UPSTASH_REDIS_REST_TOKEN);

if (process.env.NODE_ENV === "production" && !hasUpstashConfig) {
  console.error("[ratelimit] Upstash not configured — limits are per-instance only");
}

let redisClient: Redis | null = null;
const limiterCache = new Map<string, Ratelimit>();
const memoryStore = new Map<string, { count: number; resetAt: number }>();

function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  if (!redisClient) {
    redisClient = new Redis({ url, token });
  }
  return redisClient;
}

function getUpstashLimiter(name: string, max: number, windowSec: number): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;

  const cacheKey = `${name}:${max}:${windowSec}`;
  let limiter = limiterCache.get(cacheKey);
  if (!limiter) {
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(max, `${windowSec} s`),
      prefix: `rl:${name}`,
    });
    limiterCache.set(cacheKey, limiter);
  }
  return limiter;
}

function checkMemoryFallback(
  key: string,
  max: number,
  windowSec: number
): { success: boolean; remaining: number; reset: number } {
  const now = Date.now();
  const windowMs = windowSec * 1000;
  let entry = memoryStore.get(key);

  if (!entry || now >= entry.resetAt) {
    if (memoryStore.size >= 10_000) {
      for (const [k, v] of memoryStore) {
        if (now >= v.resetAt) memoryStore.delete(k);
        if (memoryStore.size < 8_000) break;
      }
    }
    entry = { count: 1, resetAt: now + windowMs };
    memoryStore.set(key, entry);
    return { success: true, remaining: Math.max(0, max - 1), reset: entry.resetAt };
  }

  if (entry.count >= max) {
    return { success: false, remaining: 0, reset: entry.resetAt };
  }

  entry.count += 1;
  return { success: true, remaining: Math.max(0, max - entry.count), reset: entry.resetAt };
}

export interface RateLimitOptions {
  max: number;
  windowSec: number;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  reset: number;
}

/**
 * checkRateLimit — uses Upstash Redis primarily, falling back to an in-memory
 * limiter with the exact same max/windowSec if Redis is unconfigured or errors.
 */
export async function checkRateLimit(
  name: string,
  identifier: string,
  opts: RateLimitOptions
): Promise<RateLimitResult> {
  try {
    const limiter = getUpstashLimiter(name, opts.max, opts.windowSec);
    if (limiter) {
      const result = await limiter.limit(identifier);
      return {
        success: result.success,
        remaining: result.remaining,
        reset: result.reset,
      };
    }
  } catch (err) {
    console.error(`[ratelimit:${name}] Upstash error, falling back to in-memory:`, err);
  }

  return checkMemoryFallback(`${name}:${identifier}`, opts.max, opts.windowSec);
}

/** Computes Retry-After header value in whole seconds (>= 1). */
export function retryAfterSeconds(resetMs: number): number {
  return Math.max(1, Math.ceil((resetMs - Date.now()) / 1000));
}

/** Builds a standard 429 Too Many Requests response with Retry-After header. */
export function rateLimitResponse(resetMs: number): NextResponse {
  return NextResponse.json(
    { error: "Rate limit exceeded. Try again later." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds(resetMs)),
      },
    }
  );
}

/** Clears in-memory fallback buckets (for deterministic unit tests only). */
export function _resetInMemoryRateLimits(): void {
  memoryStore.clear();
  limiterCache.clear();
  redisClient = null;
}
