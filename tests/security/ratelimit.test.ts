import { describe, it, expect } from "vitest";
import { checkRateLimit } from "@/lib/rate-limit";

describe("Universal Rate Limiting & Failover", () => {
  it("allows requests within the configured threshold", async () => {
    const id = `test-user-allow-${Date.now()}`;
    const result1 = await checkRateLimit(null, id, { maxRequests: 5, windowMs: 10000 });
    expect(result1.success).toBe(true);
    expect(result1.remaining).toBe(4);

    const result2 = await checkRateLimit(null, id, { maxRequests: 5, windowMs: 10000 });
    expect(result2.success).toBe(true);
    expect(result2.remaining).toBe(3);
  });

  it("throttles and returns success: false when limit is exceeded", async () => {
    const id = `test-user-throttle-${Date.now()}`;
    // Exhaust 3 tokens
    for (let i = 0; i < 3; i++) {
      const res = await checkRateLimit(null, id, { maxRequests: 3, windowMs: 10000 });
      expect(res.success).toBe(true);
    }

    // 4th request must be rejected
    const blocked = await checkRateLimit(null, id, { maxRequests: 3, windowMs: 10000 });
    expect(blocked.success).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("supports flexible argument ordering (string first or limiter first)", async () => {
    const id1 = `test-arg-order-1-${Date.now()}`;
    const res1 = await checkRateLimit(id1, null, { maxRequests: 10, windowMs: 5000 });
    expect(res1.success).toBe(true);

    const id2 = `test-arg-order-2-${Date.now()}`;
    const res2 = await checkRateLimit(null, id2, { maxRequests: 10, windowMs: 5000 });
    expect(res2.success).toBe(true);
  });
});
