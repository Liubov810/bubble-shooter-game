import { test, expect } from "./fixtures.ts";
import { PHASE } from "./data.ts";
import { idleSurvival } from "./helpers.ts";

test.beforeEach(async ({ game }) => {
  await game.setAutoplay(false);
});

test.describe("Levels and progression", () => {
  test("[TC-017] Level 1 board is stationary (FR-027)", async ({ game }) => {
    await game.startLevel(1);
    for (let i = 0; i < 120; i++) await game.step(1 / 60);
    expect((await game.getState()).boardOffset).toBe(0);
  });

  test("[TC-018] Level 2 board descends without interaction (FR-028)", async ({ game }) => {
    await game.startLevel(2);
    for (let i = 0; i < 120; i++) await game.step(1 / 60);
    expect((await game.getState()).boardOffset).toBeGreaterThan(0);
  });

  test("[TC-019] Descent speed increases over time (FR-029)", async ({ game }) => {
    await game.startLevel(2);
    const initial = (await game.getState()).currentSpeed;
    for (let i = 0; i < 700; i++) await game.step(0.05); // ~35 seconds
    const later = (await game.getState()).currentSpeed;
    expect((await game.getState()).elapsed).toBeGreaterThan(30);
    expect(later).toBeGreaterThan(initial);
  });

  test("[TC-030] Level 4 survives far longer than 10 seconds idle (FR-030)", async ({ game }) => {
    const survival = await idleSurvival(game, 4);
    expect(survival).toBeGreaterThanOrEqual(90);
  });

  test("[TC-024] Level selection lists all 20 levels (FR-035)", async ({ game }) => {
    await expect(game.levelCells).toHaveCount(20);
  });

  test("[TC-023] Completing a level unlocks the next level (FR-034)", async ({ game }) => {
    await game.startLevel(1);
    const before = (await game.getProgress()).unlocked;
    await game.completeLevel();
    await expect
      .poll(async () => (await game.getProgress()).unlocked)
      .toBeGreaterThan(before);
    expect((await game.getState()).phase).toBe(PHASE.LEVEL_COMPLETE);
  });

  test("[TC-025] Stars appear on a completed level (FR-036)", async ({ game }) => {
    await game.startLevel(1);
    await game.completeLevel();
    await expect
      .poll(async () => (await game.getProgress()).stars["1"] ?? 0)
      .toBeGreaterThan(0);
    // Open the menu from the completion overlay and confirm the level cell shows stars.
    await game.overlayComplete.getByRole("button", { name: "Menu" }).click();
    await expect(game.overlayMenu).toBeVisible();
    await expect(game.levelCells.first()).toContainText("★");
  });

  test("[TC-027] Progress is saved to localStorage (FR-049)", async ({ game }) => {
    await game.startLevel(1);
    await game.completeLevel();
    await expect
      .poll(async () => (await game.getProgress()).unlocked)
      .toBeGreaterThan(1);
    const stored = await game.page.evaluate(() =>
      localStorage.getItem("bubble-blast-progress-v1"),
    );
    expect(stored).not.toBeNull();
  });
});