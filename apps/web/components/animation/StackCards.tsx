"use client";

import { useLayoutEffect, useEffect, useRef, Children } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type StackCardsProps = {
  className?: string;
  /** Content rendered above the stack; its height extends the scroll distance */
  offset?: React.ReactNode;
  /** Pin the wrapper during the effect */
  pin?: boolean; // default: true
  /** ScrollTrigger scrub value */
  scrub?: boolean | number; // default: true
  /** Duration multiplier used like index * durationMul */
  durationMul?: number; // default: 0.5
  /** Cards to stack (each child becomes one card) */
  children: React.ReactNode;
  stackName?: string; // default: "services-stack"
  /** Accessible name for the list of cards */
  label?: string;
};

/**
 * Cards slide up over one another while the wrapper is pinned.
 *
 * - Cards render as a list (one <li> per card); every card stays in the DOM and
 *   in keyboard order, so nothing is hidden from assistive tech.
 * - With `prefers-reduced-motion: reduce` the animation and pin are skipped and
 *   the cards stay a plain vertical list (layout fallback lives in zeraus.css,
 *   under `.work-stack`).
 */
export default function StackCards({
  className,
  offset,
  pin = true,
  scrub = true,
  durationMul = 0.5,
  children,
  stackName = "services-stack",
  label,
}: StackCardsProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    const list = listRef.current;
    if (!wrapper || !list) return;
    const items = Array.from(list.children) as HTMLElement[];
    if (items.length === 0) return;

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      let tl: gsap.core.Timeline | null = null;
      let st: ScrollTrigger | null = null;

      const initCards = () => {
        st?.kill();
        tl?.kill();

        // clear previous transforms/styles before measuring
        gsap.set(items, { clearProps: "transform" });

        const cardHeight = items[0].getBoundingClientRect().height || items[0].offsetHeight;

        tl = gsap.timeline({ defaults: { ease: "none" } });
        items.forEach((card, index) => {
          if (index > 0) {
            // place each below the previous by its full height, then slide to y:0
            gsap.set(card, { y: index * cardHeight, willChange: "transform" });
            tl!.to(card, { y: 0, duration: index * durationMul }, 0);
          }
        });

        st = ScrollTrigger.create({
          trigger: wrapper,
          start: "top top",
          pin,
          pinSpacing: true,
          anticipatePin: 1,
          end: () => `+=${items.length * cardHeight + (offsetRef.current?.offsetHeight ?? 0)}`,
          scrub,
          animation: tl,
          invalidateOnRefresh: true,
        });
      };

      initCards();

      // Card height follows the viewport, so rebuild when the width changes.
      // (Height-only changes, like a mobile URL bar, are ignored on purpose.)
      let lastWidth = window.innerWidth;
      let timer: number | undefined;
      const onResize = () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (window.innerWidth === lastWidth) return;
          lastWidth = window.innerWidth;
          initCards();
          ScrollTrigger.refresh();
        }, 200);
      };
      window.addEventListener("resize", onResize);

      return () => {
        window.removeEventListener("resize", onResize);
        window.clearTimeout(timer);
        st?.kill();
        tl?.kill();
        gsap.set(items, { clearProps: "transform,willChange" });
      };
    });

    return () => mm.revert();
  }, [pin, scrub, durationMul]);

  // Refresh once after images/fonts load (critical when reloading at the section)
  useEffect(() => {
    const onLoad = () => requestAnimationFrame(() => ScrollTrigger.refresh());
    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }
    return () => window.removeEventListener("load", onLoad);
  }, []);

  return (
    <div ref={wrapperRef} className={className}>
      <div className="stack-offset" ref={offsetRef}>
        {offset}
      </div>
      <ul ref={listRef} className={stackName} aria-label={label}>
        {Children.toArray(children).map((child, index) => (
          <li key={index} className="stack-item">
            {child}
          </li>
        ))}
      </ul>
    </div>
  );
}
