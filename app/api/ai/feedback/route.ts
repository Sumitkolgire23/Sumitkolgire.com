import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auditLog } from "@/db/schema";
import { hashIP, getClientIP } from "@/lib/hash";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { query, response, rating } = (await request.json()) as {
      query?: string;
      response?: string;
      rating?: number;
    };

    if (query === undefined || response === undefined || rating === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (rating !== 1 && rating !== -1) {
      return NextResponse.json({ error: "Invalid rating value" }, { status: 400 });
    }

    const ip = getClientIP(request);
    const ipHash = hashIP(ip);

    // Securely log the feedback rating inside the append-only audit_log
    await db.insert(auditLog).values({
      action: "NIRVANA_FEEDBACK",
      target: `ip_hash:${ipHash.slice(0, 16)}`, // anonymized target identifier
      metadata: {
        query: query.substring(0, 500),
        responseLength: response.length,
        rating,
        ip_hash_full: ipHash,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("[Feedback API Error]", err);
    return NextResponse.json({ error: "Failed to log feedback", details: err.message || err }, { status: 500 });
  }
}
