import {
  BOMB_RADIUS,
  BUBBLE_RADIUS,
  BUBBLE_SPEED,
  COLS,
  COMBO_MESSAGES,
  COMBO_STEPS,
  DANGER_Y,
  FADE_SPEED,
  FALL_DURATION,
  FREEZE_BONUS,
  FREEZE_SECONDS,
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
  BubbleType,
  cellCenter,
  colorsOnBoard,
  decodeValue,
  findConnected,
  findDangling,
  findSnapCell,
  Grid,
  gridKey,
  parseKey,
  worldToGrid,
} from "./grid";
import { buildInitialGrid, getLevelConfig, LevelConfig, levelColors, rollSpecial } from "./levels";
import { bounceWall, Projectile, stepProjectile } from "./physics";
import { fallScore, matchScore } from "./scoring";
import { playBounce, playCombo, playExplosion, playFreeze, playPop, playShot } from "./audio";

export type Phase = "menu" | "playing" | "paused" | "gameover" | "levelcomplete";

export interface Point {
  x: number;
  y: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  born: number;
  life: number;
  big: boolean;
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

function dist2(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return dx * dx + dy * dy;
}

export class Game {
  grid: Grid = new Map();
  phase: Phase = "menu";
  score = 0;
  highScore = 0;
  level = 1;
  levelConfig: LevelConfig = getLevelConfig(1);

  currentValue: string = "#ff5f6d";
  nextValue: string = "#ffa14e";
  aimAngle = -Math.PI / 2;

  projectile: Projectile & { value: string; type: BubbleType } | null = null;
  trajectory: Point[] = [];
  trail: Point[] = [];

  pops: PopEffect[] = [];
  falls: FallEffect[] = [];
  impacts: ImpactEffect[] = [];
  particles: Particle[] = [];
  floatTexts: FloatText[] = [];

  /** Seconds elapsed since the current level began. */
  elapsed = 0;
  recoil = 0;
  boardOffset = 0;
  dangerNear = false;
  completionTime = 0;
  combo = 0;
  freezeTimer = 0;
  fade = 1;

  private consecutiveMisses = 0;
  private flightTime = 0;

  get moving(): boolean {
    return this.levelConfig.initialSpeed > 0;
  }

  get boardActive(): boolean {
    return this.moving && this.freezeTimer <= 0;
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

  get currentColor(): string {
    return decodeValue(this.currentValue).color;
  }
  get currentType(): BubbleType {
    return decodeValue(this.currentValue).type;
  }
  get nextColor(): string {
    return decodeValue(this.nextValue).color;
  }
  get nextType(): BubbleType {
    return decodeValue(this.nextValue).type;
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
    this.particles = [];
    this.floatTexts = [];
    this.elapsed = 0;
    this.recoil = 0;
    this.boardOffset = 0;
    this.dangerNear = false;
    this.completionTime = 0;
    this.combo = 0;
    this.freezeTimer = 0;
    this.fade = 1;
    this.aimAngle = -Math.PI / 2;

    this.currentValue = this.rollNextValue();
    this.nextValue = this.rollNextValue();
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
    [this.currentValue, this.nextValue] = [this.nextValue, this.currentValue];
  }

  setAim(x: number, y: number): void {
    const dx = x - SHOOTER_X;
    const dy = y - (SHOOTER_Y - BUBBLE_RADIUS);
    const angle = Math.atan2(dy, dx);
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
      value: this.currentValue,
      type: this.currentType,
    };
    this.flightTime = 0;
    this.trail = [];
    this.recoil = RECOIL_DURATION;
    this.trajectory = [];
    playShot();
    return true;
  }

  update(dt: number): void {
    if (this.phase !== "playing") return;

    this.elapsed += dt;
    this.advanceAnimations(dt);

    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    if (this.boardActive) this.boardOffset += this.currentSpeed * dt;
    if (this.fade > 0) this.fade = Math.max(0, this.fade - dt * FADE_SPEED);

    if (this.projectile) {
      if (this.projectile.type === "fire") {
        this.updateFire(dt);
      } else {
        stepProjectile(this.projectile, dt);
        if (bounceWall(this.projectile)) playBounce();
        this.flightTime += dt;
        this.trail.push({ x: this.projectile.x, y: this.projectile.y });
        if (this.trail.length > TRAIL_LENGTH) this.trail.shift();
        if (this.flightTime > MAX_FLIGHT_SECONDS) this.snapProjectile();
        else if (this.shouldSnap(this.projectile)) this.snapProjectile();
      }
    } else {
      this.recomputeTrajectory();
    }

    this.checkDanger();
  }

  private updateFire(dt: number): void {
    const p = this.projectile!;
    stepProjectile(p, dt);
    if (bounceWall(p)) playBounce();
    this.flightTime += dt;
    this.trail.push({ x: p.x, y: p.y });
    if (this.trail.length > TRAIL_LENGTH) this.trail.shift();

    let destroyed = 0;
    for (const key of [...this.grid.keys()]) {
      const { row, col } = parseKey(key);
      const c = cellCenter(row, col, this.boardOffset);
      if (dist2(c.x, c.y, p.x, p.y) < (2 * BUBBLE_RADIUS) ** 2) {
        const v = this.grid.get(key)!;
        this.pops.push({ x: c.x, y: c.y, color: decodeValue(v).color, born: this.elapsed });
        this.spawnPopParticles(c.x, c.y, decodeValue(v).color, 5);
        this.grid.delete(key);
        destroyed++;
      }
    }
    if (destroyed > 0) {
      this.addScore(fallScore(destroyed));
      this.combo++;
      playExplosion();
    }

    if (p.y < -BUBBLE_RADIUS * 2 || this.flightTime > MAX_FLIGHT_SECONDS) {
      this.projectile = null;
      this.trail = [];
      const dangling = findDangling(this.grid);
      if (dangling.size > 0) {
        for (const key of dangling) {
          const { row: r, col: c } = parseKey(key);
          const pos = cellCenter(r, c, this.boardOffset);
          const v = this.grid.get(key)!;
          this.falls.push({ x: pos.x, y: pos.y, vy: 40, color: decodeValue(v).color, born: this.elapsed });
          this.grid.delete(key);
        }
        this.addScore(fallScore(dangling.size));
      }
      this.checkVictory();
      this.refillBubbles();
      this.recomputeTrajectory();
    }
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

    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    this.floatTexts = this.floatTexts.filter((f) => this.elapsed - f.born < f.life);

    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt);
  }

  private shouldSnap(p: Projectile): boolean {
    if (p.y <= GRID_TOP + this.boardOffset) return true;
    for (const key of this.grid.keys()) {
      const { row, col } = parseKey(key);
      const c = cellCenter(row, col, this.boardOffset);
      if (dist2(c.x, c.y, p.x, p.y) < (2 * BUBBLE_RADIUS) ** 2) return true;
    }
    return false;
  }

  private snapProjectile(): void {
    const p = this.projectile!;
    const { row, col } = worldToGrid(p.x, p.y, this.boardOffset);
    const snap = findSnapCell(this.grid, row, col, p.x, p.y, this.boardOffset);
    const { x, y } = cellCenter(snap.row, snap.col, this.boardOffset);
    this.impacts.push({ x, y, color: this.currentColor, born: this.elapsed });
    this.grid.set(gridKey(snap.row, snap.col), p.value);
    this.projectile = null;
    this.trail = [];
    this.resolvePlacement(snap.row, snap.col, p.value);
    this.refillBubbles();
    this.recomputeTrajectory();
  }

  private resolvePlacement(row: number, col: number, value: string): void {
    const type = decodeValue(value).type;
    let cleared = false;
    let points = 0;
    let clearedCount = 0;

    if (type === "bomb") {
      const { x, y } = cellCenter(row, col, this.boardOffset);
      for (const key of [...this.grid.keys()]) {
        const { row: r, col: c } = parseKey(key);
        const pos = cellCenter(r, c, this.boardOffset);
        if (dist2(pos.x, pos.y, x, y) <= BOMB_RADIUS ** 2) {
          const v = this.grid.get(key)!;
          this.pops.push({ x: pos.x, y: pos.y, color: decodeValue(v).color, born: this.elapsed });
          this.spawnPopParticles(pos.x, pos.y, decodeValue(v).color, 6);
          this.grid.delete(key);
          clearedCount++;
        }
      }
      cleared = clearedCount >= 1;
      points = clearedCount * 10;
      playExplosion();
    } else if (type === "freeze") {
      this.grid.delete(gridKey(row, col));
      this.freezeTimer = FREEZE_SECONDS;
      const { x, y } = cellCenter(row, col, this.boardOffset);
      this.floatTexts.push({ x, y: y - 20, text: "FREEZE!", color: "#7fd4ff", born: this.elapsed, life: 1.4, big: true });
      this.spawnFreezeParticles(x, y);
      cleared = true;
      points = FREEZE_BONUS;
      playFreeze();
    } else {
      const group = findConnected(this.grid, row, col);
      if (group.size >= MIN_MATCH) {
        cleared = true;
        for (const key of group) {
          const { row: r, col: c } = parseKey(key);
          const pos = cellCenter(r, c, this.boardOffset);
          const v = this.grid.get(key)!;
          this.pops.push({ x: pos.x, y: pos.y, color: decodeValue(v).color, born: this.elapsed });
          this.spawnPopParticles(pos.x, pos.y, decodeValue(v).color, 6);
          this.grid.delete(key);
          clearedCount++;
        }
        points = matchScore(clearedCount);
        playPop();

        const dangling = findDangling(this.grid);
        if (dangling.size > 0) {
          for (const key of dangling) {
            const { row: r, col: c } = parseKey(key);
            const pos = cellCenter(r, c, this.boardOffset);
            const v = this.grid.get(key)!;
            this.falls.push({ x: pos.x, y: pos.y, vy: 40, color: decodeValue(v).color, born: this.elapsed });
            this.grid.delete(key);
            clearedCount++;
          }
          points += fallScore(dangling.size);
        }
      }
    }

    if (cleared) {
      this.combo++;
      const mult = this.combo;
      this.addScore(points * mult);
      const pos = cellCenter(row, col, this.boardOffset);
      this.floatTexts.push({
        x: pos.x,
        y: pos.y - BUBBLE_RADIUS - 6,
        text: `+${points * mult}`,
        color: "#ffffff",
        born: this.elapsed,
        life: 1.1,
        big: false,
      });
      this.maybeComboMessage();
    } else {
      this.combo = 0;
    }

    if (!this.moving) {
      if (cleared) {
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

  private maybeComboMessage(): void {
    const idx = COMBO_STEPS.indexOf(this.combo);
    if (idx < 0) return;
    const msg = COMBO_MESSAGES[idx];
    const y = GAME_HEIGHT * 0.36;
    this.floatTexts.push({ x: SHOOTER_X, y, text: msg, color: "#ffd24e", born: this.elapsed, life: 1.6, big: true });
    this.spawnConfetti(SHOOTER_X, y);
    playCombo(idx);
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

  private rollNextValue(): string {
    const special = rollSpecial(this.levelConfig);
    if (special) return special;
    return randomFrom(this.boardColors());
  }

  private refillBubbles(): void {
    this.currentValue = this.nextValue;
    this.nextValue = this.rollNextValue();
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

  private spawnPopParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8,
        size: 2 + Math.random() * 3,
        color,
        gravity: 500,
      });
    }
  }

  private spawnFreezeParticles(x: number, y: number): void {
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2;
      const speed = 120 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        size: 2 + Math.random() * 2,
        color: "#7fd4ff",
        gravity: 60,
      });
    }
  }

  private spawnConfetti(x: number, y: number): void {
    const colors = ["#ffd24e", "#ff5f6d", "#3ddc9b", "#42a5ff", "#ff5fb3"];
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 120 + Math.random() * 220;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.7 + Math.random() * 0.5,
        maxLife: 1.2,
        size: 2 + Math.random() * 3,
        color: randomFrom(colors),
        gravity: 420,
      });
    }
  }

  /** Spawn a burst of celebration particles (used on victory). */
  spawnVictoryConfetti(): void {
    for (let i = 0; i < 60; i++) {
      this.particles.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * GAME_HEIGHT * 0.5,
        vx: (Math.random() - 0.5) * 160,
        vy: -Math.random() * 220,
        life: 1.2 + Math.random() * 1.2,
        maxLife: 2.4,
        size: 2 + Math.random() * 4,
        color: randomFrom(["#ffd24e", "#ff5f6d", "#3ddc9b", "#42a5ff", "#ff5fb3", "#ffffff"]),
        gravity: 220,
      });
    }
  }

  // ---- Test-only helpers (used by the Playwright test bridge; not part of gameplay) ----
  testResolveAt(row: number, col: number, value: string): void {
    this.grid.set(gridKey(row, col), value);
    this.resolvePlacement(row, col, value);
  }

  testCompleteLevel(): void {
    this.grid = new Map();
    this.checkVictory();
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
        if (dist2(c.x, c.y, px, py) < (2 * BUBBLE_RADIUS) ** 2) {
          hit = true;
          break;
        }
      }
      if (hit) break;
    }

    this.trajectory = points;
  }
}