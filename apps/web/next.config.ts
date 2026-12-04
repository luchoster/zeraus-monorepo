import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

// The Studio's Presentation tool frames the site, so framing is limited with
// frame-ancestors instead of X-Frame-Options. The local Studio only counts outside production.
const frameAncestors = [
  "'self'",
  "https://zeraus.sanity.studio",
  "https://www.sanity.io",
  "https://*.sanity.studio",
  ...(isProd ? [] : ["http://localhost:3333"]),
].join(" ");

const enforcedCsp = [
  `frame-ancestors ${frameAncestors}`,
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
];

// Full policy, report only for now: violations show in the browser console and nothing is
// blocked. See docs/SECURITY_HEADERS.md before enforcing it.
const reportOnlyCsp = [
  "default-src 'self'",
  // youtube.com serves the player API used by the video modal
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://www.youtube.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://cdn.sanity.io",
  "media-src 'self' blob: https://cdn.sanity.io",
  "connect-src 'self' https://*.api.sanity.io https://*.apicdn.sanity.io wss://*.api.sanity.io https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com https://www.youtube-nocookie.com https://www.youtube.com",
  "worker-src 'self' blob:",
  ...enforcedCsp,
];

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Content-Security-Policy", value: enforcedCsp.join("; ") },
  { key: "Content-Security-Policy-Report-Only", value: reportOnlyCsp.join("; ") },
];

const nextConfig: NextConfig = {
  // Workspace packages shipped as raw TypeScript
  transpilePackages: ["@zeraus/sanity-config"],
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  async redirects() {
    return [
      // Old template paths that map onto a real page
      { source: "/about", destination: "/about-us", permanent: true },
      { source: "/about-me", destination: "/about-us", permanent: true },
      { source: "/team", destination: "/about-us", permanent: true },
      { source: "/works-simple", destination: "/our-work", permanent: true },
      { source: "/works-masonry", destination: "/our-work", permanent: true },
      { source: "/project-details", destination: "/our-work", permanent: true },
    ];
  },
};

export default nextConfig;
