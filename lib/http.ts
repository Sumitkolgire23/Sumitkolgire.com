import "server-only";
import { NextResponse } from "next/server";

/**
 * Logs unexpected server errors with a correlation requestId and returns
 * a generic 500 JSON payload without leaking internal error details.
 */
export function serverError(err: unknown, where: string) {
  const requestId = crypto.randomUUID();
  console.error(`[${where}] ${requestId}`, err);
  return NextResponse.json({ error: "Internal server error", requestId }, { status: 500 });
}
