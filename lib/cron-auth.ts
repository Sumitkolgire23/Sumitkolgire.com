import "server-only";
import { timingSafeEqual, createHash } from "node:crypto";

/**
 * Validates cron/admin requests using only `Authorization: Bearer <CRON_SECRET>`
 * and constant-time comparison over SHA-256 digests.
 */
export function isValidCronRequest(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const got = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const a = createHash("sha256").update(got).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b);
}
