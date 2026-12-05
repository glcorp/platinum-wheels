import { test, expect } from "@playwright/test";
import { settle } from "../helpers";

/* The accessory type row above `Best matches` (D195). Fixture-backed, runs on
   `chromium-1440` and sets its own viewport: the row is a below-1100 control. */

const row = (page: import("@playwright/test").Page) =>
  page.getByRole("navigation", { name: "Accessory types" });

test.describe("phone width", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("row sits above the heading, is a scrolling list of links, tap sets and clears the type", async ({ page }) => {
    await page.goto("/accessories");
    await settle(page);
    const nav = row(page);
    await expect(nav).toBeVisible();

    const navBox = await nav.boundingBox();
    const headBox = await page.locator("h1").boundingBox();
    expect(navBox!.y + navBox!.height).toBeLessThanOrEqual(headBox!.y);

    // All is current with no type; every chip is at least 44px tall and a real link.
    await expect(nav.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "true");
    for (const link of await nav.getByRole("link").all()) {
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      expect(await link.getAttribute("href")).toMatch(/^\/accessories/);
    }
    // Wider than its box: it scrolls sideways, and the page itself does not.
    const scroller = nav.locator("[data-probe=accessory-type-scroller]");
    expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    // Tap a type: the URL carries it, it is current, the panel's chip agrees.
    await nav.getByRole("link", { name: /^Wheel Locks/ }).click();
    await expect(page).toHaveURL(/\/accessories\?type=wheel-locks$/);
    await expect(nav.getByRole("link", { name: /^Wheel Locks/ })).toHaveAttribute("aria-current", "true");
    await expect(page.locator('input[type="checkbox"][name="type"][value="wheel-locks"]').first()).toBeChecked();

    // Tapping it again clears it.
    await nav.getByRole("link", { name: /^Wheel Locks/ }).click();
    await expect(page).toHaveURL(/\/accessories$/);
    await expect(nav.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "true");
  });

  test("the active chip is scrolled into view on load", async ({ page }) => {
    await page.goto("/accessories?type=valves-caps");
    await settle(page);
    const link = row(page).getByRole("link", { name: /^Valves/ });
    await expect(link).toBeInViewport();
  });

  test("other params survive a tap", async ({ page }) => {
    await page.goto("/accessories?year=2020&make=Honda&model=Civic");
    await settle(page);
    const href = await row(page).getByRole("link", { name: /^Center Caps/ }).getAttribute("href");
    expect(href).toContain("year=2020");
    expect(href).toContain("make=Honda");
    expect(href).toContain("type=center-caps");
  });

  test("the tires page draws no row", async ({ page }) => {
    await page.goto("/tires");
    await settle(page);
    await expect(row(page)).toHaveCount(0);
  });
});

test.describe("desktop width", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the row is hidden where the rail shows the types", async ({ page }) => {
    await page.goto("/accessories");
    await settle(page);
    await expect(row(page)).toBeHidden();
  });
});
