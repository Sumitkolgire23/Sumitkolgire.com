import type { Metadata } from "next";
import { getPapers } from "@/lib/velite";
import { ResearchListing } from "./ResearchListing";

export const metadata: Metadata = {
  title: "Research — Sumit Kolgire",
  description:
    "Published papers, technical reports, and research architectures by Sumit Kolgire — adaptive AI systems, multi-agent orchestration, and competency-evidence contracts.",
  alternates: {
    canonical: "/research",
  },
  openGraph: {
    title: "Research — Sumit Kolgire",
    description:
      "Published papers and research architectures by Sumit Kolgire.",
    type: "website",
    url: "/research",
  },
};

export default function ResearchPage() {
  const papers = getPapers().map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    authors: p.authors,
    venue: p.venue,
    venueType: p.venueType,
    volume: p.volume,
    issue: p.issue,
    pages: p.pages,
    issn: p.issn,
    date: p.date,
    status: p.status,
    doi: p.doi,
    url: p.url,
    pdf: p.pdf,
    abstract: p.abstract,
    keywords: p.keywords,
    relatedProject: p.relatedProject,
    bibtex: p.bibtex,
  }));

  const allKeywords = Array.from(new Set(papers.flatMap((p) => p.keywords))).sort();

  return (
    <main style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <section
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "80px 40px 60px",
        }}
      >
        <div style={{ maxWidth: "var(--site-width)", margin: "0 auto" }}>
          <div
            style={{
              fontFamily: "var(--mono)",
              fontSize: "10px",
              color: "var(--text3)",
              letterSpacing: ".2em",
              textTransform: "uppercase",
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <span style={{ display: "inline-block", width: "16px", height: "1px", background: "var(--seal)" }} />
            Research
          </div>
          <h1
            style={{
              fontFamily: "var(--serif)",
              fontSize: "clamp(2rem, 4vw, 3rem)",
              fontStyle: "italic",
              fontWeight: 400,
              color: "var(--text)",
              lineHeight: 1.1,
              marginBottom: "16px",
            }}
          >
            Papers &amp; Publications
          </h1>
          <p
            style={{
              fontSize: "15px",
              color: "var(--text2)",
              lineHeight: 1.75,
              maxWidth: "56ch",
              fontStyle: "italic",
            }}
          >
            Peer-reviewed publications and formal system architectures — paired with the codebases and production systems they drive.
          </p>
        </div>
      </section>

      <ResearchListing allPapers={papers} allKeywords={allKeywords} />
    </main>
  );
}
