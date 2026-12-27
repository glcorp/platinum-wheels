import type { Metadata } from "next";

import type { ProductCategory } from "@/features/catalog/types";
import { ResultsPage } from "@/features/results/components/results-page";
import type { RawSearchParams } from "@/features/results/types";
import { JsonLd } from "@/features/seo/json-ld";
import { pageMetadata } from "@/features/seo/metadata";
import { categoryBreadcrumb } from "@/features/seo/schema";
import { ROUTES } from "@/lib/routes";

/* ---------------------------------------------------------------------------
   A category page as its two routes draw it (D203): `/tires`, `/wheels` and
   `/accessories` per request when the URL carries a filter, and
   `/listing-cache/[category]`, the same page kept for the bare URL
   (`src/proxy.ts` rewrites to it). One title and one body for both.
   --------------------------------------------------------------------------- */

/* The canonical is the bare path whatever the URL carries, so every search,
   filter and sort of a page points at one address (D112). */
export const LISTING_METADATA: Record<ProductCategory, Metadata> = {
  tires: pageMetadata({
    title: "Tires Across Canada",
    description:
      "Winter, all-season, all-weather and summer tires from an online store serving customers across Canada. Search by vehicle or size, then request a quote.",
    path: ROUTES.tires,
  }),
  wheels: pageMetadata({
    title: "Wheels Across Canada",
    description:
      "Wheels by diameter, width and bolt pattern from an online store serving customers across Canada. Search by vehicle, then request a quote.",
    path: ROUTES.wheels,
  }),
  accessories: pageMetadata({
    title: "Wheel Accessories Across Canada",
    description:
      "Lug nuts, wheel locks, TPMS sensors, centre caps and more from an online store serving customers across Canada. Request a quote on any item.",
    path: ROUTES.accessories,
  }),
};

export function ListingPage({
  category,
  query,
}: {
  category: ProductCategory;
  /** The URL's own query; `{}` for the kept page. */
  query: RawSearchParams;
}) {
  return (
    <>
      <ResultsPage category={category} searchParams={query} />
      <JsonLd data={categoryBreadcrumb(category)} />
    </>
  );
}
