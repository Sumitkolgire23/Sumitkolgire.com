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
 * hashEmail — SHA-256 hash of trimmed lowercase email for rate-limit keys.
 */
export function hashEmail(email: string): string {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

/**
 * getClientIP — extract real IP from request headers.
 * Uses Vercel-overwritten headers and never trusts spoofable proxy chains.
 */
export function getClientIP(h: Headers): string {
  // Vercel overwrites these; never trust a client-supplied chain on other hosts.
  const ip = h.get("x-real-ip") ?? h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  return ip && ip.length <= 45 ? ip : "unknown";
}
