import assert from "node:assert/strict";
import { test } from "node:test";

import {
  CATALOGUE_TAG,
  TOUCHED_MAX,
  expiredTags,
  listTag,
  modelTag,
  productTag,
  type TouchedProduct,
} from "../../src/features/catalog/cache-tag";
import { isBareQuery } from "../../src/lib/kept-url";
import { hasSlug, packSlugs, unpackSlugs } from "../../src/lib/slug-hash";

/* The kept pages (D203): which URLs may be served a stored page, which slugs
   the proxy knows, and which pages a save expires. */

test("only ad and analytics parameters leave a page as it is", () => {
  for (const query of ["", "fbclid=x", "utm_source=ig&utm_medium=social", "gclid=1&gbraid=2"]) {
    assert.equal(isBareQuery(new URLSearchParams(query)), true, query);
  }
  for (const query of [
    "qty=4", "year=2021&make=Honda&model=Civic", "season=winter", "brand=Toyo", "sort=best",
    "show=30", "similar=12", "brands=all", "min=1", "max=9", "load=94", "bolt=5x112", "bore=57.1",
    "finish=Black", "offset_min=1", "thread=12x1.5", "type=lug_nuts", "fbclid=x&rim=17", "anything=1",
  ]) {
    assert.equal(isBareQuery(new URLSearchParams(query)), false, query);
  }
});

test("a packed slug list knows its own slugs and no others", () => {
  const slugs = Array.from({ length: 40_000 }, (_, i) => `brand-model-${i}-205-55r16-${i % 97}`);
  const packed = packSlugs(slugs);
  assert.ok(packed.length < 220_000, `${packed.length} characters`);
  const hashes = unpackSlugs(packed);
  assert.ok(slugs.every((slug) => hasSlug(hashes, slug)));
  const wrong = Array.from({ length: 20_000 }, (_, i) => `not-a-product-${i}`);
  assert.ok(wrong.filter((slug) => hasSlug(hashes, slug)).length <= 3);
  assert.equal(hasSlug(unpackSlugs(""), "anything"), false);
});

const tire: TouchedProduct = {
  slug: "a", category: "tires", brand: "Toyo", model: "Celsius", listed: true,
};

test("a save expires the product, its model and its category, nothing else", () => {
  assert.deepEqual(
    expiredTags([tire, tire], { family: true }).sort(),
    [productTag("a"), listTag("tires"), modelTag(tire)].sort(),
  );
  // A rename reaches both models' pages.
  const renamed = { ...tire, model: "Celsius II" };
  assert.ok(expiredTags([tire, renamed], { family: true }).includes(modelTag(renamed)));
  // A photo leaves the model's other pages alone.
  assert.equal(expiredTags([tire], { family: false }).includes(modelTag(tire)), false);
});

test("a hidden product expires nothing; publishing or hiding one does", () => {
  const hidden = { ...tire, listed: false };
  assert.deepEqual(expiredTags([hidden, hidden], { family: true }), []);
  assert.ok(expiredTags([hidden, tire], { family: true }).includes(productTag("a")));
  assert.ok(expiredTags([tire, hidden], { family: true }).includes(listTag("tires")));
});

test("a wide change expires the whole catalogue", () => {
  const many = Array.from({ length: TOUCHED_MAX + 1 }, (_, i) => ({ ...tire, slug: `s${i}` }));
  assert.deepEqual(expiredTags(many, { family: true }), [CATALOGUE_TAG]);
});
