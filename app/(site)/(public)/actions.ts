"use server";

import { cookies, headers } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { getClientIP, hashIP } from "@/lib/hash";
import { checkRateLimit } from "@/lib/rate-limit";

export async function addReaction(postSlug: string, type: "like" | "idea" | "fire") {
  try {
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

    const cookieStore = await cookies();
    const supabase = await createClient(cookieStore);

    const { error } = await supabase.from("reactions").insert({
      post_slug: postSlug,
      type,
      ip_hash: ipHash,
    });

    if (error) {
      console.error("Failed to add reaction:", error);
      return { success: false };
    }
    return { success: true };
  } catch (err) {
    console.error("Reaction error:", err);
    return { success: false };
  }
}
