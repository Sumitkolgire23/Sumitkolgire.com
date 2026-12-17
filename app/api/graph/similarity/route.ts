import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import fs from "fs";
import path from "path";
import { getArticles, getPerspectives, getProjects, getDocs, getPapers } from "@/lib/velite";
import { getClientIP, hashIP } from "@/lib/hash";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { serverError } from "@/lib/http";

const SlugQuerySchema = z.string().trim().min(1).max(200);

interface EmbeddingNode {
  content_id: string;
  content_type: string;
  embedding: number[];
}

// Cosine similarity helper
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

export async function GET(req: NextRequest) {
  try {
    const ipHash = hashIP(getClientIP(req.headers));
    const rl = await checkRateLimit("graph-similarity", `ip:${ipHash}`, {
      max: 60,
      windowSec: 60,
    });
    if (!rl.success) {
      return rateLimitResponse(rl.reset);
    }

    const { searchParams } = new URL(req.url);
    const parsedSlug = SlugQuerySchema.safeParse(searchParams.get("slug") ?? "");

    if (!parsedSlug.success) {
      return NextResponse.json({ error: "Invalid slug parameter" }, { status: 400 });
    }

    const slug = parsedSlug.data;

    const jsonPath = path.join(process.cwd(), "public", "embeddings.json");
    if (!fs.existsSync(jsonPath)) {
      return NextResponse.json({ results: [] });
    }

    const fileContent = fs.readFileSync(jsonPath, "utf-8");
    const embeddings = JSON.parse(fileContent) as EmbeddingNode[];

    // Find chunks for the target slug
    const targetChunks = embeddings.filter((e) => e.content_id === slug);
    if (targetChunks.length === 0) {
      return NextResponse.json({ results: [] });
    }

    // Average the embeddings for the target document
    const numDims = targetChunks[0].embedding.length;
    const targetEmbedding = new Array<number>(numDims).fill(0);
    targetChunks.forEach((chunk) => {
      for (let i = 0; i < numDims; i++) {
        targetEmbedding[i] += chunk.embedding[i];
      }
    });
    for (let i = 0; i < numDims; i++) {
      targetEmbedding[i] /= targetChunks.length;
    }

    // Group other chunks by content_id
    const documentGroups: Record<string, { type: string; embeddings: number[][] }> = {};
    embeddings.forEach((e) => {
      if (e.content_id === slug) return;
      if (!documentGroups[e.content_id]) {
        documentGroups[e.content_id] = { type: e.content_type, embeddings: [] };
      }
      documentGroups[e.content_id].embeddings.push(e.embedding);
    });

    // Average embeddings per document and calculate similarity
    const results = Object.entries(documentGroups).map(([id, doc]) => {
      const docEmbedding = new Array<number>(numDims).fill(0);
      doc.embeddings.forEach((emb) => {
        for (let i = 0; i < numDims; i++) {
          docEmbedding[i] += emb[i];
        }
      });
      for (let i = 0; i < numDims; i++) {
        docEmbedding[i] /= doc.embeddings.length;
      }

      const similarity = cosineSimilarity(targetEmbedding, docEmbedding);
      return {
        id,
        type: doc.type,
        similarity,
      };
    });

    // Load Velite document titles and URLs (keyed by content id "<collection>/<slug>")
    const docMap = new Map<string, { title: string; url: string }>();
    getArticles().forEach((a) => docMap.set(a.id, { title: a.title, url: `/articles/${a.slug}` }));
    getPerspectives().forEach((p) => docMap.set(p.id, { title: p.title, url: `/perspectives/${p.slug}` }));
    getProjects().forEach((p) => docMap.set(p.id, { title: p.title, url: `/projects/${p.slug}` }));
    getDocs().forEach((d) => docMap.set(d.id, { title: d.title, url: `/docs/${d.slug}` }));
    getPapers().forEach((p) => docMap.set(p.id, { title: p.title, url: `/research/${p.slug}` }));

    const formattedResults = results
      .map((r) => {
        const docInfo = docMap.get(r.id);
        return {
          id: r.id,
          type: r.type,
          similarity: r.similarity,
          title: docInfo?.title || r.id.split("/").pop() || r.id,
          url: docInfo?.url || `/${r.type}s/${r.id.split("/").pop()}`,
        };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    return NextResponse.json({ results: formattedResults });
  } catch (error) {
    return serverError(error, "graph/similarity");
  }
}
