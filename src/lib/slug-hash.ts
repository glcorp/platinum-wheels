/**
 * FNV-1a, 32 bits: the hash a product slug is stored as in the list the build
 * makes (`scripts/product-slugs.ts`) and looked up by in the proxy
 * (`features/catalog/known-slugs.ts`). One definition, so the two can never
 * disagree. Pure, no imports.
 *
 * 32 bits are enough here: with 40,000 products an unknown slug has about one
 * chance in 100,000 of looking known, and then the page itself still answers
 * 404 (D203).
 */
export function slugHash(slug: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < slug.length; index += 1) {
    hash ^= slug.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** The hashes of `slugs`, sorted, as little-endian 32-bit words in base64. */
export function packSlugs(slugs: readonly string[]): string {
  const hashes = Uint32Array.from(new Set(slugs.map(slugHash))).sort();
  const bytes = Buffer.alloc(hashes.length * 4);
  hashes.forEach((hash, index) => bytes.writeUInt32LE(hash, index * 4));
  return bytes.toString("base64");
}

/** `packSlugs` undone. */
export function unpackSlugs(packed: string): Uint32Array {
  const bytes = Buffer.from(packed, "base64");
  const hashes = new Uint32Array(Math.floor(bytes.length / 4));
  for (let index = 0; index < hashes.length; index += 1) {
    hashes[index] = bytes.readUInt32LE(index * 4);
  }
  return hashes;
}

/** Whether `slug` is in a sorted, unpacked list. */
export function hasSlug(hashes: Uint32Array, slug: string): boolean {
  const wanted = slugHash(slug);
  let low = 0;
  let high = hashes.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const value = hashes[middle]!;
    if (value === wanted) return true;
    if (value < wanted) low = middle + 1;
    else high = middle - 1;
  }
  return false;
}
