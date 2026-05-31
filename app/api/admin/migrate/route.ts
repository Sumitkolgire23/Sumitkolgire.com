import { type NextRequest, NextResponse } from "next/server";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "@/db/index";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
      console.error("[Migration API] CRON_SECRET environment variable is not configured.");
      return NextResponse.json(
        { error: "Configuration Error: CRON_SECRET is missing" },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const secret = searchParams.get("secret");

    if (secret !== cronSecret) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    console.log("[Migration API] Running migrations...");
    await migrate(db, { migrationsFolder: "./db/migrations" });
    console.log("[Migration API] Migrations completed successfully!");

    return NextResponse.json(
      { ok: true, message: "Migrations completed successfully!" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Migration API Error]", error);
    return NextResponse.json(
      { error: "Migration failed", details: error.message || String(error) },
      { status: 500 }
    );
  }
}
