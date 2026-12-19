import type { Metadata } from "next";
import { notFound } from "next/navigation";
import React from "react";
import { getArticleBySlug, getArticles, urlSlug } from "@/lib/velite";
import { getSemanticRelatedPosts } from "@/lib/semantic";
import { generateInsightBadge } from "@/lib/ai-helper";
import { MDXContent } from "@/components/mdx-content";
import { InkDivider } from "@/components/wabi/InkDivider";
import { TableOfContents } from "@/components/wabi/TableOfContents";
import { ReactionBar } from "@/components/wabi/ReactionBar";
import { ScrollMemory } from "@/components/wabi/ScrollMemory";
import { ReadingProgressTracker } from "@/components/wabi/ReadingProgressTracker";
import { ReaderControls } from "@/components/wabi/ReaderControls";
import Link from "next/link";
import { GlowCard } from "@/components/ui/GlowCard";
import { SocialShare } from "@/components/ui/SocialShare";

// ── STATIC PARAMS ─────────────────────────────────────────
export function generateStaticParams() {
  return getArticles().map((a) => ({ slug: urlSlug(a.slug) }));
}


// ── METADATA ──────────────────────────────────────────────
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return { title: "Not Found" };

  return {
    title: article.title,
    description: article.excerpt,
    alternates: {
      canonical: `/articles/${article.slug}`,
    },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: "article",
      publishedTime: article.date,
      modifiedTime: article.updated,
      url: `/articles/${article.slug}`,
    },
  };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// ── PAGE ──────────────────────────────────────────────────
export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  // Fetch semantic related posts and dynamic AI insight badge
  const [related, insight] = await Promise.all([
    getSemanticRelatedPosts(article.id, 3),
    generateInsightBadge(article.title, article.excerpt, article.id),
  ]);

  return (
    <>
      {/* ── READING PROGRESS BAR ────────────────────── */}
      <div className="reading-bar css-scroll" aria-hidden="true" />

      {/* ── READING PROGRESS TRACKER ────────────────── */}
      <ReadingProgressTracker slug={slug} title={article.title} />

      {/* ── SPATIAL MEMORY ──────────────────────────── */}
      <ScrollMemory />

      {/* ── READER CONTROLS ─────────────────────────── */}
      <ReaderControls />

      {/* ── ARTICLE HEADER ──────────────────────────── */}
      
      <div 
        className="reader-grid" 
        style={{ 
          maxWidth: "1200px", 
          margin: "0 auto", 
          display: "grid", 
          gap: "40px", 
          padding: "40px 20px" 
        }}
      >
        <article itemScope itemType="https://schema.org/Article">
          <header className="page-section" style={{ paddingBottom: "2rem", paddingTop: "2rem" }}>
            <div
              className="section-container"
              style={{ maxWidth: "var(--content-width)", margin: "0 auto" }}
            >
              {/* JSON-LD Schema */}
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                  __html: JSON.stringify({
                    "@context": "https://schema.org",
                    "@type": "BreadcrumbList",
                    "itemListElement": [
                      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://sumitkolgire.com" },
                      { "@type": "ListItem", "position": 2, "name": "Articles", "item": "https://sumitkolgire.com/articles" },
                      { "@type": "ListItem", "position": 3, "name": article.title, "item": `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://sumitkolgire.com"}/articles/${article.slug}` }
                    ]
                  })
                }}
              />

              {/* Visible Breadcrumbs */}
              <nav 
                aria-label="Breadcrumb" 
                style={{ 
                  fontFamily: "var(--mono)", 
                  fontSize: "0.62rem", 
                  color: "var(--text3)", 
                  marginBottom: "1rem",
                  display: "flex",
                  gap: "6px",
                  textTransform: "uppercase"
                }}
              >
                <Link href="/" style={{ color: "var(--text3)", textDecoration: "none" }} className="hover:underline">Home</Link>
                <span>/</span>
                <Link href="/articles" style={{ color: "var(--text3)", textDecoration: "none" }} className="hover:underline">Articles</Link>
                <span>/</span>
                <span style={{ color: "var(--seal)" }}>{article.title}</span>
              </nav>

              {/* Tags */}
              <div
                style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}
              >
                {article.tags.map((tag: string) => (
                  <a
                    key={tag}
                    href={`/tags/${tag}`}
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: "0.65rem",
                      letterSpacing: "0.1em",
                      color: "var(--seal)",
                      textDecoration: "none",
                      textTransform: "uppercase",
                    }}
                  >
                    {tag}
                  </a>
                ))}
              </div>

              {/* Title */}
              <h1
                itemProp="headline"
                style={{
                  fontFamily: "var(--serif)",
                  fontSize: "clamp(1.75rem, 5vw, 2.75rem)",
                  fontWeight: 700,
                  lineHeight: 1.15,
                  letterSpacing: "-0.02em",
                  color: "var(--ink)",
                  marginBottom: "1rem",
                }}
              >
                {article.title}
              </h1>

              {/* Excerpt */}
              <p
                style={{
                  fontFamily: "var(--serif)",
                  fontStyle: "italic",
                  fontSize: "1.05rem",
                  color: "var(--ink-mid)",
                  lineHeight: 1.7,
                  marginBottom: "1.5rem",
                  maxWidth: "52ch",
                }}
              >
                {article.excerpt}
              </p>

              {/* Nirvana Insight Badge */}
              {insight && (
                <div
                  style={{
                    background: "rgba(196, 30, 58, 0.02)",
                    border: "1px solid rgba(196, 30, 58, 0.15)",
                    padding: "12px 18px",
                    borderRadius: "4px",
                    marginBottom: "1.5rem",
                    maxWidth: "52ch",
                  }}
                  className="animate-fade-in"
                >
                  <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "4px" }}>
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-seal opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-seal"></span>
                    </span>
                    <span style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--seal)", letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 600 }}>
                      Nirvana Insight
                    </span>
                  </div>
                  <p style={{ fontSize: "12.5px", fontStyle: "italic", color: "var(--text2)", margin: 0, lineHeight: 1.6 }}>
                    {insight}
                  </p>
                </div>
              )}

              {/* Meta row */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "1rem",
                  alignItems: "center",
                  borderTop: "1px solid var(--ink-faint)",
                  paddingTop: "1rem",
                }}
              >
                <time
                  itemProp="datePublished"
                  dateTime={article.date}
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "0.72rem",
                    color: "var(--ink-mid)",
                    letterSpacing: "0.04em",
                  }}
                >
                  {formatDate(article.date)}
                </time>
                {article.updated && article.updated !== article.date && (
                  <span
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: "0.72rem",
                      color: "var(--ink-mid)",
                      opacity: 0.7,
                    }}
                  >
                    Updated {formatDate(article.updated)}
                  </span>
                )}
                {article.readingTime && (
                  <span
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: "0.72rem",
                      color: "var(--ink-mid)",
                    }}
                  >
                    {article.readingTime} min read
                  </span>
                )}
                {article.wordCount && (
                  <span
                    style={{
                      fontFamily: "var(--mono)",
                      fontSize: "0.72rem",
                      color: "var(--ink-mid)",
                      opacity: 0.6,
                    }}
                  >
                    {article.wordCount.toLocaleString()} words
                  </span>
                )}
              </div>
            </div>
          </header>

          {/* ── ARTICLE BODY ────────────────────────────── */}
          <div
            className="prose-wabi"
            style={{
              maxWidth: "var(--content-width)",
              margin: "0 auto",
              padding: "1rem 1.25rem 4rem",
            }}
            itemProp="articleBody"
          >
            <MDXContent code={article.body} />
            
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "20px", marginTop: "3rem", borderTop: "1px solid var(--border)", paddingTop: "1.5rem" }}>
              <ReactionBar postSlug={article.id} />
              <SocialShare title={article.title} />
            </div>
          </div>

          {/* ── BACK LINK ─────────────────────────────── */}
          <div
            style={{
              maxWidth: "var(--content-width)",
              margin: "0 auto",
              padding: "0 1.25rem 2rem",
            }}
          >
            <a
              href="/articles"
              style={{
                fontFamily: "var(--mono)",
                fontSize: "0.75rem",
                color: "var(--ink-mid)",
                textDecoration: "none",
                letterSpacing: "0.04em",
              }}
            >
              ← All articles
            </a>
          </div>
        </article>

        {/* ── SIDEBAR ─────────────────────────────────── */}
        <aside className="article-sidebar" style={{ position: "sticky", top: "100px", alignSelf: "start" }}>
          <TableOfContents selector=".prose-wabi" />
        </aside>
      </div>

      <style>{`
        /* Desktop Reader Grid */
        @media (min-width: 1024px) {
          .reader-grid {
            grid-template-columns: 1fr 240px;
          }
        }
        /* Mobile Reader Grid */
        @media (max-width: 1023px) {
          .reader-grid {
            grid-template-columns: 1fr;
          }
          .article-sidebar {
            display: none;
          }
        }
      `}</style>

      {/* ── RELATED ARTICLES ─────────────────────────── */}
      {related.length > 0 && (
        <>
          <InkDivider />
          <section className="page-section">
            <div className="section-container">
              <h2
                style={{
                  fontFamily: "var(--serif)",
                  fontSize: "1.25rem",
                  fontWeight: 700,
                  marginBottom: "1.5rem",
                  color: "var(--ink)",
                }}
              >
                Related Writing
              </h2>
              <div className="grid-responsive-3">
                {related.map(({ item, type, similarity, connectionReason }) => {
                  const href = type === "article" ? `/articles/${urlSlug(item.slug)}` :
                               type === "perspective" ? `/perspectives/${urlSlug(item.slug)}` :
                               type === "project" ? `/projects/${urlSlug(item.slug)}` : `/docs/${urlSlug(item.slug)}`;
                  return (
                    <Link key={item.slug} href={href} style={{ textDecoration: "none" }}>
                      <GlowCard style={{ padding: "1.5rem", border: "1px solid var(--border)", transition: "border-color 0.2s" }} className="article-card-lift">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.4rem" }}>
                          <p
                            style={{
                              fontFamily: "var(--mono)",
                              fontSize: "0.65rem",
                              color: "var(--seal)",
                              letterSpacing: "0.08em",
                              textTransform: "uppercase",
                              margin: 0,
                            }}
                          >
                            {type} · {item.date ? new Date(item.date).getFullYear() : "Lab"}
                          </p>
                          <span style={{ fontFamily: "var(--mono)", fontSize: "8px", color: "var(--text4)" }}>
                            Match: {Math.round(similarity * 100)}%
                          </span>
                        </div>
                        <h3
                          style={{
                            fontFamily: "var(--serif)",
                            fontSize: "0.95rem",
                            fontWeight: 700,
                            color: "var(--ink)",
                            lineHeight: 1.3,
                            marginBottom: "8px",
                          }}
                        >
                          {item.title}
                        </h3>
                        <p style={{ fontSize: "11px", color: "var(--text3)", fontStyle: "italic", borderLeft: "1px solid var(--border2)", paddingLeft: "8px", margin: 0, lineHeight: 1.5 }}>
                          {connectionReason}
                        </p>
                      </GlowCard>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}
