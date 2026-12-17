import { NextRequest, NextResponse } from "next/server";
import { _getPublicDiaryWordCount, _getDiaryStreak } from "@/lib/public-data";
import { getProjects, getTotalWrittenWords } from "@/lib/velite";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { getClientIP, hashIP } from "@/lib/hash";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const ipHash = hashIP(getClientIP(request.headers));
    const limitResult = await checkRateLimit("stats", `ip:${ipHash}`, {
      max: 100,
      windowSec: 60,
    });

    if (!limitResult.success) {
      return rateLimitResponse(limitResult.reset);
    }

    const [diaryWordCount, streak] = await Promise.all([
      _getPublicDiaryWordCount(),
      _getDiaryStreak(),
    ]);

    const wordCount = getTotalWrittenWords() + diaryWordCount;

    const activeProjects = getProjects().filter(
      (p) => p.projectStatus === "active" || p.projectStatus === "experimental"
    );

    return NextResponse.json({
      wordCount,
      streak,
      projectCount: activeProjects.length,
    });
  } catch (err) {
    console.error("[Stats API Error]", err);
    return NextResponse.json({
      wordCount: 0,
      streak: 0,
      projectCount: 0,
    });
  }
}
