/**
 * The top bar and the winter pop-up, end to end (D198). Needs the fixture
 * database and the credentials `tests/fixture/run.mjs` passes in
 * `FIXTURE_ADMIN_USERNAME` / `FIXTURE_ADMIN_PASSWORD`.
 *
 * Chromium only (`admin.localhost` resolves there alone), one project, so two
 * workers never save the one `top_bar` row. The bar is switched off again at the
 * end of the save test so the other specs see the storefront as they always did.
 *
 * The pop-up depends on the date (November 1 to March 31, Eastern time) and on a
 * half-second timer (D200), so those tests install Playwright's fake clock instead of
 * waiting or hoping the suite runs in winter.
 */
import { test, expect, type Page } from "@playwright/test";
import { settle } from "../helpers";

const PORT = process.env.PW_PORT ?? "3100";
const ADMIN = `http://admin.localhost:${PORT}`;
const SITE = `http://localhost:${PORT}`;
const USER = process.env.FIXTURE_ADMIN_USERNAME;
const PASSWORD = process.env.FIXTURE_ADMIN_PASSWORD;

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "chromium-1440", "one project; admin.localhost resolves in Chromium only");
});

async function signIn(page: Page) {
  test.skip(!USER || !PASSWORD, "needs the fixture's admin credentials: run `npm run test:e2e:fixture`");
  await page.goto(`${ADMIN}/login`);
  await settle(page);
  await page.getByLabel(/Username/).fill(USER!);
  await page.getByLabel(/Password/).fill(PASSWORD!);
  await page.getByRole("button", { name: /^Sign in/ }).click();
  await expect(page).toHaveURL(`${ADMIN}/`);
  // Local-build quirk (`admin-save.spec.ts`): load the page for real once.
  await page.goto(`${ADMIN}/top-bar`);
  await settle(page);
}

async function saveBar(
  page: Page,
  settings: { show: boolean; text: string; quick?: string; color?: string },
) {
  await page.locator("label", { hasText: new RegExp(`^${settings.show ? "Yes" : "No"}$`) }).click();
  await page.getByLabel("Text").fill(settings.text);
  if (settings.quick) await page.getByRole("button", { name: settings.quick, exact: true }).click();
  if (settings.color) await page.locator("label", { hasText: settings.color }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
}

test("a saved top bar shows above the header with its link, and No hides it again", async ({ page }) => {
  await signIn(page);

  await saveBar(page, {
    show: true,
    text: "30% off winter tire sets until December 31.",
    quick: "Winter tires",
    color: "Lime",
  });
  await expect(page.getByRole("status")).toContainText("Saved at");
  // The form keeps what was typed after a save (React 19 would have reset it).
  await expect(page.locator("label", { hasText: /^Yes$/ }).locator("input")).toBeChecked();

  // The storefront shows it (the save expired the cache tag). Poll: the next
  // request after the expiry re-renders the page.
  await page.goto(`${SITE}/tires`);
  await settle(page);
  const bar = page.locator("[data-topbar]");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("30% off winter tire sets until December 31.");
  await expect(bar.locator("a")).toHaveAttribute("href", "/tires?season=winter");
  // Lime, from the token: rgb(201, 242, 58).
  await expect(bar).toHaveCSS("background-color", "rgb(201, 242, 58)");
  // Above the header, in flow, and the whole bar is the link.
  const barBox = (await bar.boundingBox())!;
  // A ticker: one fixed line, 36px from 720px, and it moves.
  expect(barBox.height).toBe(36);
  // Only the first copy is read aloud: the second track and every later copy are hidden.
  await expect(bar.locator(".topbar-track:not([aria-hidden]) .topbar-item:not([aria-hidden])")).toHaveCount(1);
  const shift = () =>
    bar.locator(".topbar-marquee").evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41);
  const first = await shift();
  await expect.poll(shift).toBeLessThan(first);
  const headerBox = (await page.locator("header").first().boundingBox())!;
  expect(barBox.y).toBe(0);
  expect(headerBox.y).toBeGreaterThanOrEqual(barBox.y + barBox.height - 1);
  const linkBox = (await bar.locator("a").boundingBox())!;
  expect(linkBox.width).toBeGreaterThanOrEqual(barBox.width - 1);

  // It scrolls away and the header stays pinned.
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(page.locator("header").first()).toHaveCSS("position", "sticky");
  expect((await page.locator("header").first().boundingBox())!.y).toBe(0);

  // Off again, so the other specs see the storefront as they always did.
  await page.goto(`${ADMIN}/top-bar`);
  await settle(page);
  await saveBar(page, { show: false, text: "30% off winter tire sets until December 31." });
  await expect(page.getByRole("status")).toContainText("Saved at");
  await page.goto(`${SITE}/tires`);
  await settle(page);
  await expect(page.locator("[data-topbar]")).toHaveCount(0);
});

test("the form refuses a link that is not a path or an https address, and a shown bar with no text", async ({
  page,
}) => {
  await signIn(page);

  await page.locator("label", { hasText: /^Yes$/ }).click();
  await page.getByLabel("Text").fill("Sale on now");
  await page.getByLabel(/^Link/).fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Start with / for a page on this site, or https:// for another site.")).toBeVisible();

  await page.getByLabel(/^Link/).fill("");
  await page.getByLabel("Text").fill("");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Add the text, or choose No to hide the bar.")).toBeVisible();
});

test.describe("winter pop-up", () => {
  // The config starts every browser opted out of the pop-up.
  test.use({ storageState: { cookies: [], origins: [] } });

  const WINTER = new Date("2026-12-10T15:00:00Z");
  const SUMMER = new Date("2026-07-10T15:00:00Z");

  // The pop-up's timer starts once the island has hydrated; running the fake
  // clock before then would run it past a timer that does not exist yet.
  async function hydrated(page: Page) {
    await page.waitForLoadState("networkidle");
  }

  async function openAt(page: Page, path: string, now: Date) {
    await page.clock.install({ time: now });
    await page.goto(`${SITE}${path}`);
    await settle(page);
    await hydrated(page);
    await page.clock.runFor(1000);
  }

  test("opens half a second in with the winter offer, and comes back on every reload", async ({ page }) => {
    await openAt(page, "/", WINTER);
    const dialog = page.locator("dialog.wpop");
    await expect(dialog).toBeVisible();
    // The client's offer (D201): one headline, two offers, each its own link.
    await expect(dialog.getByRole("heading", { name: "Save up to 15% this winter" })).toBeVisible();
    await expect(dialog.getByRole("link")).toHaveCount(2);
    await expect(dialog.getByRole("link", { name: /^10% off on all wheels/ })).toHaveAttribute("href", "/wheels");
    const packages = dialog.getByRole("link", { name: /^15% off on complete winter packages/ });
    await expect(packages).toHaveAttribute("href", "/tires?season=winter");
    await expect(packages).toContainText("Winter tires, wheels, TPMS sensors and lug nuts");
    // The figures count up from 0 and land on the client's numbers.
    await page.clock.runFor(2000);
    await expect(dialog.locator(".wpop-figure")).toHaveText(["10%", "15%"]);
    // One way out besides the cross: no "Not now" button (owner, 2026-12-05).
    await expect(dialog.getByRole("button")).toHaveCount(1);
    await expect(dialog.getByRole("button", { name: "Close" })).toBeVisible();
    // No place names (owner, 2026-12-05), no invented terms (D201).
    await expect(dialog).not.toContainText(/Brampton|Ontario|checkout|expires|until/i);

    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    // Nothing is remembered: closing it closes it for this page load only.
    expect(await page.evaluate(() => window.localStorage.getItem("pw-winter-popup"))).toBeNull();

    // Every reload brings it back (owner, 2026-12-05).
    for (let i = 0; i < 2; i++) {
      await page.reload();
      await settle(page);
      await hydrated(page);
      await page.clock.runFor(1000);
      await expect(page.locator("dialog.wpop")).toBeVisible();
      await page.getByRole("button", { name: "Close" }).click();
      await expect(page.locator("dialog.wpop")).toBeHidden();
    }

    // An opted-out browser (staff, and every other spec) never sees it.
    await page.evaluate(() => window.localStorage.setItem("pw-winter-popup", "off"));
    await page.reload();
    await settle(page);
    await hydrated(page);
    await page.clock.runFor(1000);
    await expect(page.locator("dialog.wpop")).toHaveCount(0);
  });

  test("closes with Escape, and with a click outside it", async ({ page }) => {
    await openAt(page, "/", WINTER);
    const dialog = page.locator("dialog.wpop");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.reload();
    await settle(page);
    await hydrated(page);
    await page.clock.runFor(1000);
    await expect(dialog).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
  });

  test("never shows in summer, on the cart, or on an about page", async ({ page }) => {
    await openAt(page, "/", SUMMER);
    await expect(page.locator("dialog.wpop")).toHaveCount(0);

    for (const path of ["/cart", "/about"]) {
      await page.clock.install({ time: WINTER });
      await page.goto(`${SITE}${path}`);
      await settle(page);
      await hydrated(page);
      await page.clock.runFor(1000);
      await expect(page.locator("dialog.wpop[open]"), path).toHaveCount(0);
    }
  });

  test("shows on the wheels page, and the packages link opens the winter tires list", async ({ page }) => {
    await openAt(page, "/wheels", WINTER);
    const dialog = page.locator("dialog.wpop");
    await expect(dialog).toBeVisible();
    // Real time again for the navigation: the router's transition timers are faked otherwise.
    await page.clock.resume();
    await dialog.getByRole("link", { name: /^15% off on complete winter packages/ }).click();
    await expect(page).toHaveURL(/\/tires\?season=winter/);
    await expect(page.locator("dialog.wpop[open]")).toHaveCount(0);
  });

  test("the wheels offer opens the wheels list and closes the pop-up", async ({ page }) => {
    await openAt(page, "/", WINTER);
    const dialog = page.locator("dialog.wpop");
    await expect(dialog).toBeVisible();
    await page.clock.resume();
    await dialog.getByRole("link", { name: /^10% off on all wheels/ }).click();
    await expect(page).toHaveURL(/\/wheels$/);
    await expect(page.locator("dialog.wpop[open]")).toHaveCount(0);
  });
});
