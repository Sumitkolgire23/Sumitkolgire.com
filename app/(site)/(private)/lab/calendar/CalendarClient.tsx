"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Calendar, Clock, Edit3, Bookmark, MessageSquare, PenTool, ExternalLink } from "lucide-react";

interface CalendarItem {
  id: string;
  title: string;
  date: string;
  itemType: "scheduled" | "entry";
  type: string; // 'log' | 'reflection' | 'research' | 'idea' | 'reference' | 'article' | 'perspective'
  mood?: string | null;
  status?: string;
}

export default function CalendarClient({ initialItems }: { initialItems: CalendarItem[] }) {
  const [items, setItems] = useState<CalendarItem[]>(initialItems);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedItem, setSelectedItem] = useState<CalendarItem | null>(null);
  const [newDateVal, setNewDateVal] = useState("");
  const [saving, setSaving] = useState(false);

  // Calendar calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
  const lastDayDate = new Date(year, month + 1, 0).getDate();

  const prevLastDayDate = new Date(year, month, 0).getDate();

  // Navigation handlers
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedItem(null);
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedItem(null);
  };

  const monthNames = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
  ];

  // Helper to filter items on a specific date
  const getItemsForDay = (day: number) => {
    return items.filter((item) => {
      const d = new Date(item.date);
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
    });
  };

  const handleItemClick = (e: React.MouseEvent, item: CalendarItem) => {
    e.stopPropagation();
    setSelectedItem(item);
    // Preset date in format YYYY-MM-DD
    const d = new Date(item.date);
    const dateFormatted = d.toISOString().split("T")[0];
    setNewDateVal(dateFormatted);
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !newDateVal) return;

    setSaving(true);
    try {
      const res = await fetch("/api/lab/calendar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedItem.id,
          itemType: selectedItem.itemType,
          newDate: newDateVal,
        }),
      });

      if (!res.ok) throw new Error();

      const updatedItem = await res.json();
      
      // Update local state
      setItems(
        items.map((it) =>
          it.id === selectedItem.id
            ? { ...it, date: newDateVal }
            : it
        )
      );

      setSelectedItem(null);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const getItemBadgeStyle = (item: CalendarItem) => {
    if (item.itemType === "scheduled") {
      return {
        bg: "rgba(224, 169, 109, 0.15)",
        color: "var(--gold)",
        border: "1px solid rgba(224, 169, 109, 0.3)",
      };
    }
    switch (item.type) {
      case "research":
        return {
          bg: "rgba(14, 165, 233, 0.1)",
          color: "var(--sky)",
          border: "1px solid rgba(14, 165, 233, 0.2)",
        };
      case "idea":
        return {
          bg: "rgba(245, 158, 11, 0.1)",
          color: "var(--amber)",
          border: "1px solid rgba(245, 158, 11, 0.2)",
        };
      case "log":
      case "reflection":
      default:
        // Mood based colors for logs
        if (item.mood === "breakthrough") {
          return {
            bg: "rgba(224, 169, 109, 0.15)",
            color: "var(--gold)",
            border: "1px solid rgba(224, 169, 109, 0.3)",
          };
        }
        if (item.mood === "stillness") {
          return {
            bg: "rgba(14, 165, 233, 0.1)",
            color: "var(--sky)",
            border: "1px solid rgba(14, 165, 233, 0.2)",
          };
        }
        return {
          bg: "rgba(16, 185, 129, 0.1)",
          color: "var(--moss)",
          border: "1px solid rgba(16, 185, 129, 0.2)",
        };
    }
  };

  // Build grid blocks
  const blocks = [];

  // Previous month offset
  for (let i = firstDayIndex; i > 0; i--) {
    blocks.push({
      day: prevLastDayDate - i + 1,
      isCurrentMonth: false,
    });
  }

  // Current month days
  for (let i = 1; i <= lastDayDate; i++) {
    blocks.push({
      day: i,
      isCurrentMonth: true,
    });
  }

  // Next month offset padding
  const totalCells = Math.ceil(blocks.length / 7) * 7;
  const nextMonthPadding = totalCells - blocks.length;
  for (let i = 1; i <= nextMonthPadding; i++) {
    blocks.push({
      day: i,
      isCurrentMonth: false,
    });
  }

  const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  return (
    <div className="lab-view fade-in" style={{ padding: "1.5rem" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "2rem",
          borderBottom: "1px solid var(--border)",
          paddingBottom: "1rem",
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.8rem",
              fontWeight: 400,
              color: "var(--text)",
            }}
          >
            Content Calendar
          </h1>
          <p style={{ fontFamily: "var(--mono)", fontSize: "0.68rem", color: "var(--text3)", marginTop: "0.25rem" }}>
            Visualizing scheduled publications and historical diary logs.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            onClick={handlePrevMonth}
            style={{
              background: "none",
              border: "1px solid var(--border)",
              color: "var(--text)",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "4px",
            }}
          >
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontFamily: "var(--mono)", fontSize: "0.85rem", letterSpacing: "0.08em", fontWeight: "bold" }}>
            {monthNames[month]} {year}
          </span>
          <button
            onClick={handleNextMonth}
            style={{
              background: "none",
              border: "1px solid var(--border)",
              color: "var(--text)",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "4px",
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "3fr 1.1fr", gap: "2rem" }}>
        {/* Calendar Month Grid */}
        <div>
          {/* Weekday Labels */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              textAlign: "center",
              marginBottom: "0.5rem",
              borderBottom: "1px solid var(--border)",
              paddingBottom: "0.5rem",
            }}
          >
            {weekdays.map((day) => (
              <span key={day} style={{ fontFamily: "var(--mono)", fontSize: "0.58rem", color: "var(--text3)", letterSpacing: "0.05em" }}>
                {day}
              </span>
            ))}
          </div>

          {/* Grid Blocks */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gridAutoRows: "minmax(100px, auto)",
              borderTop: "1px solid var(--border)",
              borderLeft: "1px solid var(--border)",
            }}
          >
            {blocks.map((block, idx) => {
              const dayItems = block.isCurrentMonth ? getItemsForDay(block.day) : [];
              return (
                <div
                  key={idx}
                  style={{
                    borderRight: "1px solid var(--border)",
                    borderBottom: "1px solid var(--border)",
                    padding: "0.4rem 0.5rem",
                    background: block.isCurrentMonth ? "var(--bg)" : "var(--bg2)",
                    minHeight: "100px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                  }}
                >
                  {/* Day Number */}
                  <span
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: "0.68rem",
                      color: block.isCurrentMonth ? "var(--text2)" : "var(--text4)",
                      marginBottom: "4px",
                      display: "block",
                    }}
                  >
                    {block.day}
                  </span>

                  {/* Day Items badges */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                    {dayItems.map((item) => {
                      const stl = getItemBadgeStyle(item);
                      return (
                        <div
                          key={item.id}
                          onClick={(e) => handleItemClick(e, item)}
                          style={{
                            background: stl.bg,
                            color: stl.color,
                            border: stl.border,
                            fontSize: "0.55rem",
                            fontFamily: "var(--sans)",
                            padding: "2px 4px",
                            borderRadius: "2px",
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            display: "flex",
                            alignItems: "center",
                            gap: "3px",
                            transition: "transform 0.15s ease",
                          }}
                          className="hover:scale-[1.02] hover:opacity-90"
                          title={item.title || "Untitled"}
                        >
                          {item.itemType === "scheduled" ? (
                            <Clock size={8} />
                          ) : item.type === "research" ? (
                            <Bookmark size={8} />
                          ) : (
                            <MessageSquare size={8} />
                          )}
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                            {item.title || "Untitled"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Reschedule Drawer */}
        <div>
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.1rem",
              marginBottom: "1.5rem",
              borderBottom: "1px solid var(--border)",
              paddingBottom: "0.5rem",
            }}
          >
            Milestone Details
          </h2>

          {selectedItem ? (
            <div
              style={{
                background: "var(--bg2)",
                border: "1px solid var(--border)",
                borderRadius: "4px",
                padding: "1.25rem",
              }}
            >
              <div style={{ marginBottom: "1rem" }}>
                <span
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "0.52rem",
                    background: "var(--bg)",
                    border: "1px solid var(--border)",
                    padding: "2px 6px",
                    borderRadius: "2px",
                    color: "var(--seal)",
                    textTransform: "uppercase",
                    fontWeight: "bold",
                  }}
                >
                  {selectedItem.itemType === "scheduled" ? `Scheduled ${selectedItem.type}` : selectedItem.type}
                </span>
                <h3
                  style={{
                    fontFamily: "var(--serif)",
                    fontSize: "1.15rem",
                    color: "var(--text)",
                    marginTop: "0.5rem",
                    lineHeight: 1.3,
                  }}
                >
                  {selectedItem.title || "Untitled"}
                </h3>
              </div>

              <div
                style={{
                  borderTop: "1px dashed var(--border)",
                  borderBottom: "1px dashed var(--border)",
                  padding: "0.75rem 0",
                  marginBottom: "1rem",
                }}
              >
                <div style={{ fontFamily: "var(--mono)", fontSize: "0.58rem", color: "var(--text3)", textTransform: "uppercase" }}>
                  Current Date
                </div>
                <div style={{ fontFamily: "var(--serif)", fontSize: "1rem", color: "var(--text)" }}>
                  {new Date(selectedItem.date).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  }).toUpperCase()}
                </div>
              </div>

              {/* Reschedule Form */}
              <form onSubmit={handleReschedule} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontFamily: "var(--mono)",
                      fontSize: "0.58rem",
                      color: "var(--text3)",
                      textTransform: "uppercase",
                      marginBottom: "4px",
                    }}
                  >
                    Select New Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newDateVal}
                    onChange={(e) => setNewDateVal(e.target.value)}
                    style={{
                      width: "100%",
                      background: "var(--bg)",
                      border: "1px solid var(--border)",
                      borderRadius: "2px",
                      padding: "8px 10px",
                      fontFamily: "var(--mono)",
                      fontSize: "0.8rem",
                      color: "var(--text)",
                      outline: "none",
                    }}
                  />
                </div>

                <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn btn-primary"
                    style={{ flex: 1, padding: "8px" }}
                  >
                    {saving ? "Rescheduling..." : "Save Date"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="btn btn-secondary"
                    style={{ padding: "8px 12px" }}
                  >
                    Cancel
                  </button>
                </div>
              </form>

              {/* Edit/Open links */}
              <div style={{ marginTop: "1rem", display: "flex", gap: "10px" }}>
                {selectedItem.itemType === "entry" && (
                  <a
                    href={`/lab/${selectedItem.type === "research" ? "research" : selectedItem.type === "idea" ? "ideas" : "diary"}/${selectedItem.id}`}
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: "0.58rem",
                      color: "var(--seal)",
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: "2px",
                    }}
                    className="hover:underline"
                  >
                    <Edit3 size={10} /> Edit Entry ↗
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div
              style={{
                border: "1px dashed var(--border)",
                borderRadius: "4px",
                background: "var(--bg2)",
                padding: "2rem 1rem",
                textAlign: "center",
              }}
            >
              <div style={{ fontFamily: "var(--mono)", fontSize: "0.62rem", color: "var(--text3)" }}>
                Click a calendar badge to view details & reschedule.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
