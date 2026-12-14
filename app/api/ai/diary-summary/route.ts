import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateDiarySummary } from "@/lib/ai-helper";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

const DiarySummarySchema = z.object({
  content: z.string().trim().min(1).max(20000),
});

export async function POST(req: NextRequest) {
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;
  if (!owner.ok) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rl = await checkRateLimit("ai-owner", `owner:${owner.user.id}`, {
    max: 60,
    windowSec: 3600,
  });
  if (!rl.success) return rateLimitResponse(rl.reset);

  try {
    const rawBody: unknown = await req.json();
    const parsed = DiarySummarySchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const summary = await generateDiarySummary(parsed.data.content);
    return NextResponse.json({ summary });
  } catch (err: unknown) {
    console.error("Diary summary API error:", err);
    return NextResponse.json({ error: "Failed to generate diary summary" }, { status: 500 });
  }
}
