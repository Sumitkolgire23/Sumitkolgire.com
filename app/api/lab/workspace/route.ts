import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { workspaceDrafts } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { checkOwner, ownerDenied, resolveOwnerDbUserId } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createDraftSchema = z.object({
  title: z.string().min(1, "Title is required").max(300),
  content: z.string().default("{}"),
  type: z.string().max(50).default("free_write"),
  status: z.string().max(50).default("draft"),
});

const patchDraftSchema = z.object({
  id: z.string().uuid("Invalid draft ID"),
  title: z.string().min(1).max(300).optional(),
  content: z.string().optional(),
  type: z.string().max(50).optional(),
  status: z.string().max(50).optional(),
});

// GET all drafts or a single draft scoped to authenticated user
export async function GET(request: NextRequest) {
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
    const userId = await resolveOwnerDbUserId(owner.user);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (id) {
      const draft = await db
        .select()
        .from(workspaceDrafts)
        .where(and(eq(workspaceDrafts.id, id), eq(workspaceDrafts.userId, userId)))
        .limit(1);

      if (!draft[0]) {
        return NextResponse.json({ error: "Draft not found" }, { status: 404 });
      }

      return NextResponse.json(draft[0]);
    }

    // Fetch all drafts sorted by lastSavedAt descending
    const drafts = await db
      .select()
      .from(workspaceDrafts)
      .where(eq(workspaceDrafts.userId, userId))
      .orderBy(desc(workspaceDrafts.lastSavedAt));

    return NextResponse.json(drafts);
  } catch (error) {
    return serverError(error, "lab/workspace:GET");
  }
}

// POST create a new draft
export async function POST(request: NextRequest) {
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
    const userId = await resolveOwnerDbUserId(owner.user);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = createDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, content, type, status } = parsed.data;

    const newDraft = await db
      .insert(workspaceDrafts)
      .values({
        userId,
        title,
        content,
        type,
        status,
        lastSavedAt: new Date(),
      })
      .returning();

    return NextResponse.json(newDraft[0], { status: 201 });
  } catch (error) {
    return serverError(error, "lab/workspace:POST");
  }
}

// PATCH update an existing draft (Mutation strictly scoped by id AND userId)
export async function PATCH(request: NextRequest) {
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
    const userId = await resolveOwnerDbUserId(owner.user);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = patchDraftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { id, title, content, type, status } = parsed.data;

    const updateData: Partial<typeof workspaceDrafts.$inferInsert> = {
      lastSavedAt: new Date(),
    };
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (type !== undefined) updateData.type = type;
    if (status !== undefined) updateData.status = status;

    // Mutation is directly scoped to userId and id to guarantee tenant isolation
    const updated = await db
      .update(workspaceDrafts)
      .set(updateData)
      .where(and(eq(workspaceDrafts.id, id), eq(workspaceDrafts.userId, userId)))
      .returning();

    if (!updated || updated.length === 0) {
      return NextResponse.json({ error: "Draft not found or unauthorized" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    return serverError(error, "lab/workspace:PATCH");
  }
}

// DELETE a draft (Mutation strictly scoped by id AND userId)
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
      return NextResponse.json({ error: "Draft ID is required" }, { status: 400 });
    }

    // Mutation is directly scoped to userId and id to prevent cross-tenant deletion
    const deleted = await db
      .delete(workspaceDrafts)
      .where(and(eq(workspaceDrafts.id, id), eq(workspaceDrafts.userId, userId)))
      .returning({ id: workspaceDrafts.id });

    if (!deleted || deleted.length === 0) {
      return NextResponse.json({ error: "Draft not found or unauthorized" }, { status: 404 });
    }

    return NextResponse.json({ success: true, id });
  } catch (error) {
    return serverError(error, "lab/workspace:DELETE");
  }
}
