import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workspace packages shipped as raw TypeScript
  transpilePackages: ["@zeraus/sanity-config"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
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
