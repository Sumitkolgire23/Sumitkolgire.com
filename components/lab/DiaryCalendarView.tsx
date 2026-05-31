"use client";

import { useState } from "react";
import Link from "next/link";
import { LayoutGrid, Calendar, ChevronLeft, ChevronRight, PenTool } from "lucide-react";

interface DiaryEntry {
  id: string;
  type: string;
  mood: string | null;
  title: string;
  content: string;
  tags: string[] | null;
  word_count: number | null;
  visibility: string;
  created_at: string;
  updated_at: string;
}

interface DiaryCalendarViewProps {
  entries: DiaryEntry[];
  section: string;
  newAction: (formData: FormData) => void;
  emptyText: string;
  filterPills: string[];
  filterParam: string;
}

const TYPE_CLASS: Record<string, string> = {
  log: "t-log", reflection: "t-reflection", experiment: "t-experiment",
  breakthrough: "t-breakthrough", research: "t-research", idea: "t-idea", reference: "t-reference",
};

const MOOD_COLOR: Record<string, string> = {
  stillness: "var(--sky)", chaos: "var(--seal)", breakthrough: "var(--gold)", reflection: "var(--moss)",
};

function fmtDay(d: string)   { return new Date(d).toLocaleDateString("en-US", { day: "numeric" }); }
function fmtMon(d: string)   { return new Date(d).toLocaleDateString("en-US", { month: "short" }).toUpperCase(); }

export function DiaryCalendarView({
  entries,
  section,
  newAction,
  emptyText,
  filterPills,
  filterParam,
}: DiaryCalendarViewProps) {
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Helper: days in current month
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  // Helper: weekday of first day (0-6, Sunday=0)
  const getFirstDayOfWeek = (y: number, m: number) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayOfWeek = getFirstDayOfWeek(year, month);

  // Month navigation
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  // Map entry objects to specific local calendar dates (YYYY-MM-DD)
  const getEntriesForDate = (dateNum: number): DiaryEntry[] => {
    const formattedDateString = `${year}-${String(month + 1).padStart(2, "0")}-${String(dateNum).padStart(2, "0")}`;
    return entries.filter(e => {
      const itemDateStr = new Date(e.created_at).toLocaleDateString("en-CA"); // YYYY-MM-DD
      return itemDateStr === formattedDateString;
    });
  };

  const monthLabel = currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();

  return (
    <div className="feed-view fade-in">
      {/* Header */}
      <div className="feed-header" style={{ marginBottom: "20px" }}>
        <div>
          <div className="feed-title" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            Daily Diary
            {/* View switcher */}
            <div style={{ display: "flex", gap: "4px", border: "1px solid var(--border)", padding: "2px", borderRadius: "2px", background: "var(--bg3)" }}>
              <button
                onClick={() => setViewMode("list")}
                title="List View"
                style={{
                  background: viewMode === "list" ? "var(--border)" : "transparent",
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
                onClick={() => setViewMode("calendar")}
                title="Calendar View"
                style={{
                  background: viewMode === "calendar" ? "var(--border)" : "transparent",
                  border: "none",
                  color: "var(--text)",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center"
                }}
              >
                <Calendar size={12} />
              </button>
            </div>
          </div>
          <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", marginTop: 2 }}>
            {entries.length} entries private workspace
          </div>
        </div>

        <div className="feed-controls">
          <form action={newAction}>
            <button type="submit" className="btn btn-primary" style={{ display: "flex", alignItems: "center", gap: "6px", fontFamily: "var(--mono)", fontSize: "10px", padding: "8px 12px" }}>
              <PenTool size={11} /> + NEW ENTRY
            </button>
          </form>
        </div>
      </div>

      {/* ── 1. LIST VIEW MODE ──────────────────────────────────────────────────── */}
      {viewMode === "list" && (
        <>
          {/* Search bar */}
          <div className="search-wrap" style={{ marginBottom: "18px" }}>
            <span className="search-icon">⌕</span>
            <input className="search-input" placeholder="Search entries..." readOnly />
          </div>

          {/* Filter pills */}
          <div className="filter-pills" style={{ marginBottom: "20px" }}>
            {filterPills.map((f) => {
              const fVal = f === "All" ? "" : f.toLowerCase();
              const isActive = filterParam === fVal || (f === "All" && !filterParam);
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

          {/* List Feed */}
          {entries.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {entries.map((entry) => {
                const typeClass = TYPE_CLASS[entry.type] ?? "t-log";
                const moodDot   = MOOD_COLOR[entry.mood ?? ""] ?? "var(--border2)";
                const excerpt   = entry.content.replace(/<[^>]*>/g, "").slice(0, 120);
                return (
                  <Link key={entry.id} href={`/lab/${section}/${entry.id}`} style={{ textDecoration: "none", display: "block" }}>
                    <div className="entry-card" style={{ transition: "border .2s" }}>
                      <div className="ec-date">
                        <div className="ec-day">{fmtDay(entry.created_at)}</div>
                        <div className="ec-mon">{fmtMon(entry.created_at)}</div>
                      </div>
                      <div>
                        <div className="ec-type-row">
                          <span className={`ec-type ${typeClass}`}>{entry.type}</span>
                          <span className="mood-dot" style={{ background: moodDot }} />
                        </div>
                        <div className="ec-title">{entry.title || "Untitled Reflection"}</div>
                        {excerpt && <div className="ec-excerpt">{excerpt}…</div>}
                        <div className="ec-meta">
                          {(entry.word_count ?? 0) > 0 && <span className="ec-wc">{entry.word_count}w</span>}
                          {(entry.tags as string[] | null)?.length ? (
                            <div className="ec-tags">
                              {(entry.tags as string[]).slice(0, 3).map((t) => (
                                <span key={t} className="ec-tag">#{t}</span>
                              ))}
                            </div>
                          ) : null}
                          <span className={`ec-vis ${entry.visibility === "public" ? "vis-public" : "vis-private"}`}>
                            {entry.visibility === "public" ? "● public" : "○ private"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "5rem 0" }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--text3)", marginBottom: 16 }}>
                {emptyText}
              </div>
            </div>
          )}
        </>
      )}

      {/* ── 2. CALENDAR VIEW MODE ──────────────────────────────────────────────── */}
      {viewMode === "calendar" && (
        <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", padding: "24px", borderRadius: "2px" }}>
          
          {/* Calendar Month Navigation Header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <button 
              onClick={prevMonth}
              style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text)", cursor: "pointer", padding: "6px", display: "flex", alignItems: "center", borderRadius: "2px" }}
            >
              <ChevronLeft size={14} />
            </button>
            
            <span style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--text)", letterSpacing: "0.1em", fontWeight: 600 }}>
              {monthLabel}
            </span>

            <button 
              onClick={nextMonth}
              style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text)", cursor: "pointer", padding: "6px", display: "flex", alignItems: "center", borderRadius: "2px" }}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Weekday Labels Header */}
          <div 
            style={{ 
              display: "grid", 
              gridTemplateColumns: "repeat(7, 1fr)", 
              gap: "6px", 
              textAlign: "center",
              marginBottom: "8px",
              borderBottom: "1px dashed var(--border)",
              paddingBottom: "8px"
            }}
          >
            {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => (
              <span key={day} style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", letterSpacing: "0.06em" }}>
                {day}
              </span>
            ))}
          </div>

          {/* Calendar Grid Cells */}
          <div 
            style={{ 
              display: "grid", 
              gridTemplateColumns: "repeat(7, 1fr)", 
              gap: "6px" 
            }}
          >
            {/* Empty padding blocks for weekday offsets */}
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div 
                key={`empty-${i}`} 
                style={{ 
                  background: "rgba(0,0,0,0.005)", 
                  border: "1px solid transparent",
                  minHeight: "68px", 
                }} 
              />
            ))}

            {/* Days representing actual dates */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateEntries = getEntriesForDate(dayNum);
              const hasEntries = dateEntries.length > 0;

              return (
                <div
                  key={dayNum}
                  style={{
                    background: "var(--bg)",
                    border: "1px solid var(--border)",
                    borderRadius: "1px",
                    padding: "8px",
                    minHeight: "72px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    position: "relative",
                    transition: "all 0.2s"
                  }}
                  className="calendar-cell"
                >
                  {/* Day Date Tag */}
                  <span style={{ fontFamily: "var(--mono)", fontSize: "9px", color: hasEntries ? "var(--text2)" : "var(--text4)" }}>
                    {dayNum}
                  </span>

                  {/* Mood dot trigger */}
                  {hasEntries && (
                    <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginTop: "4px" }}>
                      {dateEntries.map((e) => {
                        const moodColor = MOOD_COLOR[e.mood ?? ""] ?? "var(--text4)";
                        const excerpt = e.content.replace(/<[^>]*>/g, "").slice(0, 60);

                        return (
                          <Link 
                            key={e.id} 
                            href={`/lab/${section}/${e.id}`}
                            style={{ display: "inline-block", position: "relative" }}
                            title={`${e.title || "Untitled"} (${e.mood || "no mood"})`}
                          >
                            <span 
                              style={{ 
                                width: "6px", 
                                height: "6px", 
                                borderRadius: "50%", 
                                background: moodColor,
                                display: "block"
                              }} 
                            />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
