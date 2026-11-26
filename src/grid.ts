import { COLS, GRID_TOP, HEX_STEP, SPACING } from "./config";

/** Grid cell -> bubble value. Key format: "row,col".
 *  A normal bubble stores its hex color (e.g. "#ff5f6d").
 *  A special bubble stores a token: "sp:rainbow" | "sp:bomb" | "sp:fire" | "sp:freeze". */
export type Grid = Map<string, string>;

export type BubbleType = "normal" | "rainbow" | "bomb" | "fire" | "freeze";

export const SPECIAL_RAINBOW = "sp:rainbow";
export const SPECIAL_BOMB = "sp:bomb";
export const SPECIAL_FIRE = "sp:fire";
export const SPECIAL_FREEZE = "sp:freeze";

export function isColorValue(v: string): boolean {
  return v.startsWith("#");
}

export function decodeValue(v: string): { color: string; type: BubbleType } {
  if (v === SPECIAL_RAINBOW) return { color: "#ffffff", type: "rainbow" };
  if (v === SPECIAL_BOMB) return { color: "#ff4d4d", type: "bomb" };
  if (v === SPECIAL_FIRE) return { color: "#ff9d3c", type: "fire" };
  if (v === SPECIAL_FREEZE) return { color: "#7fd4ff", type: "freeze" };
  return { color: v, type: "normal" };
}

export function gridKey(row: number, col: number): string {
  return `${row},${col}`;
}

export interface Cell {
  row: number;
  col: number;
}

export function parseKey(key: string): Cell {
  const comma = key.indexOf(",");
  return { row: Number(key.slice(0, comma)), col: Number(key.slice(comma + 1)) };
}

/** Number of bubbles on a given row (odd rows hold one fewer). */
export function rowColCount(row: number): number {
  return row % 2 === 1 ? COLS - 1 : COLS;
}

/** World-space center of a grid cell. `offset` shifts the whole board down (px). */
export function cellCenter(
  row: number,
  col: number,
  offset = 0,
): { x: number; y: number } {
  const x = row % 2 === 1 ? SPACING * (col + 1) : SPACING * (col + 0.5);
  const y = GRID_TOP + row * HEX_STEP + offset;
  return { x, y };
}

/** Six neighbours of a cell in the staggered hex grid. */
export function neighbors(row: number, col: number): Cell[] {
  if (row % 2 === 0) {
    return [
      { row: row - 1, col: col - 1 },
      { row: row - 1, col },
      { row, col: col - 1 },
      { row, col: col + 1 },
      { row: row + 1, col: col - 1 },
      { row: row + 1, col },
    ];
  }
  return [
    { row: row - 1, col },
    { row: row - 1, col: col + 1 },
    { row, col: col - 1 },
    { row, col: col + 1 },
    { row: row + 1, col },
    { row: row + 1, col: col + 1 },
  ];
}

const MAX_ROW = 40;

/** Nearest valid grid cell for a world position. `offset` compensates board descent. */
export function worldToGrid(x: number, y: number, offset = 0): Cell {
  let row = Math.round((y - offset - GRID_TOP) / HEX_STEP);
  row = Math.max(0, Math.min(row, MAX_ROW));
  const base = row % 2 === 1 ? SPACING : SPACING * 0.5;
  let col = Math.round((x - base) / SPACING);
  col = Math.max(0, Math.min(col, rowColCount(row) - 1));
  return { row, col };
}

/** Find an empty cell to snap into, preferring the target cell then nearest empty neighbour. */
export function findSnapCell(
  grid: Grid,
  row: number,
  col: number,
  px: number,
  py: number,
  offset = 0,
): Cell {
  if (!grid.has(gridKey(row, col))) {
    return { row, col };
  }
  const options = neighbors(row, col).filter((c) => !grid.has(gridKey(c.row, c.col)));
  options.sort((a, b) => {
    const ca = cellCenter(a.row, a.col, offset);
    const cb = cellCenter(b.row, b.col, offset);
    return dist2(ca.x, ca.y, px, py) - dist2(cb.x, cb.y, px, py);
  });
  return options[0] ?? { row, col };
}

function dist2(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return dx * dx + dy * dy;
}

/** Set of normal colors present on the board. */
export function colorsOnBoard(grid: Grid): Set<string> {
  const colors = new Set<string>();
  for (const v of grid.values()) if (isColorValue(v)) colors.add(v);
  return colors;
}

/**
 * Connected group of same-colored bubbles containing (row, col).
 * Rainbow bubbles act as wildcards (match any color). Other special bubbles do
 * not join color groups.
 */
export function findConnected(grid: Grid, row: number, col: number): Set<string> {
  const startKey = gridKey(row, col);
  const seed = grid.get(startKey);
  const result = new Set<string>();
  if (seed === undefined) return result;

  let target: string | null = null;
  if (isColorValue(seed)) {
    target = seed;
  } else if (seed === SPECIAL_RAINBOW) {
    for (const n of neighbors(row, col)) {
      const v = grid.get(gridKey(n.row, n.col));
      if (v !== undefined && isColorValue(v)) {
        target = v;
        break;
      }
    }
  }

  if (target === null) {
    result.add(startKey);
    return result;
  }

  const queue: string[] = [startKey];
  result.add(startKey);
  while (queue.length > 0) {
    const key = queue.pop()!;
    const { row: r, col: c } = parseKey(key);
    for (const n of neighbors(r, c)) {
      const nk = gridKey(n.row, n.col);
      if (result.has(nk)) continue;
      const v = grid.get(nk);
      const joins = v === SPECIAL_RAINBOW || (v !== undefined && isColorValue(v) && v === target);
      if (joins) {
        result.add(nk);
        queue.push(nk);
      }
    }
  }
  return result;
}

/** Bubbles not connected (through any occupied neighbour) to the top row. */
export function findDangling(grid: Grid): Set<string> {
  const reached = new Set<string>();
  const queue: string[] = [];

  for (const key of grid.keys()) {
    const { row } = parseKey(key);
    if (row === 0 && !reached.has(key)) {
      reached.add(key);
      queue.push(key);
    }
  }

  while (queue.length > 0) {
    const key = queue.pop()!;
    const { row: r, col: c } = parseKey(key);
    for (const n of neighbors(r, c)) {
      const nk = gridKey(n.row, n.col);
      if (!reached.has(nk) && grid.has(nk)) {
        reached.add(nk);
        queue.push(nk);
      }
    }
  }

  const dangling = new Set<string>();
  for (const key of grid.keys()) {
    if (!reached.has(key)) dangling.add(key);
  }
  return dangling;
}