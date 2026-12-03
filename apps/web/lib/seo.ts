import type { Metadata } from "next";
import { toPlainText } from "@/components/sections/Text";
import { urlFor, type QueriedImage } from "@/sanity/image";
import { sanityFetch } from "@/sanity/live";
import { DEFAULT_OG_QUERY } from "@/sanity/queries";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";

export const SITE_NAME = "ZERAus";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://zera.us";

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
  /** Document images tried (in order) when `seo.ogImage` is empty. */
  images?: QueriedImage[];
  type?: "website" | "article";
}): Promise<Metadata> {
  const { path, seo } = opts;
  const title = seo?.metaTitle ?? opts.title ?? undefined;
  const description = seo?.metaDescription ?? opts.description ?? undefined;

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
