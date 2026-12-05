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

/** Opens this long after the page loads: soon enough to feel immediate (owner,
 *  2026-12-05: "it should come as soon as I enter the website"), late enough
 *  that the photo, fetched from hydration, is usually in place. */
export const WINTER_OPEN_DELAY_MS = 1000;

/** After a visitor closes it, it stays away this long. */
export const WINTER_DISMISS_DAYS = 7;

export const WINTER_STORAGE_KEY = "pw-winter-popup";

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

/** True when the visitor closed the pop-up within the last `WINTER_DISMISS_DAYS`.
 *  Storage can be missing or blocked (a private window); that reads as never
 *  closed, so the pop-up still shows, once per page load. */
export function winterDismissedRecently(now: number): boolean {
  try {
    const raw = window.localStorage.getItem(WINTER_STORAGE_KEY);
    if (!raw) return false;
    const at = Number(raw);
    if (!Number.isFinite(at)) return false;
    // A time in the future (a clock that was wrong) must not silence it forever.
    return at <= now + 86_400_000 && now - at < WINTER_DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

export function rememberWinterDismissed(now: number): void {
  try {
    window.localStorage.setItem(WINTER_STORAGE_KEY, String(now));
  } catch {
    // Nothing to do: it will show again next visit, which is the safe failure.
  }
}
