import Image from "next/image";
import RevealText from "@/components/animation/RevealText";
import { imageProps } from "@/sanity/image";
import { SectionBlock, headingId, type SectionOf } from "./types";

export default function TechStackSection({ section }: { section: SectionOf<"techStackSection"> }) {
  const items = (section.items ?? []).filter(Boolean);
  if (items.length === 0) return null;

  return (
    <SectionBlock section={section} labelled={Boolean(section.heading)} className="mxd-section padding-grid-pre-mtext">
      <div className="mxd-container grid-container">
        <div className="mxd-block">
          <div className="container-fluid px-0">
            <div className="row gx-0">
              <div className="col-12 col-xl-5 mxd-grid-item">
                <div className="mxd-section-title pre-grid no-margin-desktop">
                  <div className="container-fluid p-0">
                    <div className="row g-0">
                      <div className="col-12">
                        {section.heading && (
                          <div className="mxd-section-title__title">
                            <RevealText as="h2" id={headingId(section)} className="reveal-type">
                              {section.heading}
                            </RevealText>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-12 col-xl-7">
                <div className="mxd-tech-stack-cards">
                  <div className="container-fluid p-0">
                    <div className="row g-0">
                      {items.map((t) => {
                        // Decorative: the name is printed next to the logo.
                        const logo = imageProps(t.logo, 256, { alt: "" });
                        const card = (
                          <div className="mxd-tech-stack-cards__inner">
                            <div className="mxd-tech-stack-cards__logo">{logo && <Image {...logo} sizes="128px" />}</div>
                            <div className="mxd-tech-stack-cards__title">
                              <p className="t-bright t-caption">{t.name}</p>
                            </div>
                          </div>
                        );
                        return (
                          <div key={t._id} className="col-12 col-md-6 col-xxl-4 mxd-tech-stack-cards__item mxd-grid-item animate-card-3">
                            {t.url ? (
                              <a href={t.url} target="_blank" rel="noopener noreferrer" aria-label={t.name ?? undefined}>
                                {card}
                              </a>
                            ) : (
                              card
                            )}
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
      </div>
    </SectionBlock>
  );
}
