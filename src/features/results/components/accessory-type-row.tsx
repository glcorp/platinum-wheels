import { IntentLink } from "@/components/ui/intent-link";

import { chipBox, chipRestClass, chipSelectedClass } from "@/components/ui/chip";
import { AccessoryTypeScroller } from "@/features/results/components/accessory-type-scroller";
import { resultsHref, withAccessoryType } from "@/features/results/query";
import type { FacetOption, ResultsView } from "@/features/results/types";
import { cx } from "@/lib/cx";

/* ---------------------------------------------------------------------------
   AccessoryTypeRow — the accessory types as a row of chips above `Best
   matches` on `/accessories`, below 1100px only (D195).

   Client ask, 2026-12: "Need to create groups under accessories." On a phone
   the `Type` chips sit inside the `Filters` sheet, so a shopper who wants only
   centre caps scrolled the whole catalogue. This puts the same types in the
   page. From `md:` (1100) the rail already shows them, so the row is hidden
   there rather than drawn twice.

   Not a second filter: it reads and writes the existing `type` param, so it
   and the panel's `Type` chips always agree. Each chip is a plain link to the
   same URL with the type changed (`withAccessoryType`: vehicle, brand, sort,
   search and every other filter kept, the load windows reset), so it works
   with JavaScript off (D44). `scroll={false}` keeps the reader where they
   tapped. `All` clears the type; the active chip carries `aria-current` and
   tapping it again clears it. The `type` param is multi-select, so a URL
   with two types shows both chips active; tapping an unselected chip then
   narrows to that one, tapping a selected one removes it from the set.

   Types come from the chip facet, whose counts follow every filter except the
   type itself; only types holding a product (or selected, so a pick never
   vanishes) are drawn, in the canonical order. Counts follow the name in
   `--text-dim` as in DESIGN.md §4. Undrawn: built from the filter chip's box
   and states (`chip.tsx`) at 44px at every width. `design/DEVIATIONS.md` #148.
   Server Component; the scroll box is the one small island.
   --------------------------------------------------------------------------- */

const LABEL = "Accessory types";

/** The chips to draw, or `null` when the page draws no row. */
export function accessoryTypeOptions(view: ResultsView): FacetOption[] | null {
  if (view.query.category !== "accessories") return null;
  const group = view.facets.chipGroup;
  if (group === null || group.param !== "type") return null;
  const options = group.options.filter(
    (option) => option.selected || option.count > 0,
  );
  return options.length === 0 ? null : options;
}

const CHIP = cx(
  chipBox,
  "shrink-0 snap-start scroll-mx-4 active:translate-y-px focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-0",
);

export function AccessoryTypeRow({
  view,
  options,
}: {
  view: ResultsView;
  options: readonly FacetOption[];
}) {
  const { query } = view;
  const none = query.chips.length === 0;

  const chip = (type: string | null, label: string, selected: boolean, count?: number) => (
    <IntentLink
      key={type ?? "all"}
      href={resultsHref(withAccessoryType(query, type))}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      data-chip=""
      data-selected={selected ? "" : undefined}
      className={cx(CHIP, selected ? chipSelectedClass : chipRestClass)}
    >
      {label}
      {count === undefined ? null : (
        <span
          className={cx(
            "text-13 font-normal tabular-nums",
            !selected && "text-ink-dim",
          )}
        >
          {count}
        </span>
      )}
    </IntentLink>
  );

  return (
    <nav aria-label={LABEL} data-probe="accessory-types" className="md:hidden">
      <AccessoryTypeScroller activeKey={query.chips.join(",")}>
        {chip(null, "All", none)}
        {options.map((option) =>
          chip(option.value, option.label, option.selected, option.count),
        )}
      </AccessoryTypeScroller>
    </nav>
  );
}
