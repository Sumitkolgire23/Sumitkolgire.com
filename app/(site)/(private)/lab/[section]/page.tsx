import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { checkOwner } from "@/lib/auth";
import { createLabEntry, importResearchEntry } from "@/app/(site)/(private)/lab/actions";
import { ResearchUploadZone } from "@/components/lab/ResearchUploadZone";
import { IdeasKanbanView } from "@/components/lab/IdeasKanbanView";
import { DiaryCalendarView } from "@/components/lab/DiaryCalendarView";
import { BatchResourceImporter } from "@/components/lab/BatchResourceImporter";
import { CollectionsView } from "@/components/lab/CollectionsView";

/* Section metadata */
const SECTION_META: Record<string, {
  label: string; type: string; filters: string[]; emptyText: string; isPublished?: boolean;
}> = {
  diary:     { label: "Daily Diary",  type: "log",       filters: ["All","Log","Reflection","Experiment","Breakthrough"], emptyText: "No diary entries yet." },
  research:  { label: "Research",     type: "research",  filters: ["All","Research","Experiment"], emptyText: "No research notes yet." },
  ideas:     { label: "Ideas Wall",   type: "idea",      filters: ["All","Seed","Sprout","Ripe","Published"], emptyText: "No ideas yet. Plant a seed." },
  reading:   { label: "Reading List", type: "reference", filters: ["All","Reading","Done","Want to read"], emptyText: "Reading list is empty." },
  collections: { label: "Collections", type: "collection", filters: ["All"], emptyText: "No collections yet." },
  published: { label: "Published",    type: "",          filters: ["All","Article","Note","Thread"], emptyText: "Nothing published yet.", isPublished: true },
};

function fmtFull(d: string)  { return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }

async function handleNew(section: string) {
  "use server";
  const result = await createLabEntry(section);
  if ("id" in result) redirect(`/lab/${section}/${result.id}`);
}

export default async function SectionFeedPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ q?: string; filter?: string; ripeness?: string }>;
}) {
  const { section } = await params;
  const { q = "", filter = "", ripeness = "" } = await searchParams;

  const meta = SECTION_META[section];
  if (!meta) notFound();

  const owner = await checkOwner();
  if (!owner.ok) redirect(owner.status === 401 ? "/login" : "/");
  const { supabase } = owner;

  let query = supabase
    .from("lab_entries")
    .select("id, type, mood, title, content, tags, word_count, visibility, created_at, updated_at")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (meta.isPublished) {
    query = query.eq("visibility", "public");
  } else {
    if (section === "diary") {
      if (["log", "reflection", "experiment", "breakthrough"].includes(filter)) {
        query = query.eq("type", filter);
      } else if (filter === "public" || filter === "private") {
        query = query.in("type", ["log", "reflection", "experiment", "breakthrough"]);
        query = query.eq("visibility", filter);
      } else {
        query = query.in("type", ["log", "reflection", "experiment", "breakthrough"]);
      }
    } else {
      query = query.eq("type", meta.type);
    }
  }
  if (q) query = query.ilike("title", `%${q}%`);

  const { data } = await query;
  const entries = data ?? [];

  const newAction = handleNew.bind(null, section);

  /* ── PUBLISHED VIEW ─────────────────────────────────── */
  if (meta.isPublished) {
    const { data: viewData } = await supabase.from("page_views").select("slug, count");
    const viewsMap = new Map(viewData?.map((v) => [v.slug, v.count]) || []);
    const totalViews = viewData?.reduce((acc, row) => acc + (row.count || 0), 0) || 0;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthCount = entries.filter((e) => new Date(e.created_at) >= startOfMonth).length;

    return (
      <div className="lab-main">
        <div className="published-view fade-in">
          <div className="feed-header">
            <div>
              <div className="feed-title">Published</div>
              <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", marginTop: 2 }}>
                {entries.length} public entries
              </div>
            </div>
          </div>
          {/* Stats */}
          <div className="pub-stats">
            {[
              { num: String(entries.length), label: "Published" },
              { num: String(totalViews), label: "Total views" },
              { num: String(thisMonthCount), label: "This month" },
            ].map((s) => (
              <div key={s.label} className="pub-stat">
                <div className="ps-num">{s.num}</div>
                <div className="ps-label">{s.label}</div>
              </div>
            ))}
          </div>
          {/* Filter pills */}
          <div className="filter-pills">
            {meta.filters.map((f) => {
              const fVal = f === "All" ? "" : f.toLowerCase();
              const isActive = filter === fVal || (f === "All" && !filter);
              return (
                <Link
                  key={f}
                  href={`/lab/${section}${fVal ? `?filter=${fVal}` : ""}`}
                  className={`filter-pill${isActive ? " active" : ""}`}
                  prefetch={false}
                >
                  {f}
                </Link>
              );
            })}
          </div>
          {/* Cards */}
          {entries.map((e) => {
            const entryViews = viewsMap.get(e.id) || 0;
            return (
            <Link key={e.id} href={`/lab/${section}/${e.id}`} style={{ textDecoration: "none", display: "block" }}>
              <div className="pub-card">
                <span className="pub-type">{e.type}</span>
                <span className="pub-title">{e.title || "Untitled"}</span>
                <span className="pub-views">
                  {entryViews > 0 ? `${entryViews} views` : `${e.word_count ?? 0}w`}
                </span>
                <span className="pub-edit">Edit ↗</span>
              </div>
            </Link>
            );
          })}
          {entries.length === 0 && (
            <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", textAlign: "center", padding: "3rem 0" }}>{meta.emptyText}</div>
          )}
        </div>
      </div>
    );
  }

  /* ── COLLECTIONS ─────────────────────────────────────── */
  if (section === "collections") {
    return (
      <div className="lab-main">
        <CollectionsView />
      </div>
    );
  }

  /* ── IDEAS WALL ─────────────────────────────────────── */
  if (section === "ideas") {
    return (
      <div className="lab-main">
        <IdeasKanbanView
          entries={entries.map((e) => ({
            ...e,
            title: e.title ?? "",
            tags: (e.tags as string[] | null) ?? null,
          }))}
          section={section}
          ripenessParam={ripeness}
          newAction={newAction}
          emptyText={meta.emptyText}
        />
      </div>
    );
  }

  /* ── READING LIST ────────────────────────────────────── */
  if (section === "reading") {
    const STATUS_TABS = [
      { label: "All", filterVal: "" },
      { label: "Reading", filterVal: "reading" },
      { label: "Done", filterVal: "done" },
      { label: "Want to read", filterVal: "want" },
    ];
    const COVER_EMOJIS = ["📖","📚","📰","🗞️","📄","📝"];
    const filteredEntries = filter
      ? entries.filter((e) => (e.tags as string[] | null)?.includes(filter))
      : entries;

    return (
      <div className="lab-main">
        <div className="reading-view fade-in">
          <div className="feed-header">
            <div>
              <div className="feed-title">Reading List</div>
              <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", marginTop: 2 }}>{filteredEntries.length} items</div>
            </div>
            <div className="feed-controls">
              <form action={newAction}><button type="submit" className="btn btn-primary">+ Add item</button></form>
            </div>
          </div>
          {/* Batch Importer */}
          <details style={{ marginBottom: "20px", border: "1px solid var(--border)", padding: "12px", background: "var(--bg2)", borderRadius: "2px" }}>
            <summary style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text3)", cursor: "pointer", userSelect: "none" }}>
              ▼ BATCH IMPORT URLS
            </summary>
            <div style={{ marginTop: "12px" }}>
              <BatchResourceImporter />
            </div>
          </details>
          {/* Status tabs */}
          <div className="reading-status-tabs">
            {STATUS_TABS.map((tab) => {
              const isActive = filter === tab.filterVal || (tab.filterVal === "" && !filter);
              return (
                <Link
                  key={tab.label}
                  href={`/lab/${section}${tab.filterVal ? `?filter=${tab.filterVal}` : ""}`}
                  className={`rtab${isActive ? " active" : ""}`}
                  prefetch={false}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
          {/* Cards */}
          {filteredEntries.map((e, idx) => {
            const statusTag = (e.tags as string[] | null)?.find((t) => ["reading","done","want"].includes(t));
            const statusClass = statusTag === "done" ? "rs-done" : statusTag === "reading" ? "rs-reading" : "rs-want";
            const statusLabel = statusTag === "done" ? "Done" : statusTag === "reading" ? "Reading" : "Want to read";
            return (
              <Link key={e.id} href={`/lab/${section}/${e.id}`} style={{ textDecoration: "none", display: "block" }}>
                <div className="reading-card">
                  <div className="rc-cover">{COVER_EMOJIS[idx % COVER_EMOJIS.length]}</div>
                  <div className="rc-body">
                    <div className="rc-title">{e.title || "Untitled"}</div>
                    <div className="rc-domain">{fmtFull(e.created_at)}</div>
                  </div>
                  <span className={`rc-status ${statusClass}`}>{statusLabel}</span>
                </div>
              </Link>
            );
          })}
          {filteredEntries.length === 0 && (
            <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", textAlign: "center", padding: "3rem 0" }}>{meta.emptyText}</div>
          )}
        </div>
      </div>
    );
  }

  /* ── RESEARCH ────────────────────────────────────────── */
  if (section === "research") {
    return (
      <div className="lab-main">
        <div className="research-view fade-in">
          <div className="feed-header">
            <div>
              <div className="feed-title">Research</div>
              <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", marginTop: 2 }}>{entries.length} papers & notes</div>
            </div>
            <div className="feed-controls">
              <form action={newAction}><button type="submit" className="btn btn-primary">+ New note</button></form>
            </div>
          </div>
          {/* Upload zone — client component */}
          <ResearchUploadZone onImport={importResearchEntry} />
          {/* Filter pills */}
          <div className="filter-pills">
            {meta.filters.map((f) => {
              const fVal = f === "All" ? "" : f.toLowerCase();
              const isActive = filter === fVal || (f === "All" && !filter);
              return (
                <Link
                  key={f}
                  href={`/lab/${section}${fVal ? `?filter=${fVal}` : ""}`}
                  className={`filter-pill${isActive ? " active" : ""}`}
                  prefetch={false}
                >
                  {f}
                </Link>
              );
            })}
          </div>
          {/* Paper cards */}
          {entries.map((e) => (
            <Link key={e.id} href={`/lab/${section}/${e.id}`} style={{ textDecoration: "none", display: "block" }}>
              <div className="paper-card">
                <div>
                  <div className="pc-title">{e.title || "Untitled"}</div>
                  <div className="pc-authors" style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", marginBottom: 4 }}>
                    {fmtFull(e.created_at)}
                  </div>
                  <div className="pc-venue">
                    <span className="pc-venue-tag">{e.type}</span>
                    {(e.word_count ?? 0) > 0 && <span className="pc-year">{e.word_count}w</span>}
                  </div>
                  {e.content && (
                    <div className="pc-abstract">
                      {String(e.content).replace(/<[^>]*>/g, "").slice(0, 160)}…
                    </div>
                  )}
                </div>
                <div className="pc-actions">
                  <button type="button" className="pc-btn primary">Read ↗</button>
                  <button type="button" className="pc-btn">Annotate</button>
                  <button type="button" className="pc-btn">Breakdown</button>
                </div>
              </div>
            </Link>
          ))}
          {entries.length === 0 && (
            <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", textAlign: "center", padding: "3rem 0" }}>{meta.emptyText}</div>
          )}
        </div>
      </div>
    );
  }

  /* ── DIARY FEED (default) ───────────────────────────── */
  const FILTER_PILLS = ["All", "Log", "Reflection", "Experiment", "Breakthrough", "Private", "Public"];
  return (
    <div className="lab-main">
      <DiaryCalendarView
        entries={entries.map((e) => ({
          ...e,
          title: e.title ?? "",
          content: typeof e.content === "string" ? e.content : JSON.stringify(e.content ?? ""),
          tags: (e.tags as string[] | null) ?? null,
        }))}
        section={section}
        newAction={newAction}
        emptyText={meta.emptyText}
        filterPills={FILTER_PILLS}
        filterParam={filter}
      />
    </div>
  );
}
