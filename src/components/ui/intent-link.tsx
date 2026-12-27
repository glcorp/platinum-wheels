"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps } from "react";

/* ---------------------------------------------------------------------------
   IntentLink — `next/link` that loads its page when the visitor shows they
   want it, not when the link scrolls into view (D203).

   Why. A link loads its page ahead of the click, and until D203 every card
   on screen did, whole page each: scrolling one listing asked the server for a
   dozen product pages nobody opened, and one shopper's visit made about a
   hundred requests. On a phone `pointerenter` fires as the finger lands, so
   the page starts loading before the tap is over; with a mouse it starts once
   the pointer has rested on the link for `DWELL_MS`, so sweeping across a grid
   loads nothing; with a keyboard it starts on focus.

   `prefetch={true}` once wanted, never the default partial load, because the
   card-to-product photo morph (D92b) needs the whole page in hand.

   Every storefront link uses this one. The admin keeps `next/link`: a handful
   of staff, no saving.
   --------------------------------------------------------------------------- */

const DWELL_MS = 60;

export function IntentLink({
  onPointerEnter,
  onPointerLeave,
  onFocus,
  ...props
}: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [wanted, setWanted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Link
      {...props}
      prefetch={wanted}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        clearTimeout(timer.current);
        if (event.pointerType === "mouse") {
          timer.current = setTimeout(() => setWanted(true), DWELL_MS);
        } else {
          setWanted(true);
        }
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        clearTimeout(timer.current);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        setWanted(true);
      }}
    />
  );
}
