import { describe, expect, it } from "vitest";
import { COLS, GRID_TOP, HEX_STEP, SPACING } from "./config";
import {
  cellCenter,
  findConnected,
  findDangling,
  findSnapCell,
  Grid,
  gridKey,
  neighbors,
  rowColCount,
  worldToGrid,
} from "./grid";

function makeGrid(entries: Array<[number, number, string]>): Grid {
  const grid: Grid = new Map();
  for (const [row, col, color] of entries) {
    grid.set(gridKey(row, col), color);
  }
  return grid;
}

describe("grid geometry", () => {
  it("places one fewer bubble on odd rows", () => {
    expect(rowColCount(0)).toBe(COLS);
    expect(rowColCount(1)).toBe(COLS - 1);
  });

  it("staggers odd rows to the right", () => {
    expect(cellCenter(0, 0)).toEqual({ x: SPACING * 0.5, y: GRID_TOP });
    expect(cellCenter(1, 0)).toEqual({ x: SPACING, y: GRID_TOP + HEX_STEP });
  });

  it("has six neighbours per cell", () => {
    expect(neighbors(0, 0)).toHaveLength(6);
  });

  it("round-trips worldToGrid through cellCenter", () => {
    for (const [row, col] of [
      [0, 0],
      [0, 5],
      [1, 0],
      [1, 4],
      [3, 9],
    ] as Array<[number, number]>) {
      const { x, y } = cellCenter(row, col);
      expect(worldToGrid(x, y)).toEqual({ row, col });
    }
  });

  it("finds the target cell itself when empty", () => {
    const grid = makeGrid([[0, 0, "#ff0000"]]);
    const snap = findSnapCell(grid, 0, 1, 100, 100);
    expect(snap).toEqual({ row: 0, col: 1 });
  });

  it("falls back to an empty neighbour when the cell is occupied", () => {
    const grid = makeGrid([
      [0, 0, "#ff0000"],
      [0, 1, "#00ff00"],
      [1, 0, "#0000ff"],
    ]);
    const snap = findSnapCell(grid, 0, 0, cellCenter(0, 0).x, cellCenter(0, 0).y);
    expect(grid.has(gridKey(snap.row, snap.col))).toBe(false);
  });
});

describe("connected groups", () => {
  it("detects a horizontal group of three", () => {
    const grid = makeGrid([
      [0, 0, "#ff0000"],
      [0, 1, "#ff0000"],
      [0, 2, "#ff0000"],
    ]);
    const group = findConnected(grid, 0, 1);
    expect(group.size).toBe(3);
  });

  it("does not group different colors", () => {
    const grid = makeGrid([
      [0, 0, "#ff0000"],
      [0, 1, "#00ff00"],
      [0, 2, "#ff0000"],
    ]);
    expect(findConnected(grid, 0, 0).size).toBe(1);
    expect(findConnected(grid, 0, 1).size).toBe(1);
  });
});

describe("special bubbles", () => {
  it("treats a rainbow bubble as a wildcard", () => {
    const grid = makeGrid([
      [0, 0, "#ff0000"],
      [0, 1, "sp:rainbow"],
      [0, 2, "#ff0000"],
    ]);
    expect(findConnected(grid, 0, 1).size).toBe(3);
  });

  it("does not group non-rainbow specials by color", () => {
    const grid = makeGrid([
      [0, 0, "#ff0000"],
      [0, 1, "sp:bomb"],
      [0, 2, "#ff0000"],
    ]);
    expect(findConnected(grid, 0, 0).size).toBe(1);
    expect(findConnected(grid, 0, 2).size).toBe(1);
  });
});

describe("dangling bubbles", () => {
  it("marks clusters not connected to the top row", () => {
    const grid = makeGrid([
      [0, 0, "#ff0000"],
      [1, 0, "#00ff00"],
      [2, 2, "#0000ff"],
      [3, 2, "#0000ff"],
    ]);
    const dangling = findDangling(grid);
    expect(dangling.size).toBe(2);
    expect(dangling.has(gridKey(2, 2))).toBe(true);
    expect(dangling.has(gridKey(3, 2))).toBe(true);
    expect(dangling.has(gridKey(0, 0))).toBe(false);
    expect(dangling.has(gridKey(1, 0))).toBe(false);
  });

  it("returns nothing for a board fully anchored to the top", () => {
    const grid = makeGrid([
      [0, 0, "#ff0000"],
      [0, 1, "#00ff00"],
      [1, 0, "#00ff00"],
    ]);
    expect(findDangling(grid).size).toBe(0);
  });
});