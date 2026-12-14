import { describe, it, expect, vi, afterEach } from "vitest";
import dns from "node:dns";
import { assertSafeUrl, safeFetchHtml, UnsafeUrlError } from "@/lib/safe-fetch";

describe("SSRF guard — assertSafeUrl", () => {
  const rejectedUrls = [
    "http://example.com",
    "https://127.0.0.1",
    "https://2130706433",
    "https://0x7f000001",
    "https://[::1]",
    "https://[::ffff:127.0.0.1]",
    "https://169.254.169.254/latest/meta-data",
    "https://10.0.0.1",
    "https://192.168.1.1",
    "https://172.16.0.1",
    "https://100.64.0.1",
    "https://[fd00::1]",
    "https://[fe80::1]",
    "https://localhost",
    "https://foo.localhost",
    "https://user:pass@example.com",
    "https://example.com:8080",
    "file:///etc/passwd",
    "ftp://example.com",
  ];

  it.each(rejectedUrls)("rejects unsafe URL: %s", (url) => {
    expect(() => assertSafeUrl(url)).toThrow(UnsafeUrlError);
  });

  const acceptedUrls = [
    "https://example.com",
    "https://arxiv.org/abs/2401.00001",
    "https://8.8.8.8",
  ];

  it.each(acceptedUrls)("accepts safe URL: %s", (url) => {
    const parsed = assertSafeUrl(url);
    expect(parsed.protocol).toBe("https:");
  });
});

describe("SSRF guard — connect-time DNS rebinding protection", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects when dns.lookup resolves hostname to a private IP at connect time", async () => {
    vi.spyOn(dns, "lookup").mockImplementation(((
      _hostname: string,
      _options: unknown,
      callback: (err: NodeJS.ErrnoException | null, addresses: dns.LookupAddress[]) => void
    ) => {
      callback(null, [{ address: "10.0.0.5", family: 4 }]);
    }) as typeof dns.lookup);

    await expect(safeFetchHtml("https://evil.test")).rejects.toThrow();
  });
});
