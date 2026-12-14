"use server";

import { revalidatePath } from "next/cache";
import { checkOwner } from "@/lib/auth";

export async function createIdea(prevState: { error: string } | undefined, formData: FormData) {
  const owner = await checkOwner();
  if (!owner.ok) {
    return { error: "Unauthorized" };
  }

  const content = formData.get("content") as string;
  const isPublic = formData.get("isPublic") === "on";
  const rawTags = formData.get("tags") as string;

  if (!content) {
    return { error: "Content is required." };
  }

  const tags = rawTags
    ? rawTags.split(",").map((t) => t.trim()).filter((t) => t.length > 0)
    : [];

  const { error } = await owner.supabase.from("ideas").insert({
    user_id: owner.user.id,
    content,
    ripeness: "seed",
    is_public: isPublic,
    tags,
    planted_at: new Date().toISOString(),
  });

  if (error) {
    console.error("Insert error:", error.message);
    return { error: "Failed to save idea." };
  }

  revalidatePath("/ideas");
  return { error: "" };
}
