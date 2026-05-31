"use client";

import { useEffect, useState } from "react";
import { Copy, Check, Share2 } from "lucide-react";

interface SocialShareProps {
  title: string;
  className?: string;
}

export function SocialShare({ title, className = "" }: SocialShareProps) {
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    // Safely retrieve location in browser environment
    setShareUrl(window.location.href);
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      setCanShare(true);
    }
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy url.");
    }
  };

  const handleNativeShare = async () => {
    if (!canShare) return;
    try {
      await navigator.share({
        title,
        url: shareUrl,
      });
    } catch (err) {
      console.warn("Share cancelled or failed", err);
    }
  };

  const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    `"${title}" by @Sumitkolgire`
  )}&url=${encodeURIComponent(shareUrl)}`;

  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  return (
    <div
      className={`social-share-wrap ${className}`}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        fontFamily: "var(--mono)",
        fontSize: "0.62rem",
        color: "var(--text3)",
      }}
    >
      <span style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}>Share:</span>

      {/* Twitter/X */}
      <a
        href={tweetUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "28px",
          height: "28px",
          borderRadius: "4px",
          border: "1px solid var(--border)",
          background: "var(--bg)",
          color: "var(--text)",
          transition: "border-color 0.2s ease, transform 0.15s ease",
        }}
        className="hover:border-seal hover:scale-105"
        title="Share on X (Twitter)"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </a>

      {/* LinkedIn */}
      <a
        href={linkedInUrl}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "28px",
          height: "28px",
          borderRadius: "4px",
          border: "1px solid var(--border)",
          background: "var(--bg)",
          color: "var(--text)",
          transition: "border-color 0.2s ease, transform 0.15s ease",
        }}
        className="hover:border-seal hover:scale-105"
        title="Share on LinkedIn"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
        </svg>
      </a>

      {/* Copy Link */}
      <button
        onClick={handleCopy}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "28px",
          height: "28px",
          borderRadius: "4px",
          border: "1px solid var(--border)",
          background: "var(--bg)",
          color: copied ? "var(--moss)" : "var(--text)",
          cursor: "pointer",
          transition: "all 0.2s ease",
          padding: 0,
        }}
        className="hover:border-seal hover:scale-105"
        title={copied ? "Copied!" : "Copy Link"}
      >
        {copied ? <Check size={12} /> : <Copy size={12} />}
      </button>

      {/* Mobile Web Share */}
      {canShare && (
        <button
          onClick={handleNativeShare}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "28px",
            height: "28px",
            borderRadius: "4px",
            border: "1px solid var(--border)",
            background: "var(--bg)",
            color: "var(--text)",
            cursor: "pointer",
            transition: "all 0.2s ease",
            padding: 0,
          }}
          className="hover:border-seal hover:scale-105"
          title="Share via device"
        >
          <Share2 size={12} />
        </button>
      )}
    </div>
  );
}
