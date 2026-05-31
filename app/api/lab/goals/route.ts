import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { goals, users } from "@/db/schema";
import { eq, and, desc, asc } from "drizzle-orm";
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

// GET all goals for the user
export async function GET() {
  try {
    const userId = await getAuthenticatedUser();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const allGoals = await db
      .select()
      .from(goals)
      .where(eq(goals.userId, userId))
      .orderBy(asc(goals.isCompleted), desc(goals.createdAt));

    return NextResponse.json(allGoals);
  } catch (error) {
    console.error("[Goals GET Error]", error);
    return NextResponse.json({ error: "Database error fetching goals" }, { status: 500 });
  }
}

// POST a new goal
export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { title, targetDate, linkedType } = (await request.json()) as {
      title?: string;
      targetDate?: string;
      linkedType?: string;
    };

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const newGoal = await db
      .insert(goals)
      .values({
        userId,
        title,
        targetDate: targetDate ? new Date(targetDate) : null,
        linkedType: linkedType || null,
        isCompleted: false,
      })
      .returning();

    return NextResponse.json(newGoal[0], { status: 201 });
  } catch (error) {
    console.error("[Goals POST Error]", error);
    return NextResponse.json({ error: "Database error creating goal" }, { status: 500 });
  }
}

// PATCH update a goal
export async function PATCH(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { id, title, targetDate, linkedType, isCompleted } = (await request.json()) as {
      id?: string;
      title?: string;
      targetDate?: string;
      linkedType?: string;
      isCompleted?: boolean;
    };

    if (!id) {
      return NextResponse.json({ error: "Goal ID is required" }, { status: 400 });
    }

    // Verify ownership
    const existing = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .limit(1);

    if (!existing[0]) {
      return NextResponse.json({ error: "Goal not found or unauthorized" }, { status: 404 });
    }

    const updateData: Partial<typeof goals.$inferInsert> = {};
    if (title !== undefined) updateData.title = title;
    if (targetDate !== undefined) updateData.targetDate = targetDate ? new Date(targetDate) : null;
    if (linkedType !== undefined) updateData.linkedType = linkedType || null;
    if (isCompleted !== undefined) updateData.isCompleted = Boolean(isCompleted);

    const updated = await db
      .update(goals)
      .set(updateData)
      .where(eq(goals.id, id))
      .returning();

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error("[Goals PATCH Error]", error);
    return NextResponse.json({ error: "Database error updating goal" }, { status: 500 });
  }
}

// DELETE a goal
export async function DELETE(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Goal ID is required" }, { status: 400 });
    }

    // Verify ownership
    const existing = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .limit(1);

    if (!existing[0]) {
      return NextResponse.json({ error: "Goal not found or unauthorized" }, { status: 404 });
    }

    await db.delete(goals).where(eq(goals.id, id));

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("[Goals DELETE Error]", error);
    return NextResponse.json({ error: "Database error deleting goal" }, { status: 500 });
  }
}
