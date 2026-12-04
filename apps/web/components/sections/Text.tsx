import Image from "next/image";
import Link from "next/link";
import { PortableText, type PortableTextComponents } from "next-sanity";
import { imageProps } from "@/sanity/image";
import { pathFor } from "@/lib/links";
import { Heading, type HeadingLevel } from "./types";

type Blocks = Parameters<typeof PortableText>[0]["value"];

function youtubeId(url?: string) {
  const m = url?.match(/(?:youtu\.be\/|v=|\/embed\/)([\w-]{11})/);
  return m?.[1];
}

const marks: PortableTextComponents["marks"] = {
  link: ({ children, value }) => (
    <a href={value?.href} target={value?.blank ? "_blank" : undefined} rel={value?.blank ? "noopener noreferrer" : undefined}>
      {children}
    </a>
  ),
  internalLink: ({ children, value }) => {
    const ref = value?.reference as { _type?: string; slug?: { current?: string } } | undefined;
    return <Link href={pathFor(ref?._type, ref?.slug?.current)}>{children}</Link>;
  },
};

/**
 * `simplePortableText`: paragraphs only. `className` goes on every <p> so the
 * section can keep Rayo's typography classes (e.g. "t-large t-bright anim-uni-in-up").
 */
export function SimpleText({ value, className }: { value?: Blocks | null; className?: string }) {
  if (!value) return null;
  return (
    <PortableText
      value={value}
      components={{
        marks,
        block: {
          normal: ({ children }) => <p className={className}>{children}</p>,
        },
      }}
    />
  );
}

/** Plain-text version of a simplePortableText value (meta descriptions, alt text). */
export function toPlainText(value?: Blocks | null): string {
  if (!Array.isArray(value)) return "";
  return (value as Array<{ _type: string; children?: Array<{ text?: string }> }>)
    .map((b) => (b._type === "block" && Array.isArray(b.children) ? b.children.map((c) => c.text ?? "").join("") : ""))
    .filter(Boolean)
    .join("\n\n");
}

const RICH_LOOKS = [2, 3, 4] as const;
const RICH_LEVELS = [2, 3, 4, 5, 6] as const;
const STYLE_LEVEL: Record<string, HeadingLevel> = { h1: 2, h2: 2, h3: 3, h4: 4 };

/** A rich text heading rendered at `level` in the outline while keeping the look of its own style. */
function richHeading(look: HeadingLevel, level: number) {
  const RichHeading = ({ children }: { children?: React.ReactNode }) => (
    <Heading level={level} look={look} className="anim-uni-in-up">
      {children}
    </Heading>
  );
  return RichHeading;
}

const richBlocks: PortableTextComponents["block"] = {
  blockquote: ({ children }) => <blockquote className="anim-uni-in-up">{children}</blockquote>,
  normal: ({ children }) => <p className="anim-uni-in-up">{children}</p>,
  // One entry per look and level; `outlined` below picks the key for every heading block.
  ...Object.fromEntries(
    RICH_LOOKS.flatMap((look) => RICH_LEVELS.map((level) => [`h${look}@${level}`, richHeading(look, level)])),
  ),
};

/**
 * Rewrites heading styles so the rendered levels never skip: the first heading sits right under
 * the block (h2 plus `offset`) and each later one goes at most one level deeper than the one
 * before it. The page h1 belongs to the hero, so an h1 style in content reads as an h2.
 */
function outlined(value: Blocks, offset: number): Blocks {
  if (!Array.isArray(value)) return value;
  const base = Math.min(6, 2 + offset);
  let previous: number | null = null;
  return value.map((block) => {
    const style = (block as { style?: string }).style;
    const look = block._type === "block" && style ? STYLE_LEVEL[style] : undefined;
    if (!look) return block;
    const level: number = previous === null ? base : Math.max(base, Math.min(6, look + offset, previous + 1));
    previous = level;
    return { ...block, style: `h${look}@${level}` };
  }) as Blocks;
}

const richTypes: PortableTextComponents["types"] = {
  imageWithAlt: ({ value }) => {
    const img = imageProps(value, 1400);
    if (!img) return null;
    return (
      <figure className="mxd-article__image anim-uni-in-up">
        <Image {...img} sizes="(max-width: 1200px) 100vw, 1200px" />
      </figure>
    );
  },
  youtube: ({ value }) => {
    const id = youtubeId(value?.url);
    if (!id) return null;
    return (
      <div className="mxd-article__video anim-uni-in-up" style={{ aspectRatio: "16 / 9" }}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title="YouTube video"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{ width: "100%", height: "100%", border: 0 }}
        />
      </div>
    );
  },
  urlEmbed: ({ value }) => {
    // Only https pages are framed; anything else (http, javascript:, data:) renders nothing.
    const url = typeof value?.url === "string" && /^https:\/\//i.test(value.url.trim()) ? value.url.trim() : null;
    if (!url) return null;
    return (
      <div className="mxd-article__embed anim-uni-in-up" style={{ aspectRatio: "16 / 9" }}>
        <iframe src={url} title={value?.title ?? "Embedded content"} style={{ width: "100%", height: "100%", border: 0 }} />
      </div>
    );
  },
  codeBlock: ({ value }) => (
    <pre className="mxd-article__code anim-uni-in-up" data-language={value?.language}>
      {value?.filename && <span className="mxd-article__code-filename">{value.filename}</span>}
      <code>{value?.code}</code>
    </pre>
  ),
  file: ({ value }) => {
    const url = value?.asset?.url as string | undefined;
    if (!url) return null;
    return (
      <p className="anim-uni-in-up">
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-anim btn-default btn-outline slide-right-up">
          Download file <i className="ph-bold ph-arrow-down" aria-hidden="true" />
        </a>
      </p>
    );
  },
};

const richComponents: PortableTextComponents = { marks, block: richBlocks, types: richTypes };

/**
 * `portableText`: full rich text (headings, lists, images, embeds, code).
 * `headingOffset` is how many heading levels sit above the content inside its block: 0 right
 * under the page h1 (h2 stays h2), 1 under a block h2 (h2 renders as h3), and so on. Levels are
 * also closed up so content never skips one, whatever styles the editor picked.
 */
export function RichText({ value, headingOffset = 0 }: { value?: Blocks | null; headingOffset?: number }) {
  if (!value) return null;
  return <PortableText value={outlined(value, Math.max(0, headingOffset))} components={richComponents} />;
}
