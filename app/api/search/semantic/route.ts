import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { pipeline } from "@huggingface/transformers";
import { createClient } from "@supabase/supabase-js";
import { getClientIP, hashIP } from "@/lib/hash";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import fs from "fs";
import path from "path";

const SearchQuerySchema = z.string().trim().min(1).max(500);

interface EmbeddingMatch {
  content_id?: string;
  content_type?: string;
  chunk_index?: number;
  chunk_content?: string;
  similarity: number;
}

interface LocalEmbeddingNode {
  content_id: string;
  content_type: string;
  chunk_index: number;
  chunk_content: string;
  embedding: number[];
}

type ExtractorFn = (
  text: string,
  opts: { pooling: "mean"; normalize: boolean }
) => Promise<{ data: ArrayLike<number> }>;

// Initialize Supabase Client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

// Global model cache
let pipelineCache: ExtractorFn | null = null;

async function getExtractor(): Promise<ExtractorFn> {
  if (!pipelineCache) {
    pipelineCache = (await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    )) as unknown as ExtractorFn;
  }
  return pipelineCache;
}

// Cosine similarity
function cosineSimilarity(a: number[], b: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Hybrid matcher
async function matchEmbeddings(
  queryEmbedding: number[],
  matchThreshold = 0.15,
  matchCount = 10
): Promise<EmbeddingMatch[]> {
  let results: EmbeddingMatch[] = [];
  if (supabase) {
    try {
      const { data, error } = await supabase.rpc("match_embeddings", {
        query_embedding: queryEmbedding,
        match_threshold: matchThreshold,
        match_count: matchCount,
      });
      if (!error && Array.isArray(data) && data.length > 0) {
        results = data as EmbeddingMatch[];
      }
    } catch (e) {
      console.log("Supabase RPC failed, using offline fallback:", e);
    }
  }

  // Local JSON fallback
  if (results.length === 0) {
    try {
      const jsonPath = path.join(process.cwd(), "public", "embeddings.json");
      if (fs.existsSync(jsonPath)) {
        const fileContent = fs.readFileSync(jsonPath, "utf-8");
        const embeddings = JSON.parse(fileContent) as LocalEmbeddingNode[];

        const scored: EmbeddingMatch[] = embeddings.map((node) => {
          const similarity = cosineSimilarity(queryEmbedding, node.embedding);
          return {
            content_id: node.content_id,
            content_type: node.content_type,
            chunk_index: node.chunk_index,
            chunk_content: node.chunk_content,
            similarity,
          };
        });

        results = scored.filter((item) => item.similarity >= matchThreshold);

        if (results.length === 0) {
          results = scored;
        }

        results.sort((a, b) => b.similarity - a.similarity);
        results = results.slice(0, matchCount);
      }
    } catch (err) {
      console.error("Local match embeddings failed:", err);
    }
  }
  return results;
}

export async function GET(req: NextRequest) {
  try {
    const ipHash = hashIP(getClientIP(req.headers));
    const rl = await checkRateLimit("search-semantic", `ip:${ipHash}`, {
      max: 60,
      windowSec: 60,
    });
    if (!rl.success) {
      return rateLimitResponse(rl.reset);
    }

    const { searchParams } = new URL(req.url);
    const parsedQuery = SearchQuerySchema.safeParse(searchParams.get("q") ?? "");

    if (!parsedQuery.success) {
      return NextResponse.json({ error: "Invalid query parameter 'q'" }, { status: 400 });
    }

    const query = parsedQuery.data;
    const extractor = await getExtractor();
    const output = await extractor(query, { pooling: "mean", normalize: true });
    const queryEmbedding = Array.from(output.data);

    const matches = await matchEmbeddings(queryEmbedding);

    const formattedMatches = matches.map((m) => ({
      contentId: m.content_id,
      contentType: m.content_type,
      chunkIndex: m.chunk_index,
      content: m.chunk_content,
      similarity: m.similarity,
    }));

    return NextResponse.json({ query, results: formattedMatches });
  } catch (error) {
    console.error("Semantic search API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
