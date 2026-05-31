import { createHash } from "crypto";

let isWarned = false;

/**
 * hashIP — SHA-256 hash of IP + salt
 * 
 * Never store raw IPs. Use this for reactions and rate limiting.
 * Result is a 64-char hex string, GDPR-safe.
 */
export function hashIP(ip: string): string {
  const salt = process.env.IP_HASH_SALT;
  if (!salt) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "FATAL: IP_HASH_SALT environment variable is required in production. " +
        "Generate with: openssl rand -hex 32"
      );
    }
    if (!isWarned) {
      console.warn("WARNING: IP_HASH_SALT is not set. Falling back to dev-only-non-secret-salt.");
      isWarned = true;
    }
  }
  const effectiveSalt = salt ?? "dev-only-non-secret-salt";
  return createHash("sha256")
    .update(ip + effectiveSalt)
    .digest("hex");
}

/**
 * getClientIP — extract real IP from Next.js request
 * Handles Vercel / Cloudflare proxy headers
 */
export function getClientIP(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIP = request.headers.get("x-real-ip");

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  if (realIP) {
    return realIP;
  }
  return "unknown";
}
