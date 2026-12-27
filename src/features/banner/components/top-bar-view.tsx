import { IntentLink } from "@/components/ui/intent-link";
import type { CSSProperties } from "react";

import { cx } from "@/lib/cx";

import type { TopBarColor } from "../types";

/* ---------------------------------------------------------------------------
   TopBarView, the strip above the header, as pure markup (D198).

   No server-only import and no hook, so the storefront's `TopBar` (Server
   Component) and the admin's live preview (client) render the very same
   thing, and the preview cannot drift from the page.

   A ticker (owner, 2026-12-05, pointing at feelsync.in: "it should be like a
   ticker"): the message repeats along the bar with a small round dot between
   copies and slides left at a steady pace. It is always one line at one fixed
   height, 36px from 720px and 40px below, so the page never has to guess how
   tall the bar is (the home hero's first-screen rule reads that height from
   `--topbar-h`, written by `TopBar`). With a link the whole bar is the link
   and each copy ends in an arrow; without one it is plain text.

   Pure CSS (globals.css, "Top bar ticker"): the copies are listed in two
   identical tracks and the pair slides by exactly one track's width, so the
   loop has no seam. Only the first copy is read by assistive technology; the
   rest are `aria-hidden`. The ticker pauses under a pointer or keyboard focus,
   and with reduced motion it does not move: it shows the message once, and
   wraps if it must.

   `mode` forces a size for the admin's two previews (a desktop strip and a
   phone strip on one screen); the storefront uses `responsive`.
   --------------------------------------------------------------------------- */

const COLOR: Record<TopBarColor, string> = {
  winter: "bg-winter text-on-winter",
  lime: "bg-accent text-on-accent",
  white: "bg-ink text-bg",
  /* The only preset that needs an edge: `--surface-2` sits on `--bg`. */
  dark: "bg-surface-2 text-accent border-border-strong border-b",
};

const ROW: Record<"responsive" | "desk" | "mob", string> = {
  responsive: "topbar-row h-10 sm:h-9",
  desk: "topbar-row h-9",
  mob: "topbar-row h-10",
};

const TEXT: Record<"responsive" | "desk" | "mob", string> = {
  responsive: "text-14 sm:text-15",
  desk: "text-15",
  mob: "text-14",
};

/* Pace and length. The track must be wider than any screen, so the message is
   repeated until one track is at least `MIN_TRACK_PX` wide; the width of one
   copy is estimated from the character count (condensed capitals with the
   bar's letter-spacing, about 9px a character, plus the arrow and the gap).
   The estimate only sets the speed: if it is a little off the ticker moves a
   little faster or slower, never with a gap. */
const PX_PER_CHAR = 9;
const ARROW_PX = 24;
const GAP_PX = 56;
const MIN_TRACK_PX = 2600;
const PX_PER_SECOND = 60;

function layoutFor(text: string, hasLink: boolean): { copies: number; seconds: number } {
  const unit = text.length * PX_PER_CHAR + (hasLink ? ARROW_PX : 0) + GAP_PX;
  const copies = Math.min(24, Math.max(2, Math.ceil(MIN_TRACK_PX / unit)));
  return { copies, seconds: Math.max(20, Math.round((copies * unit) / PX_PER_SECOND)) };
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current" strokeWidth="2.2">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

function Track({
  text,
  copies,
  hasLink,
  textClass,
  hidden,
}: {
  text: string;
  copies: number;
  hasLink: boolean;
  textClass: string;
  hidden: boolean;
}) {
  return (
    <span className="topbar-track" aria-hidden={hidden || undefined}>
      {Array.from({ length: copies }, (_, index) => (
        <span key={index} className="topbar-item flex shrink-0 items-center gap-2" aria-hidden={index > 0 || undefined}>
          <span
            className={cx(
              "font-display tracking-8 leading-flat font-semibold whitespace-nowrap uppercase group-hover:underline group-hover:underline-offset-4",
              textClass,
            )}
          >
            {text}
          </span>
          {hasLink ? <Arrow /> : null}
          <span aria-hidden="true" className="mx-7 size-1.5 shrink-0 rounded-full bg-current opacity-70" />
        </span>
      ))}
    </span>
  );
}

export function TopBarView({
  text,
  link,
  color,
  mode = "responsive",
}: {
  text: string;
  link: string | null;
  color: TopBarColor;
  mode?: "responsive" | "desk" | "mob";
}) {
  const { copies, seconds } = layoutFor(text, link !== null);
  const ticker = (
    <span className="topbar-marquee" style={{ "--topbar-seconds": `${seconds}s` } as CSSProperties}>
      <Track text={text} copies={copies} hasLink={link !== null} textClass={TEXT[mode]} hidden={false} />
      <Track text={text} copies={copies} hasLink={link !== null} textClass={TEXT[mode]} hidden />
    </span>
  );
  const row = cx("flex w-full items-center overflow-hidden", ROW[mode]);

  return (
    <div data-topbar className={COLOR[color]}>
      {link === null ? (
        <div className={row}>{ticker}</div>
      ) : link.startsWith("/") ? (
        <IntentLink href={link} className={cx("group", row)}>
          {ticker}
        </IntentLink>
      ) : (
        <a href={link} target="_blank" rel="noopener noreferrer" className={cx("group", row)}>
          {ticker}
        </a>
      )}
    </div>
  );
}
