"use client";

import { useEffect, useState } from "react";
import { GitBranch, GitCommit, RefreshCw, Terminal, CheckCircle2, ChevronRight, User } from "lucide-react";

interface Commit {
  sha: string;
  message: string;
  date: string;
  author: {
    name: string;
    avatar: string;
    username: string;
  };
  url: string;
}

export default function LabChangelogPage() {
  const [commits, setCommits] = useState<Commit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchCommits = async () => {
    try {
      const res = await fetch("/api/github/commits");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCommits(data);
    } catch (err) {
      console.error("Failed to load commits.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCommits();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchCommits();
  };

  const getClassification = (message: string) => {
    const msg = message.toLowerCase();
    if (msg.startsWith("feat:") || msg.startsWith("add:") || msg.startsWith("wabi:") || msg.startsWith("ui:")) {
      return { label: "Feature", color: "var(--sky)", bg: "rgba(14, 165, 233, 0.1)" };
    }
    if (msg.startsWith("fix:") || msg.startsWith("bug:") || msg.startsWith("patch:")) {
      return { label: "Fix", color: "var(--moss)", bg: "rgba(16, 185, 129, 0.1)" };
    }
    if (msg.startsWith("refactor:") || msg.startsWith("clean:") || msg.startsWith("perf:") || msg.startsWith("docs:")) {
      return { label: "Refactor", color: "var(--amber)", bg: "rgba(245, 158, 11, 0.1)" };
    }
    return { label: "Core", color: "var(--text3)", bg: "var(--bg2)" };
  };

  const formatCommitDate = (dStr: string) => {
    const d = new Date(dStr);
    return d.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).toUpperCase();
  };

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
            Developer Log
          </h1>
          <p style={{ fontFamily: "var(--mono)", fontSize: "0.68rem", color: "var(--text3)", marginTop: "0.25rem" }}>
            Telemetry of repository commits and site telemetry updates.
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing || loading}
          className="btn btn-secondary"
          style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.75rem", padding: "6px 12px" }}
        >
          <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} /> {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "3fr 1.2fr", gap: "2rem" }}>
        {/* Main Commit Timeline */}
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
            Git Commits Stream
          </h2>

          {loading ? (
            <div style={{ padding: "4rem", textAlign: "center", fontFamily: "var(--mono)", color: "var(--text3)", fontSize: "0.75rem" }}>
              Polling repository stream...
            </div>
          ) : commits.length === 0 ? (
            <div
              style={{
                padding: "3rem",
                textAlign: "center",
                border: "1px dashed var(--border)",
                borderRadius: "4px",
                background: "var(--bg2)",
              }}
            >
              <div style={{ fontFamily: "var(--mono)", fontSize: "0.68rem", color: "var(--text3)" }}>
                No repository commits fetched. Verify GitHub token connections.
              </div>
            </div>
          ) : (
            <div style={{ position: "relative", paddingLeft: "1.5rem", borderLeft: "1px solid var(--border)" }}>
              {commits.map((commit, idx) => {
                const cls = getClassification(commit.message);
                return (
                  <div
                    key={commit.sha}
                    style={{
                      position: "relative",
                      marginBottom: idx === commits.length - 1 ? 0 : "2rem",
                    }}
                    className="timeline-item"
                  >
                    {/* Bullet marker */}
                    <div
                      style={{
                        position: "absolute",
                        left: "calc(-1.5rem - 6px)",
                        top: "4px",
                        width: "11px",
                        height: "11px",
                        borderRadius: "50%",
                        background: "var(--bg)",
                        border: `2px solid ${cls.color}`,
                        zIndex: 10,
                      }}
                    />

                    {/* Commit Row Card */}
                    <div
                      style={{
                        background: "var(--bg)",
                        border: "1px solid var(--border)",
                        borderRadius: "4px",
                        padding: "1rem 1.25rem",
                        transition: "border-color 0.2s ease",
                      }}
                      className="commit-card"
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          marginBottom: "0.5rem",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span
                            style={{
                              fontFamily: "var(--mono)",
                              fontSize: "0.52rem",
                              background: cls.bg,
                              color: cls.color,
                              padding: "2px 6px",
                              borderRadius: "2px",
                              border: `1px solid rgba(43, 34, 30, 0.08)`,
                              textTransform: "uppercase",
                              fontWeight: "bold",
                            }}
                          >
                            {cls.label}
                          </span>
                          <span
                            style={{
                              fontFamily: "var(--mono)",
                              fontSize: "0.6rem",
                              color: "var(--text3)",
                              background: "var(--bg2)",
                              padding: "1px 4px",
                              borderRadius: "2px",
                            }}
                          >
                            {commit.sha.slice(0, 7)}
                          </span>
                        </div>
                        <time style={{ fontFamily: "var(--mono)", fontSize: "0.58rem", color: "var(--text3)" }}>
                          {formatCommitDate(commit.date)}
                        </time>
                      </div>

                      <h3
                        style={{
                          fontFamily: "var(--serif)",
                          fontSize: "1.05rem",
                          color: "var(--text)",
                          marginBottom: "0.6rem",
                          lineHeight: 1.4,
                        }}
                      >
                        {commit.message}
                      </h3>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          borderTop: "1px dashed var(--border)",
                          paddingTop: "0.6rem",
                          marginTop: "0.4rem",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <img
                            src={commit.author.avatar}
                            alt={commit.author.name}
                            style={{ width: "16px", height: "16px", borderRadius: "50%", border: "1px solid var(--border)" }}
                          />
                          <span style={{ fontFamily: "var(--mono)", fontSize: "0.62rem", color: "var(--text3)" }}>
                            {commit.author.username}
                          </span>
                        </div>

                        <a
                          href={commit.url}
                          target="_blank"
                          rel="noopener noreferrer"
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
                          Commit ↗
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Change Stats Sidebar */}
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
            System Status
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div
              style={{
                background: "var(--bg2)",
                border: "1px solid var(--border)",
                borderRadius: "4px",
                padding: "1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.75rem" }}>
                <Terminal size={14} style={{ color: "var(--seal)" }} />
                <span style={{ fontFamily: "var(--mono)", fontSize: "0.62rem", color: "var(--text3)", textTransform: "uppercase" }}>
                  Active Version
                </span>
              </div>
              <div style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", color: "var(--text)" }}>
                v3.0.0
              </div>
              <p style={{ fontFamily: "var(--mono)", fontSize: "0.58rem", color: "var(--text3)", marginTop: "0.5rem", lineHeight: 1.4 }}>
                Precision Era Architecture active. D3 Knowledge Graph, Xenova fallback embeddings, Tiptap Scriptorium workspace.
              </p>
            </div>

            <div
              style={{
                background: "var(--bg2)",
                border: "1px solid var(--border)",
                borderRadius: "4px",
                padding: "1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.75rem" }}>
                <GitBranch size={14} style={{ color: "var(--moss)" }} />
                <span style={{ fontFamily: "var(--mono)", fontSize: "0.62rem", color: "var(--text3)", textTransform: "uppercase" }}>
                  Active Branch
                </span>
              </div>
              <div style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", color: "var(--text)" }}>
                main
              </div>
            </div>

            <div
              style={{
                background: "var(--bg2)",
                border: "1px solid var(--border)",
                borderRadius: "4px",
                padding: "1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "0.75rem" }}>
                <CheckCircle2 size={14} style={{ color: "var(--sky)" }} />
                <span style={{ fontFamily: "var(--mono)", fontSize: "0.62rem", color: "var(--text3)", textTransform: "uppercase" }}>
                  Build Status
                </span>
              </div>
              <div style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", color: "var(--text)" }}>
                ✓ STABLE
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
