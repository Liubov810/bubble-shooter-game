import { test as base, expect } from "@playwright/test";
import { GamePage } from "./pages/gamePage.ts";

/**
 * Base fixture that loads the app and waits for the test-only bridge to be
 * available. The `__TEST_MODE__` init script guarantees the bridge is installed
 * even if the dev-mode check were bypassed.
 */
export const test = base.extend<{ game: GamePage }>({
  game: async ({ page }, use) => {
    await page.addInitScript(() => {
      (window as unknown as { __TEST_MODE__?: boolean }).__TEST_MODE__ = true;
    });
    const game = new GamePage(page);
    await game.goto();
    await page.waitForFunction(() => !!(window as unknown as { __BUBBLE_BLAST__?: unknown }).__BUBBLE_BLAST__);
    await use(game);
  },
});

export { expect };