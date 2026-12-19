"use client";

import { useState } from "react";
import { Check, Copy, Download, ExternalLink } from "lucide-react";

interface PaperActionsProps {
  bibtex: string;
  apaCitation: string;
  pdf?: string;
  externalUrl?: string;
  doi?: string;
}

export function PaperActions({
  bibtex,
  apaCitation,
  pdf,
  externalUrl,
  doi,
}: PaperActionsProps) {
  const [copiedBibtex, setCopiedBibtex] = useState(false);
  const [copiedApa, setCopiedApa] = useState(false);

  const copyText = async (text: string, which: "bibtex" | "apa") => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "bibtex") {
        setCopiedBibtex(true);
        setTimeout(() => setCopiedBibtex(false), 2000);
      } else {
        setCopiedApa(true);
        setTimeout(() => setCopiedApa(false), 2000);
      }
    } catch {
      // Clipboard API unavailable
    }
  };

  const resolvedUrl = doi ? `https://doi.org/${doi}` : externalUrl;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Action buttons */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
        {pdf && (
          <a
            href={pdf}
            download
            style={{
              fontFamily: "var(--mono)",
              fontSize: "11px",
              color: "#fff",
              background: "var(--seal)",
              padding: "8px 16px",
              textDecoration: "none",
              letterSpacing: ".06em",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Download size={13} />
            Download PDF
          </a>
        )}
        {resolvedUrl && (
          <a
            href={resolvedUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontFamily: "var(--mono)",
              fontSize: "11px",
              color: "var(--text2)",
              border: "1px solid var(--border2)",
              padding: "8px 14px",
              textDecoration: "none",
              letterSpacing: ".06em",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <ExternalLink size={13} />
            {doi ? `DOI: ${doi}` : "View on Publisher"}
          </a>
        )}
        <button
          type="button"
          onClick={() => copyText(bibtex, "bibtex")}
          style={{
            fontFamily: "var(--mono)",
            fontSize: "11px",
            color: copiedBibtex ? "#4ade80" : "var(--text2)",
            background: "var(--bg2)",
            border: `1px solid ${copiedBibtex ? "#4ade80" : "var(--border2)"}`,
            padding: "8px 14px",
            cursor: "pointer",
            letterSpacing: ".06em",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          {copiedBibtex ? <Check size={13} /> : <Copy size={13} />}
          {copiedBibtex ? "BibTeX Copied" : "Copy BibTeX"}
        </button>
      </div>

      {/* Cite as (APA) */}
      <div
        style={{
          background: "var(--bg2)",
          border: "1px solid var(--border)",
          padding: "14px 16px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
          <span
            style={{
              fontFamily: "var(--mono)",
              fontSize: "9.5px",
              color: "var(--text3)",
              letterSpacing: ".12em",
              textTransform: "uppercase",
            }}
          >
            Cite as (APA)
          </span>
          <button
            type="button"
            onClick={() => copyText(apaCitation, "apa")}
            style={{
              fontFamily: "var(--mono)",
              fontSize: "10px",
              color: copiedApa ? "#4ade80" : "var(--seal)",
              background: "none",
              border: "none",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              padding: 0,
            }}
          >
            {copiedApa ? <Check size={11} /> : <Copy size={11} />}
            {copiedApa ? "Copied" : "Copy citation"}
          </button>
        </div>
        <p
          style={{
            fontFamily: "var(--sans)",
            fontSize: "13px",
            color: "var(--text2)",
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          {apaCitation}
        </p>
      </div>
    </div>
  );
}
