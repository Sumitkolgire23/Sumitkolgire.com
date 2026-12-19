import type { Metadata } from "next";
import Link from "next/link";
import { PROFILE, getStudyYearLabel } from "@/content/data/profile";
import { jsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
  title: `About — ${PROFILE.identity.shortName}`,
  description: PROFILE.identity.headline,
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: `About — ${PROFILE.identity.shortName}`,
    description: PROFILE.identity.headline,
    type: "profile",
    url: "/about",
  },
};

export default function AboutPage() {
  const studyYear = getStudyYearLabel();
  const primaryDegree = PROFILE.education[0];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sumitkolgire.com";

  const knowsAbout = Array.from(
    new Set(PROFILE.skillGroups.flatMap((g) => g.items))
  );

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: PROFILE.identity.name,
    alternateName: PROFILE.identity.shortName,
    url: `${siteUrl}/about`,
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
    <main style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(personJsonLd) }}
      />

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section
        className="about-section"
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "80px 40px 60px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: 0,
            right: "40px",
            fontFamily: "var(--serif)",
            fontSize: "220px",
            fontStyle: "italic",
            color: "rgba(255,255,255,.018)",
            lineHeight: 1,
            pointerEvents: "none",
            userSelect: "none",
          }}
        >
          A
        </div>

        <div style={{ maxWidth: "var(--content-width)", margin: "0 auto", position: "relative" }}>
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
            About
          </div>

          <h1
            style={{
              fontFamily: "var(--serif)",
              fontSize: "clamp(2.4rem, 5vw, 3.6rem)",
              fontStyle: "italic",
              fontWeight: 400,
              color: "var(--text)",
              lineHeight: 1.1,
              marginBottom: "28px",
            }}
          >
            {PROFILE.identity.shortName}
          </h1>

          <div
            style={{
              maxWidth: "600px",
              display: "flex",
              flexDirection: "column",
              gap: "1.2em",
              fontSize: "16px",
              color: "var(--text2)",
              lineHeight: 1.88,
            }}
          >
            <p>
              {studyYear}-year engineering student ({primaryDegree.degree},{" "}
              {primaryDegree.startDate.slice(0, 4)}–{primaryDegree.endDate.slice(0, 4)}).{" "}
              {PROFILE.identity.headline}
            </p>
            <p>{PROFILE.identity.summary}</p>
            <p>
              I&apos;m interested in the space between <em>research</em> and{" "}
              <em>product</em> — where theory gets stress-tested by real users,
              real constraints, and real failure modes. This site is a lab
              notebook, not just a portfolio: a portfolio shows the good stuff,
              a lab notebook shows the thinking.
            </p>
          </div>
        </div>
      </section>

      {/* ── CURRENTLY ─────────────────────────────────────────────── */}
      <section
        className="about-section"
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "60px 40px",
          background: "var(--bg2)",
        }}
      >
        <div style={{ maxWidth: "var(--content-width)", margin: "0 auto" }}>
          <div className="about-two-col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "80px", alignItems: "start" }}>
            {/* Left: currently building */}
            <div>
              <h2
                style={{
                  fontFamily: "var(--serif)",
                  fontSize: "1.5rem",
                  fontStyle: "italic",
                  fontWeight: 400,
                  color: "var(--text)",
                  marginBottom: "28px",
                }}
              >
                Currently building
              </h2>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {PROFILE.about.currentlyBuilding.map((p, i, arr) => (
                  <div
                    key={p.name}
                    className="about-kv-row"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "130px 1fr",
                      gap: "16px",
                      alignItems: "baseline",
                      padding: "14px 0",
                      borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
                    }}
                  >
                    {p.href ? (
                      <Link
                        href={p.href}
                        style={{
                          fontFamily: "var(--mono)",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "var(--text)",
                          letterSpacing: ".04em",
                          textDecoration: "none",
                        }}
                      >
                        {p.name}
                      </Link>
                    ) : (
                      <span
                        style={{
                          fontFamily: "var(--mono)",
                          fontSize: "12px",
                          fontWeight: 600,
                          color: "var(--text)",
                          letterSpacing: ".04em",
                        }}
                      >
                        {p.name}
                      </span>
                    )}
                    <span
                      style={{
                        fontFamily: "var(--serif)",
                        fontStyle: "italic",
                        fontSize: "14px",
                        color: "var(--text2)",
                      }}
                    >
                      {p.desc}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: currently reading/watching etc */}
            <div>
              <h2
                style={{
                  fontFamily: "var(--serif)",
                  fontSize: "1.5rem",
                  fontStyle: "italic",
                  fontWeight: 400,
                  color: "var(--text)",
                  marginBottom: "28px",
                }}
              >
                Currently
              </h2>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {PROFILE.about.currently.map((item, i, arr) => (
                  <div
                    key={item.label}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "90px 1fr",
                      gap: "12px",
                      padding: "12px 0",
                      alignItems: "baseline",
                      borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "var(--mono)",
                        fontSize: "9px",
                        color: "var(--text3)",
                        letterSpacing: ".1em",
                        textTransform: "uppercase",
                      }}
                    >
                      {item.label}
                    </span>
                    <span style={{ fontSize: "14px", color: "var(--text2)", fontStyle: "italic" }}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── EDUCATION, EXPERIENCE & SKILLS SNAPSHOT ──────────────── */}
      <section
        className="about-section"
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "60px 40px",
        }}
      >
        <div style={{ maxWidth: "var(--content-width)", margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "12px", marginBottom: "32px" }}>
            <h2
              style={{
                fontFamily: "var(--serif)",
                fontSize: "1.5rem",
                fontStyle: "italic",
                fontWeight: 400,
                color: "var(--text)",
                margin: 0,
              }}
            >
              Background &amp; Stack
            </h2>
            <Link
              href="/cv"
              style={{
                fontFamily: "var(--mono)",
                fontSize: "10.5px",
                color: "var(--seal)",
                textDecoration: "none",
                letterSpacing: ".07em",
              }}
            >
              View full CV / Résumé →
            </Link>
          </div>

          <div className="about-summary-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "28px", marginBottom: "28px" }}>
            <div style={{ border: "1px solid var(--border)", background: "var(--bg2)", padding: "22px" }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--seal)", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: "10px" }}>
                Education
              </div>
              <div style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "1.1rem", color: "var(--text)", marginBottom: "4px" }}>
                {primaryDegree.degree}
              </div>
              <div style={{ fontSize: "13px", color: "var(--text2)", marginBottom: "6px" }}>
                {primaryDegree.institution}
              </div>
              <div style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text3)" }}>
                {primaryDegree.period} · {primaryDegree.grade}
              </div>
            </div>

            <div style={{ border: "1px solid var(--border)", background: "var(--bg2)", padding: "22px" }}>
              <div style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--seal)", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: "10px" }}>
                Experience
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {PROFILE.experience.map((exp) => (
                  <div key={`${exp.role}-${exp.organization}`} style={{ fontSize: "13px", color: "var(--text2)", lineHeight: 1.5 }}>
                    <strong style={{ color: "var(--text)", fontWeight: 500 }}>{exp.role}</strong> · {exp.organization}{" "}
                    <span style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text4)" }}>
                      ({exp.period})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ border: "1px solid var(--border)", background: "var(--bg2)", padding: "22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
              <span style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--seal)", letterSpacing: ".12em", textTransform: "uppercase" }}>
                Core Skills
              </span>
              <Link href="/cv" style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--text3)", textDecoration: "none" }}>
                All {knowsAbout.length} skills &amp; certifications on /cv →
              </Link>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {PROFILE.skillGroups.slice(0, 5).flatMap((g) => g.items.slice(0, 4)).map((skill) => (
                <span
                  key={skill}
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "10px",
                    color: "var(--text2)",
                    border: "1px solid var(--border)",
                    padding: "2px 8px",
                    background: "var(--bg)",
                  }}
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── OBSESSIONS ───────────────────────────────────────────── */}
      <section
        className="about-section"
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "60px 40px",
          background: "var(--bg2)",
        }}
      >
        <div style={{ maxWidth: "var(--content-width)", margin: "0 auto" }}>
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.5rem",
              fontStyle: "italic",
              fontWeight: 400,
              color: "var(--text)",
              marginBottom: "36px",
            }}
          >
            Current Obsessions
          </h2>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {PROFILE.about.obsessions.map((item, i, arr) => (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px",
                  padding: "18px 0",
                  borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
                  alignItems: "baseline",
                }}
              >
                <span style={{ fontSize: "15px", fontWeight: 500, color: "var(--text)" }}>
                  {item.label}
                </span>
                <span
                  style={{
                    fontFamily: "var(--serif)",
                    fontStyle: "italic",
                    fontSize: "14px",
                    color: "var(--text3)",
                  }}
                >
                  {item.note}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TIMELINE ─────────────────────────────────────────────── */}
      <section
        className="about-section"
        style={{
          borderBottom: "1px solid var(--border)",
          padding: "60px 40px",
        }}
      >
        <div style={{ maxWidth: "var(--content-width)", margin: "0 auto" }}>
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.5rem",
              fontStyle: "italic",
              fontWeight: 400,
              color: "var(--text)",
              marginBottom: "48px",
            }}
          >
            The Path So Far
          </h2>

          <div style={{ position: "relative", paddingLeft: "24px", borderLeft: "1px solid var(--border)" }}>
            {PROFILE.about.timeline.map((item, i) => (
              <div
                key={`${item.year}-${item.title}`}
                style={{
                  position: "relative",
                  paddingBottom: i < PROFILE.about.timeline.length - 1 ? "40px" : "0",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "-32px",
                    top: "4px",
                    width: "7px",
                    height: "7px",
                    borderRadius: "50%",
                    background: i === 0 ? "var(--seal)" : "var(--border3)",
                    border: `1px solid ${i === 0 ? "var(--seal)" : "var(--border2)"}`,
                  }}
                />
                <div
                  style={{
                    fontFamily: "var(--mono)",
                    fontSize: "10px",
                    color: "var(--text3)",
                    letterSpacing: ".12em",
                    marginBottom: "6px",
                  }}
                >
                  {item.year}
                </div>
                <div
                  style={{
                    fontSize: "15px",
                    fontWeight: 500,
                    color: "var(--text)",
                    marginBottom: "6px",
                  }}
                >
                  {item.title}
                </div>
                <p style={{ fontSize: "14px", color: "var(--text2)", lineHeight: 1.72, margin: 0 }}>
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CONTACT ──────────────────────────────────────────────── */}
      <section className="about-section" style={{ padding: "60px 40px", background: "var(--bg2)" }}>
        <div style={{ maxWidth: "var(--content-width)", margin: "0 auto" }}>
          <h2
            style={{
              fontFamily: "var(--serif)",
              fontSize: "1.5rem",
              fontStyle: "italic",
              fontWeight: 400,
              color: "var(--text)",
              marginBottom: "16px",
            }}
          >
            Get in Touch
          </h2>
          <p
            style={{
              fontSize: "15px",
              color: "var(--text2)",
              lineHeight: 1.8,
              marginBottom: "32px",
              maxWidth: "48ch",
            }}
          >
            Open to AI / Full-Stack Engineering internships, research
            collaborations, and thoughtful conversations. Not open to cold
            outreach trying to sell me something.
          </p>
          <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", alignItems: "center" }}>
            <a
              href={`mailto:${PROFILE.identity.email}`}
              className="about-social-link"
              style={{ color: "var(--seal)" }}
            >
              {PROFILE.identity.email} ↗
            </a>
            <a
              href={PROFILE.identity.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="about-social-link"
            >
              GitHub ↗
            </a>
            <a
              href={PROFILE.identity.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="about-social-link"
            >
              LinkedIn ↗
            </a>
            <Link href="/cv" className="about-social-link">
              CV / Résumé →
            </Link>
          </div>
        </div>
      </section>

      <style>{`
        @media (max-width: 768px) {
          .about-section {
            padding-left: 20px !important;
            padding-right: 20px !important;
          }
          .about-two-col, .about-summary-grid {
            grid-template-columns: 1fr !important;
            gap: 36px !important;
          }
          .about-kv-row {
            grid-template-columns: 1fr !important;
            gap: 4px !important;
          }
        }
      `}</style>
    </main>
  );
}
