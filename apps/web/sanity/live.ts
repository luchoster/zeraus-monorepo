import { defineLive } from "next-sanity/live";
import type { QueryParams } from "next-sanity";
import { client } from "./client";

const token = process.env.SANITY_API_READ_TOKEN;

if (!token && process.env.NODE_ENV === "development") {
  console.warn(
    "[sanity] SANITY_API_READ_TOKEN is not set. The `zeraus` dataset is private, so every query returns null until a Viewer token is added to apps/web/.env.local.",
  );
}

/**
 * `sanityFetch` for server components + `<SanityLive />` in the root layout.
 * Content updates in the Studio are pushed to the site without a rebuild.
 *
 * The dataset is private (it also holds invoices/clients), so reads need a
 * Viewer token. The token goes on the client itself because this module only
 * runs on the server.
 *
 * Published content only: no `serverToken` / `browserToken` are passed, so
 * draft reads are not available, and every fetch is pinned to the `published`
 * perspective. Unpublished edits never render on the public site.
 */
const live = defineLive({
  client: token ? client.withConfig({ token }) : client,
});

export const SanityLive = live.SanityLive;

type SanityFetch = typeof live.sanityFetch;

export const sanityFetch: SanityFetch = ((options) =>
  live.sanityFetch({ ...options, perspective: "published" })) as SanityFetch;

// Re-export for callers that need the raw QueryParams type.
export type { QueryParams };
