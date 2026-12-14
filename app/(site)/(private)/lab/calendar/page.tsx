import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import { db } from "@/lib/db";
import { scheduledPosts, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import CalendarClient from "./CalendarClient";

export const dynamic = "force-dynamic";

export default async function LabCalendarPage() {
  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !user.email) {
    redirect("/login");
  }

  // 1. Resolve local user.id from our database
  const dbUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, user.email))
    .limit(1);

  const userId = dbUser[0]?.id;
  if (!userId) {
    redirect("/login");
  }

  // 2. Fetch active lab entries (diaries, research, ideas)
  const { data: entriesData } = await supabase
    .from("lab_entries")
    .select("id, title, type, mood, created_at")
    .is("deleted_at", null)
    .eq("user_id", userId);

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
