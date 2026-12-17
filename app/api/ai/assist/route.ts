import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { checkRateLimit, rateLimits } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";

const apiKey = process.env.ANTHROPIC_API_KEY || "";
const anthropic = apiKey ? new Anthropic({ apiKey }) : null;

const assistSchema = z.object({
  content: z.string().max(50000).optional(),
  outline: z.string().max(10000).optional(),
  request: z.string().max(2000).optional(),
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
    const parsed = assistSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { content, outline, request } = parsed.data;

    if (!content && !request) {
      return NextResponse.json({ error: "Missing content or request in request body" }, { status: 400 });
    }

    const wordCount = (content || "").split(/\s+/).filter(Boolean).length;
    const fallbackResponse = `### Nirvana Editor Assistant (Offline Mode)
- **Style Review**: Aim for a wabi-sabi structure — simple, flawed, yet complete.
- **Outline Tip**: Focus on establishing a clear Stoic limit early, followed by systems diagrams.
- **Content Check**: Your text has a word count of ${wordCount} words. Ensure paragraph lengths average 40-70 words to maintain reading focus.`;

    if (!anthropic) {
      return NextResponse.json({ suggestion: fallbackResponse });
    }

    try {
      let prompt = "";
      if (request) {
        prompt = `Review this writing content:\n"""\n${content || "(No content provided)"}\n"""\n\nAnd fulfill the editor request: "${request}".`;
      } else {
        prompt = `Analyze this writing draft:\n"""\n${content}\n"""\n\nOutline context:\n"""\n${outline || "(No outline provided)"}\n"""\n\nProvide 3 highly specific bullet points to improve the clarity, structure, and Stoic tone of this draft. Keep it extremely brief and actionable.`;
      }

      const response = await anthropic.messages.create({
        model: "claude-3-5-haiku-20241022",
        max_tokens: 450,
        temperature: 0.3,
        system: "You are Nirvana, Sumit's calm, minimalist AI writing mentor. Help refine his articles and perspectives. Provide clear, highly constructive suggestions. Avoid preachy language. Structure output using clean Markdown headers and bullet points.",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      });

      const text = response.content[0].type === "text" ? response.content[0].text.trim() : "";
      return NextResponse.json({ suggestion: text || fallbackResponse });
    } catch (apiErr) {
      console.warn("[assist] Claude API request failed:", apiErr);
      return NextResponse.json({ suggestion: fallbackResponse });
    }
  } catch (err) {
    console.error("Assist API error:", err);
    return NextResponse.json({ error: "Failed to generate suggestions" }, { status: 500 });
  }
}
