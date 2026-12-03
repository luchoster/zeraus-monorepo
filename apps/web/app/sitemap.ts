import type { MetadataRoute } from "next";
import { sanityConfig } from "@zeraus/sanity-config";
import { client } from "@/sanity/client";
import { SITEMAP_QUERY } from "@/sanity/queries";
import { SITE_URL } from "@/lib/seo";
import { pathFor } from "@/lib/links";

// Rebuilt at most hourly; content changes in Sanity show up without a deploy.
export const revalidate = 3600;

/**
 * Published, indexable documents only (no drafts), read straight from Sanity so the
 * sitemap never lists a page that isn't live content.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const home: MetadataRoute.Sitemap[number] = { url: SITE_URL, changeFrequency: "monthly", priority: 1 };
  const token = process.env.SANITY_API_READ_TOKEN;
  try {
    const reader = client.withConfig({
      dataset: sanityConfig.dataset,
      token,
      perspective: "published",
      useCdn: false,
      stega: false,
    });
    const data = await reader.fetch(SITEMAP_QUERY);
    const entry = (
      type: "page" | "caseStudy" | "service",
      row: { slug: string | null; _updatedAt: string },
      priority: number,
    ): MetadataRoute.Sitemap[number] => ({
      url: `${SITE_URL}${pathFor(type, row.slug)}`,
      lastModified: row._updatedAt,
      changeFrequency: "monthly",
      priority,
    });
    return [
      { ...home, lastModified: data.home?._updatedAt },
      ...data.pages.filter((r) => r.slug).map((r) => entry("page", r, 0.8)),
      ...data.services.filter((r) => r.slug).map((r) => entry("service", r, 0.7)),
      ...data.caseStudies.filter((r) => r.slug).map((r) => entry("caseStudy", r, 0.7)),
    ];
  } catch {
    return [home];
  }
}
