import type { HeadingLevel, PageSettings, SectionOf } from "./types";
import HeroSoftware from "./hero/HeroSoftware";
import HeroAgency from "./hero/HeroAgency";
import HeroPinned from "./hero/HeroPinned";
import HeroStudio from "./hero/HeroStudio";
import HeroWebAgency from "./hero/HeroWebAgency";
import HeroFreelancer from "./hero/HeroFreelancer";
import HeroCreativeDeveloper from "./hero/HeroCreativeDeveloper";
import HeroDesigner from "./hero/HeroDesigner";
import HeroPersonal from "./hero/HeroPersonal";

/**
 * `heroSection.variant` → one of the nine Rayo hero layouts (see HERO_VARIANTS in
 * apps/studio/schemas/web/sections/heroSection.ts). Defaults to the software layout.
 */
export default function HeroSection({ section, level, settings }: { section: SectionOf<"heroSection">; level?: HeadingLevel; settings: PageSettings }) {
  switch (section.variant) {
    case "agency":
      return <HeroAgency section={section} level={level} settings={settings} />;
    case "pinned":
      return <HeroPinned section={section} level={level} />;
    case "studio":
      return <HeroStudio section={section} level={level} />;
    case "webAgency":
      return <HeroWebAgency section={section} level={level} />;
    case "freelancer":
      return <HeroFreelancer section={section} level={level} />;
    case "creativeDeveloper":
      return <HeroCreativeDeveloper section={section} level={level} />;
    case "designer":
      return <HeroDesigner section={section} level={level} />;
    case "personal":
      return <HeroPersonal section={section} level={level} />;
    case "software":
    default:
      return <HeroSoftware section={section} level={level} settings={settings} />;
  }
}
