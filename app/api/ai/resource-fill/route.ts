import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import Anthropic from "@anthropic-ai/sdk";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import {
  assertSafeUrl,
  extractHtmlMetadata,
  safeFetchHtml,
  UnsafeUrlError,
} from "@/lib/safe-fetch";

const ResourceFillSchema = z.object({
  url: z.string().trim().min(1).max(2000),
});

export const runtime = "nodejs";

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
    const parsed = ResourceFillSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }
    const { url } = parsed.data;

    let parsedUrl: URL;
    try {
      parsedUrl = assertSafeUrl(url);
    } catch {
      return NextResponse.json({ error: "URL not allowed" }, { status: 400 });
    }

    const domainName = parsedUrl.hostname.replace("www.", "");
    let title = "";
    let description = "";

    // 1. Attempt to fetch and scrape the URL safely (SSRF-guarded)
    try {
      const fetched = await safeFetchHtml(parsedUrl.toString());
      if (fetched) {
        const meta = extractHtmlMetadata(fetched.html);
        title = meta.title;
        description = meta.description;
      }
    } catch (scrapeErr) {
      if (scrapeErr instanceof UnsafeUrlError) {
        return NextResponse.json({ error: "URL not allowed" }, { status: 400 });
      }
      console.warn("[resource-fill] Scraper failed", scrapeErr);
    }

    // Default title fallback if fetch failed or page had no title
    if (!title) {
      // Create clean title from URL slug
      const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
      const lastSegment = pathSegments.pop() || domainName;
      title = lastSegment
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, c => c.toUpperCase());
    }

    // 2. Classify properties with fallback structures
    const generateFallbackResource = () => {
      const lowerUrl = url.toLowerCase();
      let resDomain = "Web";
      let resType = "article";

      if (lowerUrl.includes("arxiv.org") || lowerUrl.includes("researchgate") || lowerUrl.includes("/paper")) {
        resDomain = "Research";
        resType = "paper";
      } else if (lowerUrl.includes("github.com") || lowerUrl.includes("npm") || lowerUrl.includes("tool") || lowerUrl.includes("developer")) {
        resDomain = "Tools";
        resType = "tool";
      } else if (lowerUrl.includes("book") || lowerUrl.includes("amazon.com") || lowerUrl.includes("oreilly")) {
        resDomain = "Philosophy";
        resType = "book";
      } else if (lowerUrl.includes("stoic") || lowerUrl.includes("philosophy")) {
        resDomain = "Philosophy";
        resType = "article";
      } else if (lowerUrl.includes("ml") || lowerUrl.includes("ai") || lowerUrl.includes("deeplearning")) {
        resDomain = "AI";
        resType = "article";
      }

      return {
        title,
        url,
        domain: resDomain,
        type: resType,
        note: `Curated resource detailing concepts on ${domainName}.`
      };
    };

    if (!anthropic) {
      console.log("[resource-fill] Anthropic key missing, returning categorized regex fallback.");
      return NextResponse.json(generateFallbackResource());
    }

    try {
      const systemPrompt = `You are Nirvana, Sumit's AI. Categorize this crawled web page into the wabi-sabi library structure.
Return a valid JSON object matching the following TypeScript schema:
{
  "note": string; // A Stoic, minimalist explanation of why this resource matters, under 18 words. Format: 'Nirvana recommends this because it defines...' or similar.
  "domain": "AI" | "ML" | "Systems" | "Philosophy" | "Tools" | "Web" | "Research";
  "type": "book" | "paper" | "tool" | "article";
}
Return ONLY valid JSON and absolutely nothing else. No markdown wraps, no extra characters.`;

      const response = await anthropic.messages.create({
        model: "claude-3-5-haiku-20241022",
        max_tokens: 150,
        temperature: 0.15,
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content: `Categorize this resource:\nURL: ${url}\nTitle: ${title}\nDescription: ${description || "No description available"}`
          }
        ]
      });

      const textOutput = response.content[0].type === "text" ? response.content[0].text.trim() : "";
      const cleanJson = textOutput.replace(/```json/g, "").replace(/```/g, "").trim();

      try {
        const parsed = JSON.parse(cleanJson);
        if (parsed.note && parsed.domain && parsed.type) {
          return NextResponse.json({
            title,
            url,
            domain: parsed.domain,
            type: parsed.type,
            note: parsed.note
          });
        }
      } catch (jsonErr) {
        console.warn("[resource-fill] JSON parsing failed for response:", textOutput, jsonErr);
      }
    } catch (apiErr) {
      console.warn("[resource-fill] Claude categorization failed:", apiErr);
    }

    // Return fallback if Claude API failed or output was malformed
    return NextResponse.json(generateFallbackResource());
  } catch (err: unknown) {
    console.error("Resource fill API error:", err);
    return NextResponse.json({ error: "Failed to process resource URL" }, { status: 500 });
  }
}
