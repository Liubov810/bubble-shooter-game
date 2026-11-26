import { describe, expect, it } from "vitest";
import { SCORE_PER_FALL, SCORE_PER_MATCH } from "./config";
import { fallScore, matchScore } from "./scoring";

describe("scoring", () => {
  it("awards 10 points per matched bubble", () => {
    expect(matchScore(3)).toBe(3 * SCORE_PER_MATCH);
    expect(matchScore(5)).toBe(5 * SCORE_PER_MATCH);
  });

  it("awards 20 points per falling bubble", () => {
    expect(fallScore(2)).toBe(2 * SCORE_PER_FALL);
    expect(fallScore(7)).toBe(7 * SCORE_PER_FALL);
  });

  it("awards zero for an empty removal", () => {
    expect(matchScore(0)).toBe(0);
    expect(fallScore(0)).toBe(0);
  });
});