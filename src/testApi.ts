/**
 * Test-only bridge for Playwright.
 *
 * Exposes a small, read-mostly API on `window.__BUBBLE_BLAST__` so automated
 * tests can inspect and drive the game deterministically (controlled clock,
 * known board state) instead of relying on visual assumptions or flaky waits.
 *
 * The bridge is installed ONLY when running in Vite dev mode or when the
 * `__TEST_MODE__` flag is set by Playwright's init script. It is NOT exposed
 * in the production build.
 */
import { COLS, DANGER_Y, GRID_TOP, HEX_STEP } from "./config";
import type { Game } from "./game";
import type { Progress } from "./progress";

export interface TestBridge {
  game: Game;
  getProgress: () => Progress;
}

export function installTestApi(bridge: TestBridge): void {
  const { game, getProgress } = bridge;

  const api = {
    getState: () => ({
      phase: game.phase,
      score: game.score,
      highScore: game.highScore,
      level: game.level,
      gridSize: game.grid.size,
      boardOffset: game.boardOffset,
      currentSpeed: game.currentSpeed,
      combo: game.combo,
      dangerNear: game.dangerNear,
      freezeTimer: game.freezeTimer,
      elapsed: game.elapsed,
      fade: game.fade,
      aimAngle: game.aimAngle,
      current: game.currentValue,
      next: game.nextValue,
      projectile: game.projectile
        ? {
            x: game.projectile.x,
            y: game.projectile.y,
            vx: game.projectile.vx,
            vy: game.projectile.vy,
            type: game.projectile.type,
          }
        : null,
    }),
    getCell: (row: number, col: number) => game.grid.get(`${row},${col}`),
    getGrid: () => Object.fromEntries(game.grid),
    setBoard: (record: Record<string, string>) => {
      game.grid = new Map(Object.entries(record));
    },
    clearBoard: () => {
      game.grid = new Map();
    },
    setQueue: (current: string, next: string) => {
      game.currentValue = current;
      game.nextValue = next;
    },
    startLevel: (level: number) => game.startLevel(level),
    setAim: (x: number, y: number) => game.setAim(x, y),
    shoot: () => game.shoot(),
    step: (dt: number) => game.update(dt),
    updateN: (dt: number, frames: number) => {
      for (let i = 0; i < frames; i++) game.update(dt);
    },
    resolveAt: (row: number, col: number, value: string) =>
      game.testResolveAt(row, col, value),
    completeLevel: () => game.testCompleteLevel(),
    swap: () => game.swapBubbles(),
    pause: () => game.pause(),
    resume: () => game.resume(),
    showMenu: () => game.showMenu(),
    getProgress: () => getProgress(),
    setAutoplay: (on: boolean) => {
      (window as unknown as { __AUTOPLAY__?: boolean }).__AUTOPLAY__ = on;
    },
    config: { COLS, DANGER_Y, GRID_TOP, HEX_STEP },
  };

  (window as unknown as { __BUBBLE_BLAST__: unknown }).__BUBBLE_BLAST__ = api;
}

export function isTestMode(): boolean {
  const dev = import.meta.env.DEV;
  const flag = (window as unknown as { __TEST_MODE__?: boolean }).__TEST_MODE__ === true;
  return dev || flag;
}