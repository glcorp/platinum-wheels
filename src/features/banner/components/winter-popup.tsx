"use client";

import Image from "next/image";
import { IntentLink } from "@/components/ui/intent-link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { ROUTES } from "@/lib/routes";

import {
  WINTER_OPEN_DELAY_MS,
  WINTER_POPUP_PATHS,
  isWinterSeason,
  winterOptedOut,
} from "../winter";

/* ---------------------------------------------------------------------------
   WinterPopup — the seasonal dialog (D198). A leaf island, mounted once by the
   storefront layout (`src/app/(storefront)/layout.tsx`) so it survives page
   changes and its timer is not restarted by each one.

   NO ARTBOARD DRAWS THIS. The frame (photo, translucent card, close cross,
   sheet and dialog) is the design approved on 2026-12-05
   (`design/reports/top-bar-and-winter-popup.md`, DEVIATIONS #151). The
   message is the client's winter offer (D201, 2026-12-11): the card on the
   photo carries the headline, "Save up to 15% this winter", and the panel
   beside it the two offers, "10% OFF / On all wheels" and "15% OFF / On
   complete winter packages", each a link (D202). Fixed: nothing about it is editable in the admin
   (owner's ruling).

   When it shows: November 1 to March 31 (Eastern time), on `/`, `/tires`,
   `/wheels` and `/accessories` only, half a second after every full page load,
   never over another open dialog. Closing it only closes it for that page
   load: there is no memory (owner, 2026-12-05, D200). It closes with the
   cross, Escape, a click outside, either link, or by leaving those pages
   (owner, 2026-12-05: no Not now button). All of it is client-side, so the
   pages that carry it stay static and the season turns over without a deploy.

   A native `<dialog>` opened with `showModal()`: the browser gives the focus
   trap, Escape and the inert page behind it. The photo is rendered (eager,
   into the closed dialog) as soon as the visitor is eligible, so it is usually
   loaded when it opens half a second later. A visitor who is not eligible
   renders nothing at all.

   Motion is all CSS on `dialog[open]` (globals.css, "winter pop-up"), except
   the two percentages, which count up from 0 here, one after the other.
   Reduced motion shows 10 and 15 straight away and no movement. The counting
   figures are hidden from assistive tech; each link carries its offer as
   plain text.
   --------------------------------------------------------------------------- */

type Offer = {
  percent: number;
  /** Set under the "10% OFF" line, the client's wording: "On all wheels". */
  title: string;
  /** What the offer covers, when the title alone does not say it. */
  detail?: string;
  href: string;
  /** Two words at most (`.claude/rules/ui.md`). */
  cta: string;
};

/** The client's two offers, his facts exactly (WhatsApp, 2026-12-11). */
const OFFERS: readonly Offer[] = [
  { percent: 10, title: "On all wheels", href: ROUTES.wheels, cta: "Shop wheels" },
  {
    percent: 15,
    title: "On complete winter packages",
    detail: "Winter tires, wheels, TPMS sensors and lug nuts",
    href: ROUTES.winter,
    cta: "Winter tires",
  },
];

/** The count starts as the panel's lines finish rising, and the second figure
 *  follows the first by a beat. */
const COUNT_DELAY_MS = 420;
const COUNT_MS = 900;
const COUNT_STAGGER_MS = 160;
const COUNT_DONE = Number.POSITIVE_INFINITY;

const noopSubscribe = () => () => {};

/** Eligibility is a fact about this browser, read once at hydration. A
 *  `useSyncExternalStore` rather than an effect that sets state: the server
 *  snapshot is `false`, so the HTML carries nothing, and the client snapshot
 *  decides. */
function useEligible(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => isWinterSeason(new Date()) && !winterOptedOut(),
    () => false,
  );
}

/** The figure an offer shows `elapsed` ms into the count (ease-out cubic). */
function countedPercent(percent: number, index: number, elapsed: number): number {
  const k = Math.min(1, Math.max(0, (elapsed - index * COUNT_STAGGER_MS) / COUNT_MS));
  return Math.round(percent * (1 - Math.pow(1 - k, 3)));
}

export function WinterPopup() {
  const pathname = usePathname();
  const allowed = WINTER_POPUP_PATHS.includes(pathname);
  const eligible = useEligible();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Milliseconds into the count; `COUNT_DONE` shows the final figures, which
  // is what a reduced-motion visitor (and the server) always sees.
  const [elapsed, setElapsed] = useState(COUNT_DONE);

  // Open once per page load, half a second in. Leaving the allowed pages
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
      const end = COUNT_MS + COUNT_STAGGER_MS * (OFFERS.length - 1);
      const tick = (now: number) => {
        const t = Math.max(0, now - start);
        setElapsed(t >= end ? COUNT_DONE : t);
        if (t < end) frame = window.requestAnimationFrame(tick);
      };
      setElapsed(0);
      frame = window.requestAnimationFrame(tick);
    }, WINTER_OPEN_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [eligible, allowed]);

  // A page change closes it: the links go to other pages, and a visitor who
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
      // A click on the backdrop lands on the dialog itself: the two columns fill
      // the panel, so nothing inside it ever has the dialog as its target.
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <button type="button" onClick={close} aria-label="Close" className="wpop-x">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current" strokeWidth="3">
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
        <div className="wpop-tile absolute bottom-3 left-3 flex flex-col items-start gap-2 px-3.5 pt-3 pb-3 sm:bottom-5 sm:left-5 sm:gap-3 sm:px-5 sm:pt-4.5 sm:pb-4.5">
          <span className="label text-winter tracking-14 flex items-center gap-2 text-12 font-semibold sm:text-13">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-3.5 fill-none stroke-current sm:size-4" strokeWidth="2">
              <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2" />
            </svg>
            Winter offer
          </span>
          <h2 id="wpop-title" className="display text-ink text-display-32 sm:text-display-48">
            <span className="block">Save up to 15%</span> <span className="block">this winter</span>
          </h2>
        </div>
      </div>

      <div className="wpop-body pb-safe flex flex-col justify-center px-4 pt-1 sm:px-8 sm:pt-14 sm:pb-8 md:px-10">
        {OFFERS.map((offer, index) => (
          <IntentLink
            key={offer.href}
            href={offer.href}
            onClick={close}
            className="wpop-offer group flex flex-col items-start gap-1.5 py-4 sm:gap-2.5 sm:py-6"
          >
            <span className="sr-only">
              {offer.percent}% off {offer.title.toLowerCase()}.{offer.detail ? ` ${offer.detail}.` : ""} {offer.cta}
            </span>
            {/* "10% OFF" on one line, OFF a step smaller and on the figure's
                baseline (client, 2026-12-11). */}
            <span aria-hidden="true" className="display text-winter flex items-baseline gap-2 sm:gap-3">
              <span className="wpop-figure text-display-56 tabular-nums sm:text-display-88">
                {elapsed === COUNT_DONE ? offer.percent : countedPercent(offer.percent, index, elapsed)}%
              </span>
              <span className="text-display-36 sm:text-display-56">Off</span>
            </span>
            <span aria-hidden="true" className="flex min-w-0 flex-col items-start gap-1.5 sm:gap-2">
              <span className="display text-ink text-display-24 sm:text-display-28">{offer.title}</span>
              {offer.detail ? (
                <span className="text-ink-muted text-14 leading-normal sm:text-15">{offer.detail}</span>
              ) : null}
              <span className="label text-ink tracking-12 mt-1.5 flex min-h-6 items-center gap-2 text-12 sm:mt-2 sm:text-13">
                <span className="wpop-offer-cta">{offer.cta}</span>
                <svg viewBox="0 0 24 24" className="wpop-offer-arrow text-winter size-4.5 fill-none stroke-current" strokeWidth="2.2">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </span>
            </span>
          </IntentLink>
        ))}
      </div>
    </dialog>
  );
}
