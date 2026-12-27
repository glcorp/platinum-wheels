import type { Metadata } from "next";
import { notFound } from "next/navigation";

import type { ProductCategory } from "@/features/catalog/types";
import { ListingPage, LISTING_METADATA } from "@/features/results/components/listing-page";

/* ---------------------------------------------------------------------------
   `/listing-cache/[category]` — the bare `/tires`, `/wheels` and
   `/accessories`, kept (D203). The three most opened pages after `/`, and
   until now drawn from scratch on every view.

   Never addressed by name, the `/product-cache/[slug]` arrangement (D194):
   `src/proxy.ts` rewrites a category URL with no filter in it here, and
   answers `/listing-cache/**` itself with the storefront 404. A URL that
   carries a filter, a vehicle or a sort keeps the per-request route.

   It reads no `searchParams`, so it is incremental static regeneration: drawn
   on the first visit after a deploy or after a save in that category, then
   served from the cache. `generateStaticParams` returns nothing so that a
   build without a database still succeeds.
   --------------------------------------------------------------------------- */

export async function generateStaticParams(): Promise<{ category: string }[]> {
  return [];
}

function isCategory(value: string): value is ProductCategory {
  return Object.hasOwn(LISTING_METADATA, value);
}

export async function generateMetadata({
  params,
}: PageProps<"/listing-cache/[category]">): Promise<Metadata> {
  const { category } = await params;
  return isCategory(category) ? LISTING_METADATA[category] : { robots: null };
}

export default async function CachedListingRoute({
  params,
}: PageProps<"/listing-cache/[category]">) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  return <ListingPage category={category} query={{}} />;
}
