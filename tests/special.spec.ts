import { test, expect } from "./fixtures.ts";
import { AIM_UP, COLORS, SCORE, SPECIAL } from "./data.ts";

test.beforeEach(async ({ game }) => {
  await game.setAutoplay(false);
});

test.describe("Special bubbles", () => {
  test("[TC-013] Bomb destroys bubbles within its radius (FR-014)", async ({ game }) => {
    await game.startClean(6);
    await game.setBoard({
      "0,0": COLORS.RED,
      "0,1": COLORS.GREEN,
      "0,2": COLORS.BLUE,
    });
    await game.resolveAt(0, 1, SPECIAL.BOMB); // bomb at (0,1)
    const state = await game.getState();
    expect(state.gridSize).toBe(0);
    expect(state.score).toBe(3 * SCORE.PER_MATCH);
  });

  test("[TC-014] Rainbow acts as a wildcard match (FR-015)", async ({ game }) => {
    await game.startClean(1);
    await game.setBoard({
      "0,1": COLORS.RED,
      "0,2": COLORS.RED,
    });
    await game.resolveAt(0, 0, SPECIAL.RAINBOW); // rainbow connects the two reds
    const state = await game.getState();
    expect(state.gridSize).toBe(0);
    expect(state.score).toBe(3 * SCORE.PER_MATCH);
  });

  test("[TC-015] Fire destroys bubbles along its path (FR-016)", async ({ game }) => {
    await game.startClean(11);
    await game.setBoard({
      "0,7": COLORS.RED,
      "1,6": COLORS.GREEN,
      "2,7": COLORS.BLUE,
      "3,6": COLORS.RED,
      "4,7": COLORS.GREEN,
    });
    await game.setQueue(SPECIAL.FIRE, COLORS.RED);
    await game.setAim(AIM_UP.x, AIM_UP.y);
    await game.shoot();
    // Step until the fire projectile leaves the board (exits the top or times out).
    let state = await game.getState();
    let frames = 0;
    while (state.projectile && frames < 600) {
      await game.step(1 / 60);
      state = await game.getState();
      frames++;
    }
    expect(state.projectile).toBeNull();
    expect(state.gridSize).toBe(0); // all in-path bubbles destroyed
  });

  test("[TC-016] Freeze stops the board for 5 seconds (FR-017)", async ({ game }) => {
    await game.startClean(4);
    // Keep a second bubble so the board is not emptied (which would end the level).
    await game.setBoard({ "0,0": COLORS.RED, "0,1": COLORS.RED });
    const before = await game.getState();
    expect(before.boardOffset).toBe(0);
    await game.resolveAt(0, 0, SPECIAL.FREEZE); // freeze consumes the cell
    let state = await game.getState();
    expect(state.freezeTimer).toBeCloseTo(5, 0);
    expect(state.gridSize).toBe(1);
    // While frozen the board must not descend.
    await game.step(1);
    state = await game.getState();
    expect(state.boardOffset).toBe(0);
    expect(state.phase).toBe("playing");
    // After the freeze expires the board resumes.
    for (let i = 0; i < 12; i++) await game.step(0.6);
    state = await game.getState();
    expect(state.freezeTimer).toBe(0);
    expect(state.boardOffset).toBeGreaterThan(0);
  });

  test("[TC-039] Special bubbles become available from Level 4 (FR-018)", async ({ game }) => {
    // Levels 1-3 have specialChance = 0, so the queue is always a normal color.
    await game.startLevel(1);
    expect((await game.getState()).current.startsWith("sp:")).toBe(false);
    // Level 4+ can grant specials; the queue must remain valid.
    await game.startClean(4);
    expect((await game.getState()).phase).toBe("playing");
  });
});