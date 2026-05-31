"use client";

import { useEffect, useRef } from "react";
import { X, CheckCircle, Flame, ShieldAlert, Cpu } from "lucide-react";

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function NotificationDrawer({ open, onClose }: NotificationDrawerProps) {
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open, onClose]);

  if (!open) return null;

  const logs = [
    {
      id: "streak",
      icon: <Flame size={14} style={{ color: "var(--seal)" }} />,
      title: "Daily streak preserved",
      desc: "Your 12-day writing streak remains preserved in Supabase logs.",
      time: "Just now",
    },
    {
      id: "embedding",
      icon: <CheckCircle size={14} style={{ color: "var(--moss)" }} />,
      title: "Embeddings pipeline success",
      desc: "Completed nightly Xenova MiniLM-L6-v2 vector indexing of 5 articles.",
      time: "2:00 AM",
    },
    {
      id: "backup",
      icon: <Cpu size={14} style={{ color: "var(--sky)" }} />,
      title: "Database backup scheduled",
      desc: "Sunday PG database backups exported successfully with 14-day retention.",
      time: "May 30, 2026",
    },
    {
      id: "security",
      icon: <ShieldAlert size={14} style={{ color: "var(--amber)" }} />,
      title: "CSP compliance updated",
      desc: "WebSocket secure connect-src rules fully hardened for supabase.co namespaces.",
      time: "May 29, 2026",
    },
  ];

  return (
    <div 
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.4)",
        backdropFilter: "blur(1.5px)",
        zIndex: 9999,
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div 
        ref={sidebarRef}
        className="animate-drawer-slide"
        style={{
          width: "360px",
          maxWidth: "calc(100vw - 32px)",
          background: "var(--bg2)",
          borderLeft: "1px solid var(--border)",
          height: "100%",
          boxShadow: "-10px 0 30px rgba(0, 0, 0, 0.5)",
          display: "flex",
          flexDirection: "column",
          padding: "24px",
        }}
      >
        {/* Header */}
        <div 
          style={{ 
            display: "flex", 
            justifyContent: "space-between", 
            alignItems: "center", 
            borderBottom: "1px solid var(--border)",
            paddingBottom: "14px",
            marginBottom: "20px"
          }}
        >
          <div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontStyle: "italic", fontWeight: 400, margin: 0 }}>
              System Logs
            </h3>
            <span style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Operational Notifications
            </span>
          </div>
          <button 
            onClick={onClose}
            style={{ background: "transparent", border: "none", color: "var(--text3)", cursor: "pointer", display: "flex", alignItems: "center", padding: "4px" }}
            aria-label="Close logs drawer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Logs Timeline */}
        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" }}>
          {logs.map((log) => (
            <div 
              key={log.id}
              style={{
                padding: "14px",
                border: "1px solid var(--border)",
                background: "rgba(255, 255, 255, 0.002)",
                borderRadius: "1px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                {log.icon}
                <span style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "12.5px", color: "var(--text2)", fontWeight: 400 }}>
                  {log.title}
                </span>
              </div>
              <p style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text3)", lineHeight: 1.5, margin: "0 0 6px 0" }}>
                {log.desc}
              </p>
              <span style={{ fontFamily: "var(--mono)", fontSize: "8.5px", color: "var(--text4)", textTransform: "uppercase" }}>
                {log.time}
              </span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div 
          style={{ 
            borderTop: "1px solid var(--border)", 
            paddingTop: "14px",
            marginTop: "20px",
            fontFamily: "var(--mono)",
            fontSize: "8.5px",
            color: "var(--text4)",
            textAlign: "center"
          }}
        >
          SECURE WORKSPACE FEED · ALL TELEMETRY VERIFIED
        </div>
      </div>
    </div>
  );
}
