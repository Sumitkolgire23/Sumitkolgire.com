import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { withAnthropicRetry } from "@/lib/retry";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { checkRateLimit, rateLimits } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";

const apiKey = process.env.ANTHROPIC_API_KEY || "";
const client = apiKey ? new Anthropic({ apiKey }) : null;

const WPM: Record<string, number> = { light: 220, medium: 200, dense: 160 };

const requestSchema = z.object({
  content: z.string().max(100000).optional(),
  wordCount: z.number().int().nonnegative().max(500000).optional(),
});

function calculateHeuristicDensity(text: string): "light" | "medium" | "dense" {
  // Check for technical indicators: code symbols, brackets, technical terms
  const codeIndicators = (text.match(/[{}[\]();=><_`]/g) || []).length;
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words === 0) return "medium";

  const technicalRatio = codeIndicators / words;
  if (technicalRatio > 0.35) return "dense";
  if (technicalRatio < 0.08) return "light";
  return "medium";
}

export async function POST(request: NextRequest) {
  // 1. Enforce OWNER authentication before try/catch
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;

  try {
    // 1. Rate limiting
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rl = await checkRateLimit(rateLimits.ai(), ip, { maxRequests: 60, windowMs: 60 * 1000 });
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        { status: 429 }
      );
    }

    // 2. Validate request
    const body = await request.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { content, wordCount } = parsed.data;

    if (!content && wordCount === undefined) {
      return NextResponse.json({ error: "content or wordCount required" }, { status: 400 });
    }

    if (!content) {
      const wc = wordCount ?? 0;
      const minutes = Math.max(1, Math.ceil(wc / WPM.medium));
      return NextResponse.json({ density: "medium", minutes, label: `${minutes} min read` });
    }

    const wc = wordCount ?? content.split(/\s+/).filter(Boolean).length;
    let density: "light" | "medium" | "dense" = calculateHeuristicDensity(content);

    // If Anthropic is available, optionally refine density
    if (client) {
      try {
        const sample = content.split(/\s+/).slice(0, 400).join(" ");
        const message = await withAnthropicRetry(() =>
          client.messages.create({
            model: "claude-3-5-haiku-20241022",
            max_tokens: 10,
            messages: [
              {
                role: "user",
                content: `Classify this text as exactly one word: light, medium, or dense.
light = narrative/conversational. medium = balanced. dense = technical/jargon/code-heavy.

Text:
${sample}

Respond with one word only:`,
              },
            ],
          })
        );

        const raw =
          message.content[0].type === "text" ? message.content[0].text.toLowerCase().trim() : "medium";
        if (raw === "light" || raw === "medium" || raw === "dense") {
          density = raw;
        }
      } catch (err) {
        console.warn("[reading-time] Claude classification failed, using heuristic density:", err);
      }
    }

    const minutes = Math.max(1, Math.ceil(wc / WPM[density]));
    const label = density === "dense" ? `${minutes} min · technical read` : `${minutes} min read`;

    return NextResponse.json({ density, minutes, label, wpm: WPM[density] });
  } catch (err) {
    console.error("[reading-time]", err);
    return NextResponse.json({ error: "Failed to classify reading time" }, { status: 500 });
  }
}
