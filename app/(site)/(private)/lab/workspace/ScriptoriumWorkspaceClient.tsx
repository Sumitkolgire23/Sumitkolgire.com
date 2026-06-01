"use client";

import { useState } from "react";
import { ScriptoriumEditor } from "@/components/lab/ScriptoriumEditor";
import { 
  FileText, Search, PenTool, Trash2, EyeOff, Eye, BarChart2, Download, 
  Copy, Send, Check, Settings, X, BookOpen 
} from "lucide-react";

interface Draft {
  id: string;
  title: string;
  content: string;
  type: string;
  status: string;
  lastSavedAt: string | Date;
}

interface ScriptoriumWorkspaceClientProps {
  initialDrafts: Draft[];
}

export function ScriptoriumWorkspaceClient({ initialDrafts }: ScriptoriumWorkspaceClientProps) {
  const [drafts, setDrafts] = useState<Draft[]>(initialDrafts);
  const [activeId, setActiveId] = useState<string>(initialDrafts[0]?.id || "");
  const [search, setSearch] = useState("");
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [distractionFree, setDistractionFree] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [exportOpen, setExportOpen] = useState(false);
  const [sanityPopup, setSanityPopup] = useState(false);
  
  // Real-time telemetry stats
  const [stats, setStats] = useState({
    words: 0,
    chars: 0,
    sentences: 0,
    paragraphs: 0,
    topWords: [] as { word: string; count: number }[],
  });

  const activeDraft = drafts.find(d => d.id === activeId);

  // 1. Creative Exporter (JSON to Markdown parser)
  const jsonToMarkdown = (node: any): string => {
    if (!node) return "";
    let markdown = "";

    if (node.type === "doc") {
      node.content?.forEach((child: any) => {
        if (child.type === "privateComment") return;
        markdown += jsonToMarkdown(child) + "\n\n";
      });
    } else if (node.type === "privateComment") {
      return "";
    } else if (node.type === "heading") {
      const level = node.attrs?.level || 1;
      const prefix = "#".repeat(level) + " ";
      markdown += prefix + (node.content?.map((c: any) => c.text).join("") || "");
    } else if (node.type === "paragraph") {
      markdown += node.content?.map((c: any) => c.text).join("") || "";
    } else if (node.type === "blockquote") {
      markdown += "> " + (node.content?.map((c: any) => jsonToMarkdown(c)).join("") || "");
    } else if (node.type === "codeBlock") {
      markdown += "```\n" + (node.content?.map((c: any) => c.text).join("") || "") + "\n```";
    } else if (node.type === "horizontalRule") {
      markdown += "---";
    } else {
      markdown += node.content?.map((c: any) => c.text || jsonToMarkdown(c)).join("") || "";
    }
    return markdown.trim();
  };

  // Convert JSON to simple HTML
  const jsonToHtml = (node: any): string => {
    if (!node) return "";
    let html = "";

    if (node.type === "doc") {
      node.content?.forEach((child: any) => {
        if (child.type === "privateComment") return;
        html += jsonToHtml(child);
      });
    } else if (node.type === "privateComment") {
      return "";
    } else if (node.type === "heading") {
      const lvl = node.attrs?.level || 1;
      html += `<h${lvl}>${node.content?.map((c: any) => c.text).join("") || ""}</h${lvl}>`;
    } else if (node.type === "paragraph") {
      html += `<p>${node.content?.map((c: any) => c.text).join("") || ""}</p>`;
    } else if (node.type === "blockquote") {
      html += `<blockquote>${node.content?.map((c: any) => jsonToHtml(c)).join("")}</blockquote>`;
    } else if (node.type === "codeBlock") {
      html += `<pre><code>${node.content?.map((c: any) => c.text).join("") || ""}</code></pre>`;
    } else if (node.type === "horizontalRule") {
      html += "<hr />";
    } else {
      html += node.content?.map((c: any) => c.text || jsonToHtml(c)).join("") || "";
    }
    return html;
  };

  // Actions
  const downloadMarkdown = () => {
    if (!activeDraft) return;
    try {
      const contentJSON = JSON.parse(activeDraft.content);
      const markdown = `# ${activeDraft.title}\n\n` + jsonToMarkdown(contentJSON);
      const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${activeDraft.title.toLowerCase().replace(/\s+/g, "-") || "untitled"}.md`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setExportOpen(false);
    } catch (e) {
      console.error(e);
    }
  };

  const copyHTML = () => {
    if (!activeDraft) return;
    try {
      const contentJSON = JSON.parse(activeDraft.content);
      const html = `<h2>${activeDraft.title}</h2>` + jsonToHtml(contentJSON);
      void navigator.clipboard.writeText(html);
      setExportOpen(false);
    } catch (e) {
      console.error(e);
    }
  };

  const publishToSanity = () => {
    setExportOpen(false);
    setSanityPopup(true);
  };

  // 2. Draft Lifecycle Actions
  const createNewDraft = async () => {
    try {
      const res = await fetch("/api/lab/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Untitled creative Draft",
          content: JSON.stringify({ type: "doc", content: [{ type: "paragraph", content: [] }] }),
          type: "free_write",
          status: "draft",
        }),
      });

      if (res.ok) {
        const newDraft = (await res.json()) as Draft;
        setDrafts(prev => [newDraft, ...prev]);
        setActiveId(newDraft.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteDraft = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (drafts.length <= 1) return; // Must keep at least one

    if (!confirm("Are you sure you want to discard this draft? This will also purge its auto-save versions.")) {
      return;
    }

    try {
      const res = await fetch(`/api/lab/workspace?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setDrafts(prev => prev.filter(d => d.id !== id));
        if (activeId === id) {
          const remaining = drafts.filter(d => d.id !== id);
          if (remaining[0]) setActiveId(remaining[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTitleUpdateInList = (title: string) => {
    setDrafts(prev => prev.map(d => d.id === activeId ? { ...d, title } : d));
  };

  const filteredDrafts = drafts.filter(d => 
    d.title.toLowerCase().includes(search.toLowerCase())
  );

  // Flesch-Kincaid Readability Ease computation
  const calcFleschKincaid = () => {
    if (stats.words === 0 || stats.sentences === 0) return 100;
    // FK approximation: 206.835 - 1.015 * (words/sentences) - 84.6 * (syllables/words)
    // Syllables estimated at roughly 1.45 syllables per English word
    const score = 206.835 - 1.015 * (stats.words / stats.sentences) - 84.6 * 1.45;
    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const getReadabilityLabel = (score: number) => {
    if (score >= 90) return "Very Easy (5th Grade)";
    if (score >= 80) return "Easy (6th Grade)";
    if (score >= 70) return "Fairly Easy (7th Grade)";
    if (score >= 60) return "Standard (8th-9th Grade)";
    if (score >= 50) return "Fairly Difficult (High School)";
    if (score >= 30) return "Difficult (College)";
    return "Very Difficult (Academic)";
  };

  const fkScore = calcFleschKincaid();

  return (
    <div 
      style={{ 
        display: "grid", 
        gridTemplateColumns: distractionFree 
          ? "1fr" 
          : `${showLeft ? "240px" : "0px"} 1fr ${showRight ? "280px" : "0px"}`,
        height: "100%",
        transition: "grid-template-columns 0.3s ease",
        position: "relative",
        overflow: "hidden"
      }}
    >
      {/* ── LEFT DRAWER: EXPLORER SIDEBAR ────────────────────────────────────── */}
      {!distractionFree && showLeft && (
        <div 
          style={{ 
            borderRight: "1px solid var(--border)", 
            background: "var(--bg2)", 
            display: "flex", 
            flexDirection: "column",
            height: "100%",
            zIndex: 10
          }}
        >
          {/* Action button */}
          <div style={{ padding: "16px", borderBottom: "1px solid var(--border)" }}>
            <button 
              onClick={createNewDraft}
              className="btn btn-primary"
              style={{
                width: "100%",
                fontSize: "9.5px",
                fontFamily: "var(--mono)",
                letterSpacing: "0.06em",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                padding: "8px 0"
              }}
            >
              <PenTool size={11} /> NEW CREATIVE DRAFT
            </button>
          </div>

          {/* Search bar */}
          <div style={{ padding: "10px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center" }}>
            <Search size={11} style={{ color: "var(--text3)", marginRight: "6px" }} />
            <input
              type="text"
              placeholder="Search drafts..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                background: "transparent",
                border: "none",
                outline: "none",
                fontSize: "11px",
                fontFamily: "var(--mono)",
                color: "var(--text)",
                width: "100%"
              }}
            />
          </div>

          {/* List items */}
          <div style={{ flex: 1, overflowY: "auto", padding: "8px 0" }}>
            {filteredDrafts.map((d) => {
              const active = d.id === activeId;
              return (
                <div
                  key={d.id}
                  onClick={() => setActiveId(d.id)}
                  style={{
                    padding: "10px 16px",
                    cursor: "pointer",
                    background: active ? "rgba(255,255,255,0.015)" : "transparent",
                    borderLeft: active ? "2px solid var(--seal)" : "2px solid transparent",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    transition: "all .15s"
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div 
                      style={{ 
                        fontSize: "11.5px", 
                        fontWeight: active ? 500 : 400,
                        color: active ? "var(--text)" : "var(--text2)",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                        overflow: "hidden"
                      }}
                    >
                      {d.title || "Untitled Draft"}
                    </div>
                    <div style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", marginTop: "2px" }}>
                      {new Date(d.lastSavedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </div>
                  </div>
                  {drafts.length > 1 && (
                    <button
                      onClick={(e) => deleteDraft(d.id, e)}
                      style={{ background: "transparent", border: "none", color: "var(--text4)", cursor: "pointer", padding: "4px" }}
                      title="Discard draft"
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── CENTRAL VIEWPORT: EDITOR CANVAS ───────────────────────────────────── */}
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        {/* UPPER STATUS TOOLBAR */}
        <div 
          style={{ 
            height: "44px", 
            borderBottom: "1px solid var(--border)", 
            background: "var(--bg2)", 
            display: "flex", 
            alignItems: "center", 
            justifyContent: "space-between",
            padding: "0 24px",
            flexShrink: 0
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {/* Drawers toggler buttons */}
            {!distractionFree && (
              <>
                <button 
                  onClick={() => setShowLeft(!showLeft)}
                  title="Toggle drafts sidebar"
                  style={{ background: "transparent", border: "none", color: "var(--text3)", cursor: "pointer", display: "flex", alignItems: "center" }}
                >
                  <BookOpen size={15} style={{ opacity: showLeft ? 1 : 0.4 }} />
                </button>
                <button 
                  onClick={() => setShowRight(!showRight)}
                  title="Toggle metrics panel"
                  style={{ background: "transparent", border: "none", color: "var(--text3)", cursor: "pointer", display: "flex", alignItems: "center" }}
                >
                  <BarChart2 size={15} style={{ opacity: showRight ? 1 : 0.4 }} />
                </button>
              </>
            )}
            
            {/* Sync Save Tag */}
            <span 
              style={{ 
                fontFamily: "var(--mono)", 
                fontSize: "9px", 
                letterSpacing: "0.06em",
                color: saveStatus === "saved" ? "var(--moss)" : saveStatus === "saving" ? "var(--gold)" : saveStatus === "error" ? "var(--seal)" : "var(--text3)"
              }}
            >
              {saveStatus === "saving" ? "● SAVING..." : saveStatus === "saved" ? "● AUTOSAVED" : saveStatus === "error" ? "● SYNC ERROR" : "● STANDBY"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {/* Distraction free toggle */}
            <button
              onClick={() => setDistractionFree(!distractionFree)}
              title={distractionFree ? "Exit Distraction-Free" : "Enter Distraction-Free"}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text3)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontFamily: "var(--mono)",
                fontSize: "9px",
                letterSpacing: "0.04em"
              }}
            >
              {distractionFree ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>{distractionFree ? "SHOW UI" : "DISTRACTION-FREE"}</span>
            </button>

            {/* Export actions dropdown */}
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setExportOpen(!exportOpen)}
                className="btn btn-primary"
                style={{
                  fontSize: "9.5px",
                  fontFamily: "var(--mono)",
                  padding: "6px 12px",
                  letterSpacing: "0.05em",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                <Download size={11} /> EXPORT FLOW
              </button>

              {exportOpen && (
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "30px",
                    background: "var(--bg2)",
                    border: "1px solid var(--border)",
                    borderRadius: "2px",
                    boxShadow: "0 10px 20px rgba(0,0,0,0.4)",
                    width: "160px",
                    zIndex: 99,
                    padding: "4px 0"
                  }}
                >
                  <button 
                    onClick={downloadMarkdown}
                    className="dropdown-item" 
                    style={{ width: "100%", background: "transparent", border: "none", display: "flex", alignItems: "center", gap: "8px", padding: "10px 14px", color: "var(--text2)", fontFamily: "var(--mono)", fontSize: "10px", cursor: "pointer", textAlign: "left" }}
                  >
                    <Download size={11} /> Markdown (.md)
                  </button>
                  <button 
                    onClick={copyHTML}
                    className="dropdown-item" 
                    style={{ width: "100%", background: "transparent", border: "none", display: "flex", alignItems: "center", gap: "8px", padding: "10px 14px", color: "var(--text2)", fontFamily: "var(--mono)", fontSize: "10px", cursor: "pointer", textAlign: "left" }}
                  >
                    <Copy size={11} /> Copy Body HTML
                  </button>
                  <button 
                    onClick={publishToSanity}
                    className="dropdown-item" 
                    style={{ width: "100%", background: "transparent", border: "none", display: "flex", alignItems: "center", gap: "8px", padding: "10px 14px", color: "var(--text2)", fontFamily: "var(--mono)", fontSize: "10px", cursor: "pointer", textAlign: "left" }}
                  >
                    <Send size={11} /> Publish to Sanity
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* EDITOR COMPONENT CONTAINER */}
        <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
          {activeDraft ? (
            <ScriptoriumEditor
              key={activeDraft.id}
              draftId={activeDraft.id}
              initialTitle={activeDraft.title}
              initialContent={activeDraft.content}
              onSaveStatusChange={setSaveStatus}
              onStatsUpdate={setStats}
            />
          ) : (
            <div style={{ padding: "40px", textAlign: "center", fontFamily: "var(--mono)", color: "var(--text4)" }}>
              INITIALIZING CREATIVE ENVIRONMENT...
            </div>
          )}
        </div>
      </div>

      {/* ── RIGHT DRAWER: WRITING TELEMETRY ANALYTICS ─────────────────────────── */}
      {!distractionFree && showRight && (
        <div 
          style={{ 
            borderLeft: "1px solid var(--border)", 
            background: "var(--bg2)", 
            padding: "24px",
            display: "flex", 
            flexDirection: "column",
            gap: "24px",
            height: "100%",
            zIndex: 10,
            overflowY: "auto"
          }}
        >
          {/* Heading */}
          <div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontStyle: "italic", fontWeight: 400, margin: 0 }}>
              Writing Telemetry
            </h3>
            <span style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", textTransform: "uppercase" }}>
              Scriptorium Analytics
            </span>
          </div>

          {/* Counts */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={{ border: "1px solid var(--border)", padding: "10px", background: "rgba(255,255,255,0.001)" }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)", textTransform: "uppercase" }}>Words</div>
              <div style={{ fontSize: "18px", fontFamily: "var(--serif)", fontStyle: "italic", marginTop: "2px" }}>{stats.words}</div>
            </div>
            <div style={{ border: "1px solid var(--border)", padding: "10px", background: "rgba(255,255,255,0.001)" }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)", textTransform: "uppercase" }}>Chars</div>
              <div style={{ fontSize: "18px", fontFamily: "var(--serif)", fontStyle: "italic", marginTop: "2px" }}>{stats.chars}</div>
            </div>
            <div style={{ border: "1px solid var(--border)", padding: "10px", background: "rgba(255,255,255,0.001)" }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)", textTransform: "uppercase" }}>Sentences</div>
              <div style={{ fontSize: "18px", fontFamily: "var(--serif)", fontStyle: "italic", marginTop: "2px" }}>{stats.sentences}</div>
            </div>
            <div style={{ border: "1px solid var(--border)", padding: "10px", background: "rgba(255,255,255,0.001)" }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)", textTransform: "uppercase" }}>Paragraphs</div>
              <div style={{ fontSize: "18px", fontFamily: "var(--serif)", fontStyle: "italic", marginTop: "2px" }}>{stats.paragraphs}</div>
            </div>
          </div>

          {/* Readability scoring */}
          <div style={{ borderTop: "1px dashed var(--border)", paddingTop: "20px" }}>
            <div style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", textTransform: "uppercase", marginBottom: "8px" }}>
              Readability Score
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
              <span style={{ fontSize: "2rem", fontFamily: "var(--serif)", fontStyle: "italic", color: "var(--gold)" }}>
                {fkScore}
              </span>
              <span style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)" }}>
                / 100 Ease
              </span>
            </div>
            <p style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--text2)", marginTop: "4px", margin: 0 }}>
              Level: {getReadabilityLabel(fkScore)}
            </p>
          </div>

          {/* Reading Time */}
          <div style={{ borderTop: "1px dashed var(--border)", paddingTop: "20px" }}>
            <div style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", textTransform: "uppercase", marginBottom: "6px" }}>
              Pacing Telemetry
            </div>
            <div style={{ fontSize: "11px", color: "var(--text2)" }}>
              Estimated read: <span style={{ fontWeight: 600 }}>{Math.max(1, Math.ceil(stats.words / 200))} min</span> (at 200 WPM)
            </div>
          </div>

          {/* Word Density frequency */}
          <div style={{ borderTop: "1px dashed var(--border)", paddingTop: "20px" }}>
            <div style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", textTransform: "uppercase", marginBottom: "10px" }}>
              High-Frequency density
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {stats.topWords.length > 0 ? (
                stats.topWords.map(({ word, count }) => (
                  <div key={word} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid var(--border)", padding: "6px 10px", background: "rgba(0,0,0,0.01)" }}>
                    <span style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text2)" }}>#{word}</span>
                    <span style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--text4)" }}>{count}x</span>
                  </div>
                ))
              ) : (
                <div style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text4)" }}>
                  Write more words to calculate density.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── SANITY PUBLISHING MODAL POPUP ────────────────────────────────────── */}
      {sanityPopup && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            backdropFilter: "blur(2px)",
            zIndex: 999999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <div
            style={{
              width: "480px",
              background: "var(--bg2)",
              border: "1px solid var(--border)",
              borderRadius: "2px",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.6)",
              display: "flex",
              flexDirection: "column",
              gap: "16px"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)", paddingBottom: "10px" }}>
              <span style={{ fontFamily: "var(--serif)", fontSize: "1.15rem", fontStyle: "italic" }}>
                Sanity Content Pipeline
              </span>
              <button 
                onClick={() => setSanityPopup(false)}
                style={{ background: "transparent", border: "none", color: "var(--text3)", cursor: "pointer", padding: "4px" }}
              >
                <X size={16} />
              </button>
            </div>

            <p style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text3)", lineHeight: 1.6, margin: 0 }}>
              The Scriptorium is in local-workspace mode. Copy this fully parsed MDX string to import directly into Sanity CMS:
            </p>

            <textarea
              readOnly
              value={activeDraft ? `# ${activeDraft.title}\n\n` + jsonToMarkdown(JSON.parse(activeDraft.content)) : ""}
              style={{
                width: "100%",
                height: "120px",
                background: "var(--bg)",
                border: "1px solid var(--border)",
                color: "var(--text2)",
                fontFamily: "var(--mono)",
                fontSize: "9px",
                padding: "10px",
                resize: "none",
                outline: "none"
              }}
            />

            <button
              onClick={() => {
                if (activeDraft) {
                  const mdx = `# ${activeDraft.title}\n\n` + jsonToMarkdown(JSON.parse(activeDraft.content));
                  void navigator.clipboard.writeText(mdx);
                  alert("MDX Copied successfully to clipboard!");
                  setSanityPopup(false);
                }
              }}
              className="btn btn-primary"
              style={{
                fontSize: "10px",
                fontFamily: "var(--mono)",
                padding: "8px 0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px"
              }}
            >
              <Check size={11} /> COPY MDX & FINISH
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
