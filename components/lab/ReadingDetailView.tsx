"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { saveLabEntry } from "@/app/(site)/(private)/lab/actions";

interface ReadingDetailViewProps {
  entryId: string;
  initialTitle: string;
  initialContent: any; // { url?: string, notes?: string, description?: string }
}

export function ReadingDetailView({ entryId, initialTitle, initialContent }: ReadingDetailViewProps) {
  const [title, setTitle] = useState(initialTitle);
  const [url, setUrl] = useState(initialContent?.url || "");
  const [description, setDescription] = useState(initialContent?.description || "");
  const [notes, setNotes] = useState(initialContent?.notes || "");
  
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerAutoSave = useCallback((updatedTitle: string, updatedUrl: string, updatedNotes: string, updatedDesc: string) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaveStatus("saving");

    saveTimerRef.current = setTimeout(async () => {
      try {
        const res = await saveLabEntry(entryId, {
          title: updatedTitle,
          content: {
            url: updatedUrl,
            notes: updatedNotes,
            description: updatedDesc,
          },
          wordCount: updatedNotes.trim() ? updatedNotes.trim().split(/\s+/).length : 0,
        });
        setSaveStatus(res.ok ? "saved" : "error");
      } catch (err) {
        console.error("Save error:", err);
        setSaveStatus("error");
      }
    }, 1500); // 1.5s debounce
  }, [entryId]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const handleTitleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setTitle(val);
    triggerAutoSave(val, url, notes, description);
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setUrl(val);
    triggerAutoSave(title, val, notes, description);
  };

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNotes(val);
    triggerAutoSave(title, url, val, description);
  };

  const handleDescChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setDescription(val);
    triggerAutoSave(title, url, notes, val);
  };

  const saveLabel =
    saveStatus === "saving" ? "● Saving..." :
    saveStatus === "saved"  ? "● Saved"      :
    saveStatus === "error"  ? "● Error"       : "● Standby";

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", height: "100%", overflowY: "auto" }}>
      {/* Upper Status Toolbar */}
      <div style={{
        display: "flex", alignItems: "center", justifyItems: "center",
        padding: "10px 24px",
        borderBottom: "1px solid var(--border)",
        background: "var(--bg2)",
        flexShrink: 0,
      }}>
        <span style={{ fontFamily: "var(--mono)", fontSize: "9px", letterSpacing: "0.06em", color: "var(--text3)", textTransform: "uppercase" }}>
          Reference Document Manager
        </span>
        <span style={{ marginLeft: "auto", fontFamily: "var(--mono)", fontSize: "10px",
          color: saveStatus === "saved" ? "var(--moss)" : saveStatus === "error" ? "var(--seal)" : "var(--gold)" }}>
          {saveLabel}
        </span>
      </div>

      <div style={{ padding: "32px 40px", maxWidth: 800, margin: "0 auto", width: "100%", display: "flex", flexDirection: "column", gap: "24px" }}>
        
        {/* Title textarea */}
        <div>
          <textarea
            value={title}
            onChange={handleTitleChange}
            placeholder="Untitled Reference"
            rows={1}
            style={{
              width: "100%",
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--text)",
              fontFamily: "var(--serif)",
              fontSize: "2.2rem",
              fontStyle: "italic",
              fontWeight: 400,
              resize: "none",
              lineHeight: 1.2,
            }}
          />
        </div>

        {/* URL Card */}
        <div style={{ border: "1px solid var(--border)", padding: "16px", background: "var(--bg2)", borderRadius: "2px" }}>
          <label style={{ display: "block", fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "6px" }}>
            Source URL
          </label>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <input
              type="text"
              value={url}
              onChange={handleUrlChange}
              placeholder="https://example.com"
              style={{
                flex: 1,
                background: "var(--bg)",
                border: "1px solid var(--border)",
                color: "var(--text)",
                fontFamily: "var(--mono)",
                fontSize: "11px",
                padding: "6px 10px",
                outline: "none"
              }}
            />
            {url && (
              <a href={url} target="_blank" rel="noopener noreferrer" className="btn" style={{ padding: "6px 12px", textDecoration: "none", fontSize: "10px", fontFamily: "var(--mono)", display: "inline-block", background: "rgba(255,255,255,0.02)", border: "1px solid var(--border)", color: "var(--text2)" }}>
                Visit ↗
              </a>
            )}
          </div>
        </div>

        {/* Description Card */}
        <div style={{ border: "1px solid var(--border)", padding: "16px", background: "var(--bg2)", borderRadius: "2px" }}>
          <label style={{ display: "block", fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "6px" }}>
            Reference Metadata / Description
          </label>
          <textarea
            value={description}
            onChange={handleDescChange}
            placeholder="No description scraped yet. Write or edit it here..."
            style={{
              width: "100%",
              height: "60px",
              background: "var(--bg)",
              border: "1px solid var(--border)",
              color: "var(--text2)",
              fontFamily: "var(--sans)",
              fontSize: "11.5px",
              padding: "8px",
              resize: "none",
              outline: "none"
            }}
          />
        </div>

        {/* Freeform Notes/Annotation Area */}
        <div style={{ border: "1px solid var(--border)", padding: "20px", background: "var(--bg2)", borderRadius: "2px", display: "flex", flexDirection: "column", gap: "10px" }}>
          <label style={{ display: "block", fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text2)", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 600 }}>
            📖 Freeform Notes & Annotations
          </label>
          <textarea
            value={notes}
            onChange={handleNotesChange}
            placeholder="Write down your thoughts, annotations, key quotes, and insights for this reference..."
            style={{
              width: "100%",
              height: "250px",
              background: "var(--bg)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              fontFamily: "var(--sans)",
              fontSize: "13px",
              lineHeight: "1.6",
              padding: "12px",
              resize: "vertical",
              outline: "none"
            }}
          />
          <div style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)", textAlign: "right" }}>
            Autosaves automatically back to the database.
          </div>
        </div>

      </div>
    </div>
  );
}
