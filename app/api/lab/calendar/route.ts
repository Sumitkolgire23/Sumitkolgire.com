import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { scheduledPosts, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !user.email) return null;

  const dbUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, user.email))
    .limit(1);

  return dbUser[0]?.id || null;
}

// PATCH to reschedule a diary/lab entry or a scheduled post
export async function PATCH(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { id, itemType, newDate } = (await request.json()) as {
      id?: string;
      itemType?: "scheduled" | "entry";
      newDate?: string;
    };

    if (!id || !itemType || !newDate) {
      return NextResponse.json({ error: "id, itemType, and newDate are required" }, { status: 400 });
    }

    const dateVal = new Date(newDate);

    if (itemType === "scheduled") {
      const updated = await db
        .update(scheduledPosts)
        .set({ publishAt: dateVal })
        .where(eq(scheduledPosts.id, id))
        .returning();

      return NextResponse.json(updated[0]);
    } else {
      // Update created_at inside lab_entries using supabase since it's the main log table
      const cookieStore = await cookies();
      const supabase = await createClient(cookieStore);

      const { data, error } = await supabase
        .from("lab_entries")
        .update({ created_at: dateVal.toISOString() })
        .eq("id", id)
        .eq("user_id", userId)
        .select()
        .single();

      if (error) {
        console.error("[Calendar API Supabase Error]", error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json(data);
    }
  } catch (error) {
    console.error("[Calendar Reschedule Error]", error);
    return NextResponse.json({ error: "Database error rescheduling item" }, { status: 500 });
  }
}
