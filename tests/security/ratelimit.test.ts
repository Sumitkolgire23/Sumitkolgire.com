import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getClientIP } from "@/lib/hash";

const { mockLimit } = vi.hoisted(() => ({
  mockLimit: vi.fn(),
}));

vi.mock("@upstash/redis", () => ({
  Redis: class MockRedis {},
}));

vi.mock("@upstash/ratelimit", () => {
  class MockRatelimit {
    limit = mockLimit;
    static slidingWindow = vi.fn().mockReturnValue({});
  }
  return { Ratelimit: MockRatelimit };
});

import {
  checkRateLimit,
  retryAfterSeconds,
  rateLimitResponse,
  _resetInMemoryRateLimits,
} from "@/lib/rate-limit";

describe("Rate limiting & client IP", () => {
  const origUrl = process.env.UPSTASH_REDIS_REST_URL;
  const origToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  beforeEach(() => {
    _resetInMemoryRateLimits();
    vi.clearAllMocks();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    if (origUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = origUrl;
    else delete process.env.UPSTASH_REDIS_REST_URL;

    if (origToken !== undefined) process.env.UPSTASH_REDIS_REST_TOKEN = origToken;
    else delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  it("enforces max/windowSec in-memory fallback when Upstash is unconfigured", async () => {
    const opts = { max: 3, windowSec: 60 };
    const r1 = await checkRateLimit("test-mem", "id-1", opts);
    const r2 = await checkRateLimit("test-mem", "id-1", opts);
    const r3 = await checkRateLimit("test-mem", "id-1", opts);
    const r4 = await checkRateLimit("test-mem", "id-1", opts);

    expect(r1.success).toBe(true);
    expect(r2.success).toBe(true);
    expect(r3.success).toBe(true);
    expect(r4.success).toBe(false);
    expect(r4.remaining).toBe(0);
    expect(r4.reset).toBeGreaterThan(Date.now());
  });

  it("uses in-memory fallback instead of allowing infinitely when Upstash throws", async () => {
    process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
    process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
    mockLimit.mockRejectedValue(new Error("Redis connection refused"));

    const opts = { max: 2, windowSec: 60 };
    const r1 = await checkRateLimit("test-err", "id-2", opts);
    const r2 = await checkRateLimit("test-err", "id-2", opts);
    const r3 = await checkRateLimit("test-err", "id-2", opts);

    expect(mockLimit).toHaveBeenCalledTimes(3);
    expect(r1.success).toBe(true);
    expect(r2.success).toBe(true);
    expect(r3.success).toBe(false);
  });

  it("computes Retry-After in whole seconds and >= 1", () => {
    expect(retryAfterSeconds(Date.now() - 5000)).toBe(1);
    expect(retryAfterSeconds(Date.now() + 100)).toBe(1);
    const future = Date.now() + 12_100;
    const secs = retryAfterSeconds(future);
    expect(secs).toBeGreaterThanOrEqual(12);
    expect(secs).toBeLessThanOrEqual(13);

    const res = rateLimitResponse(Date.now() + 30_000);
    expect(res.status).toBe(429);
    const headerVal = Number(res.headers.get("Retry-After"));
    expect(headerVal).toBeGreaterThanOrEqual(29);
    expect(headerVal).toBeLessThanOrEqual(30);
  });

  it("ignores spoofable x-forwarded-for and reads Vercel headers cleanly", () => {
    const spoofedOnly = new Headers({ "x-forwarded-for": "1.2.3.4" });
    expect(getClientIP(spoofedOnly)).toBe("unknown");

    const realIp = new Headers({
      "x-forwarded-for": "1.2.3.4",
      "x-real-ip": "203.0.113.10",
    });
    expect(getClientIP(realIp)).toBe("203.0.113.10");

    const vercelIp = new Headers({
      "x-vercel-forwarded-for": "198.51.100.7, 10.0.0.1",
    });
    expect(getClientIP(vercelIp)).toBe("198.51.100.7");
  });
});
