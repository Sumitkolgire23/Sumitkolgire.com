"use client";

import { Printer } from "lucide-react";

export function PrintCvButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print"
      style={{
        fontFamily: "var(--mono)",
        fontSize: "11px",
        color: "var(--text2)",
        background: "var(--bg2)",
        border: "1px solid var(--border2)",
        padding: "9px 16px",
        cursor: "pointer",
        letterSpacing: ".06em",
        display: "inline-flex",
        alignItems: "center",
        gap: "7px",
      }}
    >
      <Printer size={13} />
      Print / Save A4 PDF
    </button>
  );
}
