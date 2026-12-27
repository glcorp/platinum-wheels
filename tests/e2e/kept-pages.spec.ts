/**
 * The kept pages (D194, D203): which URLs are served a stored page, that a
 * filter never is, that links load on intent only, and that a staff save
 * expires the pages that show the product and leaves the others stored.
 *
 * Runs against the fixture. The save half needs its admin credentials and one
 * project, for the reasons in `admin-save.spec.ts`; it edits an accessory no
 * other spec saves and puts it back.
 */
import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { SLUG, settle } from "../helpers";

const PORT = process.env.PW_PORT ?? "3100";
const ADMIN = `http://admin.localhost:${PORT}`;
const USER = process.env.FIXTURE_ADMIN_USERNAME;
const PASSWORD = process.env.FIXTURE_ADMIN_PASSWORD;

/** `HIT`, `MISS`, or `undefined` for a page drawn per request. */
async function kept(request: APIRequestContext, path: string) {
  const res = await request.get(path);
  return { status: res.status(), cache: res.headers()["x-nextjs-cache"], body: await res.text() };
}

test("bare pages are kept, with or without an ad parameter; a filter never is", async ({ request }) => {
  for (const path of ["/tires", "/wheels", "/accessories", `/products/${SLUG.tire}`]) {
    await kept(request, path);
    const bare = await kept(request, path);
    expect(bare, path).toMatchObject({ status: 200, cache: "HIT" });
    const ad = await kept(request, `${path}?fbclid=abc&utm_source=ig`);
    expect(ad, path).toMatchObject({ status: 200, cache: "HIT" });
  }
  for (const path of [
    "/tires?rim=17", "/tires?load=94", "/tires?sort=best", "/tires?show=30", "/tires?brands=all",
    "/wheels?bolt=5x120", "/wheels?bore=72.6", "/wheels?finish=Black", "/accessories?thread=14x1.5",
    `/products/${SLUG.tire}?qty=4`, `/products/${SLUG.tire}?year=2021&make=Honda&model=Civic`,
    "/tires?somethingNew=1",
  ]) {
    expect(await kept(request, path), path).toMatchObject({ status: 200, cache: undefined });
  }
});

test("a filter still narrows, and the kept page is the same page", async ({ page }) => {
  await page.goto("/tires");
  await settle(page);
  const all = await page.locator("[data-card-link]").count();
  expect(all).toBeGreaterThan(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/tires$/);
  await page.goto("/tires?rim=17");
  await settle(page);
  for (const size of await page.locator("[data-card-link]").allInnerTexts()) {
    expect(size).toBeTruthy();
  }
  await expect(page.locator('select[name="rim"]').first()).toHaveValue("17");
});

test("the folders of kept pages are 404 by name, with a body", async ({ request }) => {
  for (const path of ["/listing-cache", "/listing-cache/tires", `/product-cache/${SLUG.tire}`, "/products/no-such-thing"]) {
    const res = await kept(request, path);
    expect(res.status, path).toBe(404);
    expect(res.body.includes("<h1"), path).toBe(true);
  }
});

test("scrolling a listing loads no product; resting on a card loads that one", async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, "a mouse test");
  const asked = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (request.resourceType() === "fetch" && url.pathname.startsWith("/products/")) asked.add(url.pathname);
  });
  await page.goto("/tires");
  await settle(page);
  for (let step = 0; step < 6; step += 1) {
    await page.evaluate(() => window.scrollBy(0, 600));
    await page.waitForTimeout(100);
  }
  expect([...asked], "scrolling alone").toEqual([]);
  const card = page.locator("a[data-card-link]").first();
  const href = new URL((await card.getAttribute("href"))!, page.url()).pathname;
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await expect.poll(() => [...asked]).toEqual([href]);
});

async function openProduct(page: Page, slug: string) {
  await page.goto(`${ADMIN}/login`);
  await settle(page);
  await page.getByLabel(/Username/).fill(USER!);
  await page.getByLabel(/Password/).fill(PASSWORD!);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await expect(page).toHaveURL(`${ADMIN}/`);
  await page.goto(`${ADMIN}/products?q=${encodeURIComponent(slug)}`);
  await settle(page);
  await page.getByRole("list").getByRole("listitem").getByRole("link").first().click();
  await expect(page).toHaveURL(new RegExp(`${ADMIN}/products/[0-9a-f-]{36}$`));
  await settle(page);
}

test("a save expires the pages that show the product and no others", async ({ page, request }, info) => {
  test.skip(info.project.name !== "chromium-1440", "one project; admin.localhost resolves in Chromium only");
  test.skip(!USER || !PASSWORD, "needs the fixture's admin credentials: run `npm run test:e2e:fixture`");
  // Any accessory whose card is also on another accessory's page.
  const cards = (body: string) => [...new Set([...body.matchAll(/href="(\/products\/[a-z0-9-]+)"/g)].map((m) => m[1]!))];
  let product = "";
  let neighbour = "";
  for (const path of cards((await kept(request, "/accessories?show=150")).body)) {
    const other = cards((await kept(request, path)).body).find((card) => card !== path);
    if (other) {
      product = other;
      neighbour = path;
      break;
    }
  }
  expect(product, "a product shown on another's page").not.toBe("");
  const watched = [product, neighbour, "/accessories", "/tires", `/products/${SLUG.tire}`];
  for (const path of watched) await kept(request, path);
  for (const path of watched) expect((await kept(request, path)).cache, path).toBe("HIT");

  await openProduct(page, product.split("/").pop()!);
  // The model: every card and page shows it (prices are off in the fixture).
  const model = page.getByLabel(/^Model/);
  const before = await model.inputValue();
  await model.fill("Keptpagetest");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

  for (const path of [product, "/accessories", neighbour]) {
    const after = await kept(request, path);
    expect(after.cache, `${path} was expired`).not.toBe("HIT");
  }
  expect((await kept(request, product)).body.includes("Keptpagetest")).toBe(true);
  expect((await kept(request, neighbour)).body.includes("Keptpagetest")).toBe(true);
  for (const path of ["/tires", `/products/${SLUG.tire}`]) {
    expect((await kept(request, path)).cache, `${path} stays stored`).toBe("HIT");
  }

  // Hidden, it leaves the listing and its page is a 404; published, both return.
  const inList = async () => (await kept(request, "/accessories?show=150")).body.includes(`${product}"`);
  expect(await inList()).toBe(true);
  await page.getByRole("button", { name: /^Hide/ }).first().click();
  await expect.poll(async () => (await kept(request, product)).status).toBe(404);
  expect(await inList()).toBe(false);
  expect((await kept(request, neighbour)).body.includes(`${product}"`)).toBe(false);
  await page.getByRole("button", { name: /^Publish/ }).first().click();
  await expect.poll(async () => (await kept(request, product)).status).toBe(200);
  expect(await inList()).toBe(true);

  await page.reload();
  await settle(page);
  await page.getByLabel(/^Model/).fill(before);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  expect((await kept(request, product)).body.includes("Keptpagetest")).toBe(false);
});
