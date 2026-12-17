import { NextRequest, NextResponse } from "next/server";
import { generateDiarySummary } from "@/lib/ai-helper";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { checkRateLimit, rateLimits } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";

const diarySummarySchema = z.object({
  content: z.string().min(1, "Content is required").max(10000, "Content cannot exceed 10,000 characters"),
});

export async function POST(req: NextRequest) {
  // 1. Enforce OWNER authentication before try/catch (private diary content)
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;

  try {

    // 2. Rate limiting
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rl = await checkRateLimit(rateLimits.ai(), ip, { maxRequests: 30, windowMs: 3600 * 1000 });
    if (!rl.success) {
      return NextResponse.json({ error: "Too many requests. Please wait." }, { status: 429 });
    }

    // 3. Payload validation
    const body = await req.json().catch(() => null);
    const parsed = diarySummarySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { content } = parsed.data;
    const summary = await generateDiarySummary(content);
    return NextResponse.json({ summary });
  } catch (err) {
    console.error("Diary summary API error:", err);
    return NextResponse.json({ error: "Failed to generate diary summary" }, { status: 500 });
  }
}
