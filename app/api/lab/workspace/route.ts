import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { workspaceDrafts, users } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { createClient } from "@/utils/supabase/server";

export const dynamic = "force-dynamic";

// Helper to authenticate session and fetch local user.id from DB
async function getAuthenticatedUser() {
  const cookieStore = await cookies();
  const supabase = await createClient(cookieStore);
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !user.email) return null;

  // Resolve user.id from our database users table using email
  const dbUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, user.email))
    .limit(1);

  return dbUser[0]?.id || null;
}

// GET all drafts or a single draft
export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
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
    console.error("[Workspace GET Error]", error);
    return NextResponse.json({ error: "Database error fetching drafts" }, { status: 500 });
  }
}

// POST create a new draft
export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { title, content = "{}", type = "free_write", status = "draft" } = (await request.json()) as {
      title?: string;
      content?: string;
      type?: string;
      status?: string;
    };

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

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
    console.error("[Workspace POST Error]", error);
    return NextResponse.json({ error: "Database error creating draft" }, { status: 500 });
  }
}

// PATCH update an existing draft
export async function PATCH(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { id, title, content, type, status } = (await request.json()) as {
      id?: string;
      title?: string;
      content?: string;
      type?: string;
      status?: string;
    };

    if (!id) {
      return NextResponse.json({ error: "Draft ID is required" }, { status: 400 });
    }

    // Verify ownership
    const existing = await db
      .select()
      .from(workspaceDrafts)
      .where(and(eq(workspaceDrafts.id, id), eq(workspaceDrafts.userId, userId)))
      .limit(1);

    if (!existing[0]) {
      return NextResponse.json({ error: "Draft not found or unauthorized" }, { status: 404 });
    }

    const updateData: Partial<typeof workspaceDrafts.$inferInsert> = {
      lastSavedAt: new Date(),
    };
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (type !== undefined) updateData.type = type;
    if (status !== undefined) updateData.status = status;

    const updated = await db
      .update(workspaceDrafts)
      .set(updateData)
      .where(eq(workspaceDrafts.id, id))
      .returning();

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error("[Workspace PATCH Error]", error);
    return NextResponse.json({ error: "Database error updating draft" }, { status: 500 });
  }
}

// DELETE a draft
export async function DELETE(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUser();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Draft ID is required" }, { status: 400 });
    }

    // Verify ownership
    const existing = await db
      .select()
      .from(workspaceDrafts)
      .where(and(eq(workspaceDrafts.id, id), eq(workspaceDrafts.userId, userId)))
      .limit(1);

    if (!existing[0]) {
      return NextResponse.json({ error: "Draft not found or unauthorized" }, { status: 404 });
    }

    await db.delete(workspaceDrafts).where(eq(workspaceDrafts.id, id));

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("[Workspace DELETE Error]", error);
    return NextResponse.json({ error: "Database error deleting draft" }, { status: 500 });
  }
}
