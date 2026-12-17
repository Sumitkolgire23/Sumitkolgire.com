import type { NextConfig } from "next";
import path from "path";
import createBundleAnalyzer from "@next/bundle-analyzer";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // ── IMAGES ──────────────────────────────────────────────
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/**",
      },
    ],
    formats: ["image/avif", "image/webp"],
  },

  // ── TURBOPACK ───────────────────────────────────────────
  turbopack: {
    root: path.resolve(__dirname),
  },

  // ── SECURITY HEADERS ────────────────────────────────────
  async headers() {
    const devEval = isDev ? " 'unsafe-eval'" : "";

    const strictCSP = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${devEval}`,
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self'",
      "img-src 'self' data: blob: https://cdn.sanity.io https://res.cloudinary.com",
      "media-src 'self' https://res.cloudinary.com",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      "frame-src 'self'",
      "worker-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
      ...(isDev ? [] : ["upgrade-insecure-requests"]),
    ].join("; ");

    // Sanity Studio requires unsafe-eval — scope it ONLY to /studio
    const studioCSP = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      "img-src 'self' data: blob: https://cdn.sanity.io https://res.cloudinary.com",
      "media-src 'self' https://res.cloudinary.com",
      "connect-src 'self' https://*.sanity.io https://*.supabase.co wss://*.supabase.co",
      "frame-src 'self'",
      "worker-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
      ...(isDev ? [] : ["upgrade-insecure-requests"]),
    ].join("; ");

    const commonHeaders = [
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "X-DNS-Prefetch-Control", value: "on" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];

    return [
      // Sanity Studio — relaxed CSP for both /studio and /studio/*
      {
        source: "/studio",
        headers: [
          ...commonHeaders,
          { key: "Content-Security-Policy", value: studioCSP },
        ],
      },
      {
        source: "/studio/:path*",
        headers: [
          ...commonHeaders,
          { key: "Content-Security-Policy", value: studioCSP },
        ],
      },
      // Everything else — strict CSP (still covers /studios-page etc.)
      {
        source: "/((?!studio(?:/|$)).*)",
        headers: [
          ...commonHeaders,
          { key: "Content-Security-Policy", value: strictCSP },
        ],
      },
    ];
  },
};

const withBundleAnalyzer = createBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

export default withBundleAnalyzer(nextConfig);
