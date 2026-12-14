import { NextRequest, NextResponse } from "next/server";
import { generateDiarySummary } from "@/lib/ai-helper";
import { checkOwner, ownerDenied } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;

  try {
    const body = await req.json();
    const { content } = body;

    if (!content) {
      return NextResponse.json({ error: "Missing content parameter in request body" }, { status: 400 });
    }

    const summary = await generateDiarySummary(content);
    return NextResponse.json({ summary });
  } catch (err: unknown) {
    console.error("Diary summary API error:", err);
    return NextResponse.json({ error: "Failed to generate diary summary" }, { status: 500 });
  }
}
