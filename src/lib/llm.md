# src/lib

## Purpose
Site constants, data and helpers that are not UI (`docs/decisions.md:66`). Today it is one file, and its
job is a single rule: contact details exist in exactly one place. "Contact data lives in `src/lib/site.ts`
as named constants, never hardcoded in components" (`docs/decisions.md:129`). Delete it and the header
CTA, the footer, the contact section and every `tel:`/`mailto:` link lose their source of truth — and
the next session guesses which of the two phone numbers is real.

## Owns
- [`kept-url.ts`](kept-url.ts) — **D203.** `isBareQuery()`: whether a URL's query is only ad or analytics
  parameters, so `src/proxy.ts` may serve the kept page.
- [`slug-hash.ts`](slug-hash.ts) — **D203.** The hash and packing of the build's slug list, shared by the
  script that writes it and the code that reads it.
- [`cx.ts`](cx.ts) — `cx()` and `join()`, the build's two class-merge helpers (**D63**, audit finding
  S2). Consolidated from **13** local copies across `src/components/ui/` and four feature files. They
  stay two functions because they are not interchangeable: `cx` is variadic and filters falsy values,
  `join` is the two-argument base-then-override form. Neither deduplicates, sorts or normalises — every
  emitted class string must stay byte-identical, and the consolidation was verified by diffing the
  `class="…"` attributes of all six rendered pages before and after. Zero imports, which is what keeps
  `src/lib/` free of any feature dependency (D37).
- [`site.ts`](site.ts) — seven named exports. Four are sourced from `design/DESIGN.md` "Contact block
  (canonical)" (`site.ts:1-8`); two were added by D112, one by D122 and one by D134:
  - `PRICES_VISIBLE` — `NEXT_PUBLIC_STOREFRONT_PRICES_ENABLED === "true"` (D122). Off for launch: no price
    anywhere, no price filter or sort, and the footer shows `SITE.placeNote` (`Across Canada`, D190)
    instead of `priceNote`, since with no price there is no currency to declare. `NEXT_PUBLIC_` because
    `ProductCard` also renders in a client island; inlined at build, so a change needs a redeploy.
  - `SITE_URL` — `https://platinumwheels.ca`, the one canonical origin (apex, no `www`, no trailing
    slash). A constant, not an env var, so a preview still names the real site as canonical.
  - `STARTING_PRICES` — the home hero's two starting prices (**D134**, owner 2026-10-03): `Tires starting
    from $79.99 ea` and `Wheels starting from $249.99 ea`, each split into `label` / `lead` / `amount` /
    `unit` so the hero can weight the words, plus `category`, a `ROUTES` key the hero turns into the link
    (so this file stays import-free). **Owner marketing lines, not catalogue prices:** they show whatever
    `PRICES_VISIBLE` says, and keep the owner's cents and `ea`, which `docs/decisions.md` §7's catalogue
    format (`from`, no cents) does not govern. Change a price here, nowhere else.
    **The two amounts are real** (owner, 2026-10-05, asked whether to keep them unbacked: *"Keep both
    (record source)"*; the owner confirmed both prices are true; D153). The source is the owner's word.
  - `CONTACT_HOURS` — `SITE.hours` as data (days, `09:00`, `20:00`) for structured data only. **Phone
    hours, not opening hours**: there is no shop (owner, 2026-09-30).
  - `SITE` — `name`, `legalName`, `serviceArea` (`customers across Canada`, D190, which replaced D163's GTA phrase; read after
    "serving") (`Platinum Wheels and Tire Solutions Inc.`, with the `Inc.`; owner, 2026-10-05; print it as is and append nothing), `tagline`, `location` (`Canada`, D196: the one visible place, replacing `city` and `province`), `email`, `hours`, `hoursLabel`, and
    `priceNote` (`Across Canada · Prices in CAD, before tax`, the footer line required by
    `docs/decisions.md` §7). **Load-bearing (D77):** prices render a bare `$` with no currency code,
    so this string is the only place the site states its currency — it may not be removed, shortened
    past `CAD`, or hidden at any width. `as const`.
  - `PRIMARY_CONTACT` — the shop's one number, `{ display, tel }`: `+1 (437) 882-5000`,
    `tel:+14378825000`. **No name, and no second number (D161, 2026-10-11)**: client, *"No personal contact
    or names throughout the website"*; the `CONTACTS` list of two named people (D76, D139) is gone. Every
    call button, `Call us` line, the quote emails and the structured data read it. Keep the shape: other
    features read only `display` and `tel`.
  - `BRANDS` — the `/about` brand grid's 24 names (**D182**, 2026-10-11): house brands first (`Zeta`,
    `ZMAX`, `Mazzini`, `Touren`, `Spec-1`), then tires, then wheels, the owner's pick from the catalogue
    by product count (Hankook dropped). Names are spelled as `src/features/home/brand-logos.ts` spells a
    logo, so `brandLogo()` finds it; a brand without one renders as a text wordmark. The home ticker
    reads its own list (D129) and not this one.

- [`time.ts`](time.ts) — `SHOP_TIME_ZONE` (`America/Toronto`), `SHOP_DATE_TIME`, `SHOP_WEEKDAY_DATE` and
  `shopHour()`. Every date and time the application shows or reasons about is Eastern time (D118; labelled "Eastern time" since D196); format
  through these, never with a zone typed at the call site. Zero imports. `SHOP_DATE_TIME` carries no zone
  name; the one place that shows it, the cart's `Sent <time> ET` label, appends it itself (D185).
- [`cart.ts`](cart.ts) — the browser cart (**D122**): one `localStorage` entry (`pw-cart`, versioned,
  every field re-checked on read), an in-memory fallback when storage is blocked, `useCartLines()` through
  `useSyncExternalStore` (`null` on the server), cross-tab sync via the `storage` event, `addToCart`
  (re-adding grows the quantity), `setCartQuantity`, `removeFromCart`, `clearCart`, `reconcileCart` (the
  catalogue's fresh facts; `null` removes a line), `onCartAdded` for the header prompt, and the invisible
  ceilings `CART_MAX_LINES` 200 / `CART_MAX_QUANTITY` 9,999 (D123). Imports no feature, which is why it
  lives here: the header reads it. `CartItem.brand` is `null` for an unbranded accessory (D125); a stored
  line with either a string or `null` there is accepted. **Since D162** a second entry, `pw-quotes-sent`,
  keeps the requests sent from this browser, newest first, at most `SENT_MAX_REQUESTS` (20):
  `useSentRequests()`, `recordSentRequest(lines)` (called once a send succeeds, before the cart is
  emptied) and `clearSentRequests()`. Each holds the ISO time and the products (slug, quantity, brand,
  model, size, unit words) and **nothing the visitor typed and no vehicle** (owner, 2026-10-11:
  *"Products and time only"*). Same checks, fallback and cross-tab sync as the cart.
- [`product-name.ts`](product-name.ts) — `productName(brand, model)`: `Zeta Antarctica Sport`, or the bare
  name when an accessory has no brand (**D125**), never a leading space or a stand-in brand. The one join
  for card alt text, the PDP title, structured data, the cart, the owner alert and photo alt text. Zero
  imports, so `cart.ts` can use it.
- [`finder-category.ts`](finder-category.ts) and [`finder-category-store.ts`](finder-category-store.ts)
  — the home finder's category (**D128**, owner 2026-10-03: on `/` the header's Wheels / Accessories
  "should stay on the home page and refresh that part only"). Here because the header writes it and the
  finder reads it, and `src/components/` may not import a feature (D37); the three categories are
  spelled out for the same reason as `cart.ts`'s. Two files because Server Components import the first:
  `finder-category.ts` is pure (`FINDER_CATEGORIES`, `FinderCategory`, `DEFAULT_FINDER_CATEGORY`,
  `FINDER_FORM_ID`, `FINDER_SWITCH_HINT_ID`, `isFinderCategory`, `isPlainPrimaryClick`);
  `finder-category-store.ts` holds the in-memory value (`get` / `set` with a `user` | `restore`
  reason / `reset` / `subscribe`) and `useFinderCategory()` through `useSyncExternalStore`, server
  snapshot `tires`, and only client islands import it. No URL write, no storage.
- [`rate-limit.ts`](rate-limit.ts) — server only (LA-03, D145 audit). `createRateLimiter({ windows,
  maxKeys })` returns `isLimited(key)` (looks) and `hit(key)` (counts): sliding windows in memory, a key's
  recent times capped at the largest limit, the map bounded by dropping expired then least recently counted
  keys. `clientIpFrom(headers)` reads `x-real-ip`, then the first `x-forwarded-for`, else `"unknown"`; it
  takes the headers object so the file imports nothing. **Per server instance**, so an IP can get through
  once per warm instance and a cold start forgets; the file header lists what it does not stop. Its one
  caller is the cart's quote action (`src/features/cart/actions.ts`). The admin keeps its own
  `clientIp()` in `src/features/admin/session.ts` (`x-forwarded-for` first, for logs); this file may not
  import a feature (D37), so they are not shared.
- [`routes.ts`](routes.ts) — `ROUTES` (every internal href; `ROUTES.cart` since D122, `ROUTES.search` since D173), `PRODUCT_PATH`, `productRoute()`. `quoteRoute()` and the PDP's `#quote` anchor went with D122. The
  one place a path literal lives (D39); components import from here, never write `/tires` themselves.
  **The tire category is `ROUTES.tires` = `/tires` since D112**; the old `ROUTES.results` key and the
  `/results` path are gone.

- **D158:** `routes.ts` also holds `VehicleParams` (spelled here so `components/` need not import a
  feature, D37), `categoryHref(route, vehicle?)` and `productHref(slug, vehicle?)`: the route plus
  `?year=&make=&model=` when a vehicle is given, bare otherwise. Only the vehicle travels between
  categories; filters do not.

## Rules
- **Nothing contact-related is hardcoded in a component.** Phone, email, hours, address, legal name and
  the price note all come from here (`docs/decisions.md:129`).
- **One phone number and no personal names (D161, 2026-10-11).** Client: *"Remove names from contact,
  just leave one number there- ending in 5000"*; owner: keep the email and `+1 (437) 882-5000`, with the
  `+1`, everywhere. Never add a person's name or a personal number back to this file.
- **`BRANDS` is names only.** The logos (D129, D182) live in `src/features/home/brand-logos.ts` and
  `public/images/brands/`, not here; keep 24 names so the About grid's rows stay full: 4 across on a phone and 8 from 720, with the eight
  marks 7:1 or wider taking two cells (24 + 8 = 32 cells, D183, D185).
- **`display` ships verbatim** in the owner's format (D76). The `tel` field is the only reformatting, it
  is E.164, and it is **never** built by concatenating or stripping the `display` string; every call
  site reads `PRIMARY_CONTACT.tel` directly.
- Every export is `as const` — these are constants, not state.
- No JSX, no React import, no component here: this folder is "site constants, data, helpers"
  (`docs/decisions.md:66`).
- Named exports, no barrel (`docs/decisions.md:69`).

## Decisions
| ID | Date | Decision | Why | Authority |
|---|---|---|---|---|
| D93b | 2026-09-30 | `PRIMARY_CONTACT.display` (then `CONTACTS[0]`) uses U+00A0 for its spaces and U+2060 after the hyphen so the number never wraps; `tel` stays E.164. Tests that match the displayed number strip U+2060. | The number broke across lines in narrow pills (WDG-15). | Owner ruling 2026-09-30; QA pass WDG-15; D93b |
| — | — | None folder-scoped. | The one ruling this folder encodes is `docs/decisions.md` §8. | — |

Referenced: **D39** (route map lives here; undesigned targets get `PageStub` pages), **D2** (`@/*` → `./src/*`, which is how `@/lib/site` resolves), **D32** (the year is computed
at render, so no `year` constant belongs here), **D22** (one DOM at all widths — no per-viewport copy
constants).

## Connects to
- **Depends on:** nothing. No imports at all (`site.ts` has none; `rate-limit.ts` takes the request
  headers as an argument rather than importing `next/headers`) — deliberately, so it can be read from
  a Server Component, a client island or a script without pulling anything in.
- **Depended on by:** `src/app/(storefront)/page.tsx:1` (`PRIMARY_CONTACT`, `SITE`) — currently the
  throwaway token smoke test (`HANDOFF.md` §4), to be replaced wholesale at `page home`. Will be
  depended on by `src/components/site/site-header.tsx` and `site-footer.tsx`, and by the home `contact`
  section (`design/manifest.md:51`).

## Don't
- **Don't write a phone number, email or address into a component.** Import from here
  (`docs/decisions.md:129`).
- **Don't reorder or prune `BRANDS` to "tidy" it.** The house-then-majors order is the artboard's
  (`design/inventory/home.md:728`).
- **Don't add logo image paths to `BRANDS`.** Logos belong to the home strip's own list (D129).
- **Don't add a hard-coded year, a `Winter 2026` string, or `© 2026`.** Computed at render (D32);
  the artboards' `2026` is listed as sample data that must be replaced (`design/DEVIATIONS.md`).
- **Don't put the finder or catalog seed data here.** It belongs to its feature —
  `src/features/finder/data.ts` (D27); the catalogue's was `src/features/catalog/data.ts` (D29), deleted
  by D108b.
- **Don't add invented social proof** — ratings, review counts, testimonials, customer counts
  (`docs/decisions.md:125-126`).
- **Don't add social URLs.** None exist (D34).

## Open
1. **`BRANDS` is not authorised.** It "mixes house/budget brands with major manufacturers — stock
   authorisation needs confirming per brand" (`design/inventory/home.md:728`, §5.4 "Sample / placeholder
   data"), and `HANDOFF.md` §7 lists it as an open client blocker. **The client must confirm which
   brands the shop actually stocks** before the brand strip ships. Owner to obtain.
2. **Address and map.** `SITE` carries `location` (`Canada`) but no street address, while
   `docs/decisions.md:101` specifies a static map image plus a "Get directions" link. The address is not
   in the canonical contact block. Owner or client.
3. **Closed 2026-10-11 by D161.** The shop has one phone number and no personal names anywhere a visitor reads,
   so `PRIMARY_CONTACT` is the only contact and the question of who receives the call taps no longer
   arises. The earlier options, and the second-number rows of D76 and D139, are history (root `llm.md` §5b).