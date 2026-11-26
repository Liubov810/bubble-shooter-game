import { test, expect } from "./fixtures.ts";
import { COLORS } from "./data.ts";

test.beforeEach(async ({ game }) => {
  await game.setAutoplay(false);
});

async function box(page: import("@playwright/test").Page, locator: import("@playwright/test").Locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error("element not visible");
  return b;
}

test.describe("Responsive design", () => {
  test("[TC-034] Mobile viewport uses a single column (FR-045)", async ({ game }) => {
    await game.page.setViewportSize({ width: 390, height: 844 });
    const hud = await box(game.page, game.hudTop);
    const canvas = await box(game.page, game.canvasWrap);
    const controls = await box(game.page, game.controls);
    expect(canvas.width).toBeLessThanOrEqual(400);
    expect(hud.y + hud.height).toBeLessThanOrEqual(canvas.y); // hud above canvas
    expect(controls.y).toBeGreaterThanOrEqual(canvas.y + canvas.height); // controls below
  });

  test("[TC-035] Tablet viewport uses a wider single column (FR-045)", async ({ game }) => {
    await game.page.setViewportSize({ width: 768, height: 1024 });
    const hud = await box(game.page, game.hudTop);
    const canvas = await box(game.page, game.canvasWrap);
    const controls = await box(game.page, game.controls);
    expect(hud.y + hud.height).toBeLessThanOrEqual(canvas.y);
    expect(controls.y).toBeGreaterThanOrEqual(canvas.y + canvas.height);
  });

  test("[TC-036] Desktop viewport uses side panels and wide board (FR-046)", async ({ game }, { isMobile }) => {
    test.skip(isMobile, "desktop layout requires a desktop viewport");
    await game.page.setViewportSize({ width: 1920, height: 1080 });
    const hud = await box(game.page, game.hudTop);
    const canvas = await box(game.page, game.canvasWrap);
    const controls = await box(game.page, game.controls);
    expect(canvas.width).toBeGreaterThanOrEqual(600);
    expect(canvas.height).toBeGreaterThanOrEqual(700);
    expect(hud.x + hud.width).toBeLessThanOrEqual(canvas.x); // hud on the left
    expect(controls.x).toBeGreaterThanOrEqual(canvas.x + canvas.width); // controls on the right
  });

  test("[TC-055] Resizing does not reset the current game (FR-048)", async ({ game }) => {
    await game.startClean(1);
    await game.setBoard({ "0,0": COLORS.RED, "0,1": COLORS.RED, "0,2": COLORS.RED });
    await game.resolveAt(0, 1, COLORS.RED);
    const before = await game.getState();
    expect(before.score).toBeGreaterThan(0);
    await game.page.setViewportSize({ width: 1280, height: 720 });
    await game.page.setViewportSize({ width: 390, height: 844 });
    const after = await game.getState();
    expect(after.phase).toBe(before.phase);
    expect(after.score).toBe(before.score);
    expect(after.level).toBe(before.level);
  });
});