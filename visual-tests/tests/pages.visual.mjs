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
      await expect.poll(
        () => page.evaluate(() =>
          Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        ),
        { message: `${path} must not overflow the ${viewport.width}px viewport` },
      ).toBeLessThanOrEqual(viewport.width);
    }

    await argosScreenshot(page, name, { viewports: VIEWPORTS, argosCSS: HIDE_CSS });
  });
}
