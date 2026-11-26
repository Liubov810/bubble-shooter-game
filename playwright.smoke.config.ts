import { defineConfig, devices } from "@playwright/test";

/**
 * Post-deployment smoke tests that run against the LIVE GitHub Pages site
 * (not a local dev server). These only run on GitHub-hosted runners.
 */
export default defineConfig({
  testDir: "./smoke-tests",
  fullyParallel: true,
  timeout: 60_000,
  retries: 1,
  reporter: [
    ["list"],
    ["json", { outputFile: "smoke-report/results.json" }],
    ["html", { outputFolder: "smoke-report", open: "never" }],
  ],
  use: {
    baseURL: "https://Liubov810.github.io/bubble-shooter-game/",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 5"] } },
  ],
});