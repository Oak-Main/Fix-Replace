import { defineConfig, devices } from "@playwright/test";
import { createArgosReporterOptions } from "@argos-ci/playwright/reporter";

// Fixed port; VISUAL_TESTS_PORT lets a local run avoid a port that is already in use.
const PORT = Number(process.env.VISUAL_TESTS_PORT || 4173);

export default defineConfig({
  testDir: "./tests",
  // Named *.visual.mjs so the site's own unit-test runner never picks these up.
  testMatch: "**/*.visual.mjs",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    process.env.CI ? ["dot"] : ["list"],
    [
      "@argos-ci/playwright/reporter",
      // Screenshots are uploaded to Argos only in CI. Local runs just take them.
      createArgosReporterOptions({ uploadToArgos: !!process.env.CI }),
    ],
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "off",
    // The site follows the system theme and auto-cycles the homepage example
    // unless reduced motion is on; pin both so every run renders the same frame.
    colorScheme: "light",
    reducedMotion: "reduce",
    // Argos's recommended flags for stable text rendering.
    launchOptions: { args: ["--disable-lcd-text", "--font-render-hinting=none"] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Serves the site's production build (../.next, made by `npm run build`)
  // with the repo's own `next start`, run from the repo root.
  webServer: {
    command: `npx next start -H 127.0.0.1 -p ${PORT}`,
    cwd: "..",
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
