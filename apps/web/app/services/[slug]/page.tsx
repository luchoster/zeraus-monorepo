import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Eyebrow, HeadlineTitle } from "@/components/sections/inner-hero/shared";
import PageMain from "@/components/layout/PageMain";
import { RichText, SimpleText } from "@/components/sections/Text";
import { imageProps } from "@/sanity/image";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbNode, serviceNode, webPageNode } from "@/lib/jsonld";
import { buildMetadata, describe, pageTitle, resolveDescription, shareImageUrl } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { sanityFetch } from "@/sanity/live";
import { SERVICE_BY_SLUG_QUERY, SERVICE_SLUGS_QUERY } from "@/sanity/queries";

export async function generateStaticParams() {
  try {
    const { data } = await sanityFetch({ query: SERVICE_SLUGS_QUERY, stega: false });
    const rows = Array.isArray(data) ? data : [];
    return rows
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
  const { data } = await sanityFetch({
    query: SERVICE_BY_SLUG_QUERY,
    params: { slug },
    stega: false,
  });
  if (!data) return {};
  return buildMetadata({
    path: `/services/${slug}`,
    title: data.title,
    description: describe(data.excerpt),
    seo: data.seo,
    images: [data.cardImage, data.illustration, data.hoverImage],
  });
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { data } = await sanityFetch({
    query: SERVICE_BY_SLUG_QUERY,
    params: { slug },
  });
  if (!data) notFound();

  const hero = data.showIllustrationOnPage ? imageProps(data.illustration, 1400) : null;
  const eyebrow = data.shortTitle || data.tags?.[0] || "Service";
  const path = `/services/${slug}`;
  const description = resolveDescription(data.seo, { description: describe(data.excerpt) });
  const image = shareImageUrl(data.seo, [data.cardImage, data.illustration, data.hoverImage]);

  return (
    <PageMain>
      <JsonLd
        nodes={[
          webPageNode({
            path,
            name: data.seo?.metaTitle ?? data.title,
            description,
            image,
            hasBreadcrumb: true,
            mainEntity: `${absoluteUrl(path)}#service`,
          }),
          serviceNode({ path, name: data.title, description, image, category: data.tags }),
          breadcrumbNode(path, [
            { name: SITE_NAME, path: "/" },
            { name: await pageTitle("services"), path: "/services" },
            { name: data.title, path },
          ]),
        ]}
      />
      <div className="mxd-section mxd-section-inner-headline padding-s-headline-pre-grid">
        <div className="mxd-container grid-container">
          <div className="mxd-block loading-wrap">
            <div className="container-fluid px-0">
              <div className="row gx-0">
                <div className="col-12 col-xl-2 mxd-grid-item no-margin">
                  <Eyebrow label={eyebrow} />
                </div>
                <div className="col-12 col-xl-10 mxd-grid-item no-margin">
                  <div className="mxd-block__content">
                    <div className="mxd-block__inner-headline">
                      <HeadlineTitle title={data.title} className="loading__item" />
                      {data.tags && data.tags.length > 0 && (
                        <div className="inner-headline__tags loading__fade" style={{ marginTop: 16 }}>
                          {data.tags.map((t: string) => (
                            <span key={t} className="tag tag-default tag-outline-medium">
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mxd-section padding-default">
        <div className="mxd-container grid-container">
          <div className="mxd-block">
            <div className="container-fluid px-0">
              <div className="row gx-0">
                <div className="col-12 col-xl-2 mxd-grid-item no-margin" />
                <div className="col-12 col-xl-8 mxd-grid-item no-margin">
                  <div className="mxd-block__content">
                    <div className="mxd-block__paragraph mxd-article">
                      <SimpleText value={data.excerpt} className="t-large t-bright anim-uni-in-up" />
                      {data.body && <RichText value={data.body} />}
                    </div>
                  </div>
                </div>
              </div>
              {hero && (
                <div className="row gx-0" style={{ marginTop: 48 }}>
                  <div className="col-12">
                    <Image {...hero} sizes="100vw" style={{ width: "100%", height: "auto" }} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageMain>
  );
}
