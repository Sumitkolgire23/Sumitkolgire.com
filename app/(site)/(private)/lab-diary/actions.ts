"use server";

import { revalidatePath } from "next/cache";
import { checkOwner } from "@/lib/auth";

export async function createDiaryEntry(prevState: { error: string } | undefined, formData: FormData) {
  const owner = await checkOwner();
  if (!owner.ok) {
    return { error: "Unauthorized" };
  }

  const content = formData.get("content") as string;
  const mood = formData.get("mood") as string;
  const isPublic = formData.get("isPublic") === "on";

  if (!content) {
    return { error: "Content is required." };
  }

  const wordCount = content.split(/\s+/).filter((w) => w.length > 0).length;

  const { error } = await owner.supabase.from("diary_entries").insert({
    user_id: owner.user.id,
    content,
    mood: mood || "reflection",
    is_public: isPublic,
    word_count: wordCount,
    written_at: new Date().toISOString(),
  });

  if (error) {
    console.error("Insert error:", error.message);
    return { error: "Failed to save entry." };
  }

  revalidatePath("/lab-diary");
  return { error: "" };
}
