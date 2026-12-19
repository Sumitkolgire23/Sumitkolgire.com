"use client";

import Link from "next/link";
import { GlowCard } from "@/components/ui/GlowCard";

interface HomePaper {
  slug: string;
  title: string;
  venue: string;
  volume?: string;
  issue?: string;
  date: string;
  status: string;
  abstract: string;
  authors: { name: string; isMe: boolean }[];
  relatedProject?: string;
}

function formatMonthYear(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function HomeResearch({ papers }: { papers: HomePaper[] }) {
  if (papers.length === 0) return null;

  return (
    <section
      id="research"
      className="page-section"
      style={{ background: "var(--bg)", borderTop: "1px solid var(--border)", position: "relative" }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          fontFamily: "var(--serif)",
          fontStyle: "italic",
          fontSize: "200px",
          color: "rgba(255,255,255,.015)",
          pointerEvents: "none",
          userSelect: "none",
          right: "28px",
          top: "32px",
          lineHeight: 1,
        }}
      >
        R
      </div>

      <div className="section-container">
        <div
          className="reveal"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "44px",
            paddingBottom: "14px",
            borderBottom: "1px solid var(--border)",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: "14px" }}>
            <span
              style={{
                fontFamily: "var(--serif)",
                fontSize: "2.8rem",
                fontStyle: "italic",
                color: "rgba(255,255,255,.04)",
                lineHeight: 1,
                minWidth: "36px",
              }}
            >
              02
            </span>
            <div>
              <span className="section-title" style={{ fontSize: "1.05rem", fontWeight: 500, color: "var(--text)" }}>
                Latest Research
              </span>
              <span
                style={{
                  display: "block",
                  fontFamily: "var(--mono)",
                  fontSize: "9px",
                  color: "var(--text3)",
                  marginTop: "3px",
                  letterSpacing: ".1em",
                  textTransform: "uppercase",
                }}
              >
                Papers · Formal Architectures · IJCRT
              </span>
            </div>
          </div>

          <Link
            href="/research"
            style={{
              fontFamily: "var(--mono)",
              fontSize: "10px",
              color: "var(--seal)",
              textDecoration: "none",
              letterSpacing: ".07em",
              display: "flex",
              alignItems: "center",
              gap: "5px",
            }}
          >
            All papers →
          </Link>
        </div>

        <div
          className="reveal research-home-grid"
          style={{
            display: "grid",
            gridTemplateColumns: papers.length === 1 ? "1fr" : "1fr 1fr",
            gap: "1px",
            background: "var(--border)",
            border: "1px solid var(--border)",
          }}
        >
          {papers.map((paper) => (
            <GlowCard key={paper.slug} className="article-card-lift" style={{ height: "100%" }}>
              <Link
                href={`/research/${paper.slug}`}
                style={{
                  display: "block",
                  padding: "28px",
                  textDecoration: "none",
                  color: "inherit",
                  position: "relative",
                  zIndex: 2,
                }}
              >
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    fontFamily: "var(--mono)",
                    fontSize: "9px",
                    color: "var(--text3)",
                    marginBottom: "12px",
                    letterSpacing: ".09em",
                    textTransform: "uppercase",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      width: "4px",
                      height: "4px",
                      borderRadius: "50%",
                      background: "#4ade80",
                      display: "inline-block",
                    }}
                  />
                  <span>{paper.status}</span>
                  <span>·</span>
                  <span>
                    {paper.venue}
                    {paper.volume ? ` Vol. ${paper.volume}` : ""}
                    {paper.issue ? `(${paper.issue})` : ""}
                  </span>
                </div>

                <h3
                  className="underline-draw"
                  style={{
                    display: "inline-block",
                    fontFamily: "var(--serif)",
                    fontStyle: "italic",
                    fontSize: "1.35rem",
                    lineHeight: 1.35,
                    color: "var(--text)",
                    marginBottom: "10px",
                    fontWeight: 400,
                  }}
                >
                  {paper.title}
                </h3>

                <p style={{ fontSize: "13px", color: "var(--text2)", lineHeight: 1.7, marginBottom: "16px", maxWidth: "72ch" }}>
                  {paper.abstract.length > 220 ? `${paper.abstract.slice(0, 220).trim()}…` : paper.abstract}
                </p>

                <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--text3)" }}>
                    {formatMonthYear(paper.date)}
                  </span>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--text2)" }}>
                    {paper.authors.map((a) => a.name).join(", ")}
                  </span>
                  {paper.relatedProject && (
                    <span
                      style={{
                        fontFamily: "var(--mono)",
                        fontSize: "9px",
                        color: "var(--gold)",
                        background: "var(--bg3)",
                        border: "1px solid var(--border)",
                        padding: "1px 7px",
                      }}
                    >
                      project:{paper.relatedProject}
                    </span>
                  )}
                </div>
              </Link>
            </GlowCard>
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .research-home-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </section>
  );
}
