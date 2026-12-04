import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageMain from "@/components/layout/PageMain";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { sanityFetch } from "@/sanity/live";
import { PAGE_BY_SLUG_QUERY } from "@/sanity/queries";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbNode, pageType, webPageNode } from "@/lib/jsonld";
import { buildMetadata, resolveDescription, sectionsText, shareImageUrl } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

type PageData = NonNullable<Awaited<ReturnType<typeof loadPage>>>;

async function loadPage(slug: string) {
  const { data } = await sanityFetch({
    query: PAGE_BY_SLUG_QUERY,
    params: { slug },
  });
  return data;
}

export async function pageMetadata(slug: string): Promise<Metadata> {
  const data = await loadPage(slug);
  return buildMetadata({
    path: `/${slug}`,
    title: data?.title,
    seo: data?.seo,
    fallbackText: sectionsText(data?.sections),
  });
}

/** Renders a Sanity `page` document (sections[]) by slug. */
export async function SanityPage({
  slug,
  notFoundIfMissing = true,
}: {
  slug: string;
  notFoundIfMissing?: boolean;
}) {
  const data = await loadPage(slug);

  if (!data) {
    if (notFoundIfMissing) notFound();
    return null;
  }

  const path = `/${slug}`;
  const title = data.seo?.metaTitle ?? data.title;

  return (
    <PageMain>
      <JsonLd
        nodes={[
          webPageNode({
            path,
            type: pageType(slug),
            name: title,
            description: resolveDescription(data.seo, { fallbackText: sectionsText(data.sections) }),
            image: shareImageUrl(data.seo),
            hasBreadcrumb: true,
          }),
          breadcrumbNode(path, [
            { name: SITE_NAME, path: "/" },
            { name: data.title ?? title, path },
          ]),
        ]}
      />
      <SectionRenderer sections={data.sections} settings={data.settings ?? null} title={data.title} />
      {process.env.NODE_ENV === "development" &&
        (!data.sections || data.sections.length === 0) && (
          <div className="mxd-section" style={{ padding: "160px 40px", textAlign: "center" }}>
            <p className="t-large">No sections yet for “{data.title ?? slug}”.</p>
            <p className="t-small t-muted">Add them under Website → Pages in the Studio.</p>
          </div>
        )}
    </PageMain>
  );
}

export type { PageData };
