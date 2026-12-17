import { NextRequest, NextResponse } from "next/server";
import { pipeline } from "@huggingface/transformers";
import { createClient } from "@supabase/supabase-js";
import Anthropic from "@anthropic-ai/sdk";
import { withAnthropicRetry } from "@/lib/retry";
import { checkRateLimit, rateLimits } from "@/lib/rate-limit";
import { z } from "zod";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

// Initialize Anthropic SDK safely
const apiKey = process.env.ANTHROPIC_API_KEY || "";
const anthropic = apiKey ? new Anthropic({ apiKey }) : null;

// Initialize Supabase Client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

// Global model cache to prevent reloading on every API call (cold-start optimization)
let pipelineCache: any = null;

async function getExtractor() {
  if (!pipelineCache) {
    pipelineCache = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
  }
  return pipelineCache;
}

// Cosine similarity helper for offline local search
function cosineSimilarity(a: number[], b: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dotProduct / denom;
}

// Hybrid matcher (Supabase RPC -> local embeddings.json fallback)
async function matchEmbeddings(queryEmbedding: number[], matchThreshold = 0.15, matchCount = 6) {
  let results: any[] = [];
  if (supabase) {
    try {
      const { data, error } = await supabase.rpc("match_embeddings", {
        query_embedding: queryEmbedding,
        match_threshold: matchThreshold,
        match_count: matchCount,
      });
      if (!error && data && data.length > 0) {
        results = data;
      }
    } catch (e) {
      console.warn("Supabase RPC failed, using offline fallback:", e);
    }
  }

  // Local JSON fallback if Supabase returned nothing
  if (results.length === 0) {
    try {
      const jsonPath = path.join(process.cwd(), "public", "embeddings.json");
      if (fs.existsSync(jsonPath)) {
        const fileContent = fs.readFileSync(jsonPath, "utf-8");
        const embeddings = JSON.parse(fileContent);

        const scored = embeddings.map((node: any) => {
          const similarity = cosineSimilarity(queryEmbedding, node.embedding);
          return {
            content_id: node.content_id,
            content_type: node.content_type,
            chunk_index: node.chunk_index,
            chunk_content: node.chunk_content,
            similarity,
          };
        });

        results = scored.filter((item: any) => item.similarity >= matchThreshold);
        if (results.length === 0) {
          results = scored;
        }

        results.sort((a: any, b: any) => b.similarity - a.similarity);
        results = results.slice(0, matchCount);
      }
    } catch (err) {
      console.error("Local match embeddings failed:", err);
    }
  }
  return results;
}

const askRequestSchema = z.object({
  message: z.string().min(1, "Message cannot be empty").max(2000, "Message exceeds 2000 characters"),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .max(10)
    .optional()
    .default([]),
});

export async function POST(req: NextRequest) {
  try {
    // 1. Enforce rate limiting
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rl = await checkRateLimit(rateLimits.ai(), ip, { maxRequests: 20, windowMs: 3600 * 1000 });
    if (!rl.success) {
      return NextResponse.json(
        { error: "Rate limit reached. Please wait a while before asking Nirvana more questions." },
        { status: 429 }
      );
    }

    // 2. Validate request body
    const body = await req.json().catch(() => null);
    const parsed = askRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { message, history } = parsed.data;

    if (!anthropic) {
      return NextResponse.json(
        { error: "AI service is currently unavailable" },
        { status: 503 }
      );
    }

    // 3. Embed query using local transformers
    let queryEmbedding: number[] = [];
    try {
      const extractor = await getExtractor();
      const output = await extractor(message, { pooling: "mean", normalize: true });
      queryEmbedding = Array.from(output.data) as number[];
    } catch (embErr) {
      console.warn("Embedding generation failed:", embErr);
    }

    // 4. Query matches
    const matches = queryEmbedding.length > 0 ? await matchEmbeddings(queryEmbedding) : [];

    // 5. Format context text & citations
    let contextText = "";
    if (matches.length > 0) {
      contextText = matches
        .map((m: any, idx: number) => {
          const contentId = m.content_id || "";
          return `[Source ${idx + 1}] (Slug: ${contentId}, Type: ${m.content_type || "unknown"}):\n${m.chunk_content || ""}\n`;
        })
        .join("\n---\n");
    } else {
      contextText = "No relevant documents found. Answer from your general knowledge about Sumit Kolgire.";
    }

    // 6. Construct System Prompt
    const systemPrompt = `You are Nirvana, the interactive digital brain and AI assistant of Sumit Kolgire.
Your goal is to answer questions about Sumit, his writings, thoughts, and lab projects using the provided semantic context chunks.

Retrieved context:
=========================================
${contextText}
=========================================

Instructions:
1. Speak as "Nirvana", a calm, minimalist, highly intelligent digital consciousness.
2. Only speak about facts mentioned in the context if asked about Sumit's work, opinions, or lab entries. If a fact isn't present, politely state that you couldn't find it in Sumit's published context.
3. Keep your responses structured, clear, and written in a refined, minimalist style.
4. When referring to information from a source, add inline numeric citations like [1], [2]. At the end of your response, list citations with links (/articles/[slug], /perspectives/[slug], /projects/[slug], /lab-diary).
5. If the user greets you or asks general conversational questions, you can respond warmly.`;

    // 7. Format message history for Anthropic
    const formattedMessages = history.map((h) => ({
      role: h.role,
      content: h.content,
    }));

    formattedMessages.push({
      role: "user",
      content: message,
    });

    // 8. Call Anthropic with stream=true
    const stream = await withAnthropicRetry(() =>
      anthropic.messages.create({
        model: "claude-3-5-haiku-20241022",
        max_tokens: 1200,
        system: systemPrompt,
        messages: formattedMessages,
        stream: true,
      })
    );

    // 9. Pipe stream to response
    const encoder = new TextEncoder();
    const customReadable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (chunk.type === "content_block_delta" && chunk.delta.type === "text_delta") {
              controller.enqueue(encoder.encode(chunk.delta.text));
            }
          }
          controller.close();
        } catch (err) {
          console.error("Stream generation error:", err);
          controller.error(err);
        }
      },
    });

    return new Response(customReadable, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error) {
    console.error("Ask Nirvana API Error:", error);
    return NextResponse.json({ error: "Failed to process question" }, { status: 500 });
  }
}
