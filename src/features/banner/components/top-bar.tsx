import { getTopBar } from "../queries";

import { TopBarSizer } from "./top-bar-sizer";
import { TopBarView } from "./top-bar-view";

/* ---------------------------------------------------------------------------
   TopBar — what `SiteHeader` renders above the header (D198). A Server
   Component: it reads the cached bar and draws nothing at all when there is
   none (off, empty, or the read failed), so a page without a bar is
   byte-identical to one that never had the feature.

   The `<style>` is the first-paint estimate of the bar's height for the home
   hero's first-screen rule (two lines on a phone, one from 720); the sizer
   replaces it with the measured value after hydration. Only emitted with a
   bar, so it can never leak onto a page that has none.
   --------------------------------------------------------------------------- */

const ESTIMATE = ":root{--topbar-h:48px}@media (min-width:720px){:root{--topbar-h:36px}}";

export async function TopBar() {
  const bar = await getTopBar();
  if (!bar) return null;
  return (
    <>
      <style>{ESTIMATE}</style>
      <TopBarView text={bar.text} link={bar.link} color={bar.color} />
      <TopBarSizer />
    </>
  );
}
