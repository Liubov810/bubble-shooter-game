import { SCORE_PER_FALL, SCORE_PER_MATCH } from "./config";

export function matchScore(count: number): number {
  return count * SCORE_PER_MATCH;
}

export function fallScore(count: number): number {
  return count * SCORE_PER_FALL;
}

const HIGH_SCORE_KEY = "bubble-blast-high-score";

export function loadHighScore(): number {
  try {
    return Number(window.localStorage.getItem(HIGH_SCORE_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(score: number): void {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch {
    // Storage unavailable — ignore.
  }
}