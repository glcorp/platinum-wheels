import type { Metadata } from "next";

import { redirectToCanonicalVehicle } from "@/features/finder/canonical";
import {
  LISTING_METADATA,
  ListingPage,
} from "@/features/results/components/listing-page";
import { ROUTES } from "@/lib/routes";

/* ---------------------------------------------------------------------------
   `/accessories` — the ACCESSORIES results route (D58). Was a `PageStub` until
   2026-09-21.

   The one structural difference across the three categories lands here: an
   accessory has no size, so `CATEGORY_CONFIG.accessories.size` is `null` and
   the filter rail draws FOUR groups instead of five — Category, Type, Brand,
   Price per item. Owner's ruling, 2026-09-21: most accessories fit everything,
   so a `Fits` select would be a filter that filters nothing. The group shells
   already stack, so nothing else moves; logged in `design/DEVIATIONS.md`.

   Since D203 this route answers only a URL with a filter, a vehicle or a sort;
   the bare one is `/listing-cache/[category]`, the same page kept.
   --------------------------------------------------------------------------- */

export const metadata: Metadata = LISTING_METADATA.accessories;

export default async function Accessories({
  searchParams,
}: PageProps<"/accessories">) {
  /* An old model name in the URL goes to the canonical one (D155). */
  const query = await searchParams;
  redirectToCanonicalVehicle(ROUTES.accessories, query);
  return <ListingPage category="accessories" query={query} />;
}
