import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { goals } from "@/db/schema";
import { eq, and, desc, asc } from "drizzle-orm";
import { checkOwner, ownerDenied, resolveOwnerDbUserId } from "@/lib/auth";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createGoalSchema = z.object({
  title: z.string().min(1, "Title is required").max(300),
  targetDate: z.string().datetime().optional().nullable().or(z.string().optional().nullable()),
  linkedType: z.string().max(50).optional().nullable(),
});

const patchGoalSchema = z.object({
  id: z.string().uuid("Invalid goal ID"),
  title: z.string().min(1).max(300).optional(),
  targetDate: z.string().datetime().optional().nullable().or(z.string().optional().nullable()),
  linkedType: z.string().max(50).optional().nullable(),
  isCompleted: z.boolean().optional(),
});

// GET all goals for the authenticated user
export async function GET() {
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
    const userId = await resolveOwnerDbUserId(owner.user);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
    const userId = await resolveOwnerDbUserId(owner.user);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = createGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, targetDate, linkedType } = parsed.data;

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

// PATCH update a goal (Mutation strictly scoped by id AND userId)
export async function PATCH(request: NextRequest) {
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
    const userId = await resolveOwnerDbUserId(owner.user);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = patchGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id, title, targetDate, linkedType, isCompleted } = parsed.data;

    const updateData: Partial<typeof goals.$inferInsert> = {};
    if (title !== undefined) updateData.title = title;
    if (targetDate !== undefined) updateData.targetDate = targetDate ? new Date(targetDate) : null;
    if (linkedType !== undefined) updateData.linkedType = linkedType || null;
    if (isCompleted !== undefined) updateData.isCompleted = isCompleted;

    // Mutation is directly scoped to userId and id to guarantee tenant isolation
    const updated = await db
      .update(goals)
      .set(updateData)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .returning();

    if (!updated || updated.length === 0) {
      return NextResponse.json({ error: "Goal not found or unauthorized" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error("[Goals PATCH Error]", error);
    return NextResponse.json({ error: "Database error updating goal" }, { status: 500 });
  }
}

// DELETE a goal (Mutation strictly scoped by id AND userId)
export async function DELETE(request: NextRequest) {
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
    const userId = await resolveOwnerDbUserId(owner.user);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Goal ID is required" }, { status: 400 });
    }

    // Mutation is directly scoped to userId and id to prevent cross-tenant deletion
    const deleted = await db
      .delete(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .returning({ id: goals.id });

    if (!deleted || deleted.length === 0) {
      return NextResponse.json({ error: "Goal not found or unauthorized" }, { status: 404 });
    }

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("[Goals DELETE Error]", error);
    return NextResponse.json({ error: "Database error deleting goal" }, { status: 500 });
  }
}
