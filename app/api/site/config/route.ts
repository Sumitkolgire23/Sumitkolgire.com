import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { siteConfig } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { z } from "zod";

export const dynamic = "force-dynamic";

// Allowed public configuration keys safe to expose without authentication
export const PUBLIC_CONFIG_KEYS = [
  "currently_building",
  "hero_status",
  "maintenance_mode",
  "site_tagline",
  "about_headline",
] as const;

const patchConfigSchema = z.object({
  key: z.enum(PUBLIC_CONFIG_KEYS),
  value: z.string().max(500),
});

// GET public site config settings (publicly accessible only for whitelisted keys, or OWNER for all)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const key = searchParams.get("key");
    const owner = await checkOwner();
    const isOwner = owner.ok;

    if (key) {
      // If not owner, only allow querying whitelisted public keys
      if (!isOwner && !(PUBLIC_CONFIG_KEYS as readonly string[]).includes(key)) {
        return NextResponse.json(
          { error: "Access denied to protected configuration key" },
          { status: 403 }
        );
      }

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

    // Return public config as an object (or all config if authenticated owner)
    let records;
    if (isOwner) {
      records = await db.select().from(siteConfig);
    } else {
      records = await db
        .select()
        .from(siteConfig)
        .where(inArray(siteConfig.key, [...PUBLIC_CONFIG_KEYS]));
    }

    const configMap: Record<string, string> = {};
    for (const rec of records) {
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

// PATCH authenticated site config updates (Strict OWNER authorization required)
export async function PATCH(request: NextRequest) {
  // 1. Authenticate user & verify OWNER authorization before try/catch
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;

  try {

    // 2. Validate body payload
    const body = await request.json().catch(() => null);
    const parsed = patchConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { key, value } = parsed.data;

    // 3. Update or Insert
    const existing = await db
      .select({ key: siteConfig.key })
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
