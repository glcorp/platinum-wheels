/**
 * The cache tags of everything read from the catalogue and kept between
 * requests, and which of them a staff save expires (D203).
 *
 * Until D203 there was one tag, `CATALOGUE_TAG`, so changing one price threw
 * away all 40,000 kept product pages and every one was read and stored again.
 * Now a kept page carries the tags of what it shows, and a save expires only
 * the pages that show the product. `CATALOGUE_TAG` is still on everything, for
 * a change too wide to name.
 *
 * No imports but the hash, so the admin can reach it without pulling in the
 * queries.
 */

import { createHash } from "node:crypto";

import type { ProductCategory } from "./catalog-types";

/** On every kept catalogue read and page. */
export const CATALOGUE_TAG = "catalogue";

/** On the home page's featured row, which shows `published` products only. */
export const HOME_ROW_TAG = "home-row";

/** On every kept page that shows this product, its own and any with its card
 *  in a row. By slug, which never changes (D107b). */
export function productTag(slug: string): string {
  return `product:${slug}`;
}

/** On the kept listings of one category: the results pages and what the
 *  category holds. */
export function listTag(category: ProductCategory): string {
  return `list:${category}`;
}

/** On the product pages of one model: a new or changed size belongs in the
 *  others' `Other sizes` row and can change what tells their titles apart.
 *  Hashed, because a brand or a model can hold any character. */
export function modelTag(product: {
  category: ProductCategory;
  brand: string | null;
  model: string | null;
}): string {
  const name = JSON.stringify([product.category, product.brand, product.model]);
  return `model:${createHash("sha1").update(name).digest("hex").slice(0, 16)}`;
}

/** A product as a save found it or left it. */
export interface TouchedProduct {
  slug: string;
  category: ProductCategory;
  brand: string | null;
  model: string | null;
  /** Shown on the storefront: `published` or `discontinued` (D164). */
  listed: boolean;
}

/** More products than this in one change expire the whole catalogue: past it,
 *  naming every page costs more than it saves. */
export const TOUCHED_MAX = 25;

/**
 * The tags a change expires. `before` and `after` are the product on each side
 * of it (the same object twice when only a photo changed). A product hidden on
 * both sides is on no page, so nothing expires.
 */
export function expiredTags(
  touched: readonly TouchedProduct[],
  { family }: { family: boolean },
): string[] {
  const tags = new Set<string>();
  const slugs = new Set(touched.filter((p) => p.listed).map((p) => p.slug));
  if (slugs.size > TOUCHED_MAX) return [CATALOGUE_TAG];
  for (const product of touched) {
    if (!slugs.has(product.slug)) continue;
    tags.add(productTag(product.slug));
    tags.add(listTag(product.category));
    if (family) tags.add(modelTag(product));
  }
  return [...tags];
}

/**
 * Goes into the key of every catalogue read kept between requests. An
 * `unstable_cache` entry outlives the deployment that wrote it (Next's own
 * docs: "across requests and deployments"), so without this a read cached
 * while the catalogue was empty, or before a bulk load, would be served by
 * every later deploy. Vercel sets both variables; a local build has neither
 * and shares one entry, which `rm -rf .next` clears. Same reasoning, and the
 * same value, as `home/featured.ts`.
 */
export const CACHE_DEPLOYMENT =
  process.env.VERCEL_DEPLOYMENT_ID ??
  process.env.VERCEL_GIT_COMMIT_SHA ??
  "local";

/**
 * Which database this process reads, host and name only (never a
 * credential), for the same keys: the on-disk entries of a local build
 * survive `next build`, so without it a read cached from one database would
 * be served for another (the e2e fixture's, say).
 */
export const CACHE_DATABASE = ((): string => {
  try {
    const url = new URL(process.env.DATABASE_URL ?? "");
    return `${url.host}${url.pathname}`;
  } catch {
    return "no-database";
  }
})();

/** The options of a kept catalogue read: kept until a catalogue write expires
 *  one of its tags (D194, D203). A failed read is thrown out of the cached
 *  function, so it is never stored. */
export function catalogueCache(...tags: string[]): {
  tags: string[];
  revalidate: false;
} {
  return { tags: [CATALOGUE_TAG, ...tags], revalidate: false };
}

/** The key parts of the catalogue read called `name`. */
export function catalogueCacheKey(name: string): string[] {
  return [name, CACHE_DEPLOYMENT, CACHE_DATABASE];
}
