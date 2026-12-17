"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { reactions } from "@/db/schema";
import { getClientIP, hashIP } from "@/lib/hash";
import { checkRateLimit } from "@/lib/rate-limit";

const ReactionInput = z.object({
  postSlug: z
    .string()
    .regex(/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/)
    .max(120),
  type: z.enum(["like", "idea", "fire"]),
});

export async function addReaction(postSlug: string, type: "like" | "idea" | "fire") {
  try {
    const parsed = ReactionInput.safeParse({ postSlug, type });
    if (!parsed.success) {
      return { success: false };
    }

    const reqHeaders = await headers();
    const ipHash = hashIP(getClientIP(reqHeaders));

    // Rate limit: 10 reactions per IP per hour across all posts
    const { success } = await checkRateLimit("reactions", `ip:${ipHash}`, {
      max: 10,
      windowSec: 3600,
    });
    if (!success) {
      return { success: false, error: "Too many reactions. Try again later." };
    }

    await db.insert(reactions).values({
      postSlug: parsed.data.postSlug,
      type: parsed.data.type,
      ipHash,
    });

    return { success: true };
  } catch (err) {
    console.error("Reaction error:", err);
    return { success: false };
  }
}
