import createImageUrlBuilder from "@sanity/image-url";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";
import { sanityConfig } from "@zeraus/sanity-config";

const builder = createImageUrlBuilder({
  projectId: sanityConfig.projectId,
  dataset: sanityConfig.dataset,
});

export const urlFor = (source: SanityImageSource) => builder.image(source).auto("format");

/** The shape every `image ${IMAGE}` projection in sanity/queries.ts returns. */
export type QueriedImage = {
  asset?: {
    _id?: string;
    url?: string | null;
    metadata?: {
      lqip?: string | null;
      dimensions?: { width?: number | null; height?: number | null; aspectRatio?: number | null } | null;
    } | null;
  } | null;
  alt?: string | null;
  hotspot?: unknown;
  crop?: unknown;
} | null | undefined;

export type ImageProps = {
  src: string;
  width: number;
  height: number;
  alt: string;
  blurDataURL?: string;
};

/**
 * Turns a queried Sanity image into `next/image` props.
 * `width` caps the rendered width; height follows the asset's aspect ratio
 * (or `aspect` when given, which also crops via hotspot).
 */
export function imageProps(
  image: QueriedImage,
  width = 1200,
  opts: { aspect?: number; alt?: string; fit?: "max" | "crop" } = {},
): ImageProps | null {
  if (!image?.asset) return null;
  const dims = image.asset.metadata?.dimensions;
  const isSvg = image.asset._id?.endsWith("-svg") || image.asset.url?.endsWith(".svg");
  // SVGs scale losslessly, so never cap them at their intrinsic (often tiny) size.
  const naturalWidth = isSvg ? width : (dims?.width ?? width);
  const w = Math.round(Math.min(width, naturalWidth));
  const ratio = opts.aspect ?? dims?.aspectRatio ?? 1;
  const h = Math.round(w / ratio);

  let src: string;
  if (isSvg) {
    src = image.asset.url ?? urlFor(image as SanityImageSource).url();
  } else {
    let b = urlFor(image as SanityImageSource).width(w);
    if (opts.aspect) b = b.height(h).fit("crop");
    else if (opts.fit === "max") b = b.fit("max");
    src = b.url();
  }

  return {
    src,
    width: w,
    height: h,
    alt: opts.alt ?? image.alt ?? "",
    blurDataURL: isSvg ? undefined : (image.asset.metadata?.lqip ?? undefined),
  };
}

/** A URL for CSS `background-image`. */
export function backgroundUrl(image: QueriedImage, width = 1920): string | undefined {
  if (!image?.asset) return undefined;
  return urlFor(image as SanityImageSource).width(width).url();
}

/** Dropdown values for caseStudy.previewImagePosition → CSS object/background-position. */
export const PREVIEW_IMAGE_POSITIONS = {
  top: "50% 0%",
  "top-left": "0% 0%",
  "top-right": "100% 0%",
  center: "50% 50%",
  left: "0% 50%",
  right: "100% 50%",
  bottom: "50% 100%",
  "bottom-left": "0% 100%",
  "bottom-right": "100% 100%",
} as const;

export type PreviewImagePosition = keyof typeof PREVIEW_IMAGE_POSITIONS;

/**
 * CSS position for a case study preview image.
 * Explicit dropdown value wins; otherwise the image hotspot; otherwise center.
 */
export function previewImagePositionCss(
  position?: string | null,
  image?: QueriedImage,
): string {
  if (position && position in PREVIEW_IMAGE_POSITIONS) {
    return PREVIEW_IMAGE_POSITIONS[position as PreviewImagePosition];
  }
  const h = image?.hotspot as { x?: number; y?: number } | null | undefined;
  if (typeof h?.x === "number" && typeof h?.y === "number") {
    return `${(h.x * 100).toFixed(1)}% ${(h.y * 100).toFixed(1)}%`;
  }
  return "50% 50%";
}
