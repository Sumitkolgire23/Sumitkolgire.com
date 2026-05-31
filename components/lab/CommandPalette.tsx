"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Compass, PenTool, Lightbulb, FileText, BookOpen, Eye, Settings, X } from "lucide-react";

interface CommandItem {
  id: string;
  label: string;
  category: string;
  icon: React.ReactNode;
  action: () => void;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // 1. Toggle command palette via global keyboard listeners (Ctrl+K, ⌘K, /)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // ⌘K or Ctrl+K
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      
      // / key (only when not typing in form inputs)
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        setOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Focus input on open
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setSelectedIndex(0);
      setSearch("");
    }
  }, [open]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const items: CommandItem[] = [
    {
      id: "go-dashboard",
      label: "Go to Lab Dashboard",
      category: "Navigation",
      icon: <Compass size={14} />,
      action: () => { router.push("/lab"); setOpen(false); },
    },
    {
      id: "go-diary",
      label: "Daily Diary logs",
      category: "Navigation",
      icon: <BookOpen size={14} />,
      action: () => { router.push("/lab/diary"); setOpen(false); },
    },
    {
      id: "go-ideas",
      label: "Ideas Wall",
      category: "Navigation",
      icon: <Lightbulb size={14} />,
      action: () => { router.push("/lab/ideas"); setOpen(false); },
    },
    {
      id: "go-research",
      label: "Research Archives",
      category: "Navigation",
      icon: <FileText size={14} />,
      action: () => { router.push("/lab/research"); setOpen(false); },
    },
    {
      id: "go-reading",
      label: "Reading List references",
      category: "Navigation",
      icon: <FileText size={14} />,
      action: () => { router.push("/lab/reading"); setOpen(false); },
    },
    {
      id: "write-diary",
      label: "New Diary entry",
      category: "Quick Actions",
      icon: <PenTool size={14} />,
      action: () => { router.push("/lab/diary/new"); setOpen(false); },
    },
    {
      id: "seed-idea",
      label: "Seed new Idea",
      category: "Quick Actions",
      icon: <Lightbulb size={14} />,
      action: () => { router.push("/lab/ideas/new"); setOpen(false); },
    },
    {
      id: "toggle-sepia",
      label: "Toggle Sepia Mode",
      category: "Controls",
      icon: <Eye size={14} />,
      action: () => {
        // Dispatch 'P' keypress event globally to trigger Sepia Mode
        const event = new KeyboardEvent("keydown", { key: "p", keyCode: 80, bubbles: true });
        window.dispatchEvent(event);
        setOpen(false);
      },
    },
    {
      id: "toggle-focus",
      label: "Toggle Focus Spotlight Mode",
      category: "Controls",
      icon: <Settings size={14} />,
      action: () => {
        // Dispatch 'F' keypress event globally to trigger Focus Mode
        const event = new KeyboardEvent("keydown", { key: "f", keyCode: 70, bubbles: true });
        window.dispatchEvent(event);
        setOpen(false);
      },
    },
  ];

  // Filter items by search
  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(search.toLowerCase()) ||
    item.category.toLowerCase().includes(search.toLowerCase())
  );

  // Handle keyboard list navigations
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const active = filtered[selectedIndex];
      if (active) active.action();
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  if (!open) return null;

  return (
    <div 
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.7)",
        backdropFilter: "blur(2px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: "15vh",
      }}
    >
      <div 
        ref={modalRef}
        style={{
          width: "520px",
          maxWidth: "calc(100vw - 32px)",
          background: "var(--bg2)",
          border: "1px solid var(--border)",
          borderRadius: "2px",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.6)",
          display: "flex",
          flexDirection: "column",
          maxHeight: "380px",
        }}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input bar */}
        <div 
          style={{ 
            display: "flex", 
            alignItems: "center", 
            padding: "14px 16px", 
            borderBottom: "1px solid var(--border)" 
          }}
        >
          <Search size={14} style={{ color: "var(--text3)", marginRight: "10px" }} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search workspace..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setSelectedIndex(0); }}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--text)",
              fontFamily: "var(--mono)",
              fontSize: "12px",
            }}
          />
          <button 
            onClick={() => setOpen(false)}
            style={{ background: "transparent", border: "none", color: "var(--text4)", cursor: "pointer", display: "flex", alignItems: "center", padding: 0 }}
            aria-label="Close modal"
          >
            <X size={14} />
          </button>
        </div>

        {/* Command list items */}
        <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }}>
          {filtered.length > 0 ? (
            filtered.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "10px 18px",
                    cursor: "pointer",
                    background: active ? "rgba(255, 255, 255, 0.02)" : "transparent",
                    transition: "background .15s ease",
                  }}
                >
                  <span 
                    style={{ 
                      color: active ? "var(--seal)" : "var(--text3)", 
                      marginRight: "12px",
                      display: "flex",
                      alignItems: "center"
                    }}
                  >
                    {item.icon}
                  </span>
                  
                  <span 
                    style={{ 
                      flex: 1,
                      fontFamily: "var(--mono)",
                      fontSize: "11px",
                      color: active ? "var(--text)" : "var(--text2)",
                    }}
                  >
                    {item.label}
                  </span>

                  <span 
                    style={{ 
                      fontFamily: "var(--mono)",
                      fontSize: "8.5px",
                      color: "var(--text4)",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      border: "1px solid var(--border)",
                      padding: "1px 6px",
                      borderRadius: "1px",
                      background: "rgba(255,255,255,0.001)"
                    }}
                  >
                    {item.category}
                  </span>
                </div>
              );
            })
          ) : (
            <div style={{ padding: "24px", textAlign: "center", fontFamily: "var(--mono)", fontSize: "10.5px", color: "var(--text4)" }}>
              No commands matched your query.
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div 
          style={{ 
            padding: "8px 16px", 
            borderTop: "1px solid var(--border)", 
            display: "flex", 
            justifyContent: "space-between",
            fontFamily: "var(--mono)",
            fontSize: "8.5px",
            color: "var(--text4)"
          }}
        >
          <span>↑↓ to navigate · enter to select</span>
          <span>esc to close · / to open</span>
        </div>
      </div>
    </div>
  );
}
