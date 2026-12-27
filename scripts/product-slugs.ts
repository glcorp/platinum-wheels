/* ---------------------------------------------------------------------------
   product-slugs — write the list of product pages into the build (D203).

   Runs in `npm run build`, after the migrations and before `next build`, and
   writes `src/generated/product-slugs.js` (git-ignored). `src/proxy.ts` reads
   it through `src/features/catalog/known-slugs.ts`, so a view of a product
   page that is already kept needs no database read.

   One read of every listed slug, once per deploy. It never fails a build: with
   no database, or a read that errors, the list is empty and the proxy asks the
   database for each slug, as it did before.
   --------------------------------------------------------------------------- */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { packSlugs } from "../src/lib/slug-hash";

const target = join(
  dirname(fileURLToPath(import.meta.url)),
  "../src/generated/product-slugs.js",
);

async function readSlugs(): Promise<string[]> {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    console.log("product-slugs: no database; writing an empty list.");
    return [];
  }
  const client = new pg.Client({ connectionString });
  try {
    await client.connect();
    // The same two statuses as `LISTED_STATUSES` (`catalog/listing-status.ts`).
    const { rows } = await client.query<{ slug: string }>(
      "select slug from products where status in ('published', 'discontinued')",
    );
    return rows.map((row) => row.slug);
  } catch (error) {
    console.warn(
      "product-slugs: could not read the catalogue; writing an empty list.",
      error instanceof Error ? error.message : error,
    );
    return [];
  } finally {
    await client.end().catch(() => {});
  }
}

async function main(): Promise<void> {
  const slugs = await readSlugs();
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(
    target,
    `export const PACKED_SLUGS = ${JSON.stringify(packSlugs(slugs))};\n`,
  );
  console.log(`product-slugs: ${slugs.length} product pages listed.`);
}

void main();
