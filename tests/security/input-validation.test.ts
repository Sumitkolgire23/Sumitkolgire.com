import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockSupabaseInsert } = vi.hoisted(() => ({
  mockSupabaseInsert: vi.fn().mockResolvedValue({ error: null }),
}));

vi.mock("@/lib/rate-limit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/rate-limit")>("@/lib/rate-limit");
  return {
    ...actual,
    checkRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 10, reset: Date.now() + 60000 }),
  };
});

vi.mock("next/headers", () => ({
  cookies: vi.fn().mockResolvedValue({}),
  headers: vi.fn().mockResolvedValue(new Headers({ "x-real-ip": "203.0.113.1" })),
}));

vi.mock("@/utils/supabase/server", () => ({
  createClient: vi.fn().mockResolvedValue({
    from: vi.fn().mockReturnValue({ insert: mockSupabaseInsert }),
  }),
}));

import { POST as askPost } from "@/app/api/ai/ask/route";
import { addReaction } from "@/app/(site)/(public)/actions";
import { jsonLd } from "@/lib/json-ld";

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

  it("addReaction rejects invalid type and invalid postSlug before touching DB", async () => {
    const badType = await addReaction("articles/hello-world", "invalid" as "like");
    expect(badType).toEqual({ success: false });
    expect(mockSupabaseInsert).not.toHaveBeenCalled();

    const badSlugTraversal = await addReaction("../admin", "like");
    expect(badSlugTraversal).toEqual({ success: false });
    expect(mockSupabaseInsert).not.toHaveBeenCalled();

    const badSlugTooLong = await addReaction("a".repeat(121), "fire");
    expect(badSlugTooLong).toEqual({ success: false });
    expect(mockSupabaseInsert).not.toHaveBeenCalled();

    const badSlugChars = await addReaction("hello world!", "idea");
    expect(badSlugChars).toEqual({ success: false });
    expect(mockSupabaseInsert).not.toHaveBeenCalled();
  });

  it("addReaction accepts valid slugs (single segment and prefixed Velite slugs)", async () => {
    const r1 = await addReaction("hello-this-is-my-lab", "like");
    expect(r1).toEqual({ success: true });

    const r2 = await addReaction("articles/hello-this-is-my-lab", "fire");
    expect(r2).toEqual({ success: true });
    expect(mockSupabaseInsert).toHaveBeenCalledTimes(2);
  });

  it("jsonLd escapes < characters to prevent script tag breakout", () => {
    const out = jsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(out).toContain("\\u003c/script>");
  });
});
