"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { updateLabEntryMeta } from "@/app/(site)/(private)/lab/actions";
import { PromoteButton } from "@/components/lab/PromoteButton";
import { PenTool, LayoutGrid, KanbanSquare } from "lucide-react";

interface IdeaEntry {
  id: string;
  type: string;
  mood: string | null;
  title: string;
  content: any;
  tags: string[] | null;
  word_count: number | null;
  visibility: string;
  created_at: string;
  updated_at: string;
}

interface IdeasKanbanViewProps {
  entries: IdeaEntry[];
  section: string;
  ripenessParam: string;
  newAction: (formData: FormData) => void;
  emptyText: string;
}

const RIPENESS_TABS = [
  { label: "All",         value: "" },
  { label: "Seed 🌱",     value: "seed" },
  { label: "Sprout 🌿",   value: "sprout" },
  { label: "Ripe 🍎",     value: "ripe" },
  { label: "Published ↗", value: "published" },
];

const COLUMNS = [
  { id: "seed", label: "Spark ⚡", color: "var(--sky)" },
  { id: "sprout", label: "Exploring 🌿", color: "var(--amber)" },
  { id: "ripe", label: "Building 🍎", color: "var(--gold)" },
  { id: "published", label: "Shipped 🚀", color: "var(--moss)" },
];

function fmtFull(d: string) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function IdeasKanbanView({
  entries: initialEntries,
  section,
  ripenessParam,
  newAction,
  emptyText,
}: IdeasKanbanViewProps) {
  const [viewMode, setViewMode] = useState<"grid" | "kanban">("grid");
  const [ideas, setIdeas] = useState<IdeaEntry[]>(initialEntries);
  const [isPending, startTransition] = useTransition();

  // Watch entries updates
  if (initialEntries !== ideas && !isPending) {
    setIdeas(initialEntries);
  }

  // Get ripeness for an entry
  const getRipeness = (tags: string[] | null): string => {
    return tags?.find(t => ["seed", "sprout", "ripe", "published"].includes(t)) ?? "seed";
  };

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = async (e: React.DragEvent, targetRipeness: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (!id) return;

    const activeIdea = ideas.find(i => i.id === id);
    if (!activeIdea) return;

    const currentRipeness = getRipeness(activeIdea.tags);
    if (currentRipeness === targetRipeness) return;

    // Optimistically update client UI
    const updatedTags = [
      ...(activeIdea.tags || []).filter(t => !["seed", "sprout", "ripe", "published"].includes(t)),
      targetRipeness
    ];

    setIdeas(prev => prev.map(i => i.id === id ? { ...i, tags: updatedTags } : i));

    // Persist to DB using updateLabEntryMeta Server Action
    startTransition(async () => {
      const res = await updateLabEntryMeta(id, { tags: updatedTags });
      if (!res.ok) {
        // Revert on error
        setIdeas(initialEntries);
      }
    });
  };

  // Filter ideas by selected tab (only applicable in Grid view)
  const filteredIdeas = ripenessParam
    ? ideas.filter(e => e.tags?.includes(ripenessParam))
    : ideas;

  return (
    <div className="ideas-view fade-in">
      <div className="feed-header" style={{ marginBottom: "20px" }}>
        <div>
          <div className="feed-title" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            Ideas Wall
            {/* View Toggle Buttons */}
            <div style={{ display: "flex", gap: "4px", border: "1px solid var(--border)", padding: "2px", borderRadius: "2px", background: "var(--bg3)" }}>
              <button
                onClick={() => setViewMode("grid")}
                title="Grid View"
                style={{
                  background: viewMode === "grid" ? "var(--border)" : "transparent",
                  border: "none",
                  color: "var(--text)",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center"
                }}
              >
                <LayoutGrid size={12} />
              </button>
              <button
                onClick={() => setViewMode("kanban")}
                title="Kanban Board"
                style={{
                  background: viewMode === "kanban" ? "var(--border)" : "transparent",
                  border: "none",
                  color: "var(--text)",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center"
                }}
              >
                <KanbanSquare size={12} />
              </button>
            </div>
          </div>
          <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", marginTop: 2 }}>
            {ideas.length} creative idea{ideas.length !== 1 ? "s" : ""} planted
          </div>
        </div>

        <div className="feed-controls">
          <button type="button" className="random-btn">⚄ Random</button>
        </div>
      </div>

      {/* QUICK CAPTURE FORM */}
      <form action={newAction} style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <input className="quick-input" placeholder="Quick idea capture — press Enter..." name="_quick" required />
        <button type="submit" className="btn btn-primary">→</button>
      </form>

      {/* ── 1. GRID VIEW MODE ──────────────────────────────────────────────────── */}
      {viewMode === "grid" && (
        <>
          {/* Ripeness tabs — URL-driven */}
          <div className="ripeness-tabs" style={{ marginBottom: "20px" }}>
            {RIPENESS_TABS.map((t) => {
              const isActive = ripenessParam === t.value;
              return (
                <Link
                  key={t.value}
                  href={`/lab/ideas${t.value ? `?ripeness=${t.value}` : ""}`}
                  className={`rtab${isActive ? " active" : ""}`}
                  prefetch={false}
                >
                  {t.label}
                </Link>
              );
            })}
          </div>

          <div className="ideas-grid">
            {filteredIdeas.map((e) => {
              const rip = getRipeness(e.tags);
              return (
                <Link key={e.id} href={`/lab/${section}/${e.id}`} style={{ textDecoration: "none" }}>
                  <div className={`idea-card ic-${rip}`}>
                    <div className={`idea-ripeness rip-${rip === "published" ? "pub" : rip}`}>
                      {rip}
                    </div>
                    <div className="idea-text">{e.title || "Untitled"}</div>
                    <div className="idea-footer">
                      <span className="idea-date">{fmtFull(e.created_at)}</span>
                      <PromoteButton id={e.id} initialRipeness={rip} />
                    </div>
                  </div>
                </Link>
              );
            })}
            {filteredIdeas.length === 0 && (
              <div style={{ gridColumn: "1/-1", fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", textAlign: "center", padding: "3rem 0" }}>
                {emptyText}
              </div>
            )}
          </div>
        </>
      )}

      {/* ── 2. KANBAN BOARD VIEW MODE ──────────────────────────────────────────── */}
      {viewMode === "kanban" && (
        <div 
          style={{ 
            display: "grid", 
            gridTemplateColumns: "repeat(4, 1fr)", 
            gap: "16px", 
            overflowX: "auto", 
            paddingBottom: "16px",
            alignItems: "flex-start"
          }}
        >
          {COLUMNS.map((col) => {
            const colIdeas = ideas.filter(i => getRipeness(i.tags) === col.id);
            return (
              <div
                key={col.id}
                onDragOver={e => e.preventDefault()}
                onDrop={e => handleDrop(e, col.id)}
                style={{
                  background: "var(--bg2)",
                  border: "1px solid var(--border)",
                  borderRadius: "2px",
                  padding: "16px",
                  minHeight: "420px",
                  display: "flex",
                  flexDirection: "column"
                }}
              >
                {/* Column header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)", paddingBottom: "10px", marginBottom: "14px" }}>
                  <span style={{ fontFamily: "var(--serif)", fontSize: "11.5px", fontStyle: "italic", color: "var(--text)" }}>{col.label}</span>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "8.5px", background: "var(--bg3)", border: "1px solid var(--border)", padding: "1px 5px", color: "var(--text3)" }}>
                    {colIdeas.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: 1 }}>
                  {colIdeas.map((idea) => (
                    <div
                      key={idea.id}
                      draggable={true}
                      onDragStart={e => handleDragStart(e, idea.id)}
                      style={{ cursor: "grab" }}
                    >
                      <Link href={`/lab/${section}/${idea.id}`} style={{ textDecoration: "none", color: "inherit", display: "block" }}>
                        <div 
                          className={`idea-card ic-${col.id}`}
                          style={{
                            margin: 0,
                            padding: "14px",
                            boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                            transition: "transform 0.15s ease"
                          }}
                          onDragStart={e => e.stopPropagation()} // Prevent bubble triggers
                        >
                          <div style={{ fontSize: "11px", color: "var(--text2)", lineHeight: 1.5, marginBottom: "8px" }}>
                            {idea.title || "Untitled Spark"}
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)" }}>
                              {new Date(idea.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                            </span>
                            <PromoteButton id={idea.id} initialRipeness={col.id} />
                          </div>
                        </div>
                      </Link>
                    </div>
                  ))}
                  
                  {colIdeas.length === 0 && (
                    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", border: "1px dashed var(--border)", padding: "20px", textAlign: "center", minHeight: "80px" }}>
                      <span style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)" }}>DROP SPARKS HERE</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
