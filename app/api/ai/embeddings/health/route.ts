import { NextResponse } from "next/server";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { db } from "@/lib/db";
import { contentEmbeddings, siteConfig } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;

  try {
    // 1. Get the latest record from contentEmbeddings
    const latestEmbedding = await db
      .select({ createdAt: contentEmbeddings.createdAt })
      .from(contentEmbeddings)
      .orderBy(desc(contentEmbeddings.createdAt))
      .limit(1);

    // 2. Query siteConfig for last run info
    const lastSyncStatusRecord = await db
      .select({ value: siteConfig.value })
      .from(siteConfig)
      .where(eq(siteConfig.key, "last_embedding_sync_status"))
      .limit(1);

    const lastSyncTimeRecord = await db
      .select({ value: siteConfig.value })
      .from(siteConfig)
      .where(eq(siteConfig.key, "last_embedding_sync_time"))
      .limit(1);

    const lastSyncStatus = lastSyncStatusRecord[0]?.value ?? "unknown";
    const lastSyncTimeStr = lastSyncTimeRecord[0]?.value;
    const lastSyncTime = lastSyncTimeStr ? new Date(lastSyncTimeStr) : null;
    const latestEmbeddingTime = latestEmbedding[0]?.createdAt ?? null;

    // Determine overall health status
    let status: "ok" | "warning" | "error" = "ok";
    let message = "Embedding pipeline is healthy";

    if (lastSyncStatus === "failed") {
      status = "error";
      message = "The last scheduled embedding sync run failed";
    } else {
      const now = new Date();
      if (lastSyncTime) {
        const timeDiffMs = now.getTime() - lastSyncTime.getTime();
        const hoursSinceLastSync = timeDiffMs / (1000 * 60 * 60);

        if (hoursSinceLastSync > 36) {
          status = "error";
          message = `No sync logs found in the last ${Math.round(hoursSinceLastSync)} hours (threshold: 36h)`;
        } else if (hoursSinceLastSync > 26) {
          status = "warning";
          message = `Embedding sync is overdue. Last run was ${Math.round(hoursSinceLastSync)} hours ago`;
        }
      } else {
        // No execution record found in site_config. Fallback to latest item timestamp
        if (latestEmbeddingTime) {
          const timeDiffMs = now.getTime() - latestEmbeddingTime.getTime();
          const hoursSinceLatestItem = timeDiffMs / (1000 * 60 * 60);
          
          if (hoursSinceLatestItem > 168) { // 7 days
            status = "warning";
            message = "No new content embedded in the last 7 days; sync status is unverified";
          }
        } else {
          status = "warning";
          message = "No embedding sync logs or records exist in the database";
        }
      }
    }

    return NextResponse.json(
      {
        status,
        message,
        timestamp: new Date().toISOString(),
        details: {
          lastSyncTime: lastSyncTime?.toISOString() ?? null,
          lastSyncStatus,
          latestItemEmbeddedAt: latestEmbeddingTime?.toISOString() ?? null,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Embeddings Health Check Error]", error);
    return NextResponse.json(
      {
        status: "error",
        message: "Failed to perform embeddings health check due to database error",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 503 }
    );
  }
}
