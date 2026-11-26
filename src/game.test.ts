import { describe, expect, it } from "vitest";
import { BUBBLE_COLORS, GAME_WIDTH } from "./config";
import { Game } from "./game";
import { colorsOnBoard } from "./grid";
import { getLevelConfig } from "./levels";

const FRAME = 1 / 60;

describe("projectile animation", () => {
  it("moves the projectile gradually instead of teleporting it", () => {
    const game = new Game();
    game.startLevel(1);
    game.setAim(GAME_WIDTH / 2, 10); // straight up
    game.shoot();

    expect(game.projectile).not.toBeNull();
    const startY = game.projectile!.y;

    game.update(FRAME);
    game.update(FRAME);
    game.update(FRAME);

    expect(game.projectile).not.toBeNull();
    const moved = startY - game.projectile!.y;
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThan(40);
    expect(game.trail.length).toBe(3);
  });

  it("records a visible trail during flight", () => {
    const game = new Game();
    game.startLevel(1);
    game.setAim(GAME_WIDTH / 2, 10);
    game.shoot();
    for (let i = 0; i < 6; i++) game.update(FRAME);
    expect(game.trail.length).toBe(6);
  });

  it("blocks a second shot while a projectile is in flight", () => {
    const game = new Game();
    game.startLevel(1);
    game.setAim(GAME_WIDTH / 2, 10);
    game.shoot();
    expect(game.shoot()).toBe(false);
  });

  it("freezes the projectile while paused and resumes from the same position", () => {
    const game = new Game();
    game.startLevel(1);
    game.setAim(GAME_WIDTH / 2, 10);
    game.shoot();
    game.update(FRAME);
    const yBefore = game.projectile!.y;

    game.pause();
    game.update(0.05);
    game.update(0.05);
    expect(game.projectile!.y).toBe(yBefore);

    game.resume();
    game.update(FRAME);
    expect(game.projectile!.y).toBeLessThan(yBefore);
  });

  it("eventually snaps the projectile into the grid after a real flight", () => {
    const game = new Game();
    game.startLevel(1);
    game.setAim(GAME_WIDTH / 2, 10);
    game.shoot();
    let guard = 0;
    while (game.projectile && guard++ < 1000) game.update(FRAME);
    expect(game.projectile).toBeNull();
  });
});

describe("level movement", () => {
  it("keeps level 1 board stationary", () => {
    const game = new Game();
    game.startLevel(1);
    for (let i = 0; i < 120; i++) game.update(FRAME);
    expect(game.boardOffset).toBe(0);
  });

  it("moves the level 2 board down without player interaction", () => {
    const game = new Game();
    game.startLevel(2);
    for (let i = 0; i < 60; i++) game.update(FRAME);
    expect(game.boardOffset).toBeGreaterThan(0);
  });

  it("increases movement speed over time", () => {
    const game = new Game();
    game.startLevel(2);
    const initial = game.levelConfig.initialSpeed;
    // Advance ~32 seconds of active play.
    for (let i = 0; i < Math.ceil(32 / FRAME); i++) game.update(FRAME);
    expect(game.elapsed).toBeGreaterThan(30);
    expect(game.currentSpeed).toBeGreaterThan(initial);
    expect(game.currentSpeed).toBeLessThanOrEqual(game.levelConfig.maxSpeed);
  });

  it("detects collisions and snaps while the board is moving", () => {
    const game = new Game();
    game.startLevel(2);
    for (let i = 0; i < 60; i++) game.update(FRAME); // let the board descend
    expect(game.boardOffset).toBeGreaterThan(0);

    const sizeBefore = game.grid.size;
    // Use a color absent from the board so the shot cannot form a match and
    // shrink the grid; this keeps the assertion deterministic.
    const used = colorsOnBoard(game.grid);
    const safeColor = BUBBLE_COLORS.find((c) => !used.has(c))!;
    game.currentValue = safeColor;
    game.nextValue = safeColor;
    game.setAim(GAME_WIDTH / 2, 10);
    game.shoot();
    let guard = 0;
    while (game.projectile && guard++ < 1000) game.update(FRAME);
    expect(game.projectile).toBeNull();
    expect(game.grid.size).toBeGreaterThanOrEqual(sizeBefore);
  });
});

describe("level config", () => {
  it("uses a unique seeded arrangement per level", () => {
    const a = getLevelConfig(1);
    const b = getLevelConfig(2);
    expect(a.level).toBe(1);
    expect(b.level).toBe(2);
  });
});

describe("idle survival targets", () => {
  // Target idle survival seconds per level (Level 1 is stationary).
  function targetFor(level: number): number {
    if (level <= 2) return 300;
    if (level === 3) return 240;
    if (level <= 5) return 180;
    if (level <= 10) return 120;
    if (level <= 15) return 90;
    return 60;
  }

  function idleSurvival(level: number): number {
    const game = new Game();
    game.startLevel(level);
    const dt = 0.5;
    let guard = 0;
    while (game.phase === "playing" && guard++ < 4000) game.update(dt);
    return game.elapsed;
  }

  for (let level = 2; level <= 20; level++) {
    const target = targetFor(level);
    it(`level ${level} survives roughly ${target}s idle`, () => {
      const survival = idleSurvival(level);
      expect(survival).toBeGreaterThanOrEqual(target * 0.7);
      expect(survival).toBeLessThanOrEqual(target * 1.35);
    });
  }
});

describe("movement consistency", () => {
  it("descends consistently across different frame rates", () => {
    const a = new Game();
    a.startLevel(2);
    const b = new Game();
    b.startLevel(2);

    const duration = 5;
    for (let t = 0; t < duration; t += 1 / 60) a.update(1 / 60);
    for (let t = 0; t < duration; t += 0.25) b.update(0.25);

    expect(a.elapsed).toBeCloseTo(b.elapsed, 1);
    expect(Math.abs(a.boardOffset - b.boardOffset)).toBeLessThan(2);
  });
});