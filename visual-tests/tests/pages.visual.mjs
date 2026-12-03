import { test, expect } from "@playwright/test";
import { argosScreenshot } from "@argos-ci/playwright";

// The homepage, then the first entries of sitemap.xml. Each route must render
// its own heading; a successful capture of an error page is not a passing test.
const PAGES = [
  ["home", "/", /^Repair it or replace it\?\s*Get a straight answer\.$/],
  ["how-it-works", "/how-it-works", "How the math works"],
  ["methodology", "/methodology", "Where every number comes from"],
  ["cost-guides", "/cost-guides", "Appliance repair cost guides"],
  ["local-costs", "/local-costs", "Appliance repair labor rates by metro"],
  ["recall-checks", "/recall-checks", "Check your appliance for an open recall"],
];

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

// Hidden during capture so a screenshot only changes when the design changes:
// ad slots, embeds, and anything showing today's date or live numbers.
// [data-site-footer] .tnum is the copyright year (new Date().getFullYear()).
// Layout checks below run before this capture-only CSS is applied.
const HIDE_CSS = `
  ins.adsbygoogle, [id^="google_ads"], [id^="div-gpt-ad"], [data-ad-slot],
  iframe, time, [data-site-footer] .tnum,
  [data-visual-test="transparent"] { visibility: hidden !important; }
`;

// A fixed "today", so date-dependent sections render the same on every run.
const FIXED_NOW = new Date("2026-12-01T12:00:00-08:00");

for (const [name, path, heading] of PAGES) {
  test(`${name} (${path})`, async ({ page, baseURL }) => {
    await page.clock.setFixedTime(FIXED_NOW);
    // Only the local build is loaded: analytics, ads and other third-party requests are blocked.
    await page.route("**/*", (route) =>
      new URL(route.request().url()).origin === new URL(baseURL).origin
        ? route.continue()
        : route.abort(),
    );
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect(response?.status(), `${path} must serve an HTTP 200 page`).toBe(200);
    await expect(page).toHaveURL(new URL(path, baseURL).href);

    // Check real, unmasked layout at each width before taking the original
    // two-viewport capture. This adds no screenshots to the 12-image suite.
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);
      await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (name === "methodology") {
        // The same seven sources use one layout at a time, never a duplicate
        // table plus cards. These checks add no captures to the twelve-image suite.
        const table = page.locator("table");
        const cards = page.locator("dl");
        if (viewport.width >= 700) {
          await expect(table).toBeVisible();
          await expect(cards).toBeHidden();
        } else {
          await expect(table).toBeHidden();
          await expect(cards).toBeVisible();
        }
        await expect(table.locator("tbody tr")).toHaveCount(7);
        await expect(cards.locator("dt")).toHaveCount(7);
      }
      await expect.poll(
        () => page.evaluate(() =>
          Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        ),
        { message: `${path} must not overflow the ${viewport.width}px viewport` },
      ).toBeLessThanOrEqual(viewport.width);
    }

    // TEMPORARY ARGOS CONTROL: remove before merging; only home captures change.
    if (name === "home") {
      await page.addStyleTag({
        content: "body { outline: 8px solid #ff00ff !important; outline-offset: -8px !important; }",
      });
    }
    await argosScreenshot(page, name, { viewports: VIEWPORTS, argosCSS: HIDE_CSS });

    if (name === "home") {
      // Exercise the real keyboard path after the initial-state captures. A
      // footer can cover a focused control without increasing document width.
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize(viewport);
        await page.goto(path, { waitUntil: "networkidle" });
        await expect(page.locator("#appliance")).toBeVisible();
        await page.locator("#calculator-heading").evaluate((element) =>
          element.scrollIntoView({ block: "start" }),
        );
        await page.locator("#appliance").focus();
        for (let step = 1; step <= 10; step += 1) {
          await page.keyboard.press("Tab");
          if (step < 8) continue;
          const control = page.locator(
            step === 8 ? "#warranty" : step === 9 ? "#energy-star" : "form summary",
          );
          await expect(control).toBeFocused();
          await expect.poll(
            () => control.evaluate((element) => {
              const rect = element.getBoundingClientRect();
              const hit = document.elementFromPoint(
                rect.x + rect.width / 2,
                rect.y + rect.height / 2,
              );
              return hit === element || element.contains(hit);
            }),
            { message: `Focused calculator control must be unobscured at ${viewport.width}px` },
          ).toBe(true);
        }
      }
    }
  });
}
