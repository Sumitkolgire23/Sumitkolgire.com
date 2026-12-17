import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockCheckOwner, mockResolveOwnerDbUserId, mockSupabaseChain, mockDbChain } = vi.hoisted(() => {
  const mockCheckOwner = vi.fn();
  const mockResolveOwnerDbUserId = vi.fn().mockResolvedValue("11111111-1111-4111-8111-111111111111");

  const supabaseQueryResult = {
    data: [{ id: "22222222-2222-4222-8222-222222222222", tags: ["seed"], created_at: "2026-01-01T00:00:00Z" }],
    error: null,
  };
  const mockSupabaseChain = {
    from: vi.fn(),
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
    limit: vi.fn(),
    single: vi.fn().mockResolvedValue({
      data: { id: "22222222-2222-4222-8222-222222222222", tags: ["seed"] },
      error: null,
    }),
    then: (resolve: (v: unknown) => void) => resolve(supabaseQueryResult),
  };
  mockSupabaseChain.from.mockReturnValue(mockSupabaseChain);
  mockSupabaseChain.select.mockReturnValue(mockSupabaseChain);
  mockSupabaseChain.insert.mockReturnValue(mockSupabaseChain);
  mockSupabaseChain.update.mockReturnValue(mockSupabaseChain);
  mockSupabaseChain.delete.mockReturnValue(mockSupabaseChain);
  mockSupabaseChain.eq.mockReturnValue(mockSupabaseChain);
  mockSupabaseChain.order.mockReturnValue(mockSupabaseChain);
  mockSupabaseChain.limit.mockReturnValue(mockSupabaseChain);

  const dbRow = {
    id: "33333333-3333-4333-8333-333333333333",
    collectionId: "33333333-3333-4333-8333-333333333333",
    name: "Test",
    key: "currently_building",
    value: "2026-01-01T00:00:00.000Z",
    createdAt: new Date("2026-01-01T00:00:00Z"),
  };
  const mockDbChain = {
    select: vi.fn(),
    from: vi.fn(),
    where: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn().mockResolvedValue([dbRow]),
    insert: vi.fn(),
    values: vi.fn(),
    update: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
    returning: vi.fn().mockResolvedValue([dbRow]),
    then: (resolve: (v: unknown) => void) => resolve([dbRow]),
  };
  mockDbChain.select.mockReturnValue(mockDbChain);
  mockDbChain.from.mockReturnValue(mockDbChain);
  mockDbChain.where.mockReturnValue(mockDbChain);
  mockDbChain.orderBy.mockReturnValue(mockDbChain);
  mockDbChain.insert.mockReturnValue(mockDbChain);
  mockDbChain.values.mockReturnValue(mockDbChain);
  mockDbChain.update.mockReturnValue(mockDbChain);
  mockDbChain.set.mockReturnValue(mockDbChain);
  mockDbChain.delete.mockReturnValue(mockDbChain);

  return { mockCheckOwner, mockResolveOwnerDbUserId, mockSupabaseChain, mockDbChain };
});

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...actual,
    checkOwner: mockCheckOwner,
    resolveOwnerDbUserId: mockResolveOwnerDbUserId,
  };
});

vi.mock("@/lib/db", () => ({
  db: mockDbChain,
}));

vi.mock("@/lib/rate-limit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/rate-limit")>("@/lib/rate-limit");
  return {
    ...actual,
    checkRateLimit: vi.fn().mockResolvedValue({ success: true, remaining: 10, reset: Date.now() + 60000 }),
  };
});

vi.mock("@/lib/velite", () => ({
  getAllTags: () => ["ai", "systems", "philosophy"],
}));

vi.mock("@/lib/ai-helper", () => ({
  generateDiarySummary: vi.fn().mockResolvedValue("Concise summary."),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/safe-fetch", async () => {
  const actual = await vi.importActual<typeof import("@/lib/safe-fetch")>("@/lib/safe-fetch");
  return {
    ...actual,
    safeFetchHtml: vi.fn().mockResolvedValue({
      finalUrl: "https://example.com",
      html: "<title>Example</title>",
    }),
  };
});

import { PUBLIC_CONFIG_KEYS } from "@/app/api/site/config/route";
import { POST as assistPost } from "@/app/api/ai/assist/route";
import { POST as autotagPost } from "@/app/api/ai/autotag/route";
import { POST as expandIdeaPost } from "@/app/api/ai/expand-idea/route";
import { POST as diarySummaryPost } from "@/app/api/ai/diary-summary/route";
import { POST as resourceFillPost } from "@/app/api/ai/resource-fill/route";
import { POST as readingTimePost } from "@/app/api/ai/reading-time/route";
import { GET as embeddingsHealthGet } from "@/app/api/ai/embeddings/health/route";
import {
  GET as goalsGet,
  POST as goalsPost,
  PATCH as goalsPatch,
  DELETE as goalsDelete,
} from "@/app/api/lab/goals/route";
import {
  GET as workspaceGet,
  POST as workspacePost,
  PATCH as workspacePatch,
  DELETE as workspaceDelete,
} from "@/app/api/lab/workspace/route";
import {
  GET as versionsGet,
  POST as versionsPost,
} from "@/app/api/lab/workspace/versions/route";
import { PATCH as calendarPatch } from "@/app/api/lab/calendar/route";
import {
  GET as collectionsGet,
  POST as collectionsPost,
  DELETE as collectionsDelete,
} from "@/app/api/lab/collections/route";
import { PATCH as siteConfigPatch } from "@/app/api/site/config/route";

import { createIdea } from "@/app/(site)/(private)/ideas/actions";
import { createDiaryEntry } from "@/app/(site)/(private)/lab-diary/actions";
import {
  createLabEntry,
  importResearchEntry,
  saveLabEntry,
  updateLabEntryMeta,
  deleteLabEntry,
  promoteIdea,
  fetchArxivMetadata,
  importBatchReferences,
} from "@/app/(site)/(private)/lab/actions";

const OWNER_USER = {
  id: "auth-owner-uid",
  email: "owner@example.com",
  user_metadata: { full_name: "Sumit Kolgire" },
};

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

type RouteCase = {
  name: string;
  call: () => Promise<Response>;
  successStatuses: number[];
};

const OWNER_ROUTE_CASES: RouteCase[] = [
  {
    name: "POST /api/ai/assist",
    call: () =>
      assistPost(
        new NextRequest("http://localhost/api/ai/assist", {
          method: "POST",
          body: JSON.stringify({ content: "Draft content for review." }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
  {
    name: "POST /api/ai/autotag",
    call: () =>
      autotagPost(
        new NextRequest("http://localhost/api/ai/autotag", {
          method: "POST",
          body: JSON.stringify({ title: "Systems", content: "Notes on AI systems." }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
  {
    name: "POST /api/ai/expand-idea",
    call: () =>
      expandIdeaPost(
        new NextRequest("http://localhost/api/ai/expand-idea", {
          method: "POST",
          body: JSON.stringify({ content: "Minimalist agent architecture" }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
  {
    name: "POST /api/ai/diary-summary",
    call: () =>
      diarySummaryPost(
        new NextRequest("http://localhost/api/ai/diary-summary", {
          method: "POST",
          body: JSON.stringify({ content: "Focused on security hardening today." }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
  {
    name: "POST /api/ai/resource-fill",
    call: () =>
      resourceFillPost(
        new NextRequest("http://localhost/api/ai/resource-fill", {
          method: "POST",
          body: JSON.stringify({ url: "https://example.com" }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
  {
    name: "POST /api/ai/reading-time",
    call: () =>
      readingTimePost(
        new NextRequest("http://localhost/api/ai/reading-time", {
          method: "POST",
          body: JSON.stringify({ wordCount: 400 }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
  {
    name: "GET /api/ai/embeddings/health",
    call: () => embeddingsHealthGet(),
    successStatuses: [200],
  },
  {
    name: "GET /api/lab/goals",
    call: () => goalsGet(),
    successStatuses: [200],
  },
  {
    name: "POST /api/lab/goals",
    call: () =>
      goalsPost(
        new NextRequest("http://localhost/api/lab/goals", {
          method: "POST",
          body: JSON.stringify({ title: "Ship security fixes" }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [201],
  },
  {
    name: "PATCH /api/lab/goals",
    call: () =>
      goalsPatch(
        new NextRequest("http://localhost/api/lab/goals", {
          method: "PATCH",
          body: JSON.stringify({ id: VALID_UUID, isCompleted: true }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
  {
    name: "DELETE /api/lab/goals",
    call: () =>
      goalsDelete(
        new NextRequest(`http://localhost/api/lab/goals?id=${VALID_UUID}`, {
          method: "DELETE",
        })
      ),
    successStatuses: [200],
  },
  {
    name: "GET /api/lab/workspace",
    call: () =>
      workspaceGet(new NextRequest("http://localhost/api/lab/workspace", { method: "GET" })),
    successStatuses: [200],
  },
  {
    name: "POST /api/lab/workspace",
    call: () =>
      workspacePost(
        new NextRequest("http://localhost/api/lab/workspace", {
          method: "POST",
          body: JSON.stringify({ title: "New Draft" }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [201],
  },
  {
    name: "PATCH /api/lab/workspace",
    call: () =>
      workspacePatch(
        new NextRequest("http://localhost/api/lab/workspace", {
          method: "PATCH",
          body: JSON.stringify({ id: VALID_UUID, title: "Updated Draft" }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
  {
    name: "DELETE /api/lab/workspace",
    call: () =>
      workspaceDelete(
        new NextRequest(`http://localhost/api/lab/workspace?id=${VALID_UUID}`, {
          method: "DELETE",
        })
      ),
    successStatuses: [200],
  },
  {
    name: "GET /api/lab/workspace/versions",
    call: () =>
      versionsGet(
        new NextRequest(`http://localhost/api/lab/workspace/versions?draftId=${VALID_UUID}`, {
          method: "GET",
        })
      ),
    successStatuses: [200],
  },
  {
    name: "POST /api/lab/workspace/versions",
    call: () =>
      versionsPost(
        new NextRequest("http://localhost/api/lab/workspace/versions", {
          method: "POST",
          body: JSON.stringify({ draftId: VALID_UUID, content: "{}" }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [201],
  },
  {
    name: "GET /api/lab/collections",
    call: () => collectionsGet(),
    successStatuses: [200],
  },
  {
    name: "POST /api/lab/collections",
    call: () =>
      collectionsPost(
        new NextRequest("http://localhost/api/lab/collections", {
          method: "POST",
          body: JSON.stringify({ name: "Reading Queue" }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [201],
  },
  {
    name: "DELETE /api/lab/collections",
    call: () =>
      collectionsDelete(
        new NextRequest(`http://localhost/api/lab/collections?id=${VALID_UUID}`, {
          method: "DELETE",
        })
      ),
    successStatuses: [200],
  },
  {
    name: "PATCH /api/lab/calendar",
    call: () =>
      calendarPatch(
        new NextRequest("http://localhost/api/lab/calendar", {
          method: "PATCH",
          body: JSON.stringify({
            id: VALID_UUID,
            itemType: "scheduled",
            newDate: "2026-10-17T00:00:00.000Z",
          }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
  {
    name: "PATCH /api/site/config",
    call: () =>
      siteConfigPatch(
        new NextRequest("http://localhost/api/site/config", {
          method: "PATCH",
          body: JSON.stringify({ key: "currently_building", value: "Ryu v0.4" }),
          headers: { "content-type": "application/json" },
        })
      ),
    successStatuses: [200],
  },
];

type ActionCase = {
  name: string;
  call: () => Promise<Record<string, unknown>>;
  assertDenied: (res: Record<string, unknown>) => void;
  assertAllowed: (res: Record<string, unknown>) => void;
};

const makeIdeaForm = () => {
  const fd = new FormData();
  fd.set("content", "Idea seed");
  fd.set("tags", "ai,systems");
  return fd;
};

const makeDiaryForm = () => {
  const fd = new FormData();
  fd.set("content", "Daily reflection entry");
  fd.set("mood", "stillness");
  return fd;
};

const OWNER_ACTION_CASES: ActionCase[] = [
  {
    name: "createIdea",
    call: () => createIdea(undefined, makeIdeaForm()) as Promise<Record<string, unknown>>,
    assertDenied: (res) => expect(res).toEqual({ error: "Unauthorized" }),
    assertAllowed: (res) => expect(res).toEqual({ error: "" }),
  },
  {
    name: "createDiaryEntry",
    call: () => createDiaryEntry(undefined, makeDiaryForm()) as Promise<Record<string, unknown>>,
    assertDenied: (res) => expect(res).toEqual({ error: "Unauthorized" }),
    assertAllowed: (res) => expect(res).toEqual({ error: "" }),
  },
  {
    name: "createLabEntry",
    call: () => createLabEntry("diary") as Promise<Record<string, unknown>>,
    assertDenied: (res) => expect(res).toEqual({ error: "Unauthorized" }),
    assertAllowed: (res) => expect(res.id).toBeTruthy(),
  },
  {
    name: "importResearchEntry",
    call: () =>
      importResearchEntry({ title: "Paper", url: "https://arxiv.org/abs/2401.00001", type: "arxiv" }) as Promise<
        Record<string, unknown>
      >,
    assertDenied: (res) => expect(res).toEqual({ error: "Unauthorized" }),
    assertAllowed: (res) => expect(res.id).toBeTruthy(),
  },
  {
    name: "saveLabEntry",
    call: () => saveLabEntry(VALID_UUID, { title: "Saved" }) as Promise<Record<string, unknown>>,
    assertDenied: (res) => expect(res).toEqual({ ok: false, error: "Unauthorized" }),
    assertAllowed: (res) => expect(res).toEqual({ ok: true }),
  },
  {
    name: "updateLabEntryMeta",
    call: () => updateLabEntryMeta(VALID_UUID, { visibility: "private" }) as Promise<Record<string, unknown>>,
    assertDenied: (res) => expect(res).toEqual({ ok: false }),
    assertAllowed: (res) => expect(res).toEqual({ ok: true }),
  },
  {
    name: "deleteLabEntry",
    call: () => deleteLabEntry(VALID_UUID) as Promise<Record<string, unknown>>,
    assertDenied: (res) => expect(res).toEqual({ ok: false }),
    assertAllowed: (res) => expect(res).toEqual({ ok: true }),
  },
  {
    name: "promoteIdea",
    call: () => promoteIdea(VALID_UUID, "seed") as Promise<Record<string, unknown>>,
    assertDenied: (res) => expect(res).toEqual({ error: "Unauthorized" }),
    assertAllowed: (res) => expect(res).toEqual({ nextRipeness: "sprout" }),
  },
  {
    name: "fetchArxivMetadata",
    call: () => fetchArxivMetadata("2401.00001") as Promise<Record<string, unknown>>,
    assertDenied: (res) => expect(res).toEqual({ title: "", url: "", error: "Unauthorized" }),
    assertAllowed: (res) => expect(res.url).toBe("https://arxiv.org/abs/2401.00001"),
  },
  {
    name: "importBatchReferences",
    call: () => importBatchReferences("https://example.com") as Promise<Record<string, unknown>>,
    assertDenied: (res) => expect(res).toEqual({ count: 0, error: "Unauthorized" }),
    assertAllowed: (res) => expect(res).toEqual({ count: 1 }),
  },
];

describe("Configuration & Access Control Logic", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          '<html><head><title>Example</title></head><body><h1 class="title"><span>Title:</span>Test Paper</h1></body></html>',
          {
            status: 200,
            headers: { "content-type": "text/html" },
          }
        )
      )
    );
  });

  it("whitelists only safe public config keys", () => {
    expect(PUBLIC_CONFIG_KEYS).toContain("currently_building");
    expect(PUBLIC_CONFIG_KEYS).toContain("hero_status");
    expect(PUBLIC_CONFIG_KEYS).toContain("maintenance_mode");

    expect(PUBLIC_CONFIG_KEYS).not.toContain("api_key");
    expect(PUBLIC_CONFIG_KEYS).not.toContain("secret");
    expect(PUBLIC_CONFIG_KEYS).not.toContain("database_url");
  });

  describe.each(OWNER_ROUTE_CASES)("Owner API Route: $name", ({ call, successStatuses }) => {
    it("returns 401 when unauthenticated", async () => {
      mockCheckOwner.mockResolvedValue({ ok: false, status: 401 });
      const res = await call();
      expect(res.status).toBe(401);
    });

    it("returns 403 when authenticated as non-owner", async () => {
      mockCheckOwner.mockResolvedValue({ ok: false, status: 403 });
      const res = await call();
      expect(res.status).toBe(403);
    });

    it("succeeds (and never returns 500) when authenticated as owner", async () => {
      mockCheckOwner.mockResolvedValue({
        ok: true,
        user: OWNER_USER,
        supabase: mockSupabaseChain,
      });
      const res = await call();
      expect(res.status).not.toBe(500);
      expect(successStatuses).toContain(res.status);
    });
  });

  describe.each(OWNER_ACTION_CASES)(
    "Owner Server Action: $name",
    ({ call, assertDenied, assertAllowed }) => {
      it("denies when unauthenticated (401)", async () => {
        mockCheckOwner.mockResolvedValue({ ok: false, status: 401 });
        const res = await call();
        assertDenied(res);
      });

      it("denies when authenticated as non-owner (403)", async () => {
        mockCheckOwner.mockResolvedValue({ ok: false, status: 403 });
        const res = await call();
        assertDenied(res);
      });

      it("succeeds when authenticated as owner", async () => {
        mockCheckOwner.mockResolvedValue({
          ok: true,
          user: OWNER_USER,
          supabase: mockSupabaseChain,
        });
        const res = await call();
        assertAllowed(res);
      });
    }
  );

  it("calendar entry reschedule queries lab_entries using Supabase auth uid, not public.users.id", async () => {
    mockCheckOwner.mockResolvedValue({
      ok: true,
      user: OWNER_USER,
      supabase: mockSupabaseChain,
    });
    const res = await calendarPatch(
      new NextRequest("http://localhost/api/lab/calendar", {
        method: "PATCH",
        body: JSON.stringify({
          id: VALID_UUID,
          itemType: "entry",
          newDate: "2026-10-17T00:00:00.000Z",
        }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(res.status).toBe(200);
    expect(mockSupabaseChain.eq).toHaveBeenCalledWith("user_id", OWNER_USER.id);
    expect(mockSupabaseChain.eq).not.toHaveBeenCalledWith(
      "user_id",
      "11111111-1111-4111-8111-111111111111"
    );
  });
});
