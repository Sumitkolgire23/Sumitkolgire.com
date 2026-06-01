"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import LinkExt from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, useRef, useState, useCallback } from "react";
import { Search, Heading2, Heading3, Quote, Code, Minus, Calendar, AlertCircle, EyeOff } from "lucide-react";
import { HeadingFolding, PrivateComment, DragHandleExtension } from "./ScriptoriumExtensions";

interface ScriptoriumEditorProps {
  draftId: string;
  initialTitle?: string;
  initialContent?: string; // JSON string
  onSaveStatusChange: (status: "idle" | "saving" | "saved" | "error") => void;
  onStatsUpdate: (stats: {
    words: number;
    chars: number;
    sentences: number;
    paragraphs: number;
    topWords: { word: string; count: number }[];
  }) => void;
}

const AUTOSAVE_MS = 10000;      // 10s auto-save to drafts
const SNAPSHOT_MS = 30000;      // 30s auto-snapshot version log

export function ScriptoriumEditor({
  draftId,
  initialTitle = "",
  initialContent = "",
  onSaveStatusChange,
  onStatsUpdate,
}: ScriptoriumEditorProps) {
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const snapshotTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showSlash, setShowSlash] = useState(false);
  const [slashSearch, setSlashSearch] = useState("");
  const [slashIndex, setSlashIndex] = useState(0);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  // 1. Tiptap Initialization
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false,
      }),
      HeadingFolding.configure({ levels: [1, 2, 3, 4, 5, 6] }),
      PrivateComment,
      DragHandleExtension,
      Underline,
      LinkExt.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: "Start writing in the Scriptorium. Type '/' for block commands..." }),
    ],
    content: (() => {
      try {
        return initialContent ? JSON.parse(initialContent) : "";
      } catch (e) {
        return initialContent || "";
      }
    })(),
    onUpdate({ editor }) {
      const text = editor.getText();
      
      // Calculate real-time stats
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      const chars = text.length;
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
      
      // Count paragraphs based on text blocks
      const paragraphs = text.split(/\n\n+/).filter(p => p.trim().length > 0).length || 1;

      // Word Frequency Telemetry
      const wordCounts: Record<string, number> = {};
      const cleanWords = text
        .toLowerCase()
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, "")
        .split(/\s+/)
        .filter(w => w.length > 3); // Ignore small words
      
      cleanWords.forEach(w => {
        wordCounts[w] = (wordCounts[w] ?? 0) + 1;
      });

      const topWords = Object.entries(wordCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([word, count]) => ({ word, count }));

      onStatsUpdate({ words, chars, sentences, paragraphs: Math.max(1, paragraphs), topWords });

      // Detect "/" command triggers
      const { selection } = editor.state;
      const { $from } = selection;
      const currentBlockText = $from.parent.textContent;
      const charOffset = $from.parentOffset;
      const lastChar = currentBlockText.charAt(charOffset - 1);

      if (lastChar === "/") {
        // Find selection rect coordinates to position the floating box
        const view = editor.view;
        const start = view.coordsAtPos(selection.from);
        setCoords({ top: start.bottom + window.scrollY, left: start.left + window.scrollX });
        setShowSlash(true);
        setSlashSearch("");
        setSlashIndex(0);
      } else if (showSlash && !currentBlockText.includes("/")) {
        setShowSlash(false);
      }

      // Trigger automatic debounced saves
      triggerAutoSave(editor.getJSON(), words);
    },
  });

  // Watch draftId changes
  useEffect(() => {
    if (editor && draftId) {
      // Clear timers and load new content
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (snapshotTimerRef.current) clearTimeout(snapshotTimerRef.current);

      try {
        const parsed = initialContent ? JSON.parse(initialContent) : "";
        editor.commands.setContent(parsed);
      } catch (e) {
        editor.commands.setContent(initialContent || "");
      }

      if (titleRef.current) {
        titleRef.current.value = initialTitle;
        autoResize(titleRef.current);
      }
    }
  }, [draftId, initialContent, initialTitle, editor]);

  // Clean up timers
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (snapshotTimerRef.current) clearTimeout(snapshotTimerRef.current);
    };
  }, []);

  // 2. Autosave Mechanics
  const triggerAutoSave = useCallback((contentObj: object, wc: number) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    onSaveStatusChange("saving");

    saveTimerRef.current = setTimeout(async () => {
      try {
        const payload = {
          id: draftId,
          title: titleRef.current?.value || "Untitled creative Draft",
          content: JSON.stringify(contentObj),
        };

        const res = await fetch("/api/lab/workspace", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          onSaveStatusChange("saved");
          
          // Trigger snapshot logging on another loop to restrict redundant writes
          triggerSnapshotSave(contentObj);
        } else {
          onSaveStatusChange("error");
        }
      } catch (e) {
        console.error("Auto-save sync error:", e);
        onSaveStatusChange("error");
      }
    }, AUTOSAVE_MS);
  }, [draftId, onSaveStatusChange]);

  // Snapshot log versions
  const triggerSnapshotSave = useCallback((contentObj: object) => {
    if (snapshotTimerRef.current) return; // Wait until cycle expires

    snapshotTimerRef.current = setTimeout(async () => {
      try {
        await fetch("/api/lab/workspace/versions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            draftId,
            content: JSON.stringify(contentObj),
          }),
        });
      } catch (e) {
        console.error("Snapshot error:", e);
      } finally {
        snapshotTimerRef.current = null;
      }
    }, SNAPSHOT_MS);
  }, [draftId]);

  // Slash commands registry
  const commands = [
    { id: "h2", label: "Heading 2", icon: <Heading2 size={12} />, action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
    { id: "h3", label: "Heading 3", icon: <Heading3 size={12} />, action: () => editor?.chain().focus().toggleHeading({ level: 3 }).run() },
    { id: "quote", label: "Blockquote", icon: <Quote size={12} />, action: () => editor?.chain().focus().toggleBlockquote().run() },
    { id: "code", label: "Code Block", icon: <Code size={12} />, action: () => editor?.chain().focus().toggleCodeBlock().run() },
    { id: "private-comment", label: "Private Comment", icon: <EyeOff size={12} />, action: () => (editor?.chain().focus() as any).togglePrivateComment().run() },
    { id: "divider", label: "Brushed Divider", icon: <Minus size={12} />, action: () => editor?.chain().focus().setHorizontalRule().run() },
    { id: "callout-note", label: "Note Callout", icon: <AlertCircle size={12} />, action: () => editor?.chain().focus().insertContent("> [!NOTE]\n> ").run() },
    { id: "callout-warning", label: "Warning Callout", icon: <AlertCircle size={12} style={{ color: "var(--amber)" }} />, action: () => editor?.chain().focus().insertContent("> [!WARNING]\n> ").run() },
    { id: "date", label: "Date Stamp", icon: <Calendar size={12} />, action: () => editor?.chain().focus().insertContent(new Date().toLocaleDateString("en-GB")).run() },
  ];

  const filteredCommands = commands.filter(c => 
    c.label.toLowerCase().includes(slashSearch.toLowerCase())
  );

  const executeCommand = (action: () => void) => {
    // Delete the slash symbol before writing block command
    editor?.chain().focus().deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from }).run();
    action();
    setShowSlash(false);
  };

  const handleSlashKeyDown = (e: React.KeyboardEvent) => {
    if (!showSlash) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSlashIndex(p => (p + 1) % filteredCommands.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSlashIndex(p => (p - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const activeCmd = filteredCommands[slashIndex];
      if (activeCmd) executeCommand(activeCmd.action);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowSlash(false);
    }
  };

  function autoResize(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }

  return (
    <div 
      style={{ display: "flex", flexDirection: "column", height: "100%" }}
      onKeyDown={handleSlashKeyDown}
    >
      <div style={{ flex: 1, overflowY: "auto", scrollbarWidth: "thin", padding: "40px" }}>
        <div style={{ maxWidth: "680px", margin: "0 auto" }}>
          
          {/* TITLE INPUT AREA */}
          <textarea
            ref={titleRef}
            placeholder="Untitled creative Draft"
            defaultValue={initialTitle}
            rows={1}
            aria-label="Draft title input"
            className="editor-title-input"
            onChange={(e) => {
              autoResize(e.target);
              if (editor) triggerAutoSave(editor.getJSON(), editor.getText().split(/\s+/).length);
            }}
            onInput={(e) => autoResize(e.target as HTMLTextAreaElement)}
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
              marginBottom: "24px",
              lineHeight: 1.2,
            }}
          />

          {/* EDITOR BODY CANVAS */}
          <div className="editor-body">
            <EditorContent editor={editor} />
          </div>

        </div>
      </div>

      {/* FLOATING SLASH COMMAND MENU */}
      {showSlash && filteredCommands.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: `${coords.top - 120}px`, // Slight offset above/below
            left: `${coords.left}px`,
            width: "200px",
            background: "var(--bg2)",
            border: "1px solid var(--border)",
            borderRadius: "2px",
            boxShadow: "0 10px 20px rgba(0,0,0,0.4)",
            zIndex: 99999,
            maxHeight: "220px",
            overflowY: "auto",
            padding: "4px 0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", padding: "6px 12px", borderBottom: "1px solid var(--border)" }}>
            <Search size={10} style={{ color: "var(--text4)", marginRight: "6px" }} />
            <input 
              type="text" 
              placeholder="Search..."
              value={slashSearch}
              onChange={(e) => { setSlashSearch(e.target.value); setSlashIndex(0); }}
              style={{
                width: "100%",
                background: "transparent",
                border: "none",
                outline: "none",
                fontSize: "10px",
                fontFamily: "var(--mono)",
                color: "var(--text)",
              }}
            />
          </div>
          
          {filteredCommands.map((cmd, idx) => {
            const active = idx === slashIndex;
            return (
              <div
                key={cmd.id}
                onClick={() => executeCommand(cmd.action)}
                onMouseEnter={() => setSlashIndex(idx)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 14px",
                  cursor: "pointer",
                  background: active ? "rgba(255,255,255,0.02)" : "transparent",
                  transition: "background 0.1s",
                }}
              >
                <span style={{ color: active ? "var(--seal)" : "var(--text3)", marginRight: "10px", display: "flex" }}>
                  {cmd.icon}
                </span>
                <span style={{ fontFamily: "var(--mono)", fontSize: "10px", color: active ? "var(--text)" : "var(--text2)" }}>
                  {cmd.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
