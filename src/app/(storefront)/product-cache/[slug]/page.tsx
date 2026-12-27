import type { Metadata } from "next";

import {
  ProductPage,
  productMetadata,
} from "@/features/product/components/product-page";

/* ---------------------------------------------------------------------------
   `/product-cache/[slug]` — the bare `/products/<slug>` page, kept (D194).

   Never addressed by name: `src/proxy.ts` rewrites a bare product request
   (no query string; documents, client navigations and prefetches alike, since
   proxy cannot tell them apart) here after its existence check,
   and answers a request for `/product-cache/**` itself with the storefront
   404. The address bar, the canonical and every link keep `/products/<slug>`.

   It reads no `searchParams`, so it is incremental static regeneration: the
   first request for a slug renders it and every later one is served from the
   cache. `generateStaticParams` returns nothing, so the build renders none of
   the 40,000 and each is rendered on its first visit (Next's "all paths at
   runtime", `generate-static-params.md`). It is tied to
   the products it shows (`keepUntilChanged`, `features/product/load.ts`), so a
   staff save expires the pages that show that product and no others (D203),
   and the next visit renders them fresh. The page is the same component as
   `/products/[slug]` with an empty query: quantity 1, no vehicle.
   --------------------------------------------------------------------------- */

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

export async function generateMetadata({
  params,
}: PageProps<"/product-cache/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return productMetadata(slug);
}

export default async function CachedProductRoute({
  params,
}: PageProps<"/product-cache/[slug]">) {
  const { slug } = await params;
  return <ProductPage slug={slug} query={{}} kept />;
}
