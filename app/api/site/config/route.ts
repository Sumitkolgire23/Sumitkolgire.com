import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { siteConfig } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

// GET public site config settings
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get("key");

    if (key) {
      const record = await db
        .select({ key: siteConfig.key, value: siteConfig.value })
        .from(siteConfig)
        .where(eq(siteConfig.key, key))
        .limit(1);

      if (record[0]) {
        return NextResponse.json({ key: record[0].key, value: record[0].value });
      }

      // Default value for currently_building if none exists in DB
      if (key === "currently_building") {
        return NextResponse.json({ key, value: "Ryu v0.3 — Adaptive Decision Framework" });
      }

      return NextResponse.json({ key, value: "" });
    }

    // Return all config as an object
    const allRecords = await db.select().from(siteConfig);
    const configMap: Record<string, string> = {};
    for (const rec of allRecords) {
      configMap[rec.key] = rec.value;
    }

    // Include default currently_building if missing
    if (!configMap["currently_building"]) {
      configMap["currently_building"] = "Ryu v0.3 — Adaptive Decision Framework";
    }

    return NextResponse.json(configMap);
  } catch (error) {
    console.error("[Config GET Error]", error);
    return NextResponse.json(
      { error: "Failed to fetch site configuration" },
      { status: 500 }
    );
  }
}

// PATCH authenticated site config updates
export async function PATCH(request: NextRequest) {
  try {
    // 1. Authenticate user session
    const cookieStore = await cookies();
    const supabase = await createClient(cookieStore);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized access" },
        { status: 401 }
      );
    }

    // 2. Read body payload
    const { key, value } = (await request.json()) as { key?: string; value?: string };

    if (!key || typeof value !== "string") {
      return NextResponse.json(
        { error: "Invalid payload: 'key' and 'value' strings are required." },
        { status: 400 }
      );
    }

    // 3. Update or Insert
    const existing = await db
      .select()
      .from(siteConfig)
      .where(eq(siteConfig.key, key))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(siteConfig)
        .set({ value, updatedAt: new Date() })
        .where(eq(siteConfig.key, key));
    } else {
      await db.insert(siteConfig).values({ key, value });
    }

    return NextResponse.json({ success: true, key, value });
  } catch (error) {
    console.error("[Config PATCH Error]", error);
    return NextResponse.json(
      { error: "Failed to update site configuration" },
      { status: 500 }
    );
  }
}
