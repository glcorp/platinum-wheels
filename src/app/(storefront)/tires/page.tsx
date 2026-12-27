import type { Metadata } from "next";

import { redirectToCanonicalVehicle } from "@/features/finder/canonical";
import {
  LISTING_METADATA,
  ListingPage,
} from "@/features/results/components/listing-page";
import { ROUTES } from "@/lib/routes";

/* ---------------------------------------------------------------------------
   `/tires` — the TIRES results route (`docs/decisions.md` §3: routes are
   thin). The whole composition lives in `ResultsPage`, which serves all three
   categories from one arrangement (D58); this file's entire job is to name the
   category and the title.

   D58 changed nothing observable here: same params, same sections, same
   measured geometry. `/wheels` and `/accessories` are its siblings, not its
   replacements. The URL was `/results` until D112 moved it to `/tires`; the
   feature folder, the artboards and the parity report keep the name `results`.

   Since D203 this route answers only a URL with a filter, a vehicle or a sort;
   the bare one is `/listing-cache/[category]`, the same page kept.
   --------------------------------------------------------------------------- */

export const metadata: Metadata = LISTING_METADATA.tires;

export default async function Tires({
  searchParams,
}: PageProps<"/tires">) {
  /* An old model name in the URL goes to the canonical one (D155). */
  const query = await searchParams;
  redirectToCanonicalVehicle(ROUTES.tires, query);
  return <ListingPage category="tires" query={query} />;
}
