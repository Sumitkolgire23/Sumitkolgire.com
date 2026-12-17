import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getAllTags } from "@/lib/velite";
import { withAnthropicRetry } from "@/lib/retry";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { checkRateLimit, rateLimits } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";

// Initialize Anthropic client safely
const apiKey = process.env.ANTHROPIC_API_KEY || "";
const anthropic = apiKey ? new Anthropic({ apiKey }) : null;

const autotagSchema = z.object({
  title: z.string().max(300).optional(),
  content: z.string().max(50000).optional(),
});

export async function POST(req: NextRequest) {
  // 1. Enforce OWNER authentication before try/catch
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
    const parsed = autotagSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, content } = parsed.data;

    if (!title && !content) {
      return NextResponse.json({ error: "Missing title or content in request body" }, { status: 400 });
    }

    const textToAnalyze = `${title || ""}\n${content || ""}`;
    const existingTags = getAllTags();

    // Deterministic fallback if API Key is missing or service is down
    const generateFallbackTags = (): string[] => {
      const matched: string[] = [];
      const lowerText = textToAnalyze.toLowerCase();

      existingTags.forEach((tag) => {
        const regex = new RegExp(`\\b${tag.toLowerCase()}\\b`, "i");
        if (regex.test(lowerText)) {
          matched.push(tag);
        }
      });

      if (matched.length === 0) {
        if (lowerText.includes("stoic") || lowerText.includes("philosoph")) matched.push("philosophy");
        if (lowerText.includes("agent") || lowerText.includes("ai") || lowerText.includes("llm")) matched.push("ai");
        if (lowerText.includes("web") || lowerText.includes("react") || lowerText.includes("next")) matched.push("web");
        if (matched.length === 0) matched.push("general");
      }

      return matched.slice(0, 5);
    };

    if (!anthropic) {
      return NextResponse.json({ tags: generateFallbackTags() });
    }

    try {
      const response = await withAnthropicRetry(() =>
        anthropic!.messages.create({
          model: "claude-3-5-haiku-20241022",
          max_tokens: 60,
          temperature: 0.1,
          system: `You are Nirvana, Sumit's AI. Recommend exactly 3 to 5 tags for this post.
Select from the existing tags if they match well. Here is the list of existing tags: [${existingTags.join(", ")}].
If none of them match well, you can propose new, lowercase, single-word or hyphenated tags (e.g. 'agent-systems', 'wabi-sabi').
Return ONLY a valid JSON array of string tags, and absolutely nothing else. No markdown wrapping, no explanation. Example output: ["philosophy", "ai-engineering"]`,
          messages: [
            {
              role: "user",
              content: `Recommend tags for the following content:\nTitle: ${title || "Untitled"}\nContent:\n${textToAnalyze.substring(0, 3000)}`,
            },
          ],
        })
      );

      const textOutput = response.content[0].type === "text" ? response.content[0].text.trim() : "";
      const cleanJson = textOutput.replace(/```json/g, "").replace(/```/g, "").trim();

      try {
        const parsedTags = JSON.parse(cleanJson);
        if (Array.isArray(parsedTags)) {
          return NextResponse.json({ tags: parsedTags });
        }
      } catch (jsonErr) {
        console.warn("[autotag] Failed to parse Claude JSON output:", textOutput, jsonErr);
      }
    } catch (apiErr) {
      console.warn("[autotag] Claude API request failed:", apiErr);
    }

    return NextResponse.json({ tags: generateFallbackTags() });
  } catch (err) {
    console.error("Autotag API error:", err);
    return NextResponse.json({ error: "Failed to generate tags" }, { status: 500 });
  }
}
