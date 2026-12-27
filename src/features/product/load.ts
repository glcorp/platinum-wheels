/**
 * The product page's reads. Server only: it calls the database.
 *
 * Nothing read here is kept on its own (D203). The bare product page is kept
 * whole (`/product-cache/[slug]`), so keeping its reads as well stored every
 * product twice, and stored writes are what the hosting plan counts. A URL
 * with a vehicle or a quantity in it reads the catalogue per request.
 * The `react` `cache()` wrappers are the per-request memo: one request asks
 * for the same product twice, once for `generateMetadata` and once for the
 * page, and the title siblings twice too, for the title and the size line
 * (launch audit D145; D151).
 */

import { unstable_cache } from "next/cache";
import { cache } from "react";

import {
  catalogueCache,
  catalogueCacheKey,
  modelTag,
  productTag,
} from "@/features/catalog/cache-tag";
import type {
  CatalogProduct,
  CatalogProductDetail,
} from "@/features/catalog/catalog-types";
import {
  getOtherSizes,
  getProductBySlug,
  getSimilarProducts,
  getTitleSiblings,
  type OtherSizesFit,
} from "@/features/catalog/queries";
import { findFitment } from "@/features/finder/fitment";
import { tireFit, wheelFit } from "@/features/finder/tire-fit";

import type { Vehicle } from "./types";

/** One row of four cards, the width the artboard draws (`product.md` §2.7). */
const ROW = 4;

/** `null` = render a 404: no such slug, or the product is hidden. A
 *  discontinued product loads (D164). */
export const loadProduct = cache(
  (slug: string): Promise<CatalogProductDetail | null> => getProductBySlug(slug),
);

/** The products that would share this page's title, so the title and the
 *  size line can name what differs (`catalog/siblings.ts`). Keyed on the
 *  product object, which `loadProduct`'s memo hands both callers. */
export const loadTitleSiblings = cache(
  (detail: CatalogProductDetail): Promise<CatalogProduct[]> =>
    getTitleSiblings(detail),
);

/**
 * The searched car's fit for the `Other sizes` row (C1, owner 2026-10-11:
 * "Exact fit only; nearest without a car"), or `null` with no car. Read here,
 * on the server, the way `results/search.ts` reads it (`findFitment`, then the
 * catalogue's two shapes, D155). A car the data does not cover gives `null`
 * halves, so the row stays as it was without a car.
 */
function vehicleFit(vehicle: Vehicle | null): OtherSizesFit | null {
  if (vehicle === null) return null;
  const fit = findFitment(vehicle.year, vehicle.make, vehicle.model);
  return { tire: tireFit(fit), wheel: wheelFit(fit) };
}

/**
 * Ties a page that is being kept to what it shows, so that a staff save expires
 * it and only it (D203). `shown` is every product on the page. The page
 * itself is the one stored copy: this entry holds nothing, it exists because
 * Next gives a kept page the tags of the cached reads made while drawing it,
 * and has no other way to add one without `use cache`.
 *
 * Next and Vercel stop at 128 tags; the page's own come first and the rest are
 * cut at 100, which no product reaches today (the largest title group is 26).
 */
export async function keepUntilChanged(
  slug: string,
  detail: CatalogProductDetail | null,
  shown: readonly CatalogProduct[] = [],
): Promise<void> {
  const tags = [
    ...new Set([
      productTag(slug),
      ...(detail === null ? [] : [modelTag(detail)]),
      ...shown.map((product) => productTag(product.slug)),
    ]),
  ].slice(0, 100);
  await unstable_cache(
    async () => true,
    [...catalogueCacheKey("product-page"), ...tags],
    catalogueCache(...tags),
  )();
}

/** The two rows under the page and the title siblings, read together.
 *  `vehicle` is the page's checked vehicle (`view.ts` `parseVehicle`, D91b),
 *  or `null`: with one, `Other sizes` lists only the sizes that fit it. */
export async function loadProductRows(
  detail: CatalogProductDetail,
  vehicle: Vehicle | null = null,
): Promise<{
  similar: readonly CatalogProduct[];
  otherSizes: readonly CatalogProduct[];
  siblings: readonly CatalogProduct[];
}> {
  const [similar, otherSizes, siblings] = await Promise.all([
    getSimilarProducts(detail, ROW),
    getOtherSizes(detail, ROW, vehicleFit(vehicle)),
    loadTitleSiblings(detail),
  ]);
  return { similar, otherSizes, siblings };
}
