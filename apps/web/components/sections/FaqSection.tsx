"use client";
import { useEffect, useRef, useState } from "react";
import RevealText from "@/components/animation/RevealText";
import JsonLd from "@/components/seo/JsonLd";
import { faqPageNode } from "@/lib/jsonld";
import { RichText, SimpleText, toPlainText } from "./Text";
import { Heading, SectionBlock, headingId, headingLevels, type SectionOf } from "./types";

export default function FaqSection({ section }: { section: SectionOf<"faqSection"> }) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const [heights, setHeights] = useState<number[]>([]);
  const [active, setActive] = useState(-1);
  const faqs = (section.faqs ?? []).filter(Boolean);

  useEffect(() => {
    setHeights(refs.current.map((el) => el?.scrollHeight ?? 0));
  }, [faqs.length]);

  if (faqs.length === 0) return null;
  const level = headingLevels(Boolean(section.heading)).item;
  const faqPage = faqPageNode(faqs.map((f) => ({ question: f.question, answer: toPlainText(f.answer) })));

  return (
    <SectionBlock section={section} labelled={Boolean(section.heading)} className="mxd-section mxd-section-inner-form padding-default">
      <JsonLd nodes={[faqPage]} />
      <div className="mxd-container grid-container">
        <div className="mxd-block">
          <div className="container-fluid px-0">
            <div className="row gx-0">
              <div className="col-12 col-xl-2 mxd-grid-item no-margin" />
              <div className="col-12 col-xl-8 mxd-grid-item no-margin">
                <div className="mxd-block__content">
                  {(section.heading || section.intro) && (
                    <div className="mxd-block__paragraph">
                      {section.heading && (
                        <RevealText as="h2" id={headingId(section)} className="reveal-type anim-uni-in-up">
                          {section.heading}
                        </RevealText>
                      )}
                      <SimpleText value={section.intro} className="t-large t-bright anim-uni-in-up" />
                    </div>
                  )}
                  <div className="mxd-accordion loading__fade">
                    {faqs.map((f, idx) => {
                      const buttonId = `faq-${section._key}-${f._id}-button`;
                      const panelId = `faq-${section._key}-${f._id}-panel`;
                      return (
                        <div key={f._id} className="mxd-accordion__item">
                          <div className="mxd-accordion__divider anim-uni-in-up" />
                          <Heading level={level} look={6}>
                            <button
                              type="button"
                              id={buttonId}
                              onClick={() => setActive((p) => (p === idx ? -1 : idx))}
                              className="mxd-accordion__title anim-uni-in-up zr-btn-reset"
                              aria-expanded={active === idx}
                              aria-controls={panelId}
                            >
                              <span>{f.question}</span>
                              <span className={`mxd-accordion__arrow ${idx === active ? "accordion-rotate" : ""}`}>
                                <i className="ph ph-plus" aria-hidden="true" />
                              </span>
                            </button>
                          </Heading>
                          <div
                            id={panelId}
                            role="region"
                            aria-labelledby={buttonId}
                            inert={active !== idx}
                            className="mxd-accordion__content"
                            style={{
                              display: "block",
                              height: active === idx ? `calc(${heights[idx] ?? 0}px + 3.4rem)` : 0,
                              paddingBottom: active === idx ? "3.4rem" : 0,
                              overflow: "hidden",
                              transition: "all 0.3s ease",
                            }}
                            ref={(el) => {
                              refs.current[idx] = el;
                            }}
                          >
                            <div className="mxd-accordion__text">
                              <RichText value={f.answer} headingOffset={level - 1} />
                            </div>
                          </div>
                          <div className="mxd-accordion__divider anim-uni-in-up" />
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
