import { stegaClean } from "next-sanity";
import { graph, type JsonLdNode } from "@/lib/jsonld";

/** Escapes `<` so content can never close the script element. */
function serialize(data: unknown) {
  return JSON.stringify(stegaClean(data)).replace(/</g, "\\u003c");
}

/** One `application/ld+json` script holding the given schema.org nodes. */
export default function JsonLd({ nodes }: { nodes: Array<JsonLdNode | null | undefined> }) {
  const data = graph(nodes);
  if (!data) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialize(data) }} />;
}
