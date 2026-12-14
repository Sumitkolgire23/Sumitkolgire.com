import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";

const AssistSchema = z
  .object({
    content: z.string().max(20000).optional(),
    outline: z.string().max(5000).optional(),
    request: z.string().max(500).optional(),
  })
  .refine((d) => Boolean(d.content?.trim() || d.request?.trim()), {
    message: "Missing content or request",
  });

// Initialize Anthropic client safely
const apiKey = process.env.ANTHROPIC_API_KEY || "";
const anthropic = apiKey ? new Anthropic({ apiKey }) : null;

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
    const parsed = AssistSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }
    const { content, outline, request } = parsed.data;

    const fallbackResponse = `### Nirvana Editor Assistant (Offline Mode)
- **Style Review**: Aim for a wabi-sabi structure — simple, flawed, yet complete.
- **Outline Tip**: Focus on establishing a clear Stoic limit early, followed by systems diagrams.
- **Content Check**: Your text has a word count of ${(content || "").split(/\s+/).length} words. Ensure paragraph lengths average 40-70 words to maintain reading focus.`;

    if (!anthropic) {
      console.log("[assist] Anthropic key missing, returning offline markdown template.");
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
            content: prompt
          }
        ]
      });

      const text = response.content[0].type === "text" ? response.content[0].text.trim() : "";
      return NextResponse.json({ suggestion: text || fallbackResponse });
    } catch (apiErr) {
      console.warn("[assist] Claude API request failed:", apiErr);
      return NextResponse.json({ suggestion: fallbackResponse });
    }
  } catch (err: unknown) {
    console.error("Assist API error:", err);
    return NextResponse.json({ error: "Failed to generate suggestions" }, { status: 500 });
  }
}
