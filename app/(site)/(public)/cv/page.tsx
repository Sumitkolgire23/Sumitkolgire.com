import type { Metadata } from "next";
import fs from "fs";
import path from "path";
import Link from "next/link";
import { PROFILE, getStudyYearLabel } from "@/content/data/profile";
import { getPapers, getProjects } from "@/lib/velite";
import { jsonLd } from "@/lib/json-ld";
import { PrintCvButton } from "./PrintCvButton";

export const metadata: Metadata = {
  title: "CV / Résumé — Sumit Kolgire",
  description: PROFILE.identity.headline,
  alternates: {
    canonical: "/cv",
  },
  openGraph: {
    title: "CV / Résumé — Sumit Kolgire",
    description: PROFILE.identity.headline,
    type: "profile",
    url: "/cv",
  },
};

export default function CvPage() {
  const projects = getProjects();
  const papers = getPapers();
  const studyYear = getStudyYearLabel();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sumitkolgire.com";
  const hasResumePdf = fs.existsSync(
    path.join(process.cwd(), "public", "Sumit_Kolgire_Resume.pdf")
  );

  const knowsAbout = Array.from(
    new Set(PROFILE.skillGroups.flatMap((g) => g.items))
  );

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: PROFILE.identity.name,
    alternateName: PROFILE.identity.shortName,
    url: `${siteUrl}/cv`,
    email: `mailto:${PROFILE.identity.email}`,
    jobTitle: `${studyYear}-Year B.E. AI & ML Student · AI & Full-Stack Engineer`,
    description: PROFILE.identity.summary,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Pune",
      addressRegion: "Maharashtra",
      addressCountry: "IN",
    },
    alumniOf: PROFILE.education.map((edu) => ({
      "@type": "EducationalOrganization",
      name: edu.institution,
    })),
    knowsAbout,
    sameAs: PROFILE.identity.sameAs,
  };

  return (
    <main className="cv-root" style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(personJsonLd) }}
      />

      {/* ── HEADER & SUMMARY ─────────────────────────────────────── */}
      <section
        className="cv-section cv-header-section"
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "72px 40px 48px",
        }}
      >
        <div style={{ maxWidth: "var(--site-width)", margin: "0 auto" }}>
          <div
            className="no-print"
            style={{
              fontFamily: "var(--mono)",
              fontSize: "10px",
              color: "var(--text3)",
              letterSpacing: ".2em",
              textTransform: "uppercase",
              marginBottom: "18px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <span style={{ display: "inline-block", width: "16px", height: "1px", background: "var(--seal)" }} />
            Curriculum Vitae
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: "24px",
              marginBottom: "24px",
            }}
          >
            <div>
              <h1
                style={{
                  fontFamily: "var(--serif)",
                  fontSize: "clamp(2rem, 4.5vw, 3.2rem)",
                  fontStyle: "italic",
                  fontWeight: 400,
                  color: "var(--text)",
                  lineHeight: 1.1,
                  marginBottom: "10px",
                }}
              >
                {PROFILE.identity.name}
              </h1>
              <p
                style={{
                  fontFamily: "var(--mono)",
                  fontSize: "11px",
                  color: "var(--text3)",
                  letterSpacing: ".06em",
                  margin: 0,
                }}
              >
                {PROFILE.identity.location} · {studyYear}-Year B.E. AI &amp; ML
              </p>
            </div>

            <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
              {/* TODO(sumit): add Sumit_Kolgire_Resume.pdf (without phone/signature) into website/public/ */}
              {hasResumePdf ? (
                <a
                  href="/Sumit_Kolgire_Resume.pdf"
                  download="Sumit_Kolgire_Resume.pdf"
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "11px",
                    color: "#fff",
                    background: "var(--seal)",
                    padding: "10px 18px",
                    textDecoration: "none",
                    letterSpacing: ".06em",
                    display: "inline-block",
                  }}
                >
                  Download PDF ↓
                </a>
              ) : (
                <span
                  title="Upload public/Sumit_Kolgire_Resume.pdf to enable direct PDF download"
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "10px",
                    color: "var(--text4)",
                    border: "1px dashed var(--border2)",
                    padding: "9px 14px",
                    letterSpacing: ".05em",
                  }}
                >
                  PDF Upload Pending
                </span>
              )}
              <PrintCvButton />
            </div>
          </div>

          <p
            style={{
              fontSize: "16px",
              color: "var(--text)",
              lineHeight: 1.65,
              maxWidth: "70ch",
              marginBottom: "12px",
            }}
          >
            {PROFILE.identity.headline}
          </p>
          <p
            style={{
              fontSize: "14.5px",
              color: "var(--text2)",
              lineHeight: 1.75,
              maxWidth: "74ch",
              marginBottom: "24px",
            }}
          >
            {PROFILE.identity.summary}
          </p>

          {/* Contact & Links strip (no phone number) */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px 24px", paddingTop: "16px", borderTop: "1px solid var(--border)" }}>
            <a
              href={`mailto:${PROFILE.identity.email}`}
              style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--seal)", textDecoration: "none" }}
            >
              {PROFILE.identity.email}
            </a>
            <a
              href={PROFILE.identity.links.github}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--text2)", textDecoration: "none" }}
            >
              GitHub ({PROFILE.identity.links.githubHandle}) ↗
            </a>
            <a
              href={PROFILE.identity.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--text2)", textDecoration: "none" }}
            >
              LinkedIn ↗
            </a>
            <a
              href={PROFILE.identity.links.product}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--text2)", textDecoration: "none" }}
            >
              novelman.in ↗
            </a>
          </div>
        </div>
      </section>

      <div style={{ maxWidth: "var(--site-width)", margin: "0 auto", padding: "48px 40px 80px", display: "flex", flexDirection: "column", gap: "56px" }} className="cv-body">
        {/* ── EXPERIENCE ─────────────────────────────────────────── */}
        <section aria-labelledby="cv-experience" className="cv-block">
          <h2 id="cv-experience" className="cv-heading">
            Experience
          </h2>
          <div style={{ position: "relative", paddingLeft: "22px", borderLeft: "1px solid var(--border)" }}>
            {PROFILE.experience.map((exp, idx) => (
              <div
                key={`${exp.role}-${exp.organization}`}
                className="cv-item"
                style={{
                  position: "relative",
                  paddingBottom: idx < PROFILE.experience.length - 1 ? "28px" : 0,
                }}
              >
                <div
                  aria-hidden="true"
                  className="cv-dot"
                  style={{
                    position: "absolute",
                    left: "-26px",
                    top: "6px",
                    width: "7px",
                    height: "7px",
                    borderRadius: "50%",
                    background: idx === 0 ? "var(--seal)" : "var(--border3)",
                  }}
                />
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "4px" }}>
                  <h3 style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "1.2rem", fontWeight: 400, color: "var(--text)", margin: 0 }}>
                    {exp.role}
                  </h3>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "10.5px", color: "var(--text3)" }}>
                    {exp.period}
                  </span>
                </div>
                <div style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--seal)", marginBottom: "10px" }}>
                  {exp.organization} · {exp.location}
                </div>
                <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "6px" }}>
                  {exp.highlights.map((item) => (
                    <li key={item} style={{ fontSize: "14px", color: "var(--text2)", lineHeight: 1.65 }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* ── EDUCATION ──────────────────────────────────────────── */}
        <section aria-labelledby="cv-education" className="cv-block">
          <h2 id="cv-education" className="cv-heading">
            Education
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {PROFILE.education.map((edu) => (
              <div
                key={edu.degree}
                className="cv-item"
                style={{
                  borderBottom: "1px solid var(--border)",
                  paddingBottom: "18px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "4px" }}>
                  <h3 style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "1.18rem", fontWeight: 400, color: "var(--text)", margin: 0 }}>
                    {edu.degree}
                  </h3>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "10.5px", color: "var(--text3)" }}>
                    {edu.period}
                  </span>
                </div>
                <div style={{ fontSize: "14px", color: "var(--text2)", marginBottom: edu.grade || edu.coursework ? "8px" : 0 }}>
                  {edu.institution} · {edu.location}
                </div>
                {edu.grade && (
                  <div style={{ fontFamily: "var(--mono)", fontSize: "11px", color: "var(--gold)", marginBottom: edu.coursework ? "10px" : 0 }}>
                    {edu.grade}
                  </div>
                )}
                {edu.coursework && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {edu.coursework.map((cw) => (
                      <span
                        key={cw}
                        className="cv-chip"
                        style={{
                          fontFamily: "var(--mono)",
                          fontSize: "10px",
                          color: "var(--text3)",
                          border: "1px solid var(--border)",
                          background: "var(--bg2)",
                          padding: "2px 8px",
                        }}
                      >
                        {cw}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── PROJECTS ───────────────────────────────────────────── */}
        <section aria-labelledby="cv-projects" className="cv-block">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "20px" }}>
            <h2 id="cv-projects" className="cv-heading" style={{ marginBottom: 0 }}>
              Projects
            </h2>
            <Link href="/projects" className="no-print" style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--seal)", textDecoration: "none" }}>
              All case studies →
            </Link>
          </div>
          <div className="cv-projects-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            {projects.map((proj) => (
              <Link
                key={proj.slug}
                href={`/projects/${proj.slug}`}
                className="cv-item cv-project-card"
                style={{
                  textDecoration: "none",
                  border: "1px solid var(--border)",
                  background: "var(--bg2)",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--seal)", letterSpacing: ".08em" }}>
                    {proj.code ? `[${proj.code}]` : "PROJECT"}
                  </span>
                  <span style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--text4)" }}>
                    {proj.period ?? new Date(proj.date).getFullYear()}
                  </span>
                </div>
                <h3 style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "1.12rem", fontWeight: 400, color: "var(--text)", margin: 0 }}>
                  {proj.title}
                </h3>
                <p style={{ fontSize: "13px", color: "var(--text2)", lineHeight: 1.6, margin: 0, flex: 1 }}>
                  {proj.excerpt}
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                  {proj.stack.slice(0, 5).map((tech) => (
                    <span
                      key={tech}
                      className="cv-chip"
                      style={{
                        fontFamily: "var(--mono)",
                        fontSize: "9.5px",
                        color: "var(--text3)",
                        border: "1px solid var(--border)",
                        padding: "1px 6px",
                      }}
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ── PUBLICATIONS ───────────────────────────────────────── */}
        <section aria-labelledby="cv-publications" className="cv-block">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "20px" }}>
            <h2 id="cv-publications" className="cv-heading" style={{ marginBottom: 0 }}>
              Publications
            </h2>
            <Link href="/research" className="no-print" style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--seal)", textDecoration: "none" }}>
              Research archive →
            </Link>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {papers.map((paper) => (
              <div
                key={paper.slug}
                className="cv-item"
                style={{
                  border: "1px solid var(--border)",
                  background: "var(--bg2)",
                  padding: "20px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--seal)", letterSpacing: ".06em" }}>
                  {paper.venue}
                  {paper.volume ? ` · Vol. ${paper.volume}` : ""}
                  {paper.issue ? `, Issue ${paper.issue}` : ""}
                  {paper.issn ? ` · ISSN ${paper.issn}` : ""}
                </div>
                <Link href={`/research/${paper.slug}`} style={{ textDecoration: "none" }}>
                  <h3 style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "1.18rem", fontWeight: 400, color: "var(--text)", margin: 0 }}>
                    {paper.title}
                  </h3>
                </Link>
                <div style={{ fontSize: "13px", color: "var(--text2)" }}>
                  {paper.authors.map((a, idx) => (
                    <span key={a.name}>
                      {idx > 0 && ", "}
                      {a.isMe ? <strong style={{ color: "var(--text)" }}>{a.name}</strong> : a.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── SKILLS ─────────────────────────────────────────────── */}
        <section aria-labelledby="cv-skills" className="cv-block">
          <h2 id="cv-skills" className="cv-heading">
            Technical Skills
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {PROFILE.skillGroups.map((group) => (
              <div
                key={group.category}
                className="cv-item cv-skill-row"
                style={{
                  display: "grid",
                  gridTemplateColumns: "180px 1fr",
                  gap: "16px",
                  alignItems: "start",
                  paddingBottom: "14px",
                  borderBottom: "1px solid var(--border)",
                }}
              >
                <span style={{ fontFamily: "var(--mono)", fontSize: "10.5px", color: "var(--text3)", letterSpacing: ".08em", textTransform: "uppercase", paddingTop: "3px" }}>
                  {group.category}
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {group.items.map((skill) => (
                    <span
                      key={skill}
                      className="cv-chip"
                      style={{
                        fontFamily: "var(--mono)",
                        fontSize: "10.5px",
                        color: "var(--text2)",
                        border: "1px solid var(--border2)",
                        background: "var(--bg2)",
                        padding: "3px 9px",
                      }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── CERTIFICATIONS & ACHIEVEMENTS ──────────────────────── */}
        <div className="cv-two-col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "40px" }}>
          <section aria-labelledby="cv-certs" className="cv-block">
            <h2 id="cv-certs" className="cv-heading">
              Certifications
            </h2>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "12px" }}>
              {PROFILE.certifications.map((cert) => (
                <li
                  key={`${cert.title}-${cert.issuer}`}
                  className="cv-item"
                  style={{
                    borderBottom: "1px solid var(--border)",
                    paddingBottom: "10px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: "12px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "14px", color: "var(--text)", fontWeight: 500 }}>
                      {cert.title}
                    </div>
                    <div style={{ fontFamily: "var(--mono)", fontSize: "10.5px", color: "var(--text3)" }}>
                      {cert.issuer}
                    </div>
                  </div>
                  {cert.certificateUrl && (
                    <a
                      href={cert.certificateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--seal)", textDecoration: "none" }}
                    >
                      Credential ↗
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="cv-achievements" className="cv-block">
            <h2 id="cv-achievements" className="cv-heading">
              Achievements
            </h2>
            <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "10px" }}>
              {PROFILE.achievements.map((ach) => (
                <li key={ach} className="cv-item" style={{ fontSize: "14px", color: "var(--text2)", lineHeight: 1.65 }}>
                  {ach}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <style>{`
        .cv-heading {
          font-family: var(--serif);
          font-size: 1.55rem;
          font-style: italic;
          font-weight: 400;
          color: var(--text);
          margin: 0 0 22px;
        }
        .cv-project-card:hover {
          border-color: var(--border3) !important;
          background: var(--bg3) !important;
        }
        @media (max-width: 768px) {
          .cv-header-section, .cv-body {
            padding-left: 20px !important;
            padding-right: 20px !important;
          }
          .cv-projects-grid, .cv-two-col {
            grid-template-columns: 1fr !important;
          }
          .cv-skill-row {
            grid-template-columns: 1fr !important;
            gap: 8px !important;
          }
        }
        @media print {
          .no-print {
            display: none !important;
          }
          .cv-root {
            background: #ffffff !important;
            color: #111111 !important;
          }
          .cv-header-section, .cv-body {
            padding: 0 !important;
            max-width: 100% !important;
            gap: 18pt !important;
          }
          .cv-header-section {
            padding-bottom: 12pt !important;
            border-bottom: 1pt solid #cccccc !important;
            margin-bottom: 14pt !important;
          }
          .cv-heading {
            font-size: 13pt !important;
            margin-bottom: 8pt !important;
            border-bottom: 0.75pt solid #dddddd !important;
            padding-bottom: 3pt !important;
            color: #000000 !important;
          }
          .cv-item {
            page-break-inside: avoid;
            break-inside: avoid;
            border-color: #dddddd !important;
            background: #ffffff !important;
          }
          .cv-chip {
            border: 0.5pt solid #aaaaaa !important;
            background: #f5f5f5 !important;
            color: #111111 !important;
            font-size: 8.5pt !important;
          }
          .cv-projects-grid {
            grid-template-columns: 1fr 1fr !important;
            gap: 8pt !important;
          }
          .cv-two-col {
            grid-template-columns: 1fr 1fr !important;
            gap: 16pt !important;
          }
          .cv-dot {
            background: #333333 !important;
          }
        }
      `}</style>
    </main>
  );
}
