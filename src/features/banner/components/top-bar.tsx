import { getTopBar } from "../queries";

import { TopBarView } from "./top-bar-view";

/* ---------------------------------------------------------------------------
   TopBar — what `SiteHeader` renders above the header (D198). A Server
   Component: it reads the cached bar and draws nothing at all when there is
   none (off, empty, or the read failed), so a page without a bar is
   byte-identical to one that never had the feature.

   The `<style>` tells the home hero how tall the bar is (`--topbar-h`) for its
   first-screen rule. The ticker is always one line at a fixed height, 40px on
   a phone and 36px from 720, so the value is exact and needs no measuring.
   Only emitted with a bar, so it can never leak onto a page that has none.
   --------------------------------------------------------------------------- */

const BAR_HEIGHT = ":root{--topbar-h:40px}@media (min-width:720px){:root{--topbar-h:36px}}";

export async function TopBar() {
  const bar = await getTopBar();
  if (!bar) return null;
  return (
    <>
      <style>{BAR_HEIGHT}</style>
      <TopBarView text={bar.text} link={bar.link} color={bar.color} />
    </>
  );
}
