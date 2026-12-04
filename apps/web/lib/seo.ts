import type { Metadata } from "next";
import { toPlainText } from "@/components/sections/Text";
import { urlFor, type QueriedImage } from "@/sanity/image";
import { sanityFetch } from "@/sanity/live";
import { DEFAULT_OG_QUERY, PAGE_TITLE_QUERY } from "@/sanity/queries";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";

export { SITE_NAME, SITE_URL };

type Seo = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  keywords?: string[] | null;
  noIndex?: boolean | null;
  ogImage?: QueriedImage;
} | null | undefined;

const BRAND = /zera\s?us/i;

/** Plain page title; the root layout template adds " | ZERAus". */
function bare(title: string) {
  return title.replace(/\s*[|·–-]\s*zera\s?us\s*$/i, "").trim() || title;
}

/** Titles that already carry the brand are used as-is so the template doesn't add it twice. */
export function resolveTitle(title: string | null | undefined): Metadata["title"] {
  if (!title) return undefined;
  return BRAND.test(title) ? { absolute: title } : title;
}

function fullTitle(title: string | null | undefined) {
  if (!title) return undefined;
  return BRAND.test(title) ? title : `${bare(title)} | ${SITE_NAME}`;
}

/** Trim to a meta-description length on a word boundary. */
export function summarize(text: string | null | undefined, max = 158): string | undefined {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return undefined;
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length).replace(/[,;:.\s]+$/, "")}…`;
}

/** Description from a simplePortableText value (excerpt), for docs with no SEO description. */
export function describe(excerpt: Parameters<typeof toPlainText>[0], ...fallbacks: Array<string | null | undefined>) {
  return summarize(toPlainText(excerpt)) ?? fallbacks.map((f) => summarize(f)).find(Boolean);
}

/** Search engines cut or ignore descriptions outside this range. */
const DESCRIPTION_MIN = 50;
const DESCRIPTION_MAX = 160;

const fits = (text: string | null | undefined): text is string =>
  Boolean(text) && text!.length >= DESCRIPTION_MIN && text!.length <= DESCRIPTION_MAX;

/** Section fields that hold a page's own copy, in reading order. */
const TEXT_FIELDS = ["description", "text", "intro", "body", "tagline"] as const;

/** The first running text of a section list (hero intro, then rich text), as plain text. */
export function sectionsText(sections: ReadonlyArray<object | null> | null | undefined): string | undefined {
  const parts: string[] = [];
  let length = 0;
  for (const section of sections ?? []) {
    for (const field of TEXT_FIELDS) {
      const value = (section as Record<string, unknown> | null)?.[field];
      const text = (typeof value === "string" ? value : toPlainText(value as Parameters<typeof toPlainText>[0])).replace(/\s+/g, " ").trim();
      if (!text) continue;
      parts.push(/[.!?]$/.test(text) ? text : `${text}.`);
      length += text.length;
    }
    if (length >= DESCRIPTION_MAX) break;
  }
  return parts.join(" ") || undefined;
}

/**
 * The description used for meta tags and structured data. The editor's value wins when its
 * length is usable; otherwise a summary of the page's own copy stands in for it.
 */
export function resolveDescription(
  seo: Seo,
  opts: { description?: string | null; fallbackText?: string | null } = {},
): string | undefined {
  const own = seo?.metaDescription?.trim() || opts.description?.trim() || undefined;
  if (fits(own)) return own;
  const summary = summarize(opts.fallbackText ?? opts.description ?? own, DESCRIPTION_MAX - 2);
  return fits(summary) ? summary : own;
}

/** Title of a `page` document, for breadcrumbs that pass through it. */
export async function pageTitle(slug: string): Promise<string | undefined> {
  const { data } = await sanityFetch({ query: PAGE_TITLE_QUERY, params: { slug }, stega: false });
  return (data as string | null) ?? undefined;
}

export function shareImageUrl(seo: Seo, images: QueriedImage[] = []) {
  return [seo?.ogImage, ...images].map(ogUrl).find(Boolean);
}

function ogUrl(image: QueriedImage) {
  if (!image?.asset) return undefined;
  return urlFor(image as SanityImageSource).width(1200).height(630).fit("crop").quality(80).url();
}

/**
 * One place for page metadata: title (brand once), description, canonical,
 * Open Graph / Twitter cards, robots. Every value comes from Sanity; the share
 * image is the page's own, then the document's own images, then the site default.
 */
export async function buildMetadata(opts: {
  path: string;
  title?: string | null;
  description?: string | null;
  seo?: Seo;
  /** The page's own copy, summarised when the description is missing or an unusable length. */
  fallbackText?: string | null;
  /** Document images tried (in order) when `seo.ogImage` is empty. */
  images?: QueriedImage[];
  type?: "website" | "article";
}): Promise<Metadata> {
  const { path, seo } = opts;
  const title = seo?.metaTitle ?? opts.title ?? undefined;
  const description = resolveDescription(seo, opts);

  let image = ogUrl(seo?.ogImage);
  if (!image) image = opts.images?.map(ogUrl).find(Boolean);
  if (!image) {
    const { data } = await sanityFetch({ query: DEFAULT_OG_QUERY, stega: false });
    image = ogUrl(data as QueriedImage);
  }
  const images = image ? [{ url: image, width: 1200, height: 630 }] : undefined;
  const shareTitle = fullTitle(title);

  return {
    title: resolveTitle(title),
    description,
    keywords: seo?.keywords ?? undefined,
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
    alternates: { canonical: path },
    openGraph: {
      type: opts.type ?? "website",
      siteName: SITE_NAME,
      url: path,
      title: shareTitle,
      description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: image ? [image] : undefined,
    },
  };
}
