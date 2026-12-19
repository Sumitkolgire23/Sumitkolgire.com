import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProjectBySlug, getProjects, getPaperBySlug } from "@/lib/velite";
import { MDXContent } from "@/components/mdx-content";
import { TableOfContents } from "@/components/wabi/TableOfContents";
import { ReactionBar } from "@/components/wabi/ReactionBar";
import { jsonLd } from "@/lib/json-ld";
import { PROFILE } from "@/content/data/profile";

export function generateStaticParams() {
  return getProjects().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Not Found" };
  return {
    title: project.title,
    description: project.excerpt,
    alternates: {
      canonical: `/projects/${project.slug}`,
    },
    openGraph: {
      title: project.title,
      description: project.excerpt,
      type: "article",
      publishedTime: project.date,
      url: `/projects/${project.slug}`,
    },
  };
}

const STATUS_COLORS: Record<string, string> = {
  active: "var(--ok)",
  paused: "var(--warn)",
  completed: "var(--teal)",
  experimental: "var(--gold)",
};

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();
  const relatedPaper = project.paper ? getPaperBySlug(project.paper) : undefined;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sumitkolgire.com";

  const projectJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: project.title,
    description: project.excerpt,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    url: project.liveUrl ?? `${siteUrl}/projects/${project.slug}`,
    ...(project.githubUrl ? { codeRepository: project.githubUrl } : {}),
    author: {
      "@type": "Person",
      name: PROFILE.identity.name,
      url: `${siteUrl}/about`,
    },
    datePublished: project.date,
    keywords: [...project.tags, ...project.stack].join(", "),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Projects", item: `${siteUrl}/projects` },
      { "@type": "ListItem", position: 3, name: project.title, item: `${siteUrl}/projects/${project.slug}` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(projectJsonLd) }}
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
          padding: "40px 20px" 
        }}
      >
        <article itemScope itemType="https://schema.org/Article">
          <header className="page-section" style={{ paddingBottom: "2rem", paddingTop: "2rem" }}>
            <div className="section-container" style={{ maxWidth: "var(--content-width)", margin: "0 auto" }}>
              {/* Status + code + period + role */}
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", marginBottom: "1rem", flexWrap: "wrap" }}>
                {project.code && (
                  <span style={{ fontFamily: "var(--mono)", fontSize: "0.68rem", color: "var(--text4)", letterSpacing: "0.1em" }}>
                    [{project.code}]
                  </span>
                )}
                <span style={{
                  fontFamily: "var(--mono)", fontSize: "0.65rem", letterSpacing: "0.1em",
                  color: STATUS_COLORS[project.projectStatus] ?? "var(--ghost)",
                  border: `1px solid ${STATUS_COLORS[project.projectStatus] ?? "var(--ghost)"}`,
                  padding: "0.15rem 0.5rem", textTransform: "uppercase",
                }}>
                  {project.projectStatus}
                </span>
                <span style={{ fontFamily: "var(--mono)", fontSize: "0.65rem", color: "var(--ink-mid)" }}>
                  {project.period ?? new Date(project.date).getFullYear()}
                </span>
                {project.role && (
                  <span style={{ fontFamily: "var(--mono)", fontSize: "0.65rem", color: "var(--seal)" }}>
                    · {project.role}
                  </span>
                )}
              </div>

              <h1 itemProp="headline" style={{ fontFamily: "var(--serif)", fontSize: "clamp(1.75rem, 5vw, 2.75rem)", fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.02em", color: "var(--ink)", marginBottom: "1rem" }}>
                {project.title}
              </h1>

              <p style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "1.05rem", color: "var(--ink-mid)", lineHeight: 1.7, marginBottom: "1.5rem", maxWidth: "52ch" }}>
                {project.excerpt}
              </p>

              {/* Key metrics */}
              {project.metrics && project.metrics.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.25rem" }}>
                  {project.metrics.map((metric: string) => (
                    <span
                      key={metric}
                      style={{
                        fontFamily: "var(--mono)",
                        fontSize: "0.65rem",
                        letterSpacing: "0.04em",
                        color: "var(--text2)",
                        border: "1px solid var(--border2)",
                        padding: "0.25rem 0.6rem",
                        background: "var(--bg2)",
                      }}
                    >
                      {metric}
                    </span>
                  ))}
                </div>
              )}

              {/* Tech stack */}
              {project.stack && project.stack.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "1.25rem" }}>
                  {project.stack.map((tech: string) => (
                    <span key={tech} style={{ fontFamily: "var(--mono)", fontSize: "0.65rem", letterSpacing: "0.06em", color: "var(--teal)", border: "1px solid var(--teal-light)", padding: "0.15rem 0.5rem", background: "var(--teal-light)" }}>
                      {tech}
                    </span>
                  ))}
                </div>
              )}

              {/* Links */}
              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", borderTop: "1px solid var(--ink-faint)", paddingTop: "1rem" }}>
                {project.liveUrl && (
                  <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" style={{ fontFamily: "var(--mono)", fontSize: "0.72rem", color: "var(--seal)", letterSpacing: "0.04em", textDecoration: "none" }}>
                    Live ↗
                  </a>
                )}
                {project.githubUrl && (
                  <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" style={{ fontFamily: "var(--mono)", fontSize: "0.72rem", color: "var(--ink-mid)", letterSpacing: "0.04em", textDecoration: "none" }}>
                    GitHub ↗
                  </a>
                )}
                {relatedPaper ? (
                  <Link href={`/research/${relatedPaper.slug}`} style={{ fontFamily: "var(--mono)", fontSize: "0.72rem", color: "var(--gold)", letterSpacing: "0.04em", textDecoration: "none" }}>
                    Paper: {relatedPaper.venue} →
                  </Link>
                ) : project.paper ? (
                  <Link href={`/research/${project.paper}`} style={{ fontFamily: "var(--mono)", fontSize: "0.72rem", color: "var(--gold)", letterSpacing: "0.04em", textDecoration: "none" }}>
                    Research Paper →
                  </Link>
                ) : null}
              </div>
            </div>
          </header>

          <div className="prose-wabi" style={{ maxWidth: "var(--content-width)", margin: "0 auto", padding: "1rem 1.25rem 4rem" }} itemProp="articleBody">
            <MDXContent code={project.body} />
            <ReactionBar postSlug={project.id} />
          </div>

          <div style={{ maxWidth: "var(--content-width)", margin: "0 auto", padding: "0 1.25rem 2rem" }}>
            <Link href="/projects" style={{ fontFamily: "var(--mono)", fontSize: "0.75rem", color: "var(--ink-mid)", textDecoration: "none" }}>
              ← All projects
            </Link>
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
    </>
  );
}
