"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* ---------------------------------------------------------------------------
   AccessoryTypeScroller — the scrolling box of the accessory type row (D195).

   The chips are server-rendered links passed in as children; this island only
   does the two things CSS cannot:
   - on load, and whenever the selection changes, scroll the active chip into
     view by setting the box's own `scrollLeft` (never `scrollIntoView`, which
     would also move the page), instantly, so there is nothing to animate and
     nothing for `prefers-reduced-motion` to switch off;
   - keep the edge fade honest: a fade at an edge only while there is more to
     scroll that way, set as two CSS variables the mask reads.
   Without JavaScript the row is still a scrolling list of working links with
   the right-hand fade.
   --------------------------------------------------------------------------- */

const FADE = 28;

export function AccessoryTypeScroller({
  activeKey,
  children,
}: {
  /** The selected types joined; a change re-centres the active chip. */
  activeKey: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (el === null) return;

    const fade = () => {
      const max = el.scrollWidth - el.clientWidth;
      el.style.setProperty("--fade-l", el.scrollLeft > 1 ? `${FADE}px` : "0px");
      el.style.setProperty(
        "--fade-r",
        el.scrollLeft < max - 1 ? `${FADE}px` : "0px",
      );
    };

    const active = el.querySelector<HTMLElement>('[aria-current="true"]');
    if (active !== null) {
      const target =
        active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
      el.scrollLeft = Math.max(0, target);
    }
    fade();

    el.addEventListener("scroll", fade, { passive: true });
    const observer = new ResizeObserver(fade);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", fade);
      observer.disconnect();
    };
  }, [activeKey]);

  const mask =
    "linear-gradient(to right, transparent 0, #000 var(--fade-l, 0px), #000 calc(100% - var(--fade-r, 28px)), transparent 100%)";

  return (
    <div
      ref={box}
      data-probe="accessory-type-scroller"
      /* `relative` so the chips' `offsetLeft` is measured from this box. The
         padding is the page gutter (the section's own `px-4 sm:px-8`, undone
         by the negative margin), so the row bleeds to the screen edges and
         the first chip still lines up with the heading. Both `overflow` axes
         are set: a lone `overflow-x:auto` makes the y axis auto as well. */
      className="hide-scrollbar relative -mx-4 flex snap-x snap-proximity gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain px-4 sm:-mx-8 sm:px-8"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      {children}
    </div>
  );
}
