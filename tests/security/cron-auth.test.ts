import { describe, it, expect, afterEach } from "vitest";
import { isValidCronRequest } from "@/lib/cron-auth";

describe("Cron auth — isValidCronRequest", () => {
  const origSecret = process.env.CRON_SECRET;

  afterEach(() => {
    if (origSecret !== undefined) process.env.CRON_SECRET = origSecret;
    else delete process.env.CRON_SECRET;
  });

  it("returns false when CRON_SECRET is missing", () => {
    delete process.env.CRON_SECRET;
    const req = new Request("http://localhost/api/publish", {
      headers: { authorization: "Bearer some-token" },
    });
    expect(isValidCronRequest(req)).toBe(false);
  });

  it("returns false when CRON_SECRET is shorter than 32 characters", () => {
    process.env.CRON_SECRET = "too-short-secret";
    const req = new Request("http://localhost/api/publish", {
      headers: { authorization: "Bearer too-short-secret" },
    });
    expect(isValidCronRequest(req)).toBe(false);
  });

  it("returns false when authorization header has wrong secret or non-Bearer scheme", () => {
    process.env.CRON_SECRET = "a".repeat(32);
    const wrongReq = new Request("http://localhost/api/publish", {
      headers: { authorization: `Bearer ${"b".repeat(32)}` },
    });
    expect(isValidCronRequest(wrongReq)).toBe(false);

    const xCronReq = new Request("http://localhost/api/publish", {
      headers: { "x-cron-secret": "a".repeat(32) },
    });
    expect(isValidCronRequest(xCronReq)).toBe(false);
  });

  it("returns true when Authorization Bearer matches a >=32-char CRON_SECRET", () => {
    const validSecret = "0123456789abcdef0123456789abcdef";
    process.env.CRON_SECRET = validSecret;
    const req = new Request("http://localhost/api/publish", {
      headers: { authorization: `Bearer ${validSecret}` },
    });
    expect(isValidCronRequest(req)).toBe(true);
  });
});
