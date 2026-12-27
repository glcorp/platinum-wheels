# src/components/site

## Purpose
The page chrome shared by all three designed routes — header, footer, and the mobile nav drawer that
opens from the header. `design/manifest.md:107-109` lists `site-header` (3 pages) and `site-footer`
(3 pages) under "Shared components (build once, in `src/components/site/`)", and `HANDOFF.md` §6 makes
them the first thing to build before `page home`: every route composes them, so building them twice
would mean fixing parity twice.

**Built** at `page home`, 2026-09-20: `site-header.tsx`, `site-footer.tsx`, `site-nav-drawer.tsx` and
`page-stub.tsx` all exist. `SiteHeader` and `SiteFooter` are composed by `/` and `/tires`
(`src/app/(storefront)/page.tsx:3-4`, `tires/page.tsx:3-4`); `PageStub` stands behind every
undesigned route and the global 404 (`src/app/not-found.tsx:2`).

## Owns
- **`site-header.tsx` renders the top bar (D198).** `<TopBar />` (`src/features/banner/`) sits before the `<header>` in normal flow, so it scrolls away and the header stays pinned. To make that work the `over-hero` variant is `sticky top-0` with a negative bottom margin equal to its height, not `fixed` (DEVIATIONS #150): a fixed header would cover the bar at scroll 0. With no bar the page is unchanged.
- [`site-header.tsx`](site-header.tsx) — Server Component, named export `SiteHeader`. Props:
  `{ variant: "over-hero" | "solid"; active?: "tires" | "wheels" | "accessories" | "contact" }`
  (`active` omitted means **no current item** since D93b — it defaulted to `"tires"`, which marked Tires current on `/about`, `/privacy`, `/terms` and every 404; routes that have an item pass it, and the current link carries `aria-current="true"` in the header and the drawer). Renders `<header><nav aria-label="Primary">`: logo (`next/image`,
  no wordmark, D7), the four nav links (desktop, `md:flex`), the phone CTA (`ui/button.tsx`
  `accent`/`compact`, D40, visible `sm:`), a 44×44 circular mobile call button (which carries
  `hover:bg-accent-hover` since **D66** — it was `bg-accent` in every state, the only accent CTA in the
  build with no hover fill, and `--accent-hover` is the token `Button` `primary` already uses), and the
  `SiteNavDrawer` trigger (`md:hidden`). **D92b:** the `<header>` carries `viewTransitionName:
  "site-header"`, so route transitions pin it instead of sliding it; inactive nav items carry the
  `nav-rule` hover (DEVIATIONS #76); the active item paints its lime underline as a `nav-indicator` span
  inside `<ViewTransition name="nav-indicator">` so it travels on a category change; the three nav links
  are `IntentLink`s (**D203**, `components/ui/`), loaded when the pointer rests on them, because the
  indicator only travels if the destination renders in the same transition; the logo is typed `nav-back`. Shared by `/`, `/tires` and `/products/[slug]`
  (unbuilt routes may still import it per D26/D39). 88px bar from `sm:` / 68px below.
  **D128:** a third prop, `finderSwitch` (passed by `/` only), and the desktop link row moved into
  `site-nav-links.tsx` (classes and the travelling indicator unchanged). With
  `finderSwitch` the header also renders one `sr-only` line, `Changes the vehicle finder on this page`
  (`id={FINDER_SWITCH_HINT_ID}`), that both link sets reference with `aria-describedby`.
- [`site-nav-links.tsx`](site-nav-links.tsx) — `"use client"`, `SiteNavLinks({ items, active,
  finderSwitch? })` plus the `NavItemId` / `SiteNavItem` types (**D128**, owner 2026-10-03: header
  Wheels / Accessories "should stay on the home page and refresh that part only", option *"Header nav
  switches it, home only"*). Off `/` it renders exactly the row the header rendered before. On `/` a
  native listener on each category anchor takes an unmodified left click (`isPlainPrimaryClick`),
  stops it at its target so neither `next/link` nor the loader's document listener sees it, and calls
  `setFinderCategory`; modified and middle clicks, and every click before hydration or with JS off,
  still open the category page. The active item follows the finder through `useDeferredValue`, so
  the change renders in a transition and the D92b `nav-indicator` pair can form; whether the bar
  visibly travels was not observable here (the pane's document was `hidden`, which aborts every view
  transition, route changes included) and degrades to a plain swap.
- [`site-footer.tsx`](site-footer.tsx) — Server Component, named export `SiteFooter`, no props.
  120px logo badge, Shop/Company/Legal link columns (`ROUTES`), a computed `Winter <year>` link
  and bottom-bar `© <year> {SITE.legalName}` (D32; the legal name carries its own `Inc.`, so the footer appends nothing, D153). Social row omitted per D34.
- [`site-search.tsx`](site-search.tsx) — `"use client"`, named export `SiteSearch` (**D173**). **Since D177**
  it sits left of the call button; from 720 it is a search box (44px field, magnifier and a `Search`
  placeholder, a plain GET form to `/search`), and below 720 the 44×44 icon in the cart and menu icons'
  stroke. Every control shows the pointer (a `<button>` is `cursor: default` under preflight). Hydrated, it toggles a
  panel pinned under the bar (`absolute top-full` in the header) holding a `next/form` GET to `/search?q=`;
  The icon's panel: Esc, the close button, a press outside or a submit closes it, and a page change does too. Before
  hydration and with JS off it is a plain link to `/search`. Imports no feature (D37): it only posts `q`.
  `DEVIATIONS.md` #141. **D184/D185 (QA):** both forms carry `aria-label="Site search"` and `data-nav-progress`
  (opts into the loader, SEARCH-3/5); `SiteHeader` hands it the page's checked `vehicle` (D158), posted as hidden
  `year`/`make`/`model` (SEARCH-7); a submit leaves a timestamped `pw-search-landing` flag in sessionStorage that
  `/search`'s `SearchLanding` reads to focus the results (SEARCH-8).
- [`cart-link.tsx`](cart-link.tsx) — `"use client"`, named export `CartLink` (**D122**). The header's
  cart: a 44×44 link to `/cart` in the menu trigger's box and stroke weight, after the phone CTA and
  before the menu at every width (owner: "it doesn't need to be inside the hamburger"). An accent count
  of units, only when the cart is not empty, that pops (`cart-pop`) on an add and never on a page load;
  and a fixed `Added to cart` / `Cart updated` prompt with `View cart`, bottom of the screen on a phone
  and bottom-right at the 420px measure from `sm:`, held while hovered or focused, 6 s otherwise. The
  prompt sits in an always-mounted polite live region, **portalled to `<body>` once hydrated (LA-04, D145
  audit, D148)**: rendered inside the header it was trapped in the header's stacking context (the
  permanent `view-transition-name`, D92b) and every result card painted over it. On `/cart` (`usePathname()`) the icon and count
  stay but render as a non-link `role="img"` labelled `…, current page` (D127). Reads `src/lib/cart.ts` only.
- [`site-nav-drawer.tsx`](site-nav-drawer.tsx) — `"use client"`, named export `SiteNavDrawer`. Props:
  `{ links: ReadonlyArray<{ label: string; href: string; active: boolean }>; phone: { display: string;
  tel: string } }`. 44×44 hamburger trigger + a native `<dialog showModal()>` full-screen drawer
  (Esc, focus trap and return-focus are native); the four links plus the phone CTA, nothing else
  (D31). One of four client islands in this folder (with `hash-scroll.tsx`, `scroll-reveal.tsx` and `nav-progress.tsx`;
  `route-error.tsx` is a client *boundary*). The `<dialog>` carries **`overscroll-contain`**
  (**D65**, 2026-09-22): `overscroll-behavior` was declared nowhere in the build, so scrolling past
  either end of the open drawer chained to the page behind it. The filter sheet took the same fix
  through the `sheet-panel` utility (`src/app/llm.md` Rules). The `<nav>` closes on **`pb-safe`, not
  `pb-4`** (**D66**, 2026-09-22): the drawer is `inset-0 h-dvh`, so the bottom `tel:` CTA sat 16px off
  the viewport edge and fell under the home indicator on a notched phone. Base padding moves 16px →
  20px and needs **no `design/DEVIATIONS.md` row** — the drawer is undrawn, so its layout is the
  coordinator's call (D31).
  **D128:** each link carries its `id`; with `finderSwitch` (`/` only) the three category links carry
  `data-finder-switch`, and one listener on the `<dialog>` takes a plain tap on one: it stops the
  click, closes the drawer, and the open/close effect switches the finder **after** `dialog.close()`
  (focus back on Menu, scroll lock lifted), so the finder's scroll-into-view is the last thing that
  moves the page. Not the dialog's `close` event, which Chrome holds back in a hidden tab. Active state
  and `aria-current` follow the finder there too.

- [`page-stub.tsx`](page-stub.tsx) — `PageStub`, props `{ title; lede; active?; children? }` (**D93b**: `lede`
  is required — the built-in "This page is being built" line was false on a 404 — and `children` render
  below it; `active` omitted means no current item). Solid header + one `h1` + lede + footer. The 404
  passes the owner-approved lede and the `RouteErrorPanel` action pair (`Shop tires` + the `tel:` CTA) from
  `src/app/not-found.tsx`. Originally behind every planned-but-undesigned route (D26, D39). Replace each stub
  with its designed page. **Its only caller since 2026-09-22 is `src/app/not-found.tsx`** — `/about`,
  `/privacy` and `/terms` moved to `prose-page.tsx` below, and the `body` prop plus the `StubSection`
  helper D63 had added for them were removed with them rather than left unused. Do not re-add a `body`
  prop: a page with real content belongs in `ProsePage`.
- [`prose-page.tsx`](prose-page.tsx) — Server Components, the shell behind the three **written** pages
  `/about`, `/privacy` and `/terms`. Built 2026-09-22 (owner: *"not centered in desktop view, looks bland
  too — go full in and add details and style"*), then simplified the same day on the owner's follow-up
  that the result *"looks too much now, dont add On this page etc — just simple plain"*. Exports
  `ProsePage` (`{ eyebrow; title; lede; active?; meta?; children }`), `ProseSection`
  (`{ title; children; wide? }`), and two shared class constants, `PROSE_LINK` and `CAPTION`.
  Since D159 (2026-10-07, owner: "the right side text from about is looking a bit off") the header's
  lede spans columns 5-12, capped at 560px, the same left edge as every section's prose and the fact
  band's middle column; the `<h1>` takes columns 1-4 (fits `PRIVACY` at 1100, measured).
  **`SectionIndex` ("On this page") and the per-section `01`/`02` numeral are gone** — the owner named
  the index explicitly, and the numbering was scaffolding for it. Since nothing links to a section
  anymore, `ProseSection` also dropped its `id` prop and `scroll-mt-*` offset; only `/about`'s fact band
  still uses `meta` (`/privacy` and `/terms` no longer pass it).
  **No artboard draws any of these pages**, so there is no parity to hold and no drawn value to deviate
  from; every class is an existing token, role utility or idiom lifted from a page that *was* measured.
  Composition: a 12-column page header (eyebrow + `h1` on the left six, lede on the right five,
  `items-end` as `SectionHeading`'s own header row aligns), an optional full-width `meta` band, then
  plain **side-head** sections — `h2` in the left four columns, prose in the right eight capped at
  `max-w-hero-lede` (560px, `DESIGN.md` §3's text-column cap), each opening on a full-width
  `--border-strong` hairline. That hairline is what still holds the right half of the frame now the
  numbering is gone; before either pass, a 420px measure sat against the left edge of a 1344px
  container.
- [`page-transition.tsx`](page-transition.tsx) — Server Component, `PageTransition({ children })`: the
  page-level `<ViewTransition>` (**D92b**). Typed links (`nav-forward`, `nav-back`) slide; untyped
  navigation crossfades (`route-in` / `route-out`; the `loading.tsx` handover it also carried went with
  that file, D91b);
  `default="none"` so same-route changes never animate the whole page. Every page shell wraps `<main>`
  **and** the footer in it — never the header, which is pinned by its own name — and it lives in pages,
  not a layout, because a layout persists and never enters or exits.
- [`nav-progress.tsx`](nav-progress.tsx) — `"use client"` leaf island, the centred loader (**D92b**
  addendum), plus `LoaderMark`, the tyre itself, which `/styleguide` §12 renders directly. No React
  state: one effect writes `data-state` (`idle`/`loading`/`done`) on the `nav-progress` overlay — a
  `--scrim-mid` wash with the tyre in the centre, no box. Starts on an internal link click, a GET submit
  or `aria-busy="true"`; ends when the URL has committed and nothing is busy; 15s safety. A link marked
  `data-no-progress` never starts it (the PDP quantity cells, handled in place since D160). A GET form marked
  `data-nav-progress` starts it even though `next/form` prevented the default (the three search forms,
  D184 SEARCH-3), unless it would land on the URL already showing. Mounted in
  the root layout. Its listeners survive `pagehide` on purpose, so a bfcache-restored page still has a
  working loader. Centred by the owner's choice, DEVIATIONS #81.
- [`scroll-reveal.tsx`](scroll-reveal.tsx) — `"use client"` leaf island rendering `null` (**D92b**). Arms
  only `[data-reveal]` elements that are below the fold at mount (`data-reveal="pending"`), reveals each
  once via IntersectionObserver. Never arms under reduced motion or without IntersectionObserver, and
  its cleanup un-hides anything still pending. Rendered by `/` only. **D91b:** a same-page fragment link
  (capture-phase click), `hashchange` or `popstate` that targets a pending section reveals it at once with
  its transition suppressed, and a cold load never arms the section holding the `location.hash` target —
  otherwise the scroll lands on the 12px-translated box and the section ends 12px above its
  `scroll-margin-top` (measured `top 68 vs 80`, FIN-3 in `design/reports/qa.md`).
- [`hash-scroll.tsx`](hash-scroll.tsx) — `"use client"` leaf island (D80). **D92b:** a cold landing on a
  fragment stays instant; a `hashchange` scrolls smoothly unless reduced motion is on. **D91b:** it also
  re-lands `instant` on every committed route change that arrives with a fragment (`usePathname()`), because
  Next 16's own hash scroll glides under `scroll-behavior: smooth` — `disableSmoothScrollDuringRouteTransition`
  runs with `dontForceLayout: true` and the hash branch never reads layout — and the glide can be cut short
  (card `Request a quote` → PDP `#quote` stopped at 1558–1638 against 1486, FIN-4).
  **D131:** a click on a fragment link whose URL is exactly the current one (`/#contact` on `/#contact`) is taken
  by a capture-phase click listener and scrolled here, because Next's same-URL navigation never scrolls.
  **D145 (D151):** every fragment arrival but the cold load also moves focus to the target
  (`preventScroll`, temporary `tabindex="-1"`), including a same-page `next/link` hash change, which Next
  scrolls and never focuses; the click listener lets that one through and only focuses.
- [`route-error.tsx`](route-error.tsx) — `"use client"`. `RouteError({ error, retry })`, the storefront's
  route error boundary (**D62**), plus `RouteErrorPanel({ digest?, retry?, as? })`, its contents without
  the `<main>` wrapper so `/styleguide` §11 can render the real component instead of a copy that drifts
  (the `ResultsEmpty` / `QuoteErrorSummary` precedent). `src/app/(storefront)/error.tsx` is the directive
  plus a one-line re-export of `RouteError` and holds no component code — Next requires the directive in
  that file and rejects a bare re-export, which is why the `"use client"`-under-`src/app/` ban has one
  named exception. **Renders no `SiteHeader` or `SiteFooter`**, deliberately: importing them into a
  client module would pull both into every route's client bundle, and a boundary should not re-render
  what may have just failed. Read the file header before changing either point. Props are `error` and
  **`retry`** — renamed from `reset` in this canary.

- [`category-tabs.tsx`](category-tabs.tsx) — `"use client"`, `CategoryTabs({ items, active?, finderSwitch?,
  className?, listClassName? })` (**D158**, owner 2026-10-06: the categories were "invisible" on phones
  under the menu). A 44px Tires / Wheels / Accessories segmented row, `md:hidden`, in the quote form's
  Preferred contact look. Used by `results-page.tsx` (links carrying the vehicle, `aria-current="page"`)
  and the home finder (`finderSwitch`: a plain tap switches the finder through `finderSwitchRef`, exported
  from `site-nav-links.tsx`, `aria-current="true"`). `data-segment` + `aria-current` is its forced-colours
  hook in `globals.css`. No `overflow-hidden` on the box: it would clip the offset-0 focus ring (D16).
  Since D159 the current segment is filled `--accent` with an ink focus ring (owner: "selected category
  colour should be green"), and on results pages the row sits inside the pinned `FilterSortBar`.
- **D158:** `SiteHeader` takes `vehicle?: VehicleParams | null`. Results pages and the PDP pass the
  vehicle they already checked; the three category links (row and drawer) then carry it
  (`categoryHref`). Contact and the logo never do.

## Rules
- **Header composition is the artboards as drawn** — D7 / DEVIATIONS #11: 64px badge image, **no text
  wordmark**, one accent-bordered `Call <PRIMARY_CONTACT.display>` link, and **four** nav items (`Tires` active,
  `Wheels`, `Accessories`, `Contact` — `design/inventory/home.md:139`). No fifth `Services` item: there
  is no designed Services page, so it would be a dead link.
- **The nav bottom hairline is `1px --border`, not `--border-strong`** — DEVIATIONS #7, "What the
  artboards draw". `design/DESIGN.md` §4 says `--border-strong` and loses.
- **Contact data comes only from `src/lib/site.ts`.** "Contact data lives in `src/lib/site.ts` as named
  constants, never hardcoded in components" (`docs/decisions.md:129`). The header CTA and any call
  button use `PRIMARY_CONTACT`; the footer uses `SITE`. No person's name appears in this folder (D161). **The phone CTA's label is
  therefore variable-width** — no file in this folder may pin it. The artboards drew a 195.02px pill on
  a 17-character label; since **D76** (2026-09-22) the number is `+1 (437) 882-5000` and the same pill
  measures **223.48px** (`design/DEVIATIONS.md` #66). It hugs its content, is `whitespace-nowrap` from
  the `accent` variant, and sits in a `justify-between` row that still has 335.9px of slack at the
  `md:` 1100px breakpoint, so nothing reflows — but a longer number would collide with the link row at
  roughly 764px, below which the row is already collapsed to the drawer. Do not give it a width.
  The mobile 44×44 circular call link is icon-only, `aria-label="Call now"`, and carries no number,
  so the mobile header is unaffected by any number change.
- **The footer ships no social links** — D34, "No social links yet"; the drawn three social squares are
  omitted until URLs exist. Precedent D7: no dead links.
- **On `/` the category links are links that switch the finder, and say so (D128).** They stay real
  `<a href>`s (no-JS, new-tab and pre-hydration clicks navigate). The chosen one carries
  `aria-current="true"` ("current item in a set"), never `"page"`, because the page is still home;
  each carries `aria-controls` → the finder form and `aria-describedby` → the header's hint; the
  finder announces the switch. No `aria-pressed` (a button state on a link). Contact is never
  intercepted. Every other page passes no `finderSwitch` and the links navigate as before.
- **The year is computed at render**, never hard-coded — D32. `© <year>` here, `Winter <year>` in the
  home promo. The artboards' `2026` is sample data (`design/DEVIATIONS.md`, "Sample data").
- **Links point at planned routes** — D26. `/tires`, `/products/<slug>` and the stub routes are
  linkable before they exist; every `href` in the exports is `"#"` (`design/inventory/home.md:731`).
- **Header and footer stay Server Components.** Only leaf islands take `"use client"` (the drawer, and
  since D80/D92b `hash-scroll` and `scroll-reveal`, which render nothing; since D128 the desktop link
  row, `site-nav-links.tsx`)
  (`docs/decisions.md:73`). The drawer is the four nav links plus the phone CTA, full-screen, Esc
  closes, focus trapped, sized in `dvh` (D31); nothing else about it is drawn or specified.
- **The written pages state no fact that is not already in the repo.** Everything on `/about`,
  `/privacy` and `/terms` traces to `src/lib/site.ts`, to `docs/decisions.md`, or to behaviour the code
  actually has. No founding year, staff count, years-in-business, certification, testimonial or customer
  number — `docs/decisions.md` §8 forbids inventing exactly those, and they are what an About page
  usually pads itself with. The two legal pages are **drafts, not lawyer-reviewed**; their file headers
  say so. Restructuring their existing clauses is fine, **authoring a new obligation, warranty or
  liability term is not.**
- **No `Updated <date>` line on the legal pages.** D32 requires a computed date and forbids a typed one,
  and neither page has an honest source for one: `new Date()` would claim the policy changed today on
  every request. Owner owes either an effective date or a build-time hook to the commit.
- Tokens only; `next/image` with `sizes` and a reserved box for the badge; `next/link` for internal
  links (`docs/decisions.md` §4). Named exports, no barrel (`docs/decisions.md:69`).

## Decisions
| ID | Date | Decision | Why | Authority |
|---|---|---|---|---|
| D93b | 2026-09-30 | The nav drawer trigger is a link to `#site-footer-nav` (the footer nav div's id) until hydrated; the header link row carries `data-print="hide"` and `globals.css` has a minimal `@media print` block. | The Menu button did nothing without JS (NJR-5); printing kept interactive chrome (ENV-2). | Owner: "Menu jumps to footer nav"; QA pass NJR-5, ENV-2; DEVIATIONS #85; D93b |
| D91b | 2026-09-29 | `hash-scroll` stays as a safety net (its cause, `loading.tsx`, is gone); `site-footer` links may wrap (`break-words`); stale "suspends into `loading.tsx`" comments corrected across the folder. | QA pass HPD-1, KBD-7. | D91b |
| D93b | 2026-09-30 | `SiteHeader`/`PageStub` default to no current item and the current link carries `aria-current="true"` (header + drawer); `PageStub` takes a required `lede`; the 404 gets the owner's line and action pair; `src/app/global-error.tsx` renders `RouteError` in its own `<html lang="en">` on the dark ground. | Tires was marked current on `/about`, `/privacy`, `/terms` and every 404; the 404 said "This page is being built"; a root-layout error showed Next's white unbranded page. Owner: *"Line + two actions"*, *"Add a branded global-error"*. | D93b |
| D91b | 2026-09-30 | `scroll-reveal` reveals a fragment target instantly (link, `hashchange`, `popstate`, cold load); `nav-progress` drops the inert `[data-route-loading]` settle check, which only `loading.tsx` ever set; `hash-scroll` re-lands a fragment on route arrival. | QA pass: `/#contact` landed 12px short on `/`; the check could never fire after D91b. | D91b |
| D128 | 2026-10-03 | `SiteHeader` takes `finderSwitch`; the desktop link row is the `site-nav-links.tsx` island; on `/` the category links in the row and the drawer switch the hero finder instead of navigating. | Owner: header Wheels / Accessories "should stay on the home page and refresh that part only"; chose "Header nav switches it, home only". | Owner, 2026-10-03; D128 |
| D141 | 2026-10-04 | From `lg:` the header `<nav>` and the footer's two rows are capped at `max-w-content` and centred; the header's side padding moved from the `<nav>` to the `<header>` so the bar's background and hairline stay full-bleed. Identical at ≤1440. | Above 1440 the header and footer ran to 48px from the screen edge while page content sat in the centred 1344px frame (x=288 at 1920). | Owner, 2026-10-04 ("symmetry should be maintained"); DEVIATIONS #114; D141 |
| D151 | 2026-10-04 | `hash-scroll` moves focus to the fragment target on every arrival (route change onto a fragment, `hashchange`, the D131 same-URL click, and a same-page `next/link` click to a different hash, which Next scrolls but never focuses), `preventScroll`, adding `tabindex="-1"` until `blur` when the target is not focusable, and waiting while a modal that does not hold the target is still open. A cold load does not move focus (the browser's own fragment jump sets the focus starting point). | Fragment links moved the view but not the keyboard (launch audit, D145, A11Y-MANUAL). | Owner, 2026-10-04: "Apply all code items" |
| — | — | None folder-scoped. | Every ruling that shapes this folder is global. | — |

**D92b** (motion) governs `page-transition.tsx`, `scroll-reveal.tsx`, the header's pinned name and
indicator, and the press states on every link here (`active:opacity-70` for text links,
`active:translate-y-px` for boxed controls).

Governing global rows: **D7** / DEVIATIONS #11 (composition), **D26** (link planned routes),
**D31** (drawer), **D32** (computed year), **D34** (no social row), **D22** / DEVIATIONS #8 (one DOM at
all widths, hide rather than remove).

## Connects to
- **Depends on:** `src/lib/site.ts` (`SITE`, `PRIMARY_CONTACT`) and `src/lib/routes.ts`;
  `src/lib/finder-category.ts` + `finder-category-store.ts` (D128: ids, guards, the shared value);
  `src/components/ui/button.tsx` for the header CTA; `src/app/globals.css` tokens; `next/image`,
  `next/link`; `public/images/` for the badge PNG.
- **Depended on by:** `src/app/(storefront)/page.tsx:3-4` and `tires/page.tsx:3-4`
  (`SiteHeader` + `SiteFooter`); `products/[slug]/`, `wheels/`, `accessories/`;
  `about/`, `privacy/`, `terms/` (`ProsePage`) and `src/app/not-found.tsx:2` (`PageStub`). Nothing
  under `src/features/` imports it — the boundary runs one way (`docs/decisions.md:65`).

## Don't
- **Don't build a text wordmark, a `GET A QUOTE` ghost button, or a `Services` nav item.** The spec asks
  for all three; the owner ruled for the artboards (D7, DEVIATIONS #11).
- **Don't hardcode a phone number, email or address.** `src/lib/site.ts` or nothing
  (`docs/decisions.md:129`).
- **Don't centre-align anything in `prose-page.tsx` to "fix" the empty right half.** The container is
  already centred (`lg:mx-auto lg:max-w-content`, the idiom `hero`/`contact`/`how-it-works` use); what
  fills the frame is the side-head grid and the full-width hairlines. Centre-aligned type would break
  `.claude/rules/ui.md` "Flush-left" and `DESIGN.md` §5 outright.
- **Don't unpin the header.** Since D159 (owner, 2026-10-07) it is `fixed` on `/` and `sticky` elsewhere,
  filled `--bg` (the drawn `--scrim-strong` let pinned content show through), `z-30`; `html`
  `scroll-padding-top` (68 / 88px) keeps anchors and focus out from under it. `DEVIATIONS.md` #121.
- **Don't add the social row back** because the artboard draws it (D34).
- **Don't put the home hero, finder or any home section here.** Those are `src/features/home/` (D33) and
  `src/features/finder/`.
- **Don't mark the header or footer `"use client"`** to get the drawer working — extract the island
  (`docs/decisions.md:73`).
- **Don't import `src/features/finder/` to switch the finder (D37, D128).** The header writes
  `src/lib/finder-category-store.ts`; the finder reads it.
- **Don't move the cart prompt back inside the header's tree, or give the header a z-index to lift it
  (LA-04).** The header's `view-transition-name` makes it a stacking context at z-auto, so anything
  `fixed` inside it ranks only within the header and later positioned content paints over it. Anything
  that must float over the page from the header renders through a portal to `<body>`.
- **Don't intercept the category links with `onClick` + `preventDefault` (D128).** `nav-progress.tsx`
  deliberately ignores `defaultPrevented` and would start the loader for a navigation that never
  comes; the click must be stopped at the anchor (or the dialog) before it reaches `document`.

## Open
1. ~~**Is there a `mobile-call-bar.tsx`?**~~ No. Closed 2026-09-21 by **D47(1)**: `call-cta-panel` is a
   results section and lives at `src/features/results/components/call-cta-panel.tsx`. No site-wide call
   bar exists or is drawn; the only call affordance here is the header's 44×44 circular button.
   `docs/decisions.md:64` keeps the superseded assignment (root `llm.md` §7.9, now closed).
2. ~~**Solid-header background measures `--scrim-strong`, not `--bg`.**~~ Closed 2026-09-21 by **D61**
   (audit finding S3): the divergence from `design/DESIGN.md` §4 is now recorded as
   `design/DEVIATIONS.md` **#54**, citing `home-desktop.html:95`, `home-mobile.html:77` and
   `results-desktop.html:86`. The code was always right per the authority chain; only the audit trail
   had a hole.
3. ~~**Two Tailwind v4 emission risks in `site-header.tsx`.**~~ Closed 2026-09-21 by **D61** (audit
   finding S4). Both were verified in the browser during the D56 audit. The `sm:gap-2.5` override no
   longer exists — the phone CTA ships the `compact` size's own gap — and the comment that still
   described it has been corrected. The inactive nav link keeps `text-on-photo/68`, which emits
   correctly.
