import { sanityConfig } from "@zeraus/sanity-config";
import { client } from "@/sanity/client";
import { LLMS_QUERY } from "@/sanity/queries";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { pathFor } from "@/lib/links";

// Rebuilt at most hourly; content changes in Sanity show up without a deploy.
export const revalidate = 3600;

type Entry = { title: string | null; slug?: string | null; description: string | null };
type LlmsData = {
  settings: { title: string | null; tagline: string | null; contactEmail: string | null } | null;
  home: Entry | null;
  pages: Entry[];
  services: Entry[];
  caseStudies: Entry[];
};

/** One line of plain text: collapsed whitespace, long dashes swapped for commas. */
function line(text: string | null | undefined) {
  return (text ?? "")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

function item(type: "page" | "service" | "caseStudy" | "homePage", row: Entry) {
  const title = line(row.title);
  if (!title) return null;
  const description = line(row.description);
  const link = `- [${title}](${SITE_URL}${pathFor(type, row.slug)})`;
  return description ? `${link}: ${description}` : link;
}

function section(heading: string, items: Array<string | null>) {
  const rows = items.filter(Boolean);
  return rows.length ? `## ${heading}\n\n${rows.join("\n")}` : null;
}

/**
 * /llms.txt: a markdown index of the site in the llms.txt format.
 * Published, indexable documents only, read straight from Sanity like the sitemap.
 */
export async function GET() {
  let data: LlmsData | null = null;
  try {
    const reader = client.withConfig({
      dataset: sanityConfig.dataset,
      token: process.env.SANITY_API_READ_TOKEN,
      perspective: "published",
      useCdn: false,
      stega: false,
    });
    data = await reader.fetch<LlmsData>(LLMS_QUERY);
  } catch {
    data = null;
  }

  const settings = data?.settings;
  const tagline = line(settings?.tagline);
  const email = line(settings?.contactEmail);
  const body = [
    `# ${line(settings?.title) || SITE_NAME}`,
    tagline ? `> ${tagline}` : null,
    section("Services", (data?.services ?? []).map((r) => item("service", r))),
    section("Work", (data?.caseStudies ?? []).map((r) => item("caseStudy", r))),
    section("Pages", [
      data?.home ? item("homePage", data.home) : null,
      ...(data?.pages ?? []).map((r) => item("page", r)),
    ]),
    email ? `## Contact\n\n- Email: [${email}](mailto:${email})` : null,
  ]
    .filter(Boolean)
    .join("\n\n");

  return new Response(`${body}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
