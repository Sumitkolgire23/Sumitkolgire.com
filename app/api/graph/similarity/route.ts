import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getArticles, getPerspectives, getProjects, getDocs, urlSlug } from "@/lib/velite";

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
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug"); // e.g. "articles/my-first-post"

    if (!slug) {
      return NextResponse.json({ error: "Missing slug parameter" }, { status: 400 });
    }

    const jsonPath = path.join(process.cwd(), "public", "embeddings.json");
    if (!fs.existsSync(jsonPath)) {
      return NextResponse.json({ results: [] });
    }

    const fileContent = fs.readFileSync(jsonPath, "utf-8");
    const embeddings = JSON.parse(fileContent);

    // Find chunks for the target slug
    const targetChunks = embeddings.filter((e: any) => e.content_id === slug);
    if (targetChunks.length === 0) {
      return NextResponse.json({ results: [] });
    }

    // Average the embeddings for the target document
    const numDims = targetChunks[0].embedding.length;
    const targetEmbedding = new Array(numDims).fill(0);
    targetChunks.forEach((chunk: any) => {
      for (let i = 0; i < numDims; i++) {
        targetEmbedding[i] += chunk.embedding[i];
      }
    });
    for (let i = 0; i < numDims; i++) {
      targetEmbedding[i] /= targetChunks.length;
    }

    // Group other chunks by content_id
    const documentGroups: Record<string, { type: string; embeddings: number[][] }> = {};
    embeddings.forEach((e: any) => {
      if (e.content_id === slug) return; // skip target itself
      if (!documentGroups[e.content_id]) {
        documentGroups[e.content_id] = { type: e.content_type, embeddings: [] };
      }
      documentGroups[e.content_id].embeddings.push(e.embedding);
    });

    // Average embeddings per document and calculate similarity
    const results = Object.entries(documentGroups).map(([id, doc]) => {
      const docEmbedding = new Array(numDims).fill(0);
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

    // Load Velite document titles and URLs
    const docMap = new Map<string, { title: string; url: string }>();
    getArticles().forEach((a) => docMap.set(a.slug, { title: a.title, url: `/articles/${urlSlug(a.slug)}` }));
    getPerspectives().forEach((p) => docMap.set(p.slug, { title: p.title, url: `/perspectives/${urlSlug(p.slug)}` }));
    getProjects().forEach((p) => docMap.set(p.slug, { title: p.title, url: `/projects/${urlSlug(p.slug)}` }));
    getDocs().forEach((d) => docMap.set(d.slug, { title: d.title, url: `/docs/${urlSlug(d.slug)}` }));

    // Map to formatted results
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
      // Filter out low similarity results if needed, but sorting is key
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    return NextResponse.json({ results: formattedResults });
  } catch (error: any) {
    console.error("Similarity API error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }
}
