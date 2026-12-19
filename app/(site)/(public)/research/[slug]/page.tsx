import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPaperBySlug, getPapers, getProjectBySlug } from "@/lib/velite";
import { MDXContent } from "@/components/mdx-content";
import { TableOfContents } from "@/components/wabi/TableOfContents";
import { ReactionBar } from "@/components/wabi/ReactionBar";
import { SocialShare } from "@/components/ui/SocialShare";
import { jsonLd } from "@/lib/json-ld";
import { PaperActions } from "./PaperActions";

export function generateStaticParams() {
  return getPapers().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const paper = getPaperBySlug(slug);
  if (!paper) return { title: "Not Found" };

  return {
    title: `${paper.title} — Research`,
    description: paper.abstract.slice(0, 160),
    alternates: {
      canonical: `/research/${paper.slug}`,
    },
    openGraph: {
      title: paper.title,
      description: paper.abstract.slice(0, 160),
      type: "article",
      publishedTime: paper.date,
      url: `/research/${paper.slug}`,
    },
  };
}

function formatApaAuthor(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((p) => `${p[0]?.toUpperCase() ?? ""}.`)
    .join(" ");
  return `${last}, ${initials}`;
}

function buildApaCitation(paper: ReturnType<typeof getPapers>[number]): string {
  const formattedAuthors = paper.authors.map((a) => formatApaAuthor(a.name));
  const authorStr =
    formattedAuthors.length === 1
      ? formattedAuthors[0]
      : `${formattedAuthors.slice(0, -1).join(", ")}, & ${formattedAuthors[formattedAuthors.length - 1]}`;
  const year = new Date(paper.date).getFullYear();
  const volIssue = paper.volume
    ? `, ${paper.volume}${paper.issue ? `(${paper.issue})` : ""}`
    : "";
  const pages = paper.pages ? `, ${paper.pages}` : "";
  const link = paper.doi ? ` https://doi.org/${paper.doi}` : paper.url ? ` ${paper.url}` : "";
  return `${authorStr} (${year}). ${paper.title}. ${paper.venue}${volIssue}${pages}.${link}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
  });
}

export default async function PaperDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const paper = getPaperBySlug(slug);
  if (!paper) notFound();

  const relatedProject = paper.relatedProject
    ? getProjectBySlug(paper.relatedProject)
    : undefined;
  const apaCitation = buildApaCitation(paper);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sumitkolgire.com";

  const scholarlyJsonLd = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    headline: paper.title,
    name: paper.title,
    abstract: paper.abstract,
    datePublished: paper.date,
    author: paper.authors.map((a) => ({
      "@type": "Person",
      name: a.name,
      ...(a.affiliation
        ? { affiliation: { "@type": "Organization", name: a.affiliation } }
        : {}),
    })),
    isPartOf: {
      "@type": "Periodical",
      name: paper.venue,
      ...(paper.issn ? { issn: paper.issn } : {}),
    },
    ...(paper.volume ? { volumeNumber: paper.volume } : {}),
    ...(paper.issue ? { issueNumber: paper.issue } : {}),
    ...(paper.pages ? { pagination: paper.pages } : {}),
    keywords: paper.keywords,
    url: `${siteUrl}/research/${paper.slug}`,
    ...(paper.doi ? { sameAs: `https://doi.org/${paper.doi}` } : paper.url ? { sameAs: paper.url } : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Research", item: `${siteUrl}/research` },
      { "@type": "ListItem", position: 3, name: paper.title, item: `${siteUrl}/research/${paper.slug}` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(scholarlyJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd) }}
      />

      <div
        className="reader-grid"
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          display: "grid",
          gap: "40px",
          padding: "40px 20px",
        }}
      >
        <article>
          <header className="page-section" style={{ paddingBottom: "2rem", paddingTop: "2rem" }}>
            <div style={{ maxWidth: "var(--content-width)", margin: "0 auto" }}>
              {/* Breadcrumbs */}
              <nav
                aria-label="Breadcrumb"
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: "0.62rem",
                  color: "var(--text3)",
                  marginBottom: "1.25rem",
                  display: "flex",
                  gap: "6px",
                  textTransform: "uppercase",
                  flexWrap: "wrap",
                }}
              >
                <Link href="/" style={{ color: "var(--text3)", textDecoration: "none" }}>
                  Home
                </Link>
                <span>/</span>
                <Link href="/research" style={{ color: "var(--text3)", textDecoration: "none" }}>
                  Research
                </Link>
                <span>/</span>
                <span style={{ color: "var(--seal)" }}>{paper.venueType}</span>
              </nav>

              {/* Status + Venue */}
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap" }}>
                <span
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "0.65rem",
                    letterSpacing: "0.1em",
                    color: "#4ade80",
                    border: "1px solid #4ade80",
                    padding: "0.15rem 0.5rem",
                    textTransform: "uppercase",
                  }}
                >
                  {paper.status}
                </span>
                <span style={{ fontFamily: "var(--mono)", fontSize: "0.68rem", color: "var(--text3)" }}>
                  {paper.venue}
                  {paper.volume ? ` · Vol. ${paper.volume}` : ""}
                  {paper.issue ? `, Issue ${paper.issue}` : ""}
                  {paper.pages ? ` · pp. ${paper.pages}` : ""}
                  {paper.issn ? ` · ISSN ${paper.issn}` : ""}
                  {` · ${formatDate(paper.date)}`}
                </span>
              </div>

              <h1
                style={{
                  fontFamily: "var(--serif)",
                  fontSize: "clamp(1.75rem, 4.5vw, 2.6rem)",
                  fontWeight: 400,
                  fontStyle: "italic",
                  lineHeight: 1.18,
                  letterSpacing: "-0.02em",
                  color: "var(--text)",
                  marginBottom: "1.25rem",
                }}
              >
                {paper.title}
              </h1>

              {/* Authors */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px 20px", marginBottom: "1.5rem" }}>
                {paper.authors.map((author) => (
                  <div key={author.name} style={{ display: "flex", flexDirection: "column" }}>
                    <span
                      style={{
                        fontSize: "14px",
                        color: author.isMe ? "var(--text)" : "var(--text2)",
                        fontWeight: author.isMe ? 600 : 400,
                      }}
                    >
                      {author.name}
                    </span>
                    {author.affiliation && (
                      <span style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text4)" }}>
                        {author.affiliation}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Keywords */}
              {paper.keywords.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "1.5rem" }}>
                  {paper.keywords.map((kw) => (
                    <span
                      key={kw}
                      style={{
                        fontFamily: "var(--mono)",
                        fontSize: "10px",
                        color: "var(--teal)",
                        border: "1px solid var(--teal-light)",
                        background: "var(--teal-light)",
                        padding: "2px 8px",
                      }}
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              {/* Abstract */}
              <section
                aria-label="Abstract"
                style={{
                  background: "var(--bg2)",
                  border: "1px solid var(--border)",
                  padding: "20px 24px",
                  marginBottom: "1.5rem",
                }}
              >
                <div
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "10px",
                    color: "var(--seal)",
                    letterSpacing: ".14em",
                    textTransform: "uppercase",
                    marginBottom: "10px",
                  }}
                >
                  Abstract
                </div>
                <p style={{ fontSize: "14.5px", color: "var(--text2)", lineHeight: 1.78, margin: 0 }}>
                  {paper.abstract}
                </p>
              </section>

              {/* My Role / Contribution */}
              {paper.myRole && (
                <div
                  style={{
                    borderLeft: "2px solid var(--seal)",
                    paddingLeft: "16px",
                    marginBottom: "1.5rem",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: "9.5px",
                      color: "var(--text3)",
                      letterSpacing: ".12em",
                      textTransform: "uppercase",
                      marginBottom: "4px",
                    }}
                  >
                    My Role &amp; Contribution
                  </div>
                  <p style={{ fontSize: "14px", color: "var(--text2)", lineHeight: 1.68, margin: 0 }}>
                    {paper.myRole}
                  </p>
                </div>
              )}

              {/* Citation & Links */}
              <PaperActions
                bibtex={paper.bibtex}
                apaCitation={apaCitation}
                pdf={paper.pdf}
                externalUrl={paper.url}
                doi={paper.doi}
              />

              {/* Related Project Card */}
              {relatedProject && (
                <Link href={`/projects/${relatedProject.slug}`} style={{ textDecoration: "none", display: "block", marginTop: "20px" }}>
                  <div
                    style={{
                      background: "var(--bg2)",
                      border: "1px solid var(--border2)",
                      padding: "16px 20px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "16px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--gold)", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: "4px" }}>
                        Related Implementation {relatedProject.code ? `[${relatedProject.code}]` : ""}
                      </div>
                      <div style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "1.1rem", color: "var(--text)" }}>
                        {relatedProject.title}
                      </div>
                    </div>
                    <span style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--seal)" }}>
                      View Case Study →
                    </span>
                  </div>
                </Link>
              )}
            </div>
          </header>

          {/* Embedded PDF Viewer or Pending Notice */}
          <section
            aria-label="Paper Document"
            style={{ maxWidth: "var(--content-width)", margin: "0 auto", padding: "0 0 2rem" }}
          >
            {paper.pdf ? (
              <div style={{ border: "1px solid var(--border)", background: "var(--bg2)" }}>
                <div className="pdf-desktop-frame">
                  <iframe
                    src={paper.pdf}
                    title={paper.title}
                    loading="lazy"
                    style={{ width: "100%", height: "680px", border: "none", display: "block" }}
                  />
                </div>
                <div className="pdf-mobile-fallback" style={{ padding: "20px", textAlign: "center" }}>
                  <p style={{ fontSize: "13px", color: "var(--text2)", marginBottom: "12px" }}>
                    Embedded PDF viewing works best on desktop screens.
                  </p>
                  <a
                    href={paper.pdf}
                    download
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: "11px",
                      color: "#fff",
                      background: "var(--seal)",
                      padding: "10px 18px",
                      textDecoration: "none",
                      display: "inline-block",
                    }}
                  >
                    Download Paper PDF ↓
                  </a>
                </div>
              </div>
            ) : (
              <div
                style={{
                  border: "1px dashed var(--border2)",
                  background: "var(--bg2)",
                  padding: "20px 24px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <span style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--text3)" }}>
                  Local PDF pending upload — read the full text via the official publisher link.
                </span>
                {paper.url && (
                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--seal)", textDecoration: "none" }}
                  >
                    Open IJCRT Paper ↗
                  </a>
                )}
              </div>
            )}
          </section>

          {/* MDX Plain-language summary & key findings */}
          <div
            className="prose-wabi"
            style={{ maxWidth: "var(--content-width)", margin: "0 auto", padding: "1rem 0 4rem" }}
          >
            <MDXContent code={paper.body} />

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "20px",
                marginTop: "3rem",
                borderTop: "1px solid var(--border)",
                paddingTop: "1.5rem",
              }}
            >
              <ReactionBar postSlug={paper.id} />
              <SocialShare title={paper.title} />
            </div>
          </div>

          <div style={{ maxWidth: "var(--content-width)", margin: "0 auto", padding: "0 0 2rem" }}>
            <Link href="/research" style={{ fontFamily: "var(--mono)", fontSize: "0.75rem", color: "var(--ink-mid)", textDecoration: "none" }}>
              ← All research
            </Link>
          </div>
        </article>

        <aside className="article-sidebar" style={{ position: "sticky", top: "100px", alignSelf: "start" }}>
          <TableOfContents selector=".prose-wabi" />
        </aside>
      </div>

      <style>{`
        @media (min-width: 1024px) {
          .reader-grid { grid-template-columns: 1fr 240px; }
        }
        @media (max-width: 1023px) {
          .reader-grid { grid-template-columns: 1fr; }
          .article-sidebar { display: none; }
        }
        .pdf-mobile-fallback { display: none; }
        @media (max-width: 767px) {
          .pdf-desktop-frame { display: none; }
          .pdf-mobile-fallback { display: block; }
        }
      `}</style>
    </>
  );
}
