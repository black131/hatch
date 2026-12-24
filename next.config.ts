import type { NextConfig } from "next";
import path from "path";

/** Companies that keep CVs on their own server (lib/cv-store.ts): browsers may upload there, and their own address opens their careers page. */
const cvStores = JSON.parse(process.env.CV_STORES?.trim() || "[]") as { url: string; host?: string; slug?: string }[];

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy. Next.js injects small inline scripts, so scripts
 * allow 'unsafe-inline' (a per-request nonce would make every page dynamic).
 * Everything else is locked to this site and the Supabase project.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${cvStores.map((s) => ` ${new URL(s.url).origin}`).join("")}${isDev ? " ws: http://localhost:*" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  turbopack: {
    root: path.join(__dirname),
  },
  async redirects() {
    return [
      ["/privacy", "/gizlilik"],
      ["/gizlilik-politikasi", "/gizlilik"],
      ["/terms", "/kosullar"],
      ["/kullanim-kosullari", "/kosullar"],
      ["/cookies", "/cerez"],
      ["/cerez-politikasi", "/cerez"],
    ].map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  async rewrites() {
    return {
      beforeFiles: cvStores.flatMap((s) => (s.host && s.slug ? [{ source: "/", has: [{ type: "host" as const, value: s.host }], destination: `/c/${s.slug}` }] : [])),
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
