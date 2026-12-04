import { SITE_NAME, SITE_URL } from "@/lib/site";

export type JsonLdNode = Record<string, unknown>;

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

const ref = (id: string) => ({ "@id": id });

export function absoluteUrl(path: string) {
  return new URL(path, SITE_URL).toString();
}

/** Drops empty values so a missing field is omitted instead of printed as null or "". */
function prune<T>(value: T): T | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "string") return (value.trim() ? value.trim() : undefined) as T | undefined;
  if (Array.isArray(value)) {
    const items = value.map(prune).filter((v) => v !== undefined);
    return (items.length > 0 ? items : undefined) as T | undefined;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => [k, prune(v)] as const)
      .filter(([, v]) => v !== undefined);
    return (entries.length > 0 ? Object.fromEntries(entries) : undefined) as T | undefined;
  }
  return value;
}

/** Wraps nodes in one `@graph` document; null when nothing is left to print. */
export function graph(nodes: Array<JsonLdNode | null | undefined>) {
  const list = nodes.map((n) => prune(n)).filter((n): n is JsonLdNode => Boolean(n && n["@type"]));
  if (list.length === 0) return null;
  return { "@context": "https://schema.org", "@graph": list };
}

type ImageInput = { url?: string | null; width?: number | null; height?: number | null } | null | undefined;

function imageObject(image: ImageInput) {
  if (!image?.url) return undefined;
  return { "@type": "ImageObject", url: image.url, width: image.width ?? undefined, height: image.height ?? undefined };
}

export type SiteJsonLdInput = {
  title?: string | null;
  tagline?: string | null;
  contactEmail?: string | null;
  address?: string | null;
  logo?: ImageInput;
  socialLinks?: Array<{ url?: string | null } | null> | null;
};

/** The studio itself. Printed on every page; other nodes point at it by `@id`. */
export function organizationNode(site: SiteJsonLdInput): JsonLdNode {
  return {
    "@type": ["ProfessionalService", "Organization"],
    "@id": ORGANIZATION_ID,
    name: site.title ?? SITE_NAME,
    url: absoluteUrl("/"),
    description: site.tagline,
    logo: imageObject(site.logo),
    image: site.logo?.url,
    email: site.contactEmail,
    // siteSettings.address is free text, so it is passed on as text, not as a PostalAddress.
    address: site.address?.replace(/\s*\n\s*/g, ", "),
    sameAs: (site.socialLinks ?? []).map((s) => s?.url).filter((url) => /^https?:\/\//.test(url ?? "")),
  };
}

export function websiteNode(site: SiteJsonLdInput): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: absoluteUrl("/"),
    name: site.title ?? SITE_NAME,
    description: site.tagline,
    inLanguage: "en",
    publisher: ref(ORGANIZATION_ID),
  };
}

export type Crumb = { name?: string | null; path: string };

export function breadcrumbNode(path: string, crumbs: Crumb[]): JsonLdNode | null {
  const items = crumbs.filter((c) => c.name);
  if (items.length === 0) return null;
  return {
    "@type": "BreadcrumbList",
    "@id": `${absoluteUrl(path)}#breadcrumb`,
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

/** schema.org page type per `page` slug; anything else is a plain WebPage. */
const PAGE_TYPES: Record<string, string> = {
  contact: "ContactPage",
  "about-us": "AboutPage",
  "our-work": "CollectionPage",
  services: "CollectionPage",
};

export function pageType(slug: string | null | undefined) {
  return PAGE_TYPES[slug ?? ""] ?? "WebPage";
}

export function webPageNode(page: {
  path: string;
  type?: string;
  name?: string | null;
  description?: string | null;
  image?: string | null;
  hasBreadcrumb?: boolean;
  mainEntity?: string;
}): JsonLdNode {
  const url = absoluteUrl(page.path);
  return {
    "@type": page.type ?? "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: page.name,
    description: page.description,
    inLanguage: "en",
    isPartOf: ref(WEBSITE_ID),
    about: ref(ORGANIZATION_ID),
    primaryImageOfPage: page.image ? { "@type": "ImageObject", url: page.image } : undefined,
    breadcrumb: page.hasBreadcrumb ? ref(`${url}#breadcrumb`) : undefined,
    mainEntity: page.mainEntity ? ref(page.mainEntity) : undefined,
  };
}

export function serviceNode(service: {
  path: string;
  name?: string | null;
  description?: string | null;
  image?: string | null;
  category?: string[] | null;
}): JsonLdNode {
  const url = absoluteUrl(service.path);
  return {
    "@type": "Service",
    "@id": `${url}#service`,
    url,
    name: service.name,
    description: service.description,
    image: service.image,
    serviceType: service.name,
    category: service.category,
    provider: ref(ORGANIZATION_ID),
  };
}

export function creativeWorkNode(work: {
  path: string;
  name?: string | null;
  headline?: string | null;
  description?: string | null;
  image?: string | null;
  keywords?: string[] | null;
  year?: number | string | null;
  client?: string | null;
  sameAs?: string | null;
}): JsonLdNode {
  const url = absoluteUrl(work.path);
  return {
    "@type": "CreativeWork",
    "@id": `${url}#work`,
    url,
    name: work.name,
    headline: work.headline,
    description: work.description,
    image: work.image,
    keywords: work.keywords?.join(", "),
    dateCreated: work.year ? String(work.year) : undefined,
    sourceOrganization: work.client ? { "@type": "Organization", name: work.client } : undefined,
    sameAs: work.sameAs,
    creator: ref(ORGANIZATION_ID),
    publisher: ref(ORGANIZATION_ID),
  };
}

export function faqPageNode(faqs: Array<{ question?: string | null; answer?: string | null }>): JsonLdNode | null {
  const items = faqs.filter((f) => f.question?.trim() && f.answer?.trim());
  if (items.length === 0) return null;
  return {
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}
