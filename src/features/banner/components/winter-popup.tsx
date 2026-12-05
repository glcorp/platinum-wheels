"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { ROUTES } from "@/lib/routes";

import {
  WINTER_OPEN_DELAY_MS,
  WINTER_POPUP_PATHS,
  isWinterSeason,
  rememberWinterDismissed,
  winterDismissedRecently,
} from "../winter";

/* ---------------------------------------------------------------------------
   WinterPopup — the seasonal dialog (D198). A leaf island, mounted once by the
   storefront layout (`src/app/(storefront)/layout.tsx`) so it survives page
   changes and its timer is not restarted by each one.

   NO ARTBOARD DRAWS THIS. It is the design approved on 2026-12-05
   (`design/reports/top-bar-and-winter-popup.md`, DEVIATIONS #151): a winter
   photo, a translucent 7 °C card, one link to winter tires. Fixed: nothing
   about it is editable in the admin (owner's ruling).

   When it shows: November 1 to March 31 (Eastern time), on `/`, `/tires`,
   `/wheels` and `/accessories` only, once, 3 seconds after the page loads,
   never over another open dialog, and not again for 7 days after a visitor
   closes it. It closes with the cross, Escape, Not now, a click outside, the
   link, or by leaving those pages. All of it is client-side, so the pages that
   carry it stay static and the season turns over without a deploy.

   A native `<dialog>` opened with `showModal()`: the browser gives the focus
   trap, Escape and the inert page behind it. The photo and the tire thumbnail
   are rendered (eager, into the closed dialog) as soon as the visitor is
   eligible, so they are already loaded when it opens 3 seconds later. A visitor
   who is not eligible renders nothing at all.

   Motion is all CSS on `dialog[open]` (globals.css, "winter pop-up"), except
   the number, which counts down from 20 to 7 here. Reduced motion shows 7
   straight away and no movement.
   --------------------------------------------------------------------------- */

const COUNT_FROM = 20;
const COUNT_TO = 7;
const COUNT_DELAY_MS = 560;
const COUNT_MS = 1000;

const noopSubscribe = () => () => {};

/** Eligibility is a fact about this browser, read once at hydration. A
 *  `useSyncExternalStore` rather than an effect that sets state: the server
 *  snapshot is `false`, so the HTML carries nothing, and the client snapshot
 *  decides. */
function useEligible(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => isWinterSeason(new Date()) && !winterDismissedRecently(Date.now()),
    () => false,
  );
}

export function WinterPopup() {
  const pathname = usePathname();
  const allowed = WINTER_POPUP_PATHS.includes(pathname);
  const eligible = useEligible();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [degrees, setDegrees] = useState(COUNT_TO);

  // Open once, a few seconds after the page loads. Leaving the allowed pages
  // before then cancels it.
  useEffect(() => {
    if (!eligible || !allowed) return;
    let frame = 0;
    const timer = window.setTimeout(() => {
      const dialog = dialogRef.current;
      if (!dialog || dialog.open || document.querySelector("dialog[open]")) return;
      dialog.showModal();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const start = performance.now() + COUNT_DELAY_MS;
      const tick = (now: number) => {
        const k = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
        const eased = 1 - Math.pow(1 - k, 3);
        setDegrees(Math.round(COUNT_FROM + (COUNT_TO - COUNT_FROM) * eased));
        if (k < 1) frame = window.requestAnimationFrame(tick);
      };
      setDegrees(COUNT_FROM);
      frame = window.requestAnimationFrame(tick);
    }, WINTER_OPEN_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [eligible, allowed]);

  // A page change closes it: the link goes to another page, and a visitor who
  // reaches the cart or a product page must never find it still open.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
  }, [pathname]);

  if (!eligible) return null;

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      className="wpop"
      aria-labelledby="wpop-title"
      onClose={() => rememberWinterDismissed(Date.now())}
      // A click on the backdrop lands on the dialog itself: the two columns fill
      // the panel, so nothing inside it ever has the dialog as its target.
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <button type="button" onClick={close} aria-label="Close" className="wpop-x">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4.5 fill-none stroke-current" strokeWidth="2">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>

      <div className="wpop-photo">
        <Image
          src="/images/photos/winter-tacoma.webp"
          alt=""
          fill
          loading="eager"
          sizes="(min-width: 720px) 440px, 100vw"
          className="object-cover"
        />
        <div className="wpop-tile absolute right-3 bottom-3 flex flex-col gap-1 px-3 pt-2.5 pb-2.5 sm:right-auto sm:bottom-5 sm:left-5 sm:gap-1.5 sm:px-5 sm:pt-4 sm:pb-3.5">
          <span className="sr-only">7 °C. All-season tires harden below this.</span>
          <b
            aria-hidden="true"
            className="display text-winter text-display-40 leading-flat font-bold tabular-nums sm:text-display-88"
          >
            {degrees} °C
          </b>
          <span aria-hidden="true" className="text-ink text-12 max-w-44 leading-normal font-medium sm:text-14 sm:max-w-48">
            All-season tires harden below this.
          </span>
        </div>
      </div>

      <div className="wpop-body flex flex-col items-start justify-center gap-3 px-4 pt-4 pb-3 sm:gap-4 sm:px-8 sm:pt-12 sm:pb-6 md:px-12">
        <span className="font-display text-winter tracking-14 flex items-center gap-2 text-14 font-semibold uppercase">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current" strokeWidth="2">
            <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2" />
          </svg>
          Winter season
        </span>
        <h2 id="wpop-title" className="display text-ink text-display-36 sm:text-display-48 md:text-display-56">
          Winter tires
        </h2>
        <p className="text-ink-muted text-15 leading-relaxed sm:text-17 sm:max-w-measure">
          From November to March, roads across Canada stay cold. Get set up before the first snow.
        </p>
        <Link
          href={ROUTES.winter}
          onClick={close}
          className="wpop-cta bg-bg border-winter group mt-1 grid w-full grid-cols-[72px_1fr_44px] items-center border sm:mt-2 sm:grid-cols-[104px_1fr_52px]"
        >
          <span className="bg-winter-panel flex size-18 items-center justify-center overflow-hidden sm:size-26">
            <Image
              src="/images/products/zmax-winterhawk.webp"
              alt=""
              width={104}
              height={104}
              loading="eager"
              sizes="104px"
              className="wpop-cta-thumb size-full object-contain p-1.5"
            />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5 px-3 sm:px-4.5">
            <span className="display text-ink text-display-24 sm:text-display-28">Shop now</span>
            <span className="text-ink-muted text-13 sm:text-15">Search by vehicle or size</span>
          </span>
          <span className="wpop-cta-arrow text-winter flex items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="size-5.5 fill-none stroke-current" strokeWidth="2.2">
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </span>
        </Link>
        <button
          type="button"
          onClick={close}
          className="text-ink-dim text-15 min-h-11 self-center underline underline-offset-4 sm:self-start"
        >
          Not now
        </button>
      </div>
    </dialog>
  );
}
