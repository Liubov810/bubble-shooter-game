import {
  BUBBLE_RADIUS,
  BUBBLE_SPEED,
  COLS,
  DANGER_Y,
  FALL_DURATION,
  GAME_HEIGHT,
  GAME_WIDTH,
  GRAVITY,
  GRID_TOP,
  IMPACT_DURATION,
  MAX_FLIGHT_SECONDS,
  MIN_MATCH,
  MISSES_BEFORE_ROW,
  POP_DURATION,
  RECOIL_DURATION,
  RECOIL_MAX_OFFSET,
  SHOOTER_X,
  SHOOTER_Y,
  TRAIL_LENGTH,
  WARNING_MARGIN,
} from "./config";
import {
  cellCenter,
  colorsOnBoard,
  findConnected,
  findDangling,
  findSnapCell,
  Grid,
  gridKey,
  parseKey,
  worldToGrid,
} from "./grid";
import { buildInitialGrid, getLevelConfig, LevelConfig, levelColors } from "./levels";
import { bounceWall, Projectile, stepProjectile } from "./physics";
import { fallScore, matchScore } from "./scoring";

export type Phase = "menu" | "playing" | "paused" | "gameover" | "levelcomplete";

export interface Point {
  x: number;
  y: number;
}

export interface PopEffect {
  x: number;
  y: number;
  color: string;
  born: number;
}

export interface FallEffect {
  x: number;
  y: number;
  vy: number;
  color: string;
  born: number;
}

export interface ImpactEffect {
  x: number;
  y: number;
  color: string;
  born: number;
}

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export class Game {
  grid: Grid = new Map();
  phase: Phase = "menu";
  score = 0;
  highScore = 0;
  level = 1;
  levelConfig: LevelConfig = getLevelConfig(1);

  currentColor: string = levelColors(this.levelConfig)[0];
  nextColor: string = levelColors(this.levelConfig)[1] ?? this.currentColor;
  aimAngle = -Math.PI / 2;

  projectile: Projectile | null = null;
  trajectory: Point[] = [];
  trail: Point[] = [];

  pops: PopEffect[] = [];
  falls: FallEffect[] = [];
  impacts: ImpactEffect[] = [];

  /** Seconds elapsed since the current level began (drives animations + speed). */
  elapsed = 0;
  /** Seconds remaining of the recoil animation after a shot. */
  recoil = 0;
  /** Continuous downward shift of the whole board (px). */
  boardOffset = 0;
  /** True when the lowest bubble is close to the danger line. */
  dangerNear = false;
  /** Level completion time (seconds), set when the level is cleared. */
  completionTime = 0;

  private consecutiveMisses = 0;
  private flightTime = 0;

  get moving(): boolean {
    return this.levelConfig.initialSpeed > 0;
  }

  get currentSpeed(): number {
    if (!this.moving) return 0;
    const intervals = Math.floor(this.elapsed / this.levelConfig.speedInterval);
    const mult = Math.pow(1 + this.levelConfig.speedStep, intervals);
    return Math.min(this.levelConfig.initialSpeed * mult, this.levelConfig.maxSpeed);
  }

  get recoilOffset(): number {
    return (this.recoil / RECOIL_DURATION) * RECOIL_MAX_OFFSET;
  }

  startLevel(level: number, initialHighScore = 0): void {
    this.levelConfig = getLevelConfig(level);
    this.level = this.levelConfig.level;
    this.grid = buildInitialGrid(this.levelConfig);
    this.score = 0;
    this.highScore = initialHighScore;
    this.consecutiveMisses = 0;
    this.flightTime = 0;
    this.projectile = null;
    this.trajectory = [];
    this.trail = [];
    this.pops = [];
    this.falls = [];
    this.impacts = [];
    this.elapsed = 0;
    this.recoil = 0;
    this.boardOffset = 0;
    this.dangerNear = false;
    this.completionTime = 0;
    this.aimAngle = -Math.PI / 2;

    const palette = levelColors(this.levelConfig);
    this.currentColor = randomFrom(palette);
    this.nextColor = randomFrom(palette);
    this.phase = "playing";
    this.recomputeTrajectory();
  }

  showMenu(): void {
    this.phase = "menu";
    this.projectile = null;
  }

  pause(): void {
    if (this.phase === "playing") this.phase = "paused";
  }

  resume(): void {
    if (this.phase === "paused") this.phase = "playing";
  }

  togglePause(): void {
    if (this.phase === "playing") this.pause();
    else if (this.phase === "paused") this.resume();
  }

  swapBubbles(): void {
    [this.currentColor, this.nextColor] = [this.nextColor, this.currentColor];
  }

  setAim(x: number, y: number): void {
    const dx = x - SHOOTER_X;
    const dy = y - (SHOOTER_Y - BUBBLE_RADIUS);
    const angle = Math.atan2(dy, dx);
    // Keep the shot upward and away from the horizontal extremes so the
    // projectile always rises (a perfectly horizontal shot would bounce forever).
    const minAim = -Math.PI + 0.2;
    const maxAim = -0.2;
    this.aimAngle = Math.max(minAim, Math.min(maxAim, angle));
    if (!this.projectile) this.recomputeTrajectory();
  }

  shoot(): boolean {
    if (this.phase !== "playing" || this.projectile) return false;
    this.projectile = {
      x: SHOOTER_X,
      y: SHOOTER_Y - BUBBLE_RADIUS,
      vx: Math.cos(this.aimAngle) * BUBBLE_SPEED,
      vy: Math.sin(this.aimAngle) * BUBBLE_SPEED,
      r: BUBBLE_RADIUS,
    };
    this.flightTime = 0;
    this.trail = [];
    this.recoil = RECOIL_DURATION;
    this.trajectory = [];
    return true;
  }

  update(dt: number): void {
    if (this.phase !== "playing") return;

    this.elapsed += dt;
    this.advanceAnimations(dt);

    if (this.moving) {
      this.boardOffset += this.currentSpeed * dt;
    }

    if (this.projectile) {
      stepProjectile(this.projectile, dt);
      bounceWall(this.projectile);
      this.flightTime += dt;

      this.trail.push({ x: this.projectile.x, y: this.projectile.y });
      if (this.trail.length > TRAIL_LENGTH) this.trail.shift();

      if (this.flightTime > MAX_FLIGHT_SECONDS) {
        this.snapProjectile();
      } else if (this.shouldSnap(this.projectile)) {
        this.snapProjectile();
      }
    } else {
      this.recomputeTrajectory();
    }

    this.checkDanger();
  }

  private advanceAnimations(dt: number): void {
    for (const fall of this.falls) {
      fall.vy += GRAVITY * dt;
      fall.y += fall.vy * dt;
    }
    this.falls = this.falls.filter(
      (f) => this.elapsed - f.born < FALL_DURATION && f.y < GAME_HEIGHT + BUBBLE_RADIUS * 2,
    );
    this.pops = this.pops.filter((p) => this.elapsed - p.born < POP_DURATION);
    this.impacts = this.impacts.filter((i) => this.elapsed - i.born < IMPACT_DURATION);
    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt);
  }

  private shouldSnap(p: Projectile): boolean {
    // Reached the top boundary (which descends with the board).
    if (p.y <= GRID_TOP + this.boardOffset) return true;

    // Collides with an existing bubble.
    for (const key of this.grid.keys()) {
      const { row, col } = parseKey(key);
      const c = cellCenter(row, col, this.boardOffset);
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      if (dx * dx + dy * dy < (2 * BUBBLE_RADIUS) ** 2) return true;
    }
    return false;
  }

  private snapProjectile(): void {
    if (!this.projectile) return;
    const { row, col } = worldToGrid(this.projectile.x, this.projectile.y, this.boardOffset);
    const snap = findSnapCell(
      this.grid,
      row,
      col,
      this.projectile.x,
      this.projectile.y,
      this.boardOffset,
    );
    const { x, y } = cellCenter(snap.row, snap.col, this.boardOffset);
    this.impacts.push({ x, y, color: this.currentColor, born: this.elapsed });
    this.grid.set(gridKey(snap.row, snap.col), this.currentColor);
    this.projectile = null;
    this.trail = [];
    this.resolvePlacement(snap.row, snap.col);
    this.refillBubbles();
    this.recomputeTrajectory();
  }

  private resolvePlacement(row: number, col: number): void {
    const group = findConnected(this.grid, row, col);
    const matched = group.size >= MIN_MATCH;

    if (matched) {
      for (const key of group) {
        const { row: r, col: c } = parseKey(key);
        const { x, y } = cellCenter(r, c, this.boardOffset);
        this.pops.push({ x, y, color: this.grid.get(key)!, born: this.elapsed });
        this.grid.delete(key);
      }
      this.addScore(matchScore(group.size));

      const dangling = findDangling(this.grid);
      if (dangling.size > 0) {
        for (const key of dangling) {
          const { row: r, col: c } = parseKey(key);
          const { x, y } = cellCenter(r, c, this.boardOffset);
          this.falls.push({ x, y, vy: 40, color: this.grid.get(key)!, born: this.elapsed });
          this.grid.delete(key);
        }
        this.addScore(fallScore(dangling.size));
      }
    }

    // The missed-shot row penalty only applies on stationary boards (Level 1).
    if (!this.moving) {
      if (matched) {
        this.consecutiveMisses = 0;
      } else {
        this.consecutiveMisses++;
        if (this.consecutiveMisses >= MISSES_BEFORE_ROW) {
          this.addRow();
          this.consecutiveMisses = 0;
        }
      }
    }

    this.checkVictory();
    this.checkDanger();
  }

  private addRow(): void {
    const next = new Map<string, string>();
    for (const [key, color] of this.grid) {
      const { row, col } = parseKey(key);
      next.set(gridKey(row + 1, col), color);
    }
    const palette = this.boardColors();
    for (let col = 0; col < COLS; col++) {
      next.set(gridKey(0, col), randomFrom(palette));
    }
    this.grid = next;
    this.recomputeTrajectory();
  }

  private boardColors(): string[] {
    const colors = colorsOnBoard(this.grid);
    return colors.size > 0 ? [...colors] : levelColors(this.levelConfig);
  }

  private refillBubbles(): void {
    this.currentColor = this.nextColor;
    this.nextColor = randomFrom(this.boardColors());
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) this.highScore = this.score;
  }

  private checkVictory(): void {
    if (this.grid.size === 0) {
      this.phase = "levelcomplete";
      this.completionTime = this.elapsed;
      this.projectile = null;
    }
  }

  private checkDanger(): void {
    let lowest = -Infinity;
    for (const key of this.grid.keys()) {
      const { row, col } = parseKey(key);
      const { y } = cellCenter(row, col, this.boardOffset);
      if (y > lowest) lowest = y;
      if (y + BUBBLE_RADIUS >= DANGER_Y) {
        this.phase = "gameover";
        this.projectile = null;
        return;
      }
    }
    this.dangerNear = lowest + BUBBLE_RADIUS >= DANGER_Y - WARNING_MARGIN;
  }

  private recomputeTrajectory(): void {
    if (this.projectile) return;
    const points: Point[] = [];
    let px = SHOOTER_X;
    let py = SHOOTER_Y - BUBBLE_RADIUS;
    let vx = Math.cos(this.aimAngle) * BUBBLE_SPEED;
    let vy = Math.sin(this.aimAngle) * BUBBLE_SPEED;
    const dt = 1 / 60;
    const ceilingY = GRID_TOP + this.boardOffset;
    let guard = 0;

    while (guard++ < 900) {
      px += vx * dt;
      py += vy * dt;

      if (px - BUBBLE_RADIUS < 0) {
        px = BUBBLE_RADIUS;
        vx = Math.abs(vx);
      } else if (px + BUBBLE_RADIUS > GAME_WIDTH) {
        px = GAME_WIDTH - BUBBLE_RADIUS;
        vx = -Math.abs(vx);
      }

      if (guard % 3 === 0) points.push({ x: px, y: py });
      if (py <= ceilingY) break;

      let hit = false;
      for (const key of this.grid.keys()) {
        const { row, col } = parseKey(key);
        const c = cellCenter(row, col, this.boardOffset);
        const dx = c.x - px;
        const dy = c.y - py;
        if (dx * dx + dy * dy < (2 * BUBBLE_RADIUS) ** 2) {
          hit = true;
          break;
        }
      }
      if (hit) break;
    }

    this.trajectory = points;
  }
}