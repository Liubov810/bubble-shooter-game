import {
  BUBBLE_COLORS,
  BUBBLE_RADIUS,
  DANGER_Y,
  GRID_TOP,
  HEX_STEP,
  MAX_LEVEL,
  SPEED_CAP_FACTOR,
  SPEED_INTERVAL,
  SPEED_STEP,
} from "./config";
import {
  Grid,
  gridKey,
  rowColCount,
  SPECIAL_BOMB,
  SPECIAL_FIRE,
  SPECIAL_FREEZE,
  SPECIAL_RAINBOW,
} from "./grid";

export interface LevelConfig {
  level: number;
  colors: number;
  rows: number;
  initialSpeed: number; // px per second of board descent (0 = stationary)
  speedStep: number;
  speedInterval: number;
  maxSpeed: number;
  density: number; // fill probability for the seeded generator
  targetTime: number; // target idle survival seconds (used to derive speed)
  specialChance: number; // probability a queued bubble is a special bonus
}

/** Distance the lowest starting bubble can travel before reaching the danger line. */
export function survivalDistance(rows: number): number {
  const startCenter = GRID_TOP + (rows - 1) * HEX_STEP;
  return DANGER_Y - BUBBLE_RADIUS - startCenter;
}

/** Deterministic PRNG so each level always builds the same unique arrangement. */
function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getLevelConfig(level: number): LevelConfig {
  const n = Math.min(Math.max(1, Math.floor(level)), MAX_LEVEL);

  let colors: number;
  let rows: number;
  let density: number;
  let targetTime: number;
  let specialChance: number;

  if (n === 1) {
    colors = 3;
    rows = 4;
    density = 1;
    targetTime = 0; // stationary tutorial
    specialChance = 0;
  } else if (n <= 3) {
    colors = 4;
    rows = 5;
    density = 1;
    targetTime = n === 2 ? 300 : 240;
    specialChance = 0;
  } else if (n <= 5) {
    colors = 4 + (n - 4);
    rows = 5;
    density = 0.97;
    targetTime = 180;
    specialChance = 0.12;
  } else if (n <= 10) {
    colors = 5;
    rows = 6;
    density = 0.95;
    targetTime = 120;
    specialChance = 0.2;
  } else if (n <= 15) {
    colors = 6;
    rows = n >= 13 ? 7 : 6;
    density = 0.9;
    targetTime = 90;
    specialChance = 0.3;
  } else {
    colors = n >= 17 ? 7 : 6;
    rows = n >= 20 ? 8 : 7;
    density = 0.85;
    targetTime = 60;
    specialChance = 0.4;
  }

  const initialSpeed = n === 1 ? 0 : survivalDistance(rows) / targetTime;

  return {
    level: n,
    colors,
    rows,
    initialSpeed,
    speedStep: SPEED_STEP,
    speedInterval: SPEED_INTERVAL,
    maxSpeed: initialSpeed * SPEED_CAP_FACTOR,
    density,
    targetTime,
    specialChance,
  };
}

/** Roll a special bubble token, or null if the roll fails. Higher tiers unlock rarer types. */
export function rollSpecial(cfg: LevelConfig): string | null {
  if (Math.random() >= cfg.specialChance) return null;
  const pool: string[] = [SPECIAL_RAINBOW, SPECIAL_FREEZE];
  if (cfg.level >= 6) pool.push(SPECIAL_BOMB);
  if (cfg.level >= 11) pool.push(SPECIAL_FIRE);
  // Rainbow/freeze are a bit more common.
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
}

/** Build the initial bubble arrangement for a level (deterministic per level). */
export function buildInitialGrid(cfg: LevelConfig): Grid {
  const rng = mulberry32(cfg.level * 1000 + 7);
  const palette = BUBBLE_COLORS.slice(0, cfg.colors);
  const grid: Grid = new Map();

  for (let row = 0; row < cfg.rows; row++) {
    const count = rowColCount(row);
    for (let col = 0; col < count; col++) {
      if (cfg.density >= 1 || rng() < cfg.density) {
        grid.set(gridKey(row, col), palette[Math.floor(rng() * palette.length)]);
      }
    }
  }
  return grid;
}

/** Colors available for the shooter on a given level. */
export function levelColors(cfg: LevelConfig): string[] {
  return BUBBLE_COLORS.slice(0, cfg.colors);
}