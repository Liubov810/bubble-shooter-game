import { test, expect } from "./fixtures.ts";
import { AIM_UP, COLORS, PHASE, SCORE } from "./data.ts";
import { shootAndSnap } from "./helpers.ts";

test.beforeEach(async ({ game }) => {
  await game.setAutoplay(false);
});

test.describe("Gameplay", () => {
  test("[TC-001] Aim follows the pointer (FR-001)", async ({ game }) => {
    await game.startClean(1);
    await game.setAim(AIM_UP.x, AIM_UP.y);
    expect((await game.getState()).aimAngle).toBeLessThan(0); // upward
    await game.setAim(60, 10); // far left
    const angle = (await game.getState()).aimAngle;
    expect(angle).toBeLessThan(-Math.PI / 2 - 0.1);
  });

  test("[TC-003] Projectile flight is visible and gradual (FR-004)", async ({ game }) => {
    await game.startClean(1);
    await game.setQueue(COLORS.RED, COLORS.BLUE);
    await game.setAim(AIM_UP.x, AIM_UP.y);
    await game.shoot();
    const y0 = (await game.getState()).projectile!.y;
    await game.step(1 / 60);
    const p = (await game.getState()).projectile;
    expect(p).not.toBeNull(); // still in flight, not teleported
    const moved = y0 - p!.y;
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(40); // gradual per-frame movement
  });

  test("[TC-004] Projectile bounces off walls (FR-005)", async ({ game }) => {
    await game.startClean(1);
    await game.setQueue(COLORS.RED, COLORS.BLUE);
    await game.setAim(40, 200); // aim up-left toward the left wall
    await game.shoot();
    let sawVxNeg = false;
    let sawVxPos = false;
    let frames = 0;
    while (frames < 400 && !(sawVxNeg && sawVxPos)) {
      await game.updateN(1 / 60, 5);
      frames += 5;
      const p = (await game.getState()).projectile;
      if (!p) break;
      if (p.vx < 0) sawVxNeg = true;
      if (p.vx > 0) sawVxPos = true;
    }
    // A vx sign flip only happens at a wall bounce.
    expect(sawVxNeg).toBe(true);
    expect(sawVxPos).toBe(true);
  });

  test("[TC-005] Projectile snaps into the grid after flight (FR-007)", async ({ game }) => {
    await game.startClean(1);
    await game.setQueue(COLORS.RED, COLORS.BLUE);
    const state = await shootAndSnap(game);
    expect(state.projectile).toBeNull();
    expect(state.gridSize).toBeGreaterThanOrEqual(1);
  });

  test("[TC-007] A match of three is removed (FR-010/FR-011)", async ({ game }) => {
    await game.startClean(1);
    await game.setBoard({
      "0,0": COLORS.RED,
      "0,1": COLORS.RED,
      "0,2": COLORS.GREEN,
    });
    await game.resolveAt(0, 2, COLORS.RED); // completes a group of 3 red
    const state = await game.getState();
    expect(state.gridSize).toBe(0);
    expect(state.score).toBe(3 * SCORE.PER_MATCH);
  });

  test("[TC-008] A group of fewer than three is not removed (FR-010)", async ({ game }) => {
    await game.startClean(1);
    await game.setBoard({ "0,0": COLORS.RED, "0,1": COLORS.GREEN });
    await game.resolveAt(0, 1, COLORS.RED); // group of 2 red
    const state = await game.getState();
    expect(state.gridSize).toBe(2);
    expect(state.score).toBe(0);
  });

  test("[TC-009] Disconnected bubbles fall (FR-012)", async ({ game }) => {
    await game.startClean(1);
    await game.setBoard({
      "0,0": COLORS.RED,
      "0,1": COLORS.RED,
      "0,2": COLORS.RED,
      "1,0": COLORS.GREEN,
    });
    await game.resolveAt(0, 1, COLORS.RED); // clears the red group; green becomes dangling
    const state = await game.getState();
    expect(state.gridSize).toBe(0);
    expect(state.score).toBe(3 * SCORE.PER_MATCH + SCORE.PER_FALL);
  });

  test("[TC-012] Combo increments on consecutive matches (FR-022)", async ({ game }) => {
    await game.startClean(1);
    await game.setBoard({
      "0,0": COLORS.RED,
      "0,1": COLORS.RED,
      "0,2": COLORS.RED,
    });
    await game.resolveAt(0, 1, COLORS.RED);
    expect((await game.getState()).combo).toBe(1);
    await game.setBoard({
      "5,0": COLORS.BLUE,
      "5,1": COLORS.BLUE,
      "5,2": COLORS.BLUE,
    });
    await game.resolveAt(5, 1, COLORS.BLUE);
    expect((await game.getState()).combo).toBe(2);
  });

  test("[TC-038] Current and next bubbles can be swapped (FR-009)", async ({ game }) => {
    await game.startClean(1);
    await game.setQueue(COLORS.RED, COLORS.BLUE);
    await game.swap();
    const state = await game.getState();
    expect(state.current).toBe(COLORS.BLUE);
    expect(state.next).toBe(COLORS.RED);
  });

  test("[TC-029] Pause freezes the game, resume continues (FR-055)", async ({ game }) => {
    await game.startClean(1);
    await game.setQueue(COLORS.RED, COLORS.BLUE);
    await game.setAim(AIM_UP.x, AIM_UP.y);
    await game.shoot();
    await game.step(1 / 60);
    const before = await game.getState();
    await game.pause();
    expect((await game.getState()).phase).toBe(PHASE.PAUSED);
    const pausedY = before.projectile!.y;
    await game.step(0.1);
    await game.step(0.1);
    expect((await game.getState()).projectile!.y).toBe(pausedY); // frozen
    await game.resume();
    await game.step(1 / 60);
    const after = await game.getState();
    expect(after.phase).toBe(PHASE.PLAYING);
    expect(after.projectile!.y).toBeLessThan(pausedY);
  });

  test("[TC-031] Restart resets the current level (FR-054)", async ({ game }) => {
    await game.startClean(1);
    await game.setBoard({
      "0,0": COLORS.RED,
      "0,1": COLORS.RED,
      "0,2": COLORS.RED,
    });
    await game.resolveAt(0, 1, COLORS.RED); // clear a match to earn score
    expect((await game.getState()).score).toBeGreaterThan(0);
    await game.btnRestart.click();
    const state = await game.getState();
    expect(state.phase).toBe(PHASE.PLAYING);
    expect(state.score).toBe(0);
  });

  test("[TC-021] Game over triggers when bubbles reach the danger line (FR-032)", async ({ game }) => {
    await game.startClean(1);
    await game.setBoard({ "17,0": COLORS.RED }); // a row whose bottom reaches the danger line
    await game.step(0.1);
    expect((await game.getState()).phase).toBe(PHASE.GAMEOVER);
    await expect(game.overlayGameover).toBeVisible();
  });

  test("[TC-022] Level completes when all bubbles are cleared (FR-033)", async ({ game }) => {
    await game.startClean(1);
    await game.completeLevel();
    expect((await game.getState()).phase).toBe(PHASE.LEVEL_COMPLETE);
    await expect(game.overlayComplete).toBeVisible();
  });

  test("[TC-056] App loads and main menu is shown (cross-browser)", async ({ game }) => {
    await expect(game.overlayMenu).toBeVisible();
    await expect(game.levelCells).toHaveCount(20);
  });
});