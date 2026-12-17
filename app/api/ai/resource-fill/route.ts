import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { checkRateLimit, rateLimits } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";

// Initialize Anthropic client safely
const apiKey = process.env.ANTHROPIC_API_KEY || "";
const anthropic = apiKey ? new Anthropic({ apiKey }) : null;

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&lsquo;/g, "‘")
    .replace(/&rsquo;/g, "’")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”");
}

/**
 * Validates that a URL is a public web destination, preventing SSRF attacks.
 */
export function isSafePublicUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);

    // Protocol check: only http or https
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    // Block localhost, IP literals, link-local, and private addresses
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "0.0.0.0" ||
      hostname === "::1" ||
      hostname === "[::1]" ||
      hostname.startsWith("[") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal")
    ) {
      return false;
    }

    // Check IPv4 private and link-local ranges
    const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
    const ipMatch = hostname.match(ipv4Regex);
    if (ipMatch) {
      const b1 = parseInt(ipMatch[1], 10);
      const b2 = parseInt(ipMatch[2], 10);

      // 10.0.0.0/8
      if (b1 === 10) return false;
      // 172.16.0.0/12
      if (b1 === 172 && b2 >= 16 && b2 <= 31) return false;
      // 192.168.0.0/16
      if (b1 === 192 && b2 === 168) return false;
      // 127.0.0.0/8 (loopback)
      if (b1 === 127) return false;
      // 169.254.0.0/16 (cloud metadata / link-local)
      if (b1 === 169 && b2 === 254) return false;
      // 0.0.0.0/8
      if (b1 === 0) return false;
    }

    // Only allow standard web ports
    if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

const requestSchema = z.object({
  url: z.string().url("Must be a valid URL").max(2000),
});

export async function POST(req: NextRequest) {
  // 1. Enforce OWNER authentication before try/catch
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;

  try {

    // 2. Rate limit (20 req / hour)
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rl = await checkRateLimit(rateLimits.ai(), ip, { maxRequests: 20, windowMs: 3600 * 1000 });
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many requests. Please wait before analyzing more URLs." },
        { status: 429 }
      );
    }

    // 3. Validate request body
    const body = await req.json().catch(() => null);
    const parsedBody = requestSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsedBody.error.flatten() },
        { status: 400 }
      );
    }

    const { url } = parsedBody.data;

    // 4. SSRF protection check
    if (!isSafePublicUrl(url)) {
      return NextResponse.json(
        { error: "Invalid URL: Destination is not permitted for remote scraping." },
        { status: 400 }
      );
    }

    const parsedUrl = new URL(url);
    const domainName = parsedUrl.hostname.replace(/^www\./, "");
    let title = "";
    let description = "";

    // 5. Attempt to fetch metadata
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5",
        },
        signal: AbortSignal.timeout(5000),
      });

      if (response.ok) {
        // Read at most 100KB to prevent memory exhaustion
        const html = await response.text();
        const snippet = html.slice(0, 100000);

        const titleMatch = snippet.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        if (titleMatch) {
          title = decodeHtmlEntities(titleMatch[1].trim());
        }

        const descMatch =
          snippet.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i) ||
          snippet.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["']/i) ||
          snippet.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([\s\S]*?)["']/i) ||
          snippet.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+property=["']og:description["']/i);

        if (descMatch) {
          description = decodeHtmlEntities(descMatch[1].trim());
        }
      }
    } catch (scrapeErr) {
      console.warn(`[resource-fill] Scraper failed for url: ${url}`, scrapeErr);
    }

    // Default title fallback if fetch failed or page had no title
    if (!title) {
      const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
      const lastSegment = pathSegments.pop() || domainName;
      title = lastSegment
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
    }

    // Fallback generator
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
        note: `Curated resource detailing concepts on ${domainName}.`,
      };
    };

    if (!anthropic) {
      return NextResponse.json(generateFallbackResource());
    }

    try {
      const systemPrompt = `You are Nirvana, Sumit's AI assistant. Categorize this web page into the wabi-sabi library structure.
Return a valid JSON object matching the following schema:
{
  "note": string, // A Stoic, minimalist explanation of why this resource matters, under 18 words.
  "domain": "AI" | "ML" | "Systems" | "Philosophy" | "Tools" | "Web" | "Research",
  "type": "book" | "paper" | "tool" | "article"
}
Return ONLY valid JSON and absolutely nothing else.`;

      const response = await anthropic.messages.create({
        model: "claude-3-5-haiku-20241022",
        max_tokens: 150,
        temperature: 0.15,
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content: `Categorize this resource:\nURL: ${url}\nTitle: ${title}\nDescription: ${description || "No description available"}`,
          },
        ],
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
            note: parsed.note,
          });
        }
      } catch (jsonErr) {
        console.warn("[resource-fill] JSON parsing failed for response:", textOutput, jsonErr);
      }
    } catch (apiErr) {
      console.warn("[resource-fill] Claude categorization failed:", apiErr);
    }

    return NextResponse.json(generateFallbackResource());
  } catch (err) {
    console.error("[resource-fill Error]", err);
    return NextResponse.json({ error: "Failed to process resource URL" }, { status: 500 });
  }
}
