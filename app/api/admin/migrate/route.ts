import { type NextRequest, NextResponse } from "next/server";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "@/db/index";
import { isValidCronRequest } from "@/lib/cron-auth";
import { serverError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isValidCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    console.log("[Migration API] Running migrations...");
    await migrate(db, { migrationsFolder: "./db/migrations" });
    console.log("[Migration API] Migrations completed successfully!");

    return NextResponse.json(
      { ok: true, message: "Migrations completed successfully!" },
      { status: 200 }
    );
  } catch (error) {
    return serverError(error, "admin/migrate");
  }
}
