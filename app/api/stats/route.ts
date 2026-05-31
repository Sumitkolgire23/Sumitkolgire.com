import { NextRequest, NextResponse } from "next/server";
import { _getPublicDiaryWordCount, _getDiaryStreak } from "@/lib/public-data";
import { getProjects } from "@/lib/velite";
import { checkRateLimit, statsLimiter } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // GDPR-compliant IP hashing handled internally by Upstash
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
    const limitResult = await checkRateLimit(ip, statsLimiter);

    if (!limitResult.success) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Try again shortly." },
        {
          status: 429,
          headers: {
            "Retry-After": limitResult.reset
              ? String(Math.ceil((limitResult.reset - Date.now()) / 1000))
              : "60",
          },
        }
      );
    }

    const [wordCount, streak] = await Promise.all([
      _getPublicDiaryWordCount(),
      _getDiaryStreak(),
    ]);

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
