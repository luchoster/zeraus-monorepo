import { createElement, type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import type { HOME_PAGE_QUERY_RESULT } from "@/sanity/types.generated";

export type HomePage = NonNullable<HOME_PAGE_QUERY_RESULT>;
export type Section = NonNullable<HomePage["sections"]>[number];
export type SectionOf<T extends Section["_type"]> = Extract<Section, { _type: T }>;
export type PageSettings = HomePage["settings"];

/** `id` + theme hook shared by every section wrapper. */
export function sectionAttrs(section: Pick<Section, "anchor" | "theme">) {
  return {
    id: section.anchor ?? undefined,
    "data-theme": section.theme && section.theme !== "default" ? section.theme : undefined,
  };
}

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type HeadingTag = `h${HeadingLevel}`;

/**
 * Heading levels inside a block so the outline holds in any block order: the block title is
 * an h2 and its items sit one level under it, or take the h2 when the block has no title.
 */
export function headingLevels(hasBlockHeading: boolean): { block: HeadingLevel; item: HeadingLevel } {
  return { block: 2, item: hasBlockHeading ? 3 : 2 };
}

export function headingTag(level: number): HeadingTag {
  return `h${Math.min(Math.max(Math.round(level), 1), 6)}` as HeadingTag;
}

/**
 * Class that keeps the theme's type scale (`look`) on a heading rendered at another level.
 * The `type-h*` rules live in public/css/zeraus.css.
 */
export function headingLook(level: number, look: HeadingLevel, className?: string) {
  const type = headingTag(level) === `h${look}` ? null : `type-h${look}`;
  return [className, type].filter(Boolean).join(" ") || undefined;
}

/** A heading at any `level`; `look` keeps the theme's type scale of another level. */
export function Heading({
  level,
  look,
  className,
  ...rest
}: { level: number; look?: HeadingLevel } & ComponentPropsWithoutRef<"h2">) {
  return createElement(headingTag(level), { ...rest, className: look ? headingLook(level, look, className) : className });
}

/** Id of a block's heading, the target of its `aria-labelledby`. */
export function headingId(section: Pick<Section, "_key">) {
  return `section-${section._key}-title`;
}

/**
 * Root element shared by every block: a `<section>` named by its heading when it has one
 * (`labelled`), a plain `<div>` otherwise.
 */
export function SectionBlock({
  section,
  labelled = false,
  ref,
  children,
  ...rest
}: {
  section: Pick<Section, "_key" | "anchor" | "theme">;
  labelled?: boolean;
  ref?: Ref<HTMLElement>;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<"div">, "id" | "children">) {
  if (!labelled) {
    return (
      <div ref={ref as Ref<HTMLDivElement>} {...rest} {...sectionAttrs(section)}>
        {children}
      </div>
    );
  }
  return (
    <section ref={ref} {...rest} {...sectionAttrs(section)} aria-labelledby={headingId(section)}>
      {children}
    </section>
  );
}

/** "ZERAUS" → Zera<em>us</em> like the brand wordmark; other strings render as-is. */
export function Wordmark({ text }: { text: string }) {
  const m = /^(.*?)(us)$/i.exec(text.trim());
  if (!m) return <>{text}</>;
  return (
    <>
      {m[1]}
      <em>{m[2]}</em>
    </>
  );
}

/** Renders "\n" as <br /> (hero caption, stat labels). */
export function Lines({ text }: { text?: string | null }) {
  if (!text) return null;
  const parts = text.split("\n");
  return (
    <>
      {parts.map((line, i) => (
        <span key={i}>
          {line}
          {i < parts.length - 1 && <br />}
        </span>
      ))}
    </>
  );
}
