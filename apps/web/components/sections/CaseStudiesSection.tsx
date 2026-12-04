import Link from "next/link";
import RevealText from "@/components/animation/RevealText";
import BackgroundParallax from "@/components/animation/BackgroundParallax";
import { backgroundUrl, previewImagePositionCss, urlFor, type QueriedImage } from "@/sanity/image";
import { CmsButton } from "./CmsLink";
import { SimpleText } from "./Text";
import StackCards from "@/components/animation/StackCards";
import { Heading, SectionBlock, headingId, headingLevels, type SectionOf } from "./types";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";

type CaseStudiesSectionData = SectionOf<"caseStudiesSection">;
type CaseStudyCard = NonNullable<NonNullable<CaseStudiesSectionData["caseStudies"]>[number]>;

function visibleItems(section: CaseStudiesSectionData) {
  const items = (section.caseStudies ?? []).filter(Boolean);
  const limit = section.limit;
  if (typeof limit === "number" && Number.isFinite(limit) && limit > 0) {
    return items.slice(0, Math.floor(limit));
  }
  return items;
}

export default function CaseStudiesSection({ section }: { section: CaseStudiesSectionData }) {
  const items = visibleItems(section);
  if (items.length === 0) return null;
  if (section.layout === "stack") return <StackLayout section={section} items={items} />;
  return <PinnedLayout section={section} items={items} />;
}

/** Widths offered to the browser; the largest stays under the 2880px source size. */
const STACK_WIDTHS = [640, 960, 1280, 1600, 1920, 2400];
const STACK_QUALITY = 80;

/** Sanity CDN URL: resized, cropped by the editor's crop, AVIF/WebP via auto=format. */
function stackSrc(image: QueriedImage, width: number) {
  return urlFor(image as SanityImageSource)
    .width(width)
    .fit("max")
    .quality(STACK_QUALITY)
    .url();
}


function StackCard({ project, index, level }: { project: CaseStudyCard; index: number; level: number }) {
  const image = project.previewImage as QueriedImage;
  const position = previewImagePositionCss(project.previewImagePosition, image);
  const asset = image?.asset;
  const dims = asset?.metadata?.dimensions;
  const naturalWidth = dims?.width ?? STACK_WIDTHS[STACK_WIDTHS.length - 1];
  const widths = STACK_WIDTHS.filter((w) => w <= naturalWidth);
  if (widths.length === 0) widths.push(naturalWidth);
  const largest = widths[widths.length - 1];
  const srcSet = asset ? widths.map((w) => `${stackSrc(image, w)} ${w}w`).join(", ") : undefined;
  const lqip = asset?.metadata?.lqip;
  const titleId = `work-stack-title-${project._id}`;
  const tagsId = `work-stack-tags-${project._id}`;
  const tags = (project.tags ?? []).filter(Boolean);

  return (
    <Link
      className="mxd-projects-stack__inner justify-end"
      href={`/our-work/${project.slug ?? ""}`}
      aria-labelledby={titleId}
      aria-describedby={tags.length > 0 ? tagsId : undefined}
      style={lqip ? { backgroundImage: `url(${lqip})`, backgroundSize: "cover", backgroundPosition: position } : undefined}
    >
      {asset && (
        <div className="mxd-projects-stack__image">
          {/* Decorative: the link is named by the project title below. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={stackSrc(image, largest)}
            srcSet={srcSet}
            sizes="(min-width: 1920px) 1920px, 100vw"
            width={largest}
            height={Math.round(largest / (dims?.aspectRatio ?? 16 / 9))}
            alt=""
            loading={index === 0 ? "eager" : "lazy"}
            decoding="async"
            style={{ objectPosition: position, ["--preview-position" as string]: position }}
          />
        </div>
      )}
      <div className="mxd-projects-stack__title">
        <Heading level={level} look={3} id={titleId} className="work-stack__title">
          {project.title}
          {project.tagline ? <span className="work-stack__tagline"> {project.tagline}</span> : null}
        </Heading>
      </div>
      {tags.length > 0 && (
        <div id={tagsId} className="mxd-projects-stack__tags">
          {tags.map((tag) => (
            <span key={tag} className="tag tag-default tag-permanent">
              {tag}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}

function StackLayout({ section, items }: { section: CaseStudiesSectionData; items: CaseStudyCard[] }) {
  const level = headingLevels(Boolean(section.heading)).item;
  return (
    <SectionBlock section={section} labelled={Boolean(section.heading)} className="work-stack">
      <div className="mxd-section padding-pre-grid mobile-grid-title">
        <div className="mxd-container grid-container">
          <div className="mxd-block">
            <div className="mxd-section-title no-margin-desktop">
              <div className="container-fluid p-0">
                <div className="row g-0">
                  <div className="col-12 col-xl-6 mxd-grid-item no-margin">
                    <div className="mxd-section-title__title">
                      {section.heading && (
                        <RevealText as="h2" id={headingId(section)} className="reveal-type">
                          {section.heading}
                        </RevealText>
                      )}
                    </div>
                  </div>
                  {section.description && (
                    <div className="col-12 col-xl-6 mxd-grid-item no-margin">
                      <div className="mxd-section-title__descr">
                        <SimpleText value={section.description} className="anim-uni-in-up" />
                      </div>
                    </div>
                  )}
                  {section.cta && (
                    <div className="col-12 mxd-grid-item no-margin">
                      <div className="mxd-section-title__controls anim-uni-in-up">
                        <CmsButton link={section.cta} className="btn btn-anim btn-default btn-outline slide-right-up" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mxd-section padding-stacked-section">
        <div className="mxd-container grid-container">
          <div className="mxd-block mxd-grid-item no-margin">
            <div className="content__block">
              <StackCards stackName="projects-stack" className="stack-wrapper" label={section.heading ?? undefined}>
                {items.map((project, index) => (
                  <StackCard key={project._id} project={project} index={index} level={level} />
                ))}
              </StackCards>
            </div>
          </div>
        </div>
      </div>
    </SectionBlock>
  );
}

function PinnedLayout({ section, items }: { section: CaseStudiesSectionData; items: CaseStudyCard[] }) {
  return (
    <SectionBlock section={section} labelled={Boolean(section.heading)} className="mxd-section padding-pre-grid mobile-grid-title">
      <div className="mxd-container grid-container">
        <div className="mxd-block">
          <div className="mxd-pinned-projects">
            <div className="container-fluid px-0">
              <div className="row gx-0">
                <div className="col-12 col-xl-5 mxd-pinned-projects__static">
                  <div className="mxd-pinned-projects__static-inner no-margin">
                    <div className="mxd-section-title no-margin-desktop">
                      <div className="container-fluid p-0">
                        <div className="row g-0">
                          <div className="col-12 mxd-grid-item no-margin">
                            <div className="mxd-section-title__title">
                              {section.heading && (
                                <RevealText as="h2" id={headingId(section)} className="reveal-type">
                                  {section.heading}
                                </RevealText>
                              )}
                            </div>
                          </div>
                          {section.description && (
                            <div className="col-12 mxd-grid-item no-margin">
                              <div className="mxd-section-title__descr">
                                <SimpleText value={section.description} className="anim-uni-in-up" />
                              </div>
                            </div>
                          )}
                          {section.cta && (
                            <div className="col-12 mxd-grid-item no-margin">
                              <div className="mxd-section-title__controls anim-uni-in-up">
                                <CmsButton link={section.cta} className="btn btn-anim btn-default btn-outline slide-right-up" />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="col-12 col-xl-7 mxd-pinned-projects__scroll">
                  <div className="mxd-pinned-projects__scroll-inner mxd-grid-item no-margin">
                    {items.map((p) => {
                      const href = `/our-work/${p.slug ?? ""}`;
                      const bg = backgroundUrl(p.previewImage, 1600);
                      const position = previewImagePositionCss(p.previewImagePosition, p.previewImage as QueriedImage);
                      return (
                        <div key={p._id} className="mxd-project-item">
                          <Link className="mxd-project-item__media anim-uni-in-up" href={href} aria-label={p.title ?? undefined}>
                            {bg ? (
                              <BackgroundParallax
                                as="img"
                                className="mxd-project-item__preview parallax-img-small"
                                src={bg}
                                alt=""
                                style={{ objectPosition: position, ["--preview-position" as string]: position }}
                              />
                            ) : (
                              <div className="mxd-project-item__preview" />
                            )}
                            {p.tags && p.tags.length > 0 && (
                              <div className="mxd-project-item__tags">
                                {p.tags.map((tag) => (
                                  <span key={tag} className="tag tag-default tag-permanent">
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </Link>
                          <div className="mxd-project-item__promo">
                            <div className="mxd-project-item__name">
                              <Link className="anim-uni-in-up" href={href}>
                                <span>{p.title}</span> {p.tagline}
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionBlock>
  );
}
