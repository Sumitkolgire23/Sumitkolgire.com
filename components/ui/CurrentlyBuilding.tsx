"use client";

import { useEffect, useState } from "react";

export function CurrentlyBuilding() {
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStatus() {
      try {
        const res = await fetch("/api/site/config?key=currently_building");
        if (res.ok) {
          const data = (await res.json()) as { value?: string };
          if (data.value) {
            setStatus(data.value);
          }
        }
      } catch (err) {
        console.error("Error fetching build status:", err);
      } finally {
        setLoading(false);
      }
    }
    void fetchStatus();
  }, []);

  if (loading) {
    return (
      <div 
        className="currently-building-banner" 
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "10px 24px",
          borderTop: "1px dashed var(--border)",
          borderBottom: "1px dashed var(--border)",
          fontFamily: "var(--mono)",
          fontSize: "10.5px",
          color: "var(--text3)",
          letterSpacing: "0.05em",
          background: "rgba(255, 255, 255, 0.005)",
        }}
      >
        <span className="shimmer-pulse" style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--text4)", marginRight: "10px" }} />
        SYNCING CONTEXT...
      </div>
    );
  }

  if (!status) return null;

  return (
    <div 
      className="currently-building-banner select-none fade-in"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "10px 24px",
        borderTop: "1px dashed var(--border)",
        borderBottom: "1px dashed var(--border)",
        fontFamily: "var(--mono)",
        fontSize: "10.5px",
        color: "var(--text2)",
        letterSpacing: "0.06em",
        background: "rgba(255, 255, 255, 0.008)",
        position: "relative",
        zIndex: 5,
        overflow: "hidden",
      }}
    >
      <div 
        style={{ 
          display: "flex", 
          alignItems: "center", 
          gap: "10px", 
          maxWidth: "100%", 
          whiteSpace: "nowrap", 
          textOverflow: "ellipsis", 
          overflow: "hidden" 
        }}
      >
        <span 
          style={{ 
            width: "6px", 
            height: "6px", 
            borderRadius: "50%", 
            background: "var(--moss)", 
            boxShadow: "0 0 8px var(--moss)",
            display: "inline-block",
            animation: "bannerPulse 2s infinite ease-in-out"
          }} 
          aria-hidden="true"
        />
        <span>
          <span style={{ color: "var(--text4)", marginRight: "4px" }}>→ CURRENTLY BUILDING:</span>
          <span style={{ fontStyle: "italic" }}>{status}</span>
        </span>
      </div>

      <style>{`
        @keyframes bannerPulse {
          0%, 100% { opacity: 0.4; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.15); }
        }
      `}</style>
    </div>
  );
}
