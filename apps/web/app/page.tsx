import type { Metadata } from "next";
import PageMain from "@/components/layout/PageMain";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { sanityFetch } from "@/sanity/live";
import { HOME_PAGE_QUERY } from "@/sanity/queries";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbNode, webPageNode } from "@/lib/jsonld";
import { buildMetadata, resolveDescription, sectionsText, shareImageUrl } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await sanityFetch({ query: HOME_PAGE_QUERY, stega: false });
  return buildMetadata({ path: "/", title: data?.title, seo: data?.seo, fallbackText: sectionsText(data?.sections) });
}

/**
 * Home — `homePage.sections[]` from Sanity rendered through the Rayo blocks
 * (docs/SCHEMA_PLAN.md §5). Add or reorder sections in the Studio.
 */
export default async function HomePage() {
  const { data } = await sanityFetch({ query: HOME_PAGE_QUERY });

  return (
    <>
      <PageMain>
        {data && (
          <JsonLd
            nodes={[
              webPageNode({
                path: "/",
                name: data.seo?.metaTitle ?? data.title,
                description: resolveDescription(data.seo, { fallbackText: sectionsText(data.sections) }),
                image: shareImageUrl(data.seo),
                hasBreadcrumb: true,
              }),
              breadcrumbNode("/", [{ name: SITE_NAME, path: "/" }]),
            ]}
          />
        )}
        <SectionRenderer sections={data?.sections} settings={data?.settings ?? null} title={data?.title} />
        {process.env.NODE_ENV === "development" && !data && (
          <div className="mxd-section" style={{ padding: "160px 40px", textAlign: "center" }}>
            <p className="t-large">Home page could not be read from Sanity.</p>
            <p className="t-small t-muted">
              The <code>zeraus</code> dataset is private: set <code>SANITY_API_READ_TOKEN</code> (a Viewer token) in <code>apps/web/.env.local</code> and restart <code>pnpm dev:web</code>.
            </p>
          </div>
        )}
        {process.env.NODE_ENV === "development" && data && (!data.sections || data.sections.length === 0) && (
          <div className="mxd-section" style={{ padding: "160px 40px", textAlign: "center" }}>
            <p className="t-large">No sections yet — add them under Website → Home Page in the Studio.</p>
          </div>
        )}
      </PageMain>
    </>
  );
}
