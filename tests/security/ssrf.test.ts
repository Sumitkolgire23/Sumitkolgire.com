import { describe, it, expect } from "vitest";
import { isSafePublicUrl } from "@/app/api/ai/resource-fill/route";

describe("SSRF Protection (isSafePublicUrl)", () => {
  it("rejects loopback addresses and localhost", () => {
    expect(isSafePublicUrl("http://localhost:3000")).toBe(false);
    expect(isSafePublicUrl("http://127.0.0.1")).toBe(false);
    expect(isSafePublicUrl("http://127.0.0.1:8080")).toBe(false);
    expect(isSafePublicUrl("http://0.0.0.0")).toBe(false);
    expect(isSafePublicUrl("http://[::1]")).toBe(false);
  });

  it("rejects cloud metadata link-local address (169.254.169.254)", () => {
    expect(isSafePublicUrl("http://169.254.169.254/latest/meta-data/")).toBe(false);
    expect(isSafePublicUrl("http://169.254.1.1")).toBe(false);
  });

  it("rejects RFC 1918 private IPv4 subnets", () => {
    // 10.0.0.0/8
    expect(isSafePublicUrl("http://10.0.0.1")).toBe(false);
    expect(isSafePublicUrl("http://10.254.0.1")).toBe(false);

    // 172.16.0.0/12
    expect(isSafePublicUrl("http://172.16.0.1")).toBe(false);
    expect(isSafePublicUrl("http://172.31.255.254")).toBe(false);

    // 192.168.0.0/16
    expect(isSafePublicUrl("http://192.168.1.1")).toBe(false);
    expect(isSafePublicUrl("http://192.168.0.254")).toBe(false);
  });

  it("rejects internal and local mDNS hostnames", () => {
    expect(isSafePublicUrl("http://server.local")).toBe(false);
    expect(isSafePublicUrl("http://database.internal")).toBe(false);
  });

  it("rejects dangerous or non-http protocols", () => {
    expect(isSafePublicUrl("file:///etc/passwd")).toBe(false);
    expect(isSafePublicUrl("ftp://example.com/file")).toBe(false);
    expect(isSafePublicUrl("gopher://example.com")).toBe(false);
    expect(isSafePublicUrl("javascript:alert(1)")).toBe(false);
  });

  it("rejects non-standard ports to prevent port scanning", () => {
    expect(isSafePublicUrl("http://example.com:22")).toBe(false);
    expect(isSafePublicUrl("http://example.com:5432")).toBe(false);
    expect(isSafePublicUrl("http://example.com:6379")).toBe(false);
    expect(isSafePublicUrl("http://example.com:27017")).toBe(false);
  });

  it("allows safe public HTTP and HTTPS websites", () => {
    expect(isSafePublicUrl("https://example.com")).toBe(true);
    expect(isSafePublicUrl("https://arxiv.org/abs/2301.00001")).toBe(true);
    expect(isSafePublicUrl("https://github.com/Sumitkolgire23")).toBe(true);
    expect(isSafePublicUrl("http://example.org:80/path?query=val")).toBe(true);
    expect(isSafePublicUrl("https://example.org:443/docs")).toBe(true);
  });
});
