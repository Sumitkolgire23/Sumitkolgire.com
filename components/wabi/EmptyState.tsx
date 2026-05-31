"use client";

import React from "react";

type EmptyStateVariant = "articles" | "diary" | "ideas" | "results" | "connection";

interface EmptyStateProps {
  variant: EmptyStateVariant;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  variant,
  title,
  description,
  actionLabel,
  onAction,
  className = "",
}: EmptyStateProps) {
  // Custom brushed ink icons representing the empty states
  const renderIcon = () => {
    switch (variant) {
      case "articles":
        // Brushed empty scroll
        return (
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-16 h-16 text-text4">
            <path d="M25 20h50c2.76 0 5 2.24 5 5v50c0 2.76-2.24 5-5 5H25c-2.76 0-5-2.24-5-5V25c0-2.76 2.24-5 5-5z" strokeDasharray="3 3" />
            <path d="M30 35h40M30 50h40M30 65h25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.3" />
            <path d="M22 25c0-2.76 2.24-5 5-5s5 2.24 5 5v50c0 2.76-2.24 5-5 5s-5-2.24-5-5V25z" stroke="var(--seal)" fill="var(--bg2)" />
            <circle cx="27" cy="25" r="1.5" fill="var(--seal)" />
            <circle cx="27" cy="75" r="1.5" fill="var(--seal)" />
          </svg>
        );
      case "diary":
        // Brushed ink stone
        return (
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-16 h-16 text-text4">
            <ellipse cx="50" cy="50" rx="35" ry="25" fill="var(--bg3)" stroke="currentColor" />
            <ellipse cx="50" cy="46" rx="20" ry="12" fill="var(--bg)" stroke="currentColor" strokeDasharray="2 2" />
            <path d="M35 50c0 5 15 10 15 10s15-5 15-10" stroke="var(--seal)" strokeWidth="1.2" opacity="0.6" strokeLinecap="round" />
            <circle cx="50" cy="46" r="2" fill="var(--seal)" className="animate-pulse" />
          </svg>
        );
      case "ideas":
        // Seed waiting in soil
        return (
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-16 h-16 text-text4">
            <path d="M15 75c10-5 25-10 35-10s25 5 35 10" stroke="currentColor" strokeLinecap="round" />
            <path d="M50 40c0 0-8 10-8 18s8 12 8 12 8-4 8-12-8-18-8-18z" fill="var(--bg4)" stroke="var(--seal)" strokeWidth="1.2" />
            <path d="M50 35v-10c0-4 4-6 4-6" stroke="var(--gold)" strokeLinecap="round" strokeWidth="1.2" />
            <circle cx="50" cy="52" r="2" fill="var(--seal)" />
          </svg>
        );
      case "results":
        // Ink stain on paper
        return (
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-16 h-16 text-text4">
            <path d="M50 15c10 0 15 8 20 18s12 25 2 35-25 15-35 5S15 45 25 30s15-15 25-15z" fill="var(--bg3)" stroke="currentColor" strokeDasharray="3 3" />
            <circle cx="45" cy="40" r="10" fill="var(--bg5)" stroke="var(--seal)" opacity="0.3" />
            <circle cx="62" cy="55" r="4" fill="var(--seal)" />
            <circle cx="32" cy="58" r="2.5" fill="var(--text4)" />
          </svg>
        );
      case "connection":
        // Broken bridge
        return (
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-16 h-16 text-text4">
            <path d="M10 60c20-10 30-10 35-5" stroke="currentColor" strokeLinecap="round" />
            <path d="M90 60c-20-10-30-10-35-5" stroke="currentColor" strokeLinecap="round" />
            <path d="M45 55l10 10" stroke="var(--seal)" strokeWidth="2" strokeLinecap="round" />
            <line x1="20" y1="58" x2="20" y2="75" stroke="currentColor" opacity="0.4" />
            <line x1="80" y1="58" x2="80" y2="75" stroke="currentColor" opacity="0.4" />
            <line x1="35" y1="57" x2="35" y2="72" stroke="currentColor" opacity="0.4" />
            <line x1="65" y1="57" x2="65" y2="72" stroke="currentColor" opacity="0.4" />
          </svg>
        );
    }
  };

  const getDefaultText = () => {
    switch (variant) {
      case "articles":
        return {
          title: "The scroll remains blank",
          description: "No articles have been written to screen yet. They are currently being drafted in the lab.",
        };
      case "diary":
        return {
          title: "Stillness in the diary",
          description: "No entries exist for this period. The laboratory is quiet, or the notes remain encrypted.",
        };
      case "ideas":
        return {
          title: "No seeds planted yet",
          description: "The idea wall is waiting for its first spark. Check back soon for raw system thoughts.",
        };
      case "results":
        return {
          title: "No matches found in the ink",
          description: "Your search query yielded no results. Try adjusting your query or keywords.",
        };
      case "connection":
        return {
          title: "Signal lost in transit",
          description: "Unable to establish database link. Verify your network connection and try reloading.",
        };
    }
  };

  const defaultText = getDefaultText();
  const displayTitle = title || defaultText.title;
  const displayDesc = description || defaultText.description;

  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 border border-border/60 bg-bg2/10 backdrop-blur-sm rounded-lg max-w-md mx-auto relative overflow-hidden group select-none transition-all duration-300 hover:border-border/80 ${className}`}
    >
      {/* Decorative dithered light grid */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.003)_0.5px,transparent_0.5px)] bg-[size:4px_4px] pointer-events-none" />

      <div className="mb-5 relative shrink-0 transition-transform duration-500 group-hover:scale-105">
        {renderIcon()}
      </div>

      <h3 className="font-serif font-medium italic text-lg text-text mb-2.5 tracking-tight">
        {displayTitle}
      </h3>

      <p className="font-mono text-[11px] text-text3 leading-relaxed max-w-[280px]">
        {displayDesc}
      </p>

      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 font-mono text-[10px] font-bold text-seal hover:text-white border border-seal/30 hover:border-seal px-4 py-2 rounded transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
