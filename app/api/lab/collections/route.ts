import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { collections, collectionItems } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { checkOwner, ownerDenied } from "@/lib/auth";
import { serverError } from "@/lib/http";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createCollectionSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional().nullable(),
});

const addItemSchema = z.object({
  collectionId: z.string().uuid("Invalid collection ID"),
  itemType: z.enum(["article", "perspective", "project", "diary"]),
  itemSlug: z.string().min(1).max(200),
});

// GET all collections and their items (Protected: Owner only)
export async function GET() {
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;

  try {

    const allCollections = await db
      .select()
      .from(collections)
      .orderBy(collections.name);

    const items = await db
      .select()
      .from(collectionItems);

    const collectionsWithItems = allCollections.map(col => ({
      ...col,
      items: items.filter(item => item.collectionId === col.id),
    }));

    return NextResponse.json(collectionsWithItems);
  } catch (error) {
    return serverError(error, "lab/collections:GET");
  }
}

// POST a new collection or add an item to a collection (Protected: Owner only)
export async function POST(request: NextRequest) {
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;

  try {

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    // Check if adding an item or creating a collection
    if ("collectionId" in body) {
      const parsedItem = addItemSchema.safeParse(body);
      if (!parsedItem.success) {
        return NextResponse.json(
          { error: "Invalid item payload", issues: parsedItem.error.flatten() },
          { status: 400 }
        );
      }

      const { collectionId, itemType, itemSlug } = parsedItem.data;

      // Verify collection exists
      const targetCol = await db
        .select({ id: collections.id })
        .from(collections)
        .where(eq(collections.id, collectionId))
        .limit(1);

      if (!targetCol[0]) {
        return NextResponse.json({ error: "Collection not found" }, { status: 404 });
      }

      // Check if item already exists in this collection
      const existing = await db
        .select()
        .from(collectionItems)
        .where(
          and(
            eq(collectionItems.collectionId, collectionId),
            eq(collectionItems.itemSlug, itemSlug)
          )
        )
        .limit(1);

      if (existing[0]) {
        return NextResponse.json({ error: "Item already in collection" }, { status: 400 });
      }

      const newItem = await db
        .insert(collectionItems)
        .values({
          collectionId,
          itemType,
          itemSlug,
        })
        .returning();

      return NextResponse.json(newItem[0], { status: 201 });
    } else {
      const parsedCol = createCollectionSchema.safeParse(body);
      if (!parsedCol.success) {
        return NextResponse.json(
          { error: "Invalid collection payload", issues: parsedCol.error.flatten() },
          { status: 400 }
        );
      }

      const { name, description } = parsedCol.data;

      const newCollection = await db
        .insert(collections)
        .values({
          name,
          description: description || null,
        })
        .returning();

      return NextResponse.json(newCollection[0], { status: 201 });
    }
  } catch (error) {
    return serverError(error, "lab/collections:POST");
  }
}

// DELETE a collection or remove an item from a collection (Protected: Owner only)
export async function DELETE(request: NextRequest) {
  const owner = await checkOwner();
  const denied = ownerDenied(owner);
  if (denied) return denied;

  try {

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id"); // Collection ID
    const itemId = searchParams.get("itemId"); // Collection Item ID

    if (itemId) {
      if (!z.string().uuid().safeParse(itemId).success) {
        return NextResponse.json({ error: "Invalid item ID" }, { status: 400 });
      }
      const deleted = await db
        .delete(collectionItems)
        .where(eq(collectionItems.id, itemId))
        .returning({ id: collectionItems.id });

      if (!deleted[0]) {
        return NextResponse.json({ error: "Item not found" }, { status: 404 });
      }

      return NextResponse.json({ success: true, itemId });
    }

    if (id) {
      if (!z.string().uuid().safeParse(id).success) {
        return NextResponse.json({ error: "Invalid collection ID" }, { status: 400 });
      }
      const deleted = await db
        .delete(collections)
        .where(eq(collections.id, id))
        .returning({ id: collections.id });

      if (!deleted[0]) {
        return NextResponse.json({ error: "Collection not found" }, { status: 404 });
      }

      return NextResponse.json({ success: true, id });
    }

    return NextResponse.json({ error: "Missing parameter: id or itemId required" }, { status: 400 });
  } catch (error) {
    return serverError(error, "lab/collections:DELETE");
  }
}
