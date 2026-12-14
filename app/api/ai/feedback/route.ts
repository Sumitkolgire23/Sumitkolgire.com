import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { auditLog } from "@/db/schema";
import { hashIP, getClientIP } from "@/lib/hash";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const FeedbackSchema = z.object({
  query: z.string().max(1000),
  response: z.string().max(5000),
  rating: z.union([z.literal(1), z.literal(-1)]),
});

export async function POST(request: NextRequest) {
  try {
    const ipHash = hashIP(getClientIP(request.headers));
    const rl = await checkRateLimit("ai-feedback", `ip:${ipHash}`, {
      max: 20,
      windowSec: 3600,
    });
    if (!rl.success) {
      return rateLimitResponse(rl.reset);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = FeedbackSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid feedback payload" }, { status: 400 });
    }

    const { query, response, rating } = parsed.data;

    // Securely log the feedback rating inside the append-only audit_log
    await db.insert(auditLog).values({
      action: "NIRVANA_FEEDBACK",
      target: `ip_hash:${ipHash.slice(0, 16)}`,
      metadata: {
        query: query.substring(0, 500),
        responseLength: response.length,
        rating,
        ip_hash_full: ipHash,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[Feedback API Error]", err);
    return NextResponse.json({ error: "Failed to log feedback" }, { status: 500 });
  }
}
