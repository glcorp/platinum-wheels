import assert from "node:assert/strict";
import { test } from "node:test";

import {
  parseResultsQuery,
  resultsHref,
  withAccessoryType,
} from "../../src/features/results/query";

/* The accessory type row's href builder (D195). Pure, so it runs under
   `npm run test:unit` with no browser and no database. */

/* Repeated keys become arrays, as Next hands them to a page. */
const parse = (qs: string) => {
  const raw: Record<string, string | string[]> = {};
  for (const [key, value] of new URLSearchParams(qs)) {
    const have = raw[key];
    raw[key] =
      have === undefined ? value : Array.isArray(have) ? [...have, value] : [have, value];
  }
  return parseResultsQuery("accessories", raw);
};

const href = (qs: string, type: string | null) =>
  resultsHref(withAccessoryType(parse(qs), type));

test("a type is set on the route and keeps vehicle, brand and sort", () => {
  const out = href(
    "year=2020&make=Honda&model=Civic&brand=GT+Off+Road&sort=price-asc",
    "center-caps",
  );
  const params = new URL(out, "http://x").searchParams;
  assert.equal(new URL(out, "http://x").pathname, "/accessories");
  assert.deepEqual(params.getAll("type"), ["center-caps"]);
  assert.equal(params.get("year"), "2020");
  assert.equal(params.get("make"), "Honda");
  assert.equal(params.get("model"), "Civic");
  assert.deepEqual(params.getAll("brand"), ["GT Off Road"]);
});

test("the load-more windows reset", () => {
  const out = href("show=48&similar=24", "center-caps");
  assert.equal(out.includes("show="), false);
  assert.equal(out.includes("similar="), false);
});

test("All clears every type and keeps the other params", () => {
  const out = href("type=center-caps&type=lug-nuts&brand=Foo", null);
  const params = new URL(out, "http://x").searchParams;
  assert.deepEqual(params.getAll("type"), []);
  assert.deepEqual(params.getAll("brand"), ["Foo"]);
});

test("tapping the active type clears it", () => {
  assert.equal(href("type=center-caps", "center-caps"), "/accessories");
});

test("with two types, an unselected chip narrows to that one", () => {
  const out = href("type=center-caps&type=lug-nuts", "wheel-locks");
  assert.deepEqual(new URL(out, "http://x").searchParams.getAll("type"), [
    "wheel-locks",
  ]);
});

test("with two types, a selected chip leaves the other", () => {
  const out = href("type=center-caps&type=lug-nuts", "lug-nuts");
  assert.deepEqual(new URL(out, "http://x").searchParams.getAll("type"), [
    "center-caps",
  ]);
});

test("thread sizes go with the last threaded type", () => {
  const before = parse("type=lug-nuts&thread=14x1.5");
  assert.deepEqual(before.threads, ["14x1.5"]);
  assert.equal(
    new URL(href("type=lug-nuts&thread=14x1.5", "center-caps"), "http://x")
      .searchParams.has("thread"),
    false,
  );
  assert.equal(
    new URL(href("type=lug-nuts&thread=14x1.5", "lug-bolts"), "http://x")
      .searchParams.get("thread"),
    "14x1.5",
  );
});

test("the href round-trips through the parser", () => {
  const out = href("year=2020&make=Honda&model=Civic", "lug-nuts");
  const again = parse(new URL(out, "http://x").search);
  assert.deepEqual(again.chips, ["lug-nuts"]);
});
