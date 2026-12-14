import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/rate-limit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/rate-limit")>("@/lib/rate-limit");
  return {
    ...actual,
    checkRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 10, reset: Date.now() + 60000 }),
  };
});

import { POST as askPost } from "@/app/api/ai/ask/route";

describe("Input validation — AI & public routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ai/ask rejects a 1001-char message with 400", async () => {
    const req = new NextRequest("http://localhost/api/ai/ask", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "a".repeat(1001), history: [] }),
    });
    const res = await askPost(req);
    expect(res.status).toBe(400);
  });

  it("ai/ask rejects an 11-item history with 400", async () => {
    const history = Array.from({ length: 11 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      content: "hello",
    }));
    const req = new NextRequest("http://localhost/api/ai/ask", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "Hello", history }),
    });
    const res = await askPost(req);
    expect(res.status).toBe(400);
  });
});
