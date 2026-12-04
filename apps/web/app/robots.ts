import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/** Crawlers named explicitly so each one reads an unambiguous allow. */
const CRAWLERS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bytespider",
  "meta-externalagent",
  "Amazonbot",
  "DuckAssistBot",
  "*",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: CRAWLERS.map((userAgent) => ({ userAgent, allow: "/", disallow: "/api/" })),
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
