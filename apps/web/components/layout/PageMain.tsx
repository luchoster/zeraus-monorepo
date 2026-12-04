import type { ReactNode } from "react";

/** The single `<main>` landmark of every page and the target of the skip link. */
export default function PageMain({ children }: { children: ReactNode }) {
  return (
    <main id="mxd-page-content" className="mxd-page-content" tabIndex={-1}>
      {children}
    </main>
  );
}
