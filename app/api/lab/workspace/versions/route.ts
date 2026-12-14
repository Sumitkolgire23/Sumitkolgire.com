import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { workspaceDrafts, draftVersions } from "@/db/schema";
import { eq, and, desc, asc, inArray } from "drizzle-orm";
import { checkOwner, ownerDenied, resolveOwnerDbUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET all versions for a draft (sorted by newest first)
export async function GET(request: NextRequest) {
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
    const userId = await resolveOwnerDbUserId(owner.user);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const draftId = searchParams.get("draftId");

    if (!draftId) {
      return NextResponse.json({ error: "Draft ID is required" }, { status: 400 });
    }

    // Verify ownership of the draft
    const draft = await db
      .select()
      .from(workspaceDrafts)
      .where(and(eq(workspaceDrafts.id, draftId), eq(workspaceDrafts.userId, userId)))
      .limit(1);

    if (!draft[0]) {
      return NextResponse.json({ error: "Draft not found or unauthorized" }, { status: 404 });
    }

    // Fetch last 5 versions ordered by newest first
    const versions = await db
      .select()
      .from(draftVersions)
      .where(eq(draftVersions.draftId, draftId))
      .orderBy(desc(draftVersions.createdAt))
      .limit(5);

    return NextResponse.json(versions);
  } catch (error) {
    console.error("[Versions GET Error]", error);
    return NextResponse.json({ error: "Database error fetching versions" }, { status: 500 });
  }
}

// POST append a new version snapshot, enforcing max 5 versions limit
export async function POST(request: NextRequest) {
  const owner = await checkOwner();
  if (!owner.ok) return ownerDenied(owner)!;

  try {
    const userId = await resolveOwnerDbUserId(owner.user);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { draftId, content } = (await request.json()) as {
      draftId?: string;
      content?: string;
    };

    if (!draftId || !content) {
      return NextResponse.json({ error: "Draft ID and content are required" }, { status: 400 });
    }

    // Verify ownership of the draft
    const draft = await db
      .select()
      .from(workspaceDrafts)
      .where(and(eq(workspaceDrafts.id, draftId), eq(workspaceDrafts.userId, userId)))
      .limit(1);

    if (!draft[0]) {
      return NextResponse.json({ error: "Draft not found or unauthorized" }, { status: 404 });
    }

    // 1. Insert new version
    const newVersion = await db
      .insert(draftVersions)
      .values({
        draftId,
        content,
      })
      .returning();

    // 2. Query all current versions sorted by oldest first
    const allVersions = await db
      .select({ id: draftVersions.id })
      .from(draftVersions)
      .where(eq(draftVersions.draftId, draftId))
      .orderBy(asc(draftVersions.createdAt));

    // 3. Keep only the last 5, deleting older ones
    if (allVersions.length > 5) {
      const surplus = allVersions.slice(0, allVersions.length - 5);
      const surplusIds = surplus.map(v => v.id);
      
      if (surplusIds.length > 0) {
        await db.delete(draftVersions).where(inArray(draftVersions.id, surplusIds));
      }
    }

    return NextResponse.json(newVersion[0], { status: 201 });
  } catch (error) {
    console.error("[Versions POST Error]", error);
    return NextResponse.json({ error: "Database error saving version" }, { status: 500 });
  }
}
