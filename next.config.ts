import type { NextConfig } from "next";

/**
 * The strict part of the policy (default-src, script-src…) is written into each
 * page by scripts/csp.mjs, because it lists hashes only known after the build.
 * This header carries what a <meta> tag is not allowed to set, plus a safety net.
 */
const headerPolicy = ["base-uri 'none'", "object-src 'none'", "form-action 'none'", "frame-ancestors 'none'"].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: headerPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  // Keeps `next dev` from writing extra markdown files at the project root.
  agentRules: false,
  poweredByHeader: false,
  // Two root layouts (one per language) need a 404 page that belongs to neither.
  experimental: { globalNotFound: true },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  // The old site had a page for editing clients: its links must not break.
  redirects: async () => [{ source: "/clients", destination: "/", permanent: true }],
};

export default nextConfig;
