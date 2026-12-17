import { type NextRequest, NextResponse } from "next/server";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "@/db/index";
import crypto from "crypto";

export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest, cronSecret: string): boolean {
  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.substring(7)
    : request.headers.get("x-cron-secret");

  if (!bearerToken) return false;

  const expectedBuffer = Buffer.from(cronSecret, "utf-8");
  const providedBuffer = Buffer.from(bearerToken, "utf-8");

  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, providedBuffer);
}

// Support POST for migrations (avoiding GET with query parameter secrets)
export async function POST(request: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
      console.error("[Migration API] CRON_SECRET environment variable is not configured.");
      return NextResponse.json(
        { error: "Configuration Error" },
        { status: 500 }
      );
    }

    if (!isAuthorized(request, cronSecret)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    console.log("[Migration API] Running migrations...");
    await migrate(db, { migrationsFolder: "./db/migrations" });
    console.log("[Migration API] Migrations completed successfully!");

    return NextResponse.json(
      { ok: true, message: "Migrations completed successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Migration API Error]", error);
    // Generic error to prevent internal connection string/schema leakage
    return NextResponse.json(
      { error: "Migration execution failed" },
      { status: 500 }
    );
  }
}

// Method not allowed on GET
export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed. Use POST with Authorization header." },
    { status: 405 }
  );
}
