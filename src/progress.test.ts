import { beforeEach, describe, expect, it } from "vitest";
import { defaultProgress, loadProgress, recordCompletion, saveProgress } from "./progress";

function makeStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
}

beforeEach(() => {
  (globalThis as unknown as { window: unknown }).window = { localStorage: makeStorage() };
});

describe("progress", () => {
  it("unlocks the next level on completion", () => {
    const p = defaultProgress();
    recordCompletion(p, 1, 100, 3, 20);
    expect(p.unlocked).toBe(2);
    expect(p.scores[1]).toBe(100);
    expect(p.stars[1]).toBe(3);
    expect(p.times[1]).toBe(20);
  });

  it("keeps the best score, stars and time", () => {
    const p = defaultProgress();
    recordCompletion(p, 1, 100, 3, 20);
    recordCompletion(p, 1, 80, 2, 30);
    expect(p.scores[1]).toBe(100);
    expect(p.stars[1]).toBe(3);
    expect(p.times[1]).toBe(20);
  });

  it("does not unlock beyond the last level", () => {
    const p = defaultProgress();
    p.unlocked = 20;
    recordCompletion(p, 20, 50, 1, 40);
    expect(p.unlocked).toBe(20);
  });

  it("round-trips through localStorage", () => {
    const p = defaultProgress();
    recordCompletion(p, 1, 120, 3, 15);
    saveProgress(p);
    const loaded = loadProgress();
    expect(loaded.unlocked).toBe(2);
    expect(loaded.scores[1]).toBe(120);
    expect(loaded.stars[1]).toBe(3);
  });
});