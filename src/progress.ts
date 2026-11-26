import { MAX_LEVEL } from "./config";

export interface Progress {
  unlocked: number; // highest unlocked level (1..MAX_LEVEL)
  scores: Record<string, number>;
  stars: Record<string, number>;
  times: Record<string, number>;
}

const STORAGE_KEY = "bubble-blast-progress-v1";

export function defaultProgress(): Progress {
  return { unlocked: 1, scores: {}, stars: {}, times: {} };
}

export function loadProgress(): Progress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw) as Partial<Progress>;
    const base = defaultProgress();
    base.unlocked = clampLevel(Number(parsed.unlocked) || 1);
    base.scores = parsed.scores ?? {};
    base.stars = parsed.stars ?? {};
    base.times = parsed.times ?? {};
    return base;
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress: Progress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage unavailable — ignore.
  }
}

export function clampLevel(level: number): number {
  return Math.min(MAX_LEVEL, Math.max(1, Math.floor(level) || 1));
}

/** Record a completed level, keeping the best score/stars/time and unlocking the next. */
export function recordCompletion(
  progress: Progress,
  level: number,
  score: number,
  stars: number,
  time: number,
): void {
  progress.scores[level] = Math.max(progress.scores[level] ?? 0, score);
  progress.stars[level] = Math.max(progress.stars[level] ?? 0, stars);
  progress.times[level] = Math.min(progress.times[level] ?? time, time);
  if (level < MAX_LEVEL) progress.unlocked = Math.max(progress.unlocked, level + 1);
}