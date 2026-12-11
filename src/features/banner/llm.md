# src/features/banner/

## Purpose
Two storefront additions built 2026-12-05 (D198): the **top bar**, one line of text above the header that
staff edit from the admin, and the **winter pop-up**, a fixed seasonal dialog with no settings at all.
Both were designed and approved as a mock-up first (`design/reports/top-bar-and-winter-popup.md`). Delete
this folder and the header loses its top bar and the home page its winter dialog; nothing else depends on it.

## Owns
- [`types.ts`](types.ts) — the contract, pure: limits (`TOP_BAR_TEXT_MAX` 90), the four colours
  (`winter`, `lime`, `white`, `dark`), `TopBarSettings`, the admin form's field names and state, the
  three quick links, and `parseTopBarLink()` (a path on this site or an `https://` address, nothing else).
  The table's CHECKs in `src/db/site-schema.ts` repeat the limits and the colour list.
- [`cache-tag.ts`](cache-tag.ts) — `TOP_BAR_TAG`, expired by the admin's save.
- [`store.ts`](store.ts) — `readTopBar()` (uncached, for the admin), `saveTopBar()` (upsert of the one row),
  `settingsFromRow()` (a stored row made safe to render). Server only.
- [`queries.ts`](queries.ts) — `getTopBar()`, the storefront's read: `unstable_cache`, tag `TOP_BAR_TAG`,
  **no timer**, deployment id in the key (the `home/featured.ts` pattern, D111). Returns `null` for off,
  empty or a failed read, so the front door loses one line, never the page.
- [`components/top-bar.tsx`](components/top-bar.tsx) — Server Component `SiteHeader` renders above the
  header. Draws nothing without a bar. Writes the bar's exact, fixed height as `--topbar-h` for the home hero.
- [`components/top-bar-view.tsx`](components/top-bar-view.tsx) — the bar as pure markup, shared by the
  storefront and the admin's live preview (so the preview cannot drift). **A ticker** (D199): the message
  repeats with a small round dot between copies in two identical tracks that slide left by one track's width
  (pure CSS, `globals.css` "Top bar ticker"), one fixed line, 40px below 720 and 36px from it. Pauses on hover
  and focus; reduced motion shows the message once. `mode` forces the desktop or phone size.
- [`winter.ts`](winter.ts) — the pop-up's rules: season (November 1 to March 31, **Eastern time**),
  the four pages, a 0.5 s delay (D200; 3 s at first, 1 s under D199), and `winterOptedOut()`. **No memory of a close** (D200).
- [`components/winter-popup.tsx`](components/winter-popup.tsx) — leaf island, a native `<dialog>`. Mounted
  once by `src/app/(storefront)/layout.tsx`. Styles and motion are the "Winter pop-up" block in `globals.css`.
  Since D201 it carries the client's winter offer: the headline on the photo card, and the two offers
  (`OFFERS`: "10% OFF / On all wheels" → `/wheels`, "15% OFF / On complete winter packages" → `/tires?season=winter`),
  each one link, whose figures count up from 0.

## Rules
- **The top bar has four settings and no more** (D198): show on site, text, link, colour. No dates, no
  rotation, no close button, no custom colours. Owner, 2026-12-05: *"if we give him a lot of options, then
  he gets confused … That's all."* Adding a setting is a scope change, not an improvement.
- **The winter pop-up has no settings and no admin page.** Owner: *"There is no customization for this on the
  admin side. On the admin side, only customization is the top running banner."* Next winter's change is a code change.
- **A link is a path or `https://`.** `parseTopBarLink()` runs on save and again on render, so a hand-written
  row cannot put a `javascript:` URL into an `href`. Paths use `next/link`; `https://` opens in a new tab.
- **No place names.** The pop-up names no city or province, and the season runs on Eastern time without
  saying so on screen (owner, 2026-12-05, after D196).
- **The offer is the client's, word for word in its facts** (D201): 10% on all wheels, 15% on complete winter
  packages (winter tires, wheels, TPMS sensors and lug nuts). No end date, no "at checkout", no fine print
  unless the client gives it. Changing a number or what a package contains needs his word.
- **The pop-up renders nothing for an ineligible visitor** (out of season, or opted out): no DOM,
  no image fetch. Eligibility is read at hydration with `useSyncExternalStore`, never by setting state in an effect.
- **The pop-up has a close cross and no "Not now" button** (owner, 2026-12-05, D199). The cross is a solid winter-blue square with a heavy dark cross. Escape, a click outside and either link also close it.
- **The photo card (the 7 °C card until D201, the headline since) is the one place with a shadow and a see-through fill** (owner ruling, DEVIATIONS #151).
  Do not copy the treatment to another component without a ruling. No backdrop blur.
- **Reduced motion removes the pop-up's animations outright** (its own rule), because the global kill zeroes
  durations but not delays and would leave the staggered pieces hidden.

## Decisions
| ID | Date | Decision | Why | Authority |
|---|---|---|---|---|
| D198 | 2026-12-05 | This folder: top bar + winter pop-up, one `top_bar` row (migration `0011`), admin page `/top-bar`, the header's over-hero variant becomes `sticky` | See root `llm.md` §5b | Owner, 2026-12-05 |
| D200 | 2026-12-05 | The pop-up comes back on every page load (no 7-day memory) and opens after 0.5 s | See root `llm.md` §5b | Owner, 2026-12-05 |
| D199 | 2026-12-05 | The top bar is a ticker; the pop-up loses Not now, gets a solid blue cross and opens after 1 s; the home hero gains 24px under the header | See root `llm.md` §5b | Owner, 2026-12-05 |
| D201 | 2026-12-11 | The pop-up carries the winter offer: "Save up to 15% this winter", 10% off all wheels, 15% off complete winter packages, two links; the figures count up | See root `llm.md` §5b | Client, 2026-12-11 |
| D202 | 2026-12-11 | Each offer reads "10% OFF" (OFF a step smaller, on the figure's baseline) over "On all wheels" / "On complete winter packages", stacked at every width | Client's correction of D201's wording | See root `llm.md` D202 |

## Connects to
- Depends on: `src/db/` (`top_bar`), `src/lib/` (`cx`, `routes`, `time`), `src/components/ui/` for nothing (the
  bar and pop-up use tokens directly).
- Depended on by: `src/components/site/site-header.tsx` (renders `TopBar`), `src/app/(storefront)/layout.tsx`
  (mounts `WinterPopup`), `src/features/admin/` (the form, action and page import `types`, `store`,
  `cache-tag` and `TopBarView`: a new one-way admin to banner edge, as admin to `payments` and `catalog`).

## Don't
- Don't put the pop-up in the root layout: the admin and pay hosts share it, and a bare `/` path there is the
  admin home. The `(storefront)` layout is the only safe mount.
- Don't read the bar's data in a client component or add a timer to its cache: both would make the pages that
  carry it dynamic or send `stale-while-revalidate` (D93b).
- Don't bring back a measuring island for the bar's height: the ticker's height is fixed (`--topbar-h`).
- Don't point the wheels offer at a wheels season: wheels have no season in the catalogue, and the offer is on all wheels.
- Don't add terms the client did not give (an end date, exclusions, "applied at checkout"): D201.
- Don't add a close button to the bar without a ruling: it was deliberately left out. Don't make the bar wrap to two lines again: the fixed one-line height is what lets the hero's first-screen rule be exact.

## Open
- Nothing built here was run on Vercel or Neon. The migration (`0011_top_bar.sql`) runs on the next Vercel
  build (D101); until a row is saved the storefront shows no bar. Owner.
- **The pop-up comes back on every full page load, and closing it lasts only for that load** (owner, 2026-12-05, D200). The one thing that keeps it away is `localStorage["pw-winter-popup"] = "off"`, which the site never sets: it is for staff and for the tests. A visitor who reloads many times will see it many times; that is the owner's choice.
- **What the D201 offer leaves open** (root `llm.md` §7.28): fine print and an end date, whether prices or the
  quote flow should show the discount, and a page for a complete winter package. Client and owner.
