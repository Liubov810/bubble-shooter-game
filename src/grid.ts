import { COLS, GRID_TOP, HEX_STEP, SPACING } from "./config";

/** Grid cell -> bubble color. Key format: "row,col". */
export type Grid = Map<string, string>;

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

/** Set of colors present on the board. */
export function colorsOnBoard(grid: Grid): Set<string> {
  const colors = new Set<string>();
  for (const color of grid.values()) colors.add(color);
  return colors;
}

/** Connected group of same-colored bubbles containing (row, col). */
export function findConnected(grid: Grid, row: number, col: number): Set<string> {
  const startKey = gridKey(row, col);
  const color = grid.get(startKey);
  const result = new Set<string>();
  if (color === undefined) return result;

  const queue: string[] = [startKey];
  result.add(startKey);
  while (queue.length > 0) {
    const key = queue.pop()!;
    const { row: r, col: c } = parseKey(key);
    for (const n of neighbors(r, c)) {
      const nk = gridKey(n.row, n.col);
      if (!result.has(nk) && grid.get(nk) === color) {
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