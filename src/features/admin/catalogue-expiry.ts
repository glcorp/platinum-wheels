/**
 * Expire what a product save changed on the storefront, and nothing else
 * (D203). Server only, called from Server Actions: `updateTag` throws anywhere
 * else. The rules are `expiredTags` in `@/features/catalog/cache-tag`.
 *
 * Each also calls `refresh()`, which redraws the admin page the form was
 * posted from. Expiring a tag did that as a side effect, and a save of a
 * hidden product now expires none.
 */

import { refresh, updateTag } from "next/cache";

import {
  CATALOGUE_TAG,
  HOME_ROW_TAG,
  expiredTags,
  type TouchedProduct,
} from "@/features/catalog/cache-tag";
import type { StatusChange } from "@/features/catalog/store";

/** A product's fields changed, or it was made: its page, the pages of its
 *  model's other sizes, every page with its card, and its category's lists. */
export function productsChanged(touched: readonly TouchedProduct[]): void {
  for (const tag of expiredTags(touched, { family: true })) updateTag(tag);
  refresh();
}

/** Only the photos changed: the model's other pages are untouched unless they
 *  show this product's card, which its own tag covers. */
export function photosChanged(product: TouchedProduct): void {
  for (const tag of expiredTags([product], { family: false })) updateTag(tag);
  refresh();
}

/** One status was set on one or many products. Between `published` and
 *  `discontinued` a shopper sees no difference (D164) except on the home row,
 *  which shows `published` only. */
export function statusChanged(change: StatusChange): void {
  refresh();
  if (change.changed === 0) return;
  updateTag(HOME_ROW_TAG);
  if (change.shownOrHidden === "many") updateTag(CATALOGUE_TAG);
  else productsChanged(change.shownOrHidden);
}
