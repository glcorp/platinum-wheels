/* ---------------------------------------------------------------------------
   The storefront's read of the top bar (D198). Server only.

   Cached with a tag and no timer, the way the home featured row is
   (`home/featured.ts`, D111): pages that render the bar stay prerendered, and
   the bar follows the admin's save (the action expires `TOP_BAR_TAG`) and every
   deploy (the deployment id is in the key). A timed `revalidate` would make
   Next send `stale-while-revalidate`, which D93b reverted.

   A failed read is thrown out of the cached function so it is never stored,
   then swallowed here: the front door must lose one line of text, never the
   page. No row, a disabled bar and an empty message all read as no bar.
   --------------------------------------------------------------------------- */

import { unstable_cache } from "next/cache";

import { TOP_BAR_TAG } from "./cache-tag";
import { readTopBar } from "./store";
import type { TopBarSettings } from "./types";

const DEPLOYMENT =
  process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "local";

const readCached = unstable_cache(readTopBar, ["top-bar", DEPLOYMENT], {
  tags: [TOP_BAR_TAG],
  revalidate: false,
});

/** The bar to show, or `null` for none. */
export async function getTopBar(): Promise<TopBarSettings | null> {
  try {
    const bar = await readCached();
    return bar.enabled && bar.text !== "" ? bar : null;
  } catch (error) {
    console.error(
      JSON.stringify({ at: "banner.topBar.read_failed", detail: error instanceof Error ? error.message : "unknown" }),
    );
    return null;
  }
}
