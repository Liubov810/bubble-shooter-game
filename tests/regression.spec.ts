import { test, expect } from "./fixtures.ts";
import { AIM_UP, COLORS } from "./data.ts";
import { idleSurvival, shootAndSnap } from "./helpers.ts";

test.beforeEach(async ({ game }) => {
  await game.setAutoplay(false);
});

test.describe("Historical defect regression", () => {
  test("[BUG-001] Projectile flies visibly instead of teleporting (FR-004)", async ({ game }) => {
    await game.startClean(1);
    await game.setQueue(COLORS.RED, COLORS.BLUE);
    await game.setAim(AIM_UP.x, AIM_UP.y);
    await game.shoot();

    // The projectile must still be in flight after the first frames (not instantly snapped).
    let framesInFlight = 0;
    let y0 = (await game.getState()).projectile!.y;
    let totalTravel = 0;
    for (let i = 0; i < 400; i++) {
      const p = (await game.getState()).projectile;
      if (!p) break;
      framesInFlight++;
      totalTravel += Math.abs(y0 - p.y);
      y0 = p.y;
      await game.step(1 / 60);
    }
    // It must take many frames to travel (i.e. it flew), and finally snap into the grid.
    expect(framesInFlight).toBeGreaterThan(5);
    expect(totalTravel).toBeGreaterThan(40);
    const state = await game.getState();
    expect(state.projectile).toBeNull();
    expect(state.gridSize).toBeGreaterThanOrEqual(1);
  });

  test("[BUG-002] Desktop board uses the available space (FR-046)", async ({ game }, { isMobile }) => {
    test.skip(isMobile, "desktop layout requires a desktop viewport");
    await game.page.setViewportSize({ width: 1920, height: 1080 });
    const canvas = await game.canvasWrap.boundingBox();
    expect(canvas).not.toBeNull();
    // The board must be significantly wider than the old narrow mobile-like layout.
    expect(canvas!.width).toBeGreaterThanOrEqual(600);
    expect(canvas!.height).toBeGreaterThanOrEqual(700);
    // Side panels: HUD on the left, controls on the right.
    const hud = await game.hudTop.boundingBox();
    const controls = await game.controls.boundingBox();
    expect(hud!.x + hud!.width).toBeLessThanOrEqual(canvas!.x);
    expect(controls!.x).toBeGreaterThanOrEqual(canvas!.x + canvas!.width);
  });

  test("[BUG-003] Level 4 does not end in ~10 seconds idle (FR-030)", async ({ game }) => {
    const survival = await idleSurvival(game, 4);
    expect(survival).toBeGreaterThanOrEqual(90);
  });

  test("[BUG-001b] Wall bouncing is smooth and measurable (FR-005)", async ({ game }) => {
    await game.startClean(1);
    await game.setQueue(COLORS.RED, COLORS.BLUE);
    await game.setAim(40, 200);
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
    // Ensure the projectile still snaps afterwards.
    const state = await shootAndSnap(game, 600);
    expect(state.projectile).toBeNull();
  });
});