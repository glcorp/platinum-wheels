import Link from "next/link";

import { cx } from "@/lib/cx";

import type { TopBarColor } from "../types";

/* ---------------------------------------------------------------------------
   TopBarView — the strip above the header, as pure markup (D198).

   No server-only import and no hook, so the storefront's `TopBar` (Server
   Component) and the admin's live preview (client) render the very same
   thing, and the preview cannot drift from the page.

   Authored from the approved mock-up, not an artboard (none draws it):
   `design/reports/top-bar-and-winter-popup.md`. One line of display type in
   capitals, the same voice as the site's labels, flush-left on the page frame.
   36px tall from 720, 40px and up to two lines below. With a link the whole
   bar is the link and ends in an arrow; without one it is plain text.

   `mode` forces a size for the admin's two previews (a desktop strip and a
   phone strip shown side by side on one screen); the storefront uses
   `responsive`.

   `data-topbar` is what `TopBarSizer` measures to keep the home hero's
   first-screen rule (D128, D169) true with the bar on.
   --------------------------------------------------------------------------- */

const COLOR: Record<TopBarColor, string> = {
  winter: "bg-winter text-on-winter",
  lime: "bg-accent text-on-accent",
  white: "bg-ink text-bg",
  /* The only preset that needs an edge: `--surface-2` sits on `--bg`. */
  dark: "bg-surface-2 text-accent border-border-strong border-b",
};

const ROW: Record<"responsive" | "desk" | "mob", string> = {
  responsive: "min-h-10 px-4 py-2 sm:min-h-9 sm:px-8 sm:py-0 md:px-12",
  desk: "min-h-9 px-12",
  mob: "min-h-10 px-4 py-2",
};

const TEXT: Record<"responsive" | "desk" | "mob", string> = {
  responsive: "text-14 sm:text-15",
  desk: "text-15",
  mob: "text-14",
};

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current" strokeWidth="2.2">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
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
  const inner = (
    <span className="flex w-full items-center gap-2 lg:mx-auto lg:max-w-content">
      <span
        className={cx(
          "font-display tracking-8 leading-tight font-semibold uppercase group-hover:underline group-hover:underline-offset-4",
          TEXT[mode],
        )}
      >
        {text}
      </span>
      {link ? <Arrow /> : null}
    </span>
  );
  const row = cx("flex w-full items-center", ROW[mode]);

  return (
    <div data-topbar className={COLOR[color]}>
      {link === null ? (
        <div className={row}>{inner}</div>
      ) : link.startsWith("/") ? (
        <Link href={link} className={cx("group", row)}>
          {inner}
        </Link>
      ) : (
        <a href={link} target="_blank" rel="noopener noreferrer" className={cx("group", row)}>
          {inner}
        </a>
      )}
    </div>
  );
}
