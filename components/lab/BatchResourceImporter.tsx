"use client";

import { useState, useTransition } from "react";
import { importBatchReferences } from "@/app/(site)/(private)/lab/actions";

export function BatchResourceImporter() {
  const [urls, setUrls] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [statusMsg, setStatusMsg] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = urls.trim();
    if (!raw) return;

    startTransition(async () => {
      setStatus("loading");
      setStatusMsg("Scraping page metadata and importing to reading list...");
      try {
        const res = await importBatchReferences(raw);
        if (res.error) {
          setStatus("error");
          setStatusMsg(res.error);
        } else {
          setStatus("success");
          setStatusMsg(`Successfully imported ${res.count} reference(s).`);
          setUrls("");
        }
      } catch (err: any) {
        setStatus("error");
        setStatusMsg(err.message || "An unexpected error occurred.");
      }
    });
  };

  const statusColors = {
    idle: "var(--text3)",
    loading: "var(--gold)",
    success: "var(--moss)",
    error: "var(--seal)",
  };

  return (
    <div style={{ border: "1px solid var(--border)", padding: "16px", background: "var(--bg2)", borderRadius: "2px", marginBottom: "20px" }}>
      <h4 style={{ fontFamily: "var(--mono)", fontSize: "10px", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 8px 0", color: "var(--text2)" }}>
        Batch URL Importer
      </h4>
      <p style={{ fontFamily: "var(--sans)", fontSize: "11px", color: "var(--text3)", margin: "0 0 12px 0", lineHeight: 1.4 }}>
        Paste one or more URLs (separated by commas). We will scrape title and description metadata and append them as new items in your reading list.
      </p>
      
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <textarea
          style={{
            width: "100%",
            height: "80px",
            background: "var(--bg)",
            border: "1px solid var(--border)",
            borderRadius: "2px",
            color: "var(--text)",
            fontFamily: "var(--mono)",
            fontSize: "11px",
            padding: "8px",
            resize: "vertical",
            outline: "none"
          }}
          placeholder="https://example1.com, https://example2.com/blog-post"
          value={urls}
          onChange={(e) => setUrls(e.target.value)}
          disabled={isPending}
        />
        
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: statusColors[status] }}>
            {statusMsg}
          </span>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isPending || !urls.trim()}
            style={{ padding: "6px 16px", fontSize: "10px", fontFamily: "var(--mono)" }}
          >
            {isPending ? "Importing..." : "Run Batch Import ↗"}
          </button>
        </div>
      </form>
    </div>
  );
}
