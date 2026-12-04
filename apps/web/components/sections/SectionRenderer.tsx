import type { PageSettings, Section } from "./types";
import HeroSection from "./HeroSection";
import InnerHeroSection from "./InnerHeroSection";
import MarqueeSection from "./MarqueeSection";
import ServicesSection from "./ServicesSection";
import AboutSection from "./AboutSection";
import ImageDividerSection from "./ImageDividerSection";
import CapabilitiesSection from "./CapabilitiesSection";
import CaseStudiesSection from "./CaseStudiesSection";
import TechStackSection from "./TechStackSection";
import StatsSection from "./StatsSection";
import PartnersSection from "./PartnersSection";
import TestimonialsSection from "./TestimonialsSection";
import LatestPostsSection from "./LatestPostsSection";
import FaqSection from "./FaqSection";
import CtaSection from "./CtaSection";
import RichTextSection from "./RichTextSection";
import FormSection from "./FormSection";
import CreditsSection from "./CreditsSection";

/** Whether a hero block has a headline to render, so it can hold the page h1. */
function hasHeadline(section: Section) {
  if (section._type === "heroSection") {
    if (section.variant === "pinned") return Boolean(section.title || section.caption);
    const wordmarkLayout = !section.variant || section.variant === "software";
    return wordmarkLayout || Boolean(section.title);
  }
  if (section._type === "innerHeroSection") {
    const typed = section.variant === "aboutMe" && (section.typedLines ?? []).some(Boolean);
    return typed || Boolean(section.title);
  }
  return false;
}

/**
 * `sections[]` → Rayo blocks. One case per type in apps/studio/schemas/web/sections.
 * The first hero with a headline owns the page h1 and later heroes drop to h2; a page with
 * no hero gets a visually hidden h1 from its `title`.
 */
export function SectionRenderer({ sections, settings, title }: { sections?: Section[] | null; settings: PageSettings; title?: string | null }) {
  if (!Array.isArray(sections) || sections.length === 0) return null;
  const h1Index = sections.findIndex(hasHeadline);
  return (
    <>
      {h1Index === -1 && title && <h1 className="visually-hidden">{title}</h1>}
      {sections.map((section, index) => {
        const heroLevel = index === h1Index ? 1 : 2;
        switch (section._type) {
          case "heroSection":
            return <HeroSection key={section._key} section={section} level={heroLevel} settings={settings} />;
          case "innerHeroSection":
            return <InnerHeroSection key={section._key} section={section} level={heroLevel} />;
          case "marqueeSection":
            return <MarqueeSection key={section._key} section={section} />;
          case "servicesSection":
            return <ServicesSection key={section._key} section={section} />;
          case "aboutSection":
            return <AboutSection key={section._key} section={section} />;
          case "imageDividerSection":
            return <ImageDividerSection key={section._key} section={section} />;
          case "capabilitiesSection":
            return <CapabilitiesSection key={section._key} section={section} />;
          case "caseStudiesSection":
            return <CaseStudiesSection key={section._key} section={section} />;
          case "techStackSection":
            return <TechStackSection key={section._key} section={section} />;
          case "statsSection":
            return <StatsSection key={section._key} section={section} />;
          case "partnersSection":
            return <PartnersSection key={section._key} section={section} />;
          case "testimonialsSection":
            return <TestimonialsSection key={section._key} section={section} />;
          case "latestPostsSection":
            return <LatestPostsSection key={section._key} section={section} />;
          case "faqSection":
            return <FaqSection key={section._key} section={section} />;
          case "ctaSection":
            return <CtaSection key={section._key} section={section} />;
          case "richTextSection":
            return <RichTextSection key={section._key} section={section} />;
          case "formSection":
            return <FormSection key={section._key} section={section} />;
          case "creditsSection":
            return <CreditsSection key={section._key} section={section} />;
          default: {
            const unknown = section as { _key: string; _type: string };
            if (process.env.NODE_ENV === "development") {
              return (
                <div key={unknown._key} className="mxd-section" style={{ padding: 40, textAlign: "center", opacity: 0.6 }}>
                  Unknown section type: {unknown._type}
                </div>
              );
            }
            return null;
          }
        }
      })}
    </>
  );
}
