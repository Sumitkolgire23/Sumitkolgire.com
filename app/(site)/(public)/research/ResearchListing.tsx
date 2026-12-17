"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SearchInput } from "@/components/wabi/SearchInput";
import { Check, Copy } from "lucide-react";

export interface PaperAuthor {
  name: string;
  affiliation?: string;
  isMe: boolean;
}

export interface PaperStub {
  id: string;
  slug: string;
  title: string;
  authors: PaperAuthor[];
  venue: string;
  venueType: "journal" | "conference" | "preprint" | "thesis" | "report";
  volume?: string;
  issue?: string;
  pages?: string;
  issn?: string;
  date: string;
  status: "published" | "accepted" | "under-review" | "preprint";
  doi?: string;
  url?: string;
  pdf?: string;
  abstract: string;
  keywords: string[];
  relatedProject?: string;
  bibtex: string;
}

interface ResearchListingProps {
  allPapers: PaperStub[];
  allKeywords: string[];
}

const STATUS_META: Record<string, { label: string; color: string }> = {
  published: { label: "PUBLISHED", color: "#4ade80" },
  accepted: { label: "ACCEPTED", color: "#38bdf8" },
  "under-review": { label: "UNDER REVIEW", color: "#facc15" },
  preprint: { label: "PREPRINT", color: "var(--gold)" },
};

export function ResearchListing({ allPapers, allKeywords }: ResearchListingProps) {
  const [activeKeyword, setActiveKeyword] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 799px)");
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const filteredPapers = useMemo(() => {
    let result = allPapers;
    if (activeKeyword) {
      result = result.filter((p) => p.keywords.includes(activeKeyword));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.venue.toLowerCase().includes(q) ||
          p.abstract.toLowerCase().includes(q) ||
          p.authors.some((a) => a.name.toLowerCase().includes(q)) ||
          p.keywords.some((k) => k.toLowerCase().includes(q))
      );
    }
    return result;
  }, [allPapers, activeKeyword, searchQuery]);

  const groupedByYear = useMemo(() => {
    const map = new Map<string, PaperStub[]>();
    for (const paper of filteredPapers) {
      const year = String(new Date(paper.date).getFullYear());
      const existing = map.get(year) ?? [];
      existing.push(paper);
      map.set(year, existing);
    }
    return Array.from(map.entries()).sort((a, b) => Number(b[0]) - Number(a[0]));
  }, [filteredPapers]);

  const handleCopyBibtex = async (slug: string, bibtex: string) => {
    try {
      await navigator.clipboard.writeText(bibtex);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr",
        gap: "40px",
        alignItems: "start",
        padding: "40px 40px 80px",
        maxWidth: "var(--site-width)",
        margin: "0 auto",
      }}
      className="articles-grid"
    >
      {/* ── SIDEBAR ───────────────────────────────────────────── */}
      <aside
        className={`filters-sidebar ${isMobileFiltersOpen ? "open" : "closed"}`}
        aria-hidden={isMobileViewport && !isMobileFiltersOpen ? true : undefined}
        inert={isMobileViewport && !isMobileFiltersOpen ? true : undefined}
      >
        <div style={{ position: "sticky", top: "100px", display: "flex", flexDirection: "column", gap: "32px" }}>
          <div className="mobile-filters-header hidden-desktop">
            <h3
              style={{
                fontFamily: "var(--mono)",
                fontSize: "11px",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                margin: 0,
                color: "var(--text3)",
              }}
            >
              Filters
            </h3>
            <button
              type="button"
              onClick={() => setIsMobileFiltersOpen(false)}
              aria-label="Close filters"
              style={{
                background: "none",
                border: "none",
                color: "var(--text)",
                fontSize: "20px",
                cursor: "pointer",
              }}
            >
              ×
            </button>
          </div>

          <div>
            <h3
              style={{
                fontFamily: "var(--mono)",
                fontSize: "10px",
                color: "var(--text4)",
                letterSpacing: ".12em",
                textTransform: "uppercase",
                marginBottom: "12px",
              }}
            >
              Search
            </h3>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search papers..." />
          </div>

          <div>
            <h3
              style={{
                fontFamily: "var(--mono)",
                fontSize: "10px",
                color: "var(--text4)",
                letterSpacing: ".12em",
                textTransform: "uppercase",
                marginBottom: "12px",
              }}
            >
              Keywords
            </h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              <button
                type="button"
                onClick={() => setActiveKeyword(null)}
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: "10px",
                  letterSpacing: ".06em",
                  padding: "4px 10px",
                  cursor: "pointer",
                  background: !activeKeyword ? "var(--seal)" : "var(--bg2)",
                  color: !activeKeyword ? "#fff" : "var(--text3)",
                  border: `1px solid ${!activeKeyword ? "var(--seal)" : "var(--border)"}`,
                  transition: "all .15s",
                  borderRadius: "2px",
                }}
              >
                All
              </button>
              {allKeywords.map((kw) => (
                <button
                  type="button"
                  key={kw}
                  onClick={() => setActiveKeyword(kw)}
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "10px",
                    letterSpacing: ".06em",
                    padding: "4px 10px",
                    cursor: "pointer",
                    background: activeKeyword === kw ? "var(--seal)" : "var(--bg2)",
                    color: activeKeyword === kw ? "#fff" : "var(--text3)",
                    border: `1px solid ${activeKeyword === kw ? "var(--seal)" : "var(--border)"}`,
                    transition: "all .15s",
                    borderRadius: "2px",
                  }}
                >
                  {kw}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* ── MOBILE FILTERS TOGGLE ─────────────────────────────── */}
      <div className="mobile-filters-toggle hidden-desktop">
        <button
          type="button"
          onClick={() => setIsMobileFiltersOpen(true)}
          style={{
            width: "100%",
            padding: "12px",
            background: "var(--bg2)",
            border: "1px solid var(--border)",
            color: "var(--text)",
            fontFamily: "var(--mono)",
            fontSize: "11px",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: "pointer",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>Filters &amp; Search</span>
          <span>+</span>
        </button>
      </div>

      {/* ── PAPERS GROUPED BY YEAR ────────────────────────────── */}
      <div className="articles-list">
        {filteredPapers.length === 0 ? (
          <div style={{ padding: "60px 0", textAlign: "center" }}>
            <p style={{ fontFamily: "var(--mono)", fontSize: "13px", color: "var(--text3)", letterSpacing: ".06em" }}>
              {activeKeyword || searchQuery ? "No papers matched your criteria." : "No research papers published yet."}
            </p>
            {(activeKeyword || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setActiveKeyword(null);
                  setSearchQuery("");
                }}
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: "11px",
                  color: "var(--seal)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  display: "inline-block",
                  marginTop: "16px",
                }}
              >
                ← Clear filters
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "48px" }}>
            {groupedByYear.map(([year, items]) => (
              <section key={year} aria-label={`Publications in ${year}`}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
                  <span
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: "11px",
                      color: "var(--seal)",
                      letterSpacing: ".14em",
                    }}
                  >
                    {year}
                  </span>
                  <div style={{ flex: 1, height: "1px", background: "var(--border)" }} />
                  <span style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text4)" }}>
                    {items.length} {items.length === 1 ? "paper" : "papers"}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column" }}>
                  {items.map((paper, i) => {
                    const statusMeta = STATUS_META[paper.status] ?? {
                      label: paper.status.toUpperCase(),
                      color: "var(--text3)",
                    };
                    const externalHref = paper.doi
                      ? `https://doi.org/${paper.doi}`
                      : paper.url;

                    return (
                      <article
                        key={paper.slug}
                        style={{
                          padding: "28px 0",
                          borderBottom: i < items.length - 1 ? "1px solid var(--border)" : "none",
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
                          <span
                            style={{
                              fontFamily: "var(--mono)",
                              fontSize: "9px",
                              letterSpacing: ".1em",
                              color: statusMeta.color,
                              border: `1px solid ${statusMeta.color}`,
                              padding: "2px 8px",
                            }}
                          >
                            {statusMeta.label}
                          </span>
                          <span
                            style={{
                              fontFamily: "var(--mono)",
                              fontSize: "10px",
                              color: "var(--text3)",
                              letterSpacing: ".04em",
                            }}
                          >
                            {paper.venue}
                            {paper.volume ? ` · Vol. ${paper.volume}` : ""}
                            {paper.issue ? `, Issue ${paper.issue}` : ""}
                            {paper.issn ? ` · ISSN ${paper.issn}` : ""}
                          </span>
                        </div>

                        <Link href={`/research/${paper.slug}`} style={{ textDecoration: "none" }}>
                          <h2
                            className="paper-title-link"
                            style={{
                              fontFamily: "var(--serif)",
                              fontSize: "1.4rem",
                              fontStyle: "italic",
                              fontWeight: 400,
                              color: "var(--text)",
                              lineHeight: 1.3,
                              margin: 0,
                              transition: "color .2s",
                            }}
                          >
                            {paper.title}
                          </h2>
                        </Link>

                        <p style={{ fontSize: "13.5px", color: "var(--text2)", margin: 0, lineHeight: 1.6 }}>
                          {paper.authors.map((author, idx) => (
                            <React.Fragment key={author.name}>
                              {idx > 0 && ", "}
                              {author.isMe ? (
                                <strong style={{ color: "var(--text)", fontWeight: 600 }}>
                                  {author.name}
                                </strong>
                              ) : (
                                <span>{author.name}</span>
                              )}
                            </React.Fragment>
                          ))}
                        </p>

                        <p style={{ fontSize: "13.5px", color: "var(--text3)", lineHeight: 1.68, margin: 0, maxWidth: "68ch" }}>
                          {paper.abstract.length > 260
                            ? `${paper.abstract.slice(0, 260).trim()}…`
                            : paper.abstract}
                        </p>

                        {/* Action links row */}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "14px", alignItems: "center", paddingTop: "6px" }}>
                          <Link
                            href={`/research/${paper.slug}`}
                            style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--seal)", textDecoration: "none", letterSpacing: ".06em" }}
                          >
                            Read Paper &amp; Notes →
                          </Link>
                          {paper.pdf && (
                            <a
                              href={paper.pdf}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text2)", textDecoration: "none", letterSpacing: ".06em" }}
                            >
                              PDF ↗
                            </a>
                          )}
                          {externalHref && (
                            <a
                              href={externalHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text2)", textDecoration: "none", letterSpacing: ".06em" }}
                            >
                              {paper.doi ? "DOI ↗" : "Publisher URL ↗"}
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyBibtex(paper.slug, paper.bibtex)}
                            style={{
                              fontFamily: "var(--mono)",
                              fontSize: "10px",
                              color: copiedSlug === paper.slug ? "#4ade80" : "var(--text3)",
                              background: "none",
                              border: "none",
                              padding: 0,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              letterSpacing: ".06em",
                            }}
                          >
                            {copiedSlug === paper.slug ? <Check size={11} /> : <Copy size={11} />}
                            {copiedSlug === paper.slug ? "BibTeX Copied" : "BibTeX"}
                          </button>
                          {paper.relatedProject && (
                            <Link
                              href={`/projects/${paper.relatedProject}`}
                              style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--gold)", textDecoration: "none", letterSpacing: ".06em" }}
                            >
                              Project: {paper.relatedProject} →
                            </Link>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <style>{`
        @media (min-width: 800px) {
          .articles-grid {
            grid-template-columns: 240px 1fr !important;
            gap: 60px !important;
          }
          .hidden-desktop {
            display: none !important;
          }
        }
        @media (max-width: 799px) {
          .filters-sidebar {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: var(--bg);
            z-index: 9999;
            padding: 24px;
            transform: translateY(100%);
            visibility: hidden;
            pointer-events: none;
            transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.3s;
            overflow-y: auto;
          }
          .filters-sidebar.open {
            transform: translateY(0);
            visibility: visible;
            pointer-events: auto;
          }
          .mobile-filters-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: 24px;
            border-bottom: 1px solid var(--border);
            margin-bottom: 8px;
          }
          .articles-grid {
            padding: 20px 20px 60px !important;
          }
        }
        .paper-title-link:hover { color: var(--seal) !important; }
      `}</style>
    </div>
  );
}
