"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TiltCard } from "@/components/ui/TiltCard";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getFeatureFlags } from "@/lib/features";
import { ProjectStatusBadge } from "@/components/ui/ProjectStatusBadge";
import { X } from "lucide-react";

type Project = {
  slug: string;
  code?: string;
  title: string;
  excerpt?: string;
  projectStatus?: string;
  stack: string[];
};

export function HomeProjects({ projects }: { projects: Project[] }) {
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  // ── Pinned horizontal scroll (feature-flagged) ─────────────────────────
  useEffect(() => {
    if (!getFeatureFlags().scrollAnimations) return;

    gsap.registerPlugin(ScrollTrigger);

    const track = document.querySelector(".projects-track") as HTMLElement | null;
    if (!track) return;

    const cards = track.querySelectorAll(".project-card-item");
    if (cards.length < 2) return; // not enough cards to warrant horizontal scroll

    const totalWidth = track.scrollWidth;
    const viewWidth = window.innerWidth;
    const scrollDistance = totalWidth - viewWidth;

    // Only enable on wide screens (≥1024 px)
    if (scrollDistance <= 0 || viewWidth < 1024) return;

    const ctx = gsap.context(() => {
      gsap.to(track, {
        x: () => -scrollDistance,
        ease: "none",
        scrollTrigger: {
          trigger: ".projects-section",
          start: "top top",
          end: () => `+=${scrollDistance}`,
          scrub: 1,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
    });

    return () => ctx.revert();
  }, []);

  const handleCardClick = (e: React.MouseEvent, proj: Project) => {
    // If mobile viewport, degrade gracefully to standard page route navigation
    if (window.innerWidth < 1024 || window.matchMedia("(pointer: coarse)").matches) {
      return;
    }
    e.preventDefault();
    setActiveProject(proj);
  };

  if (projects.length === 0) return null;

  return (
    <section
      id="projects"
      className="page-section projects-section"
      style={{ background: "var(--bg)", position: "relative" }}
    >
      <div aria-hidden="true" style={{ position: "absolute", fontFamily: "var(--serif)", fontStyle: "italic", fontSize: "200px", color: "rgba(255,255,255,.015)", pointerEvents: "none", userSelect: "none", right: "28px", top: "32px", lineHeight: 1 }}>P</div>

      <div className="section-container">
        {/* Header */}
        <div className="reveal" style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "44px", paddingBottom: "14px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: "14px" }}>
            <span style={{ fontFamily: "var(--serif)", fontSize: "2.8rem", fontStyle: "italic", color: "rgba(255,255,255,.04)", lineHeight: 1 }}>04</span>
            <div>
              <span className="section-title" style={{ fontSize: "1.05rem", fontWeight: 500, color: "var(--text)" }}>Projects</span>
              <span style={{ display: "block", fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)", marginTop: "3px", letterSpacing: ".1em", textTransform: "uppercase" }}>Active builds · Living lab</span>
            </div>
          </div>
          <Link href="/projects" style={{ fontFamily: "var(--mono)", fontSize: "10px", color: "var(--seal)", textDecoration: "none", letterSpacing: ".07em" }}>All projects →</Link>
        </div>

        {/* Projects Grid with CSS Masonry structure */}
        <div
          className="projects-masonry projects-track"
          style={{
            position: "relative",
            zIndex: 1,
          }}
        >
          {projects.map((proj, i) => (
            <TiltCard 
              key={proj.slug} 
              className="reveal project-card-item"
              style={{ display: "inline-block", width: "100%" }}
            >
              <Link
                href={`/projects/${proj.slug}`}
                onClick={(e) => handleCardClick(e, proj)}
                className="project-aurora-glow"
                style={{
                  background: "var(--bg2)",
                  border: "1px solid var(--border)",
                  padding: "24px",
                  textDecoration: "none",
                  color: "inherit",
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  transition: "all .3s",
                  position: "relative",
                  overflow: "hidden",
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--border3)";
                  (e.currentTarget as HTMLElement).style.background = "var(--bg3)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--border)";
                  (e.currentTarget as HTMLElement).style.background = "var(--bg2)";
                }}
              >
                {/* Bottom bar accent on hover */}
                <div className="bottom-accent" style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "2px", background: "var(--seal)", transform: "scaleX(0)", transformOrigin: "left", transition: "transform .35s" }} />

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", gap: "10px" }}>
                  <div style={{ fontFamily: "var(--mono)", fontSize: "9.5px", color: "var(--text4)", letterSpacing: ".15em" }}>
                    [{proj.code ?? `SK-00${i + 1}`}]
                  </div>
                  <ProjectStatusBadge status={proj.projectStatus as any ?? "active"} />
                </div>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.28rem", fontStyle: "italic", color: "var(--text)", marginBottom: "10px", lineHeight: 1.28, fontWeight: 400 }}>{proj.title}</h3>
                <p style={{ fontSize: "12.8px", color: "var(--text2)", lineHeight: 1.7, flex: 1, marginBottom: "18px" }}>{proj.excerpt}</p>
                <div style={{ display: "flex", gap: "5px", flexWrap: "wrap", paddingTop: "12px", borderTop: "1px solid var(--border)" }}>
                  {proj.stack.slice(0, 3).map(t => (
                    <span key={t} style={{ fontFamily: "var(--mono)", fontSize: "9px", color: "var(--text3)", padding: "2px 7px", border: "1px solid var(--border)", letterSpacing: ".04em" }}>{t}</span>
                  ))}
                </div>
              </Link>
            </TiltCard>
          ))}
        </div>
      </div>

      {/* ── CASE STUDY DRAWER ────────────────────────────────────────────────── */}
      {activeProject && (
        <div 
          className="fixed inset-0 z-[10000] flex justify-end select-none"
          onClick={() => setActiveProject(null)}
        >
          {/* Backdrop overlay */}
          <div className="absolute inset-0 bg-black/75 backdrop-blur-[1.5px] transition-opacity duration-300 animate-fade-in" />
          
          {/* Sliding Panel */}
          <div 
            className="w-[450px] max-w-[calc(100vw-30px)] bg-bg2 border-l border-border h-full relative z-10 shadow-2xl flex flex-col p-8 transition-transform duration-300 animate-drawer-slide"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/50 pb-4 mb-6">
              <span className="font-mono text-[9px] font-bold text-text4 tracking-widest uppercase">
                Project Spec Sheet
              </span>
              <button 
                onClick={() => setActiveProject(null)}
                className="text-text4 hover:text-text p-1 border border-transparent hover:border-border rounded bg-transparent transition-all cursor-pointer pt-0.5"
                aria-label="Close panel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            
            {/* Content */}
            <div className="flex-1 overflow-y-auto pr-1.5 scrollbar-thin select-text space-y-6">
              <div className="flex flex-col gap-3">
                <ProjectStatusBadge status={activeProject.projectStatus as any ?? "active"} className="w-max" />
                <h2 className="font-serif font-medium italic text-2xl text-text leading-tight">
                  {activeProject.title}
                </h2>
              </div>
              
              <p className="font-mono text-[11px] text-text2 leading-relaxed bg-bg3/40 border border-border/40 p-4 rounded">
                {activeProject.excerpt}
              </p>
              
              {/* Tech Stack */}
              <div>
                <h4 className="font-mono text-[9px] font-semibold text-text3 uppercase tracking-wider mb-2.5">
                  Engine Stack
                </h4>
                <div className="flex gap-2 flex-wrap">
                  {activeProject.stack.map(tech => (
                    <span 
                      key={tech}
                      className="font-mono text-[9px] text-text3 px-2.5 py-1 border border-border bg-bg3/10"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Footer Actions */}
            <div className="border-t border-border/50 pt-5 mt-6 flex justify-end">
              <Link 
                href={`/projects/${activeProject.slug}`}
                onClick={() => setActiveProject(null)}
                className="font-mono text-[10px] font-bold text-seal hover:text-white border border-seal/30 hover:border-seal px-4 py-2.5 rounded transition-colors text-center"
              >
                Read Full Case Study →
              </Link>
            </div>
          </div>
        </div>
      )}

      <style>{`
        /* Dynamic responsive masonry columns */
        .projects-masonry {
          column-count: 3;
          column-gap: 16px;
        }
        .projects-masonry .project-card-item {
          break-inside: avoid;
          margin-bottom: 16px;
        }
        #projects .project-aurora-glow:hover .bottom-accent {
          transform: scaleX(1) !important;
        }

        .animate-drawer-slide {
          animation: drawerSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes drawerSlideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }

        @media (max-width: 1100px) {
          .projects-masonry { column-count: 2 !important; }
        }
        @media (max-width: 680px) {
          .projects-masonry { column-count: 1 !important; }
        }
      `}</style>
    </section>
  );
}
