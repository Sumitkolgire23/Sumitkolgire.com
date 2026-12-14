import { db } from "@/lib/db";
import { scheduledPosts } from "@/db/schema";
import { redirect } from "next/navigation";
import { checkOwner, resolveOwnerDbUserId } from "@/lib/auth";
import CalendarClient from "./CalendarClient";

export const dynamic = "force-dynamic";

export default async function LabCalendarPage() {
  const owner = await checkOwner();
  if (!owner.ok) {
    redirect(owner.status === 401 ? "/login" : "/");
  }
  const { supabase } = owner;

  // 1. Resolve local user.id from our database
  const userId = await resolveOwnerDbUserId(owner.user);
  if (!userId) {
    redirect("/login");
  }

  // 2. Fetch active lab entries (diaries, research, ideas) keyed by auth uid
  const { data: entriesData } = await supabase
    .from("lab_entries")
    .select("id, title, type, mood, created_at")
    .is("deleted_at", null)
    .eq("user_id", owner.user.id);

  const entries = entriesData ?? [];

  // 3. Fetch scheduled posts
  const schedules = await db
    .select()
    .from(scheduledPosts);

  // 4. Combine and serialize items to prevent Next.js hydration mismatch
  const items: Array<{
    id: string;
    title: string;
    date: string;
    itemType: "scheduled" | "entry";
    type: string;
    mood?: string | null;
    status?: string;
  }> = [];

  entries.forEach((e) => {
    items.push({
      id: e.id,
      title: e.title || "Untitled Note",
      date: new Date(e.created_at).toISOString(),
      itemType: "entry",
      type: e.type,
      mood: e.mood || null,
    });
  });

  schedules.forEach((s) => {
    items.push({
      id: s.id,
      title: `Schedule Post: Sanity ID ${s.sanityDocId.slice(0, 8)}`,
      date: s.publishAt.toISOString(),
      itemType: "scheduled",
      type: s.contentType,
      status: s.status,
    });
  });

  return (
    <div style={{ width: "100%", background: "var(--bg)", minHeight: "calc(100vh - 64px)" }}>
      <CalendarClient initialItems={items} />
    </div>
  );
}
