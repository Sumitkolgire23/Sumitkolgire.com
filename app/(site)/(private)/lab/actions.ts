"use server";

import { revalidatePath } from "next/cache";
import { SECTION_TYPE_MAP } from "./constants";
import { checkOwner } from "@/lib/auth";
import { isSafePublicUrl } from "@/app/api/ai/resource-fill/route";

/** Create a blank entry and return its ID */
export async function createLabEntry(section: string): Promise<{ id: string } | { error: string }> {
  try {
    const owner = await checkOwner();
    if (!owner.ok) return { error: "Unauthorized" };
    const { supabase, user } = owner;
    const type = SECTION_TYPE_MAP[section] ?? "log";

    const { data, error } = await supabase
      .from("lab_entries")
      .insert({ user_id: user.id, type, title: "", content: {}, tags: [] })
      .select("id")
      .single();

    if (error || !data) {
      console.error("[createLabEntry]", error?.message);
      return { error: "Failed to create entry." };
    }
    return { id: data.id };
  } catch {
    return { error: "Failed to create entry." };
  }
}

/** Import an external paper (e.g., from arXiv) */
export async function importResearchEntry(payload: {
  title: string;
  url?: string;
  type: "pdf" | "arxiv";
}): Promise<{ id: string } | { error: string }> {
  try {
    const owner = await checkOwner();
    if (!owner.ok) return { error: "Unauthorized" };
    const { supabase, user } = owner;

    const { data, error } = await supabase
      .from("lab_entries")
      .insert({
        user_id: user.id,
        type: "research",
        title: payload.title,
        content: payload.url ? { source_url: payload.url, import_type: payload.type } : { import_type: payload.type },
        tags: [payload.type],
      })
      .select("id")
      .single();

    if (error || !data) {
      console.error("[importResearchEntry]", error?.message);
      return { error: "Failed to import entry." };
    }

    revalidatePath("/lab/research");
    return { id: data.id };
  } catch {
    return { error: "Failed to import entry." };
  }
}

/** Autosave — called from the client editor */
export async function saveLabEntry(
  id: string,
  payload: { title?: string; content?: object; tags?: string[]; wordCount?: number }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const owner = await checkOwner();
    if (!owner.ok) return { ok: false, error: "Unauthorized" };
    const { supabase, user } = owner;

    const update: Record<string, unknown> = {};
    if (payload.title !== undefined) update.title = payload.title;
    if (payload.content !== undefined) update.content = payload.content;
    if (payload.tags !== undefined) update.tags = payload.tags;
    if (payload.wordCount !== undefined) update.word_count = payload.wordCount;

    if (Object.keys(update).length === 0) return { ok: true };

    const { error } = await supabase
      .from("lab_entries")
      .update(update)
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      console.error("[saveLabEntry]", error.message);
      return { ok: false, error: "Failed to save entry" };
    }

    revalidatePath("/lab");
    return { ok: true };
  } catch {
    return { ok: false, error: "Failed to save entry" };
  }
}

/** Update visibility / type / mood / tags from the metadata panel */
export async function updateLabEntryMeta(
  id: string,
  payload: {
    visibility?: string;
    type?: string;
    mood?: string;
    pinned?: boolean;
    tags?: string[];
  }
): Promise<{ ok: boolean }> {
  try {
    const owner = await checkOwner();
    if (!owner.ok) return { ok: false };
    const { supabase, user } = owner;

    const ALLOWED_VISIBILITY = ["private", "public", "unlisted"] as const;
    const ALLOWED_TYPES = ["log", "reflection", "experiment", "breakthrough", "research", "idea", "reference", "decision"] as const;
    const ALLOWED_MOODS = ["stillness", "chaos", "breakthrough", "reflection", ""] as const;

    const safe: Record<string, unknown> = {};

    if (payload.visibility !== undefined) {
      if (!ALLOWED_VISIBILITY.includes(payload.visibility as typeof ALLOWED_VISIBILITY[number])) {
        return { ok: false };
      }
      safe.visibility = payload.visibility;
    }
    if (payload.type !== undefined) {
      if (!ALLOWED_TYPES.includes(payload.type as typeof ALLOWED_TYPES[number])) {
        return { ok: false };
      }
      safe.type = payload.type;
    }
    if (payload.mood !== undefined) {
      if (!ALLOWED_MOODS.includes(payload.mood as typeof ALLOWED_MOODS[number])) {
        return { ok: false };
      }
      safe.mood = payload.mood;
    }
    if (payload.pinned !== undefined) {
      safe.pinned = Boolean(payload.pinned);
    }
    if (payload.tags !== undefined) {
      safe.tags = (Array.isArray(payload.tags) ? payload.tags : [])
        .slice(0, 20)
        .map((t) => String(t).toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 32))
        .filter(Boolean);
    }

    if (Object.keys(safe).length === 0) return { ok: true };

    await supabase
      .from("lab_entries")
      .update(safe)
      .eq("id", id)
      .eq("user_id", user.id);

    revalidatePath("/lab");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** Soft-delete */
export async function deleteLabEntry(id: string): Promise<{ ok: boolean }> {
  try {
    const owner = await checkOwner();
    if (!owner.ok) return { ok: false };
    const { supabase, user } = owner;
    await supabase
      .from("lab_entries")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id);
    revalidatePath("/lab");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/** Ripeness ladder for the Ideas Wall */
const RIPENESS_LADDER = ["seed", "sprout", "ripe", "published"] as const;
type Ripeness = (typeof RIPENESS_LADDER)[number];

export async function promoteIdea(
  id: string,
  currentRipeness: string,
): Promise<{ nextRipeness: Ripeness } | { error: string }> {
  try {
    const owner = await checkOwner();
    if (!owner.ok) return { error: "Unauthorized" };
    const { supabase, user } = owner;

    const currentIdx = RIPENESS_LADDER.indexOf(currentRipeness as Ripeness);
    if (currentIdx === -1 || currentIdx === RIPENESS_LADDER.length - 1) {
      return { error: "Already at max ripeness." };
    }
    const nextRipeness = RIPENESS_LADDER[currentIdx + 1];

    const { data: entry, error: fetchError } = await supabase
      .from("lab_entries")
      .select("tags")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !entry) return { error: "Entry not found." };

    const existingTags: string[] = Array.isArray(entry.tags) ? entry.tags : [];
    const updatedTags = [
      ...existingTags.filter((t) => !RIPENESS_LADDER.includes(t as Ripeness)),
      nextRipeness,
    ];

    const { error: updateError } = await supabase
      .from("lab_entries")
      .update({ tags: updatedTags })
      .eq("id", id)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("[promoteIdea]", updateError.message);
      return { error: "Failed to promote idea." };
    }

    revalidatePath("/lab/ideas");
    return { nextRipeness };
  } catch {
    return { error: "Failed to promote idea." };
  }
}

/** Fetch arXiv metadata server-side to avoid CORS issues */
export async function fetchArxivMetadata(id: string): Promise<{ title: string; url: string; error?: string }> {
  try {
    const owner = await checkOwner();
    if (!owner.ok) return { title: "", url: "", error: "Unauthorized" };

    // Validate arXiv ID format strictly to prevent SSRF / header injection
    const cleanId = id.trim();
    const arxivRegex = /^(\d{4}\.\d{4,5}(v\d+)?|[a-z\-]+(\.[a-z]{2})?\/\d{7})$/i;
    if (!arxivRegex.test(cleanId)) {
      return { title: "", url: "", error: "Invalid arXiv ID format." };
    }

    const res = await fetch(`https://export.arxiv.org/abs/${encodeURIComponent(cleanId)}`, {
      signal: AbortSignal.timeout(6000),
      headers: {
        "User-Agent": "SumitKolgire-Lab/1.0",
      },
    });
    if (!res.ok) throw new Error(`arXiv responded with ${res.status}`);
    const html = await res.text();

    const titleMatch = html.match(/<h1 class="title[^"]*">\s*<span[^>]*>[^<]*<\/span>\s*([\s\S]*?)<\/h1>/i);
    const title = titleMatch ? titleMatch[1].trim() : `arXiv:${cleanId}`;

    return { title, url: `https://arxiv.org/abs/${cleanId}` };
  } catch (error) {
    console.error("[fetchArxivMetadata]", error);
    return { title: "", url: "", error: "Could not fetch arXiv metadata. Check the ID." };
  }
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&lsquo;/g, "‘")
    .replace(/&rsquo;/g, "’")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”");
}

/** Batch import resource/reading references from comma-separated URLs */
export async function importBatchReferences(urlsString: string): Promise<{ count: number; error?: string }> {
  try {
    const owner = await checkOwner();
    if (!owner.ok) return { count: 0, error: "Unauthorized" };
    const { supabase, user } = owner;

    const urls = urlsString
      .split(",")
      .map((url) => url.trim())
      .filter((url) => {
        try {
          new URL(url);
          return isSafePublicUrl(url); // Apply SSRF defense
        } catch {
          return false;
        }
      });

    if (urls.length === 0) {
      return { count: 0, error: "No valid, safe URLs provided." };
    }

    let successCount = 0;

    for (const url of urls) {
      let title = "";
      let description = "";

      try {
        const parsedUrl = new URL(url);
        const domainName = parsedUrl.hostname.replace(/^www\./, "");

        const response = await fetch(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          },
          signal: AbortSignal.timeout(5000),
        });

        if (response.ok) {
          const html = await response.text();
          const snippet = html.slice(0, 100000);

          const titleMatch = snippet.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
          if (titleMatch) {
            title = decodeHtmlEntities(titleMatch[1].trim());
          }

          const descMatch =
            snippet.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i) ||
            snippet.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["']/i) ||
            snippet.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([\s\S]*?)["']/i) ||
            snippet.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+property=["']og:description["']/i);
          if (descMatch) {
            description = decodeHtmlEntities(descMatch[1].trim());
          }
        }

        if (!title) {
          const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
          const lastSegment = pathSegments.pop() || domainName;
          title = lastSegment.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        }
      } catch (e) {
        console.warn(`Scraping failed for ${url}`, e);
        try {
          title = new URL(url).hostname.replace(/^www\./, "");
        } catch {
          title = "Untitled Reference";
        }
      }

      const { error } = await supabase.from("lab_entries").insert({
        user_id: user.id,
        type: "reference",
        title: title || "Untitled Reference",
        content: {
          url,
          description,
          notes: "",
        },
        tags: ["want"],
      });

      if (!error) {
        successCount++;
      } else {
        console.error(`DB insert failed for ${url}:`, error.message);
      }
    }

    revalidatePath("/lab");
    return { count: successCount };
  } catch {
    return { count: 0, error: "Failed to import references." };
  }
}
