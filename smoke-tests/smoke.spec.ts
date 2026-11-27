import { expect, test } from "@playwright/test";
import * as fs from "fs";

// On failure, write the actual error to a file so the deploy workflow can
// surface it as a GitHub annotation (job logs are not always accessible).
test.afterEach(async ({}, testInfo) => {
  if (testInfo.status === "failed") {
    const msg = testInfo.error?.message || "unknown error";
    fs.writeFileSync("smoke-error.txt", `[${testInfo.title}] ${msg}\n`, { flag: "a" });
  }
});

/**
 * Post-deployment smoke tests for the live GitHub Pages build.
 *
 * These run only on GitHub-hosted runners against the public URL. They verify:
 *  - the page loads and returns a successful response,
 *  - no JS/CSS assets return 4xx/5xx and no console/page errors occur,
 *  - the game shell is rendered and the game starts,
 *  - localStorage (saved progress) works.
 */
test.describe("Live GitHub Pages site", () => {
  test("loads without broken assets or console errors", async ({ page }) => {
    const consoleErrors: string[] = [];
    const badResponses: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().toLowerCase().includes("favicon")) {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("requestfailed", (req) => badResponses.push(`failed: ${req.url()}`));
    page.on("response", (res) => {
      // Ignore the (expected) missing favicon.
      if (res.status() >= 400 && !res.url().includes("/favicon")) {
        badResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    // Use an empty path so it resolves against the baseURL (which already
    // includes the /bubble-shooter-game/ project path). "/" would resolve to
    // the bare domain root instead of the deployed site.
    const response = await page.goto("", { waitUntil: "networkidle" });
    expect(response?.ok()).toBe(true);

    // Game shell renders.
    await expect(page).toHaveTitle("Bubble Blast — Play Online!");
    await expect(page.locator("#game-canvas")).toBeVisible();
    await expect(page.locator("#btn-start")).toBeVisible();

    // No broken assets and no console errors.
    expect(badResponses, `bad responses:\n${badResponses.join("\n")}`).toEqual([]);
    expect(consoleErrors, `console errors:\n${consoleErrors.join("\n")}`).toEqual([]);
  });

  test("game starts and saved progress works via localStorage", async ({ page }) => {
    await page.goto("", { waitUntil: "networkidle" });

    // Start the game from the main menu.
    await expect(page.locator("#overlay-menu")).toBeVisible();
    await page.locator("#btn-start").click();
    await expect(page.locator("#overlay-menu")).toBeHidden();

    // The canvas is active (nonzero) once a level is running.
    const box = await page.locator("#game-canvas").boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThan(0);
    expect(box!.height).toBeGreaterThan(0);

    // localStorage works (saved progress is stored there).
    await page.evaluate(() => localStorage.setItem("smoke-progress-test", "ok"));
    const stored = await page.evaluate(() => localStorage.getItem("smoke-progress-test"));
    expect(stored).toBe("ok");
    await page.evaluate(() => localStorage.removeItem("smoke-progress-test"));
  });
});