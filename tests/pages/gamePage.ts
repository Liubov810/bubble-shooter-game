import type { Locator, Page } from "@playwright/test";

export interface ProjectileState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: string;
}

export interface GameState {
  phase: string;
  score: number;
  highScore: number;
  level: number;
  gridSize: number;
  boardOffset: number;
  currentSpeed: number;
  combo: number;
  dangerNear: boolean;
  freezeTimer: number;
  elapsed: number;
  fade: number;
  aimAngle: number;
  current: string;
  next: string;
  projectile: ProjectileState | null;
}

export interface Progress {
  unlocked: number;
  scores: Record<string, number>;
  stars: Record<string, number>;
  times: Record<string, number>;
}

/**
 * Page Object for the Bubble Blast application.
 * Combines DOM access (web-first selectors) with the test-only bridge
 * (`window.__BUBBLE_BLAST__`) for deterministic state inspection and driving.
 */
export class GamePage {
  readonly page: Page;

  // DOM locators (web-first)
  readonly canvas: Locator;
  readonly btnStart: Locator;
  readonly btnPause: Locator;
  readonly btnRestart: Locator;
  readonly btnSound: Locator;
  readonly btnMusic: Locator;
  readonly btnFullscreen: Locator;
  readonly overlayMenu: Locator;
  readonly overlayComplete: Locator;
  readonly overlayGameover: Locator;
  readonly levelCells: Locator;
  readonly scoreEl: Locator;
  readonly highScoreEl: Locator;
  readonly levelEl: Locator;
  readonly hudTop: Locator;
  readonly controls: Locator;
  readonly canvasWrap: Locator;

  constructor(page: Page) {
    this.page = page;
    this.canvas = page.locator("#game-canvas");
    this.btnStart = page.locator("#btn-start");
    this.btnPause = page.locator("#btn-pause");
    this.btnRestart = page.locator("#btn-restart");
    this.btnSound = page.locator("#btn-sound");
    this.btnMusic = page.locator("#btn-music");
    this.btnFullscreen = page.locator("#btn-fullscreen");
    this.overlayMenu = page.locator("#overlay-menu");
    this.overlayComplete = page.locator("#overlay-complete");
    this.overlayGameover = page.locator("#overlay-gameover");
    this.levelCells = page.locator("#level-grid .level-cell");
    this.scoreEl = page.locator("#score");
    this.highScoreEl = page.locator("#high-score");
    this.levelEl = page.locator("#level");
    this.hudTop = page.locator(".hud-top");
    this.controls = page.locator(".controls");
    this.canvasWrap = page.locator(".canvas-wrap");
  }

  async goto(): Promise<void> {
    await this.page.goto("/");
  }

  // ---- Test-only bridge ----
  async eval<T>(fn: (api: never) => T): Promise<T> {
    return this.page.evaluate(
      (f) => f((window as unknown as { __BUBBLE_BLAST__: never }).__BUBBLE_BLAST__),
      fn as unknown as (api: never) => T,
    );
  }

  async getState(): Promise<GameState> {
    return this.page.evaluate(() =>
      (window as unknown as { __BUBBLE_BLAST__: { getState(): GameState } }).__BUBBLE_BLAST__.getState(),
    );
  }

  async getProgress(): Promise<Progress> {
    return this.page.evaluate(() =>
      (window as unknown as { __BUBBLE_BLAST__: { getProgress(): Progress } }).__BUBBLE_BLAST__.getProgress(),
    );
  }

  async startLevel(level: number): Promise<void> {
    await this.page.evaluate((l) => {
      const api = (window as unknown as { __BUBBLE_BLAST__: { startLevel(l: number): void } }).__BUBBLE_BLAST__;
      api.startLevel(l);
    }, level);
  }

  async setAutoplay(on: boolean): Promise<void> {
    await this.page.evaluate((v) => {
      (window as unknown as { __BUBBLE_BLAST__: { setAutoplay(v: boolean): void } }).__BUBBLE_BLAST__.setAutoplay(v);
    }, on);
  }

  async startClean(level: number): Promise<void> {
    await this.startLevel(level);
    await this.page.evaluate(() => {
      const api = (window as unknown as { __BUBBLE_BLAST__: { clearBoard(): void } }).__BUBBLE_BLAST__;
      api.clearBoard();
    });
  }

  async setBoard(record: Record<string, string>): Promise<void> {
    await this.page.evaluate((r) => {
      (window as unknown as { __BUBBLE_BLAST__: { setBoard(r: Record<string, string>): void } }).__BUBBLE_BLAST__.setBoard(r);
    }, record);
  }

  async setQueue(current: string, next: string): Promise<void> {
    await this.page.evaluate(
      ([c, n]) => {
        (window as unknown as { __BUBBLE_BLAST__: { setQueue(c: string, n: string): void } }).__BUBBLE_BLAST__.setQueue(c, n);
      },
      [current, next] as const,
    );
  }

  async resolveAt(row: number, col: number, value: string): Promise<void> {
    await this.page.evaluate(
      ([r, c, v]) => {
        (window as unknown as { __BUBBLE_BLAST__: { resolveAt(r: number, c: number, v: string): void } }).__BUBBLE_BLAST__.resolveAt(r, c, v);
      },
      [row, col, value] as const,
    );
  }

  async completeLevel(): Promise<void> {
    await this.page.evaluate(() => {
      (window as unknown as { __BUBBLE_BLAST__: { completeLevel(): void } }).__BUBBLE_BLAST__.completeLevel();
    });
  }

  async shoot(): Promise<boolean> {
    return this.page.evaluate(() =>
      (window as unknown as { __BUBBLE_BLAST__: { shoot(): boolean } }).__BUBBLE_BLAST__.shoot(),
    );
  }

  async setAim(x: number, y: number): Promise<void> {
    await this.page.evaluate(
      ([a, b]) => {
        (window as unknown as { __BUBBLE_BLAST__: { setAim(a: number, b: number): void } }).__BUBBLE_BLAST__.setAim(a, b);
      },
      [x, y] as const,
    );
  }

  async swap(): Promise<void> {
    await this.page.evaluate(() => {
      (window as unknown as { __BUBBLE_BLAST__: { swap(): void } }).__BUBBLE_BLAST__.swap();
    });
  }

  async pause(): Promise<void> {
    await this.page.evaluate(() => {
      (window as unknown as { __BUBBLE_BLAST__: { pause(): void } }).__BUBBLE_BLAST__.pause();
    });
  }

  async resume(): Promise<void> {
    await this.page.evaluate(() => {
      (window as unknown as { __BUBBLE_BLAST__: { resume(): void } }).__BUBBLE_BLAST__.resume();
    });
  }

  async step(dt: number): Promise<void> {
    await this.page.evaluate((d) => {
      (window as unknown as { __BUBBLE_BLAST__: { step(d: number): void } }).__BUBBLE_BLAST__.step(d);
    }, dt);
  }

  async updateN(dt: number, frames: number): Promise<void> {
    await this.page.evaluate(
      ([d, n]) => {
        (window as unknown as { __BUBBLE_BLAST__: { updateN(d: number, n: number): void } }).__BUBBLE_BLAST__.updateN(d, n);
      },
      [dt, frames] as const,
    );
  }

  // ---- UI actions ----
  async clickLevel(level: number): Promise<void> {
    await this.levelCells.nth(level - 1).click();
  }

  async readHud(): Promise<{ score: string; high: string; level: string }> {
    return {
      score: (await this.scoreEl.textContent()) ?? "",
      high: (await this.highScoreEl.textContent()) ?? "",
      level: (await this.levelEl.textContent()) ?? "",
    };
  }
}