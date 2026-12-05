# Top bar and winter pop-up: approved design (D198)

Designed as a clickable mock-up and approved by the owner on 2026-12-05 after five rounds. The mock-up was a
private Claude artifact (`https://claude.ai/artifact/77SHJ7pRUkQKP9bb4kgcfh`); this file is the record that
survives it. Built the same day: `src/features/banner/`, root `llm.md` D198, `design/DEVIATIONS.md` #150 and #151.

## Owner's rulings that shaped it (verbatim)

- *"the client is not very technical, and if we give him a lot of options, then he gets confused. So we have
  to keep it really simple."*
- Top bar: *"just give him the color options that you already give … an option to just add text, plus an option
  to add a link, which would automatically link … and an option to display yes and no. That's all. No dates and
  nothing more configurable."*
- Pop-up: *"not customizable at all. It would just be a winter banner … There is no customization for this on the
  admin side. On the admin side, only customization is the top running banner."*
- Round 3: the first pop-up (an illustrated tire) *"looks very analog"*; *"more intuitive, and a better premium,
  tasteful design. You can use images as well."*
- Round 5: *"Remove the winter wheels because there is nothing like winter wheels, and just keep it winter
  tires. Also, the 7-degree one with the black background … seems a bit low quality, so you make it translucent,
  give it some shadow borders, add some animations and transitions."*
- *"We don't want to include any words from Brampton, Ontario, etc. Just keep it Canada."*

## Top bar

- One line above the header, in normal flow, so it scrolls away and the header below stays pinned.
- 36px tall from 720px, 40px below, always one line. **A ticker since D199** (owner, pointing at feelsync.in): the message repeats with a small round dot between copies and slides left; it pauses on hover. Barlow Condensed 600 in capitals.
- Four settings: **Show on site** (Yes or No), **Text** (90 characters), **Link** (optional, three one-tap quick
  links: winter tires, wheels, accessories), **Colour** (Winter, Lime, White, Dark).
- With a link the whole bar is the link and ends in an arrow; hover underlines the text. Without one it is plain text.
- No close button, no dates, no rotating messages, no custom colours.
- The admin page `/top-bar` previews the real bar at desktop and phone size and updates as you type.

## Winter pop-up

- A native dialog: below 720px a bottom sheet that slides up, from 720px a 920px dialog centred over the page.
- Left: the winter road photo already on the site (`winter-tacoma.webp`). On it, a translucent card: a number that
  counts down from 20 to 7 with "°C" and "All-season tires harden below this."
- Right: "Winter season" label, the heading "Winter tires", "From November to March, roads across Canada stay
  cold. Get set up before the first snow.", and one row (a winter tire thumbnail, "Shop now", "Search by vehicle
  or size", an arrow) that links to `/tires?season=winter`. A close cross (a solid winter-blue square, D199; there is no "Not now" button).
- Opens once, 1 second after load (D199, was 3); closes with the cross, Escape, a click outside or the link; not
  never remembered: it comes back on every page load (D200). Runs November 1 to March 31 (Eastern time). Shows on `/`, `/tires`, `/wheels` and
  `/accessories` only.
- Entrance (about 1.2 seconds): dialog 300ms, photo settles from a slight zoom, the card rises, an aqua line draws
  across its top, the text rises line by line. Reduced motion: none of it moves and the card reads 7.
- The card is the one translucent, shadowed surface in the storefront (see DEVIATIONS #151).
