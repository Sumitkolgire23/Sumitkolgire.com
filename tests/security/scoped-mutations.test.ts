import { describe, it, expect } from "vitest";
import { z } from "zod";

describe("Mutation Schema Validation & Type Safety", () => {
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

  const addItemSchema = z.object({
    collectionId: z.string().uuid("Invalid collection ID"),
    itemType: z.enum(["article", "perspective", "project", "diary"]),
    itemSlug: z.string().min(1).max(200),
  });

  it("validates draft creation payload", () => {
    const valid = createDraftSchema.safeParse({ title: "My Research Log" });
    expect(valid.success).toBe(true);

    const empty = createDraftSchema.safeParse({ title: "" });
    expect(empty.success).toBe(false);
  });

  it("rejects non-uuid id in draft updates", () => {
    const invalidId = patchDraftSchema.safeParse({ id: "not-a-uuid", title: "New Title" });
    expect(invalidId.success).toBe(false);

    const validId = patchDraftSchema.safeParse({
      id: "123e4567-e89b-12d3-a456-426614174000",
      title: "Updated Title",
    });
    expect(validId.success).toBe(true);
  });

  it("restricts collection itemType to allowed domain types", () => {
    const valid = addItemSchema.safeParse({
      collectionId: "123e4567-e89b-12d3-a456-426614174000",
      itemType: "article",
      itemSlug: "sample-slug",
    });
    expect(valid.success).toBe(true);

    const invalid = addItemSchema.safeParse({
      collectionId: "123e4567-e89b-12d3-a456-426614174000",
      itemType: "malicious_type",
      itemSlug: "sample-slug",
    });
    expect(invalid.success).toBe(false);
  });
});
