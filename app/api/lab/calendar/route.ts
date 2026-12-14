import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scheduledPosts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { checkOwner, ownerDenied, resolveOwnerDbUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";

// PATCH to reschedule a diary/lab entry or a scheduled post
export async function PATCH(request: NextRequest) {
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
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
      const userId = await resolveOwnerDbUserId(owner.user);
      if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const updated = await db
        .update(scheduledPosts)
        .set({ publishAt: dateVal })
        .where(eq(scheduledPosts.id, id))
        .returning();

      return NextResponse.json(updated[0]);
    } else {
      const { data, error } = await owner.supabase
        .from("lab_entries")
        .update({ created_at: dateVal.toISOString() })
        .eq("id", id)
        .eq("user_id", owner.user.id)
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
