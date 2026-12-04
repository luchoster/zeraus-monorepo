import type { Metadata } from "next";
import { pageMetadata, SanityPage } from "@/components/pages/SanityPage";
import { sanityFetch } from "@/sanity/live";
import { PAGE_SLUGS_QUERY } from "@/sanity/queries";

export async function generateStaticParams() {
  try {
    const { data } = await sanityFetch({
      query: PAGE_SLUGS_QUERY,
      stega: false,
    });
    const slugs = Array.isArray(data) ? data : [];
    return slugs
      .map((row) => row?.slug)
      .filter((slug): slug is string => Boolean(slug))
      .map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return pageMetadata(slug);
}

/** Every Sanity `page` document renders here; a slug with no document is a 404. */
export default async function PageBySlug({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <SanityPage slug={slug} />;
}
