import { SHOP_TIME_ZONE } from "@/lib/time";

/* ---------------------------------------------------------------------------
   The winter pop-up's rules (D198). Pure, so they read the same in the island
   and in a test. Nothing here is configurable from the admin: the pop-up is a
   fixed seasonal design (owner, 2026-12-05).
   --------------------------------------------------------------------------- */

/** It switches on November 1 and off March 31, both days included. */
export const WINTER_FIRST_MONTH = 11;
export const WINTER_LAST_MONTH = 3;

/** Home and the three shop pages. Never the cart, the payment pages, the
 *  admin or a product page. A path with a trailing slash is not one of these. */
export const WINTER_POPUP_PATHS: readonly string[] = ["/", "/tires", "/wheels", "/accessories"];

/** Opens this long after the page loads (owner, 2026-12-05: "make it 0.5
 *  seconds"). Short enough to feel immediate; the photo is fetched from
 *  hydration and fades in when it arrives. */
export const WINTER_OPEN_DELAY_MS = 500;

/** The one switch that keeps it away: a `localStorage` value of `off` under this
 *  key. The site never sets it. It exists for staff and for the automated
 *  tests, which must not have a modal open over every page they drive. There is
 *  no memory of a close: the pop-up comes back on every full page load (owner,
 *  2026-12-05: "every time I reload the main page, it should display the
 *  pop-up. Once it is crossed, I am not able to see it again"). */
export const WINTER_OPT_OUT_KEY = "pw-winter-popup";

/** The month number (1 to 12) in the shop's time zone. Eastern time decides the
 *  season, not the visitor's clock, so the pop-up turns on and off on one
 *  date for everyone. */
function monthInShopZone(date: Date): number {
  const month = new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TIME_ZONE, month: "numeric" }).format(date);
  return Number(month);
}

export function isWinterSeason(date: Date): boolean {
  const month = monthInShopZone(date);
  return month >= WINTER_FIRST_MONTH || month <= WINTER_LAST_MONTH;
}

/** True when this browser has opted out (`WINTER_OPT_OUT_KEY` is `off`). Storage
 *  can be missing or blocked (a private window); that reads as not opted out. */
export function winterOptedOut(): boolean {
  try {
    return window.localStorage.getItem(WINTER_OPT_OUT_KEY) === "off";
  } catch {
    return false;
  }
}
