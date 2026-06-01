"use client";

import { useEffect } from "react";

interface ReadingProgressTrackerProps {
  slug: string;
  title: string;
}

export function ReadingProgressTracker({ slug, title }: ReadingProgressTrackerProps) {
  useEffect(() => {
    // ── Restore Scroll Position if requested ──────────────────────
    const query = new URLSearchParams(window.location.search);
    if (query.get("resume") === "true") {
      const savedScroll = localStorage.getItem(`reading-scroll:${slug}`);
      if (savedScroll) {
        const top = parseInt(savedScroll, 10);
        if (!Number.isNaN(top) && top > 0) {
          // Use requestAnimationFrame to ensure layout is settled first
          requestAnimationFrame(() => {
            window.scrollTo({ top, behavior: "smooth" });
          });
        }
      }
    }

    // ── Scroll Event Handler with requestAnimationFrame Throttling ──
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollTop = window.scrollY || document.documentElement.scrollTop;
          const docHeight = document.documentElement.scrollHeight;
          const winHeight = window.innerHeight;
          const scrollable = docHeight - winHeight;
          
          let progress = scrollable > 0 ? (scrollTop / scrollable) * 100 : 0;
          progress = Math.min(100, Math.max(0, progress));

          // If scrolled very close to bottom, consider it 100% read
          if (scrollTop + winHeight >= docHeight - 80) {
            progress = 100;
          }

          localStorage.setItem(`reading-progress:${slug}`, progress.toFixed(1));
          localStorage.setItem(`reading-scroll:${slug}`, String(Math.round(scrollTop)));

          // Update last read article metadata for resume prompt card
          localStorage.setItem(
            "last-read-article",
            JSON.stringify({
              slug,
              title,
              progress: parseFloat(progress.toFixed(1)),
              scrollY: Math.round(scrollTop),
              updatedAt: Date.now(),
            })
          );

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    
    // Trigger once on mount to establish initial progress
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [slug, title]);

  return null;
}
