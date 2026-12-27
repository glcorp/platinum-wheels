/**
 * The products that were listed when this deployment was built, for
 * `src/proxy.ts` (D203).
 *
 * The proxy has to know whether `/products/<slug>` exists before the page is
 * served, and it runs in front of the page cache, so asking the database there
 * meant one read on every view of every product page, cached ones included.
 * That kept Neon awake around the clock. The build now writes the list into
 * the code, so a known slug costs nothing. A slug that is not in the list (a
 * product added since the build, or no product at all) is still looked up.
 *
 * Unpacked on first use: about 40,000 numbers, 160 KB.
 */

import { PACKED_SLUGS } from "@/generated/product-slugs";
import { hasSlug, unpackSlugs } from "@/lib/slug-hash";

let hashes: Uint32Array | null = null;

export function isKnownSlug(slug: string): boolean {
  hashes ??= unpackSlugs(PACKED_SLUGS);
  return hasSlug(hashes, slug);
}
