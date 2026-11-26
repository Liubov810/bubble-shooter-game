import type { GamePage, GameState } from "./pages/gamePage.ts";

/**
 * Drive the game with a controlled clock until the phase leaves `playing` or
 * frames run out. Frames are advanced in batches inside the page to keep the
 * number of round-trips low.
 */
export async function stepUntilPhase(
  game: GamePage,
  dt: number,
  maxFrames: number,
  exitPhases: string[] = ["gameover", "levelcomplete"],
): Promise<GameState> {
  let state: GameState = await game.getState();
  let frames = 0;
  const chunk = 60;
  while (state.phase === "playing" && frames < maxFrames) {
    const step = Math.min(chunk, maxFrames - frames);
    await game.updateN(dt, step);
    frames += step;
    state = await game.getState();
    if (exitPhases.includes(state.phase)) break;
  }
  return state;
}

/** Measure idle survival (seconds) from the start of a level until game over. */
export async function idleSurvival(game: GamePage, level: number): Promise<number> {
  await game.startLevel(level);
  const state = await stepUntilPhase(game, 0.5, 4000);
  return state.elapsed;
}

/** Fire the current bubble straight up and step frames until it snaps. */
export async function shootAndSnap(game: GamePage, maxFrames = 600): Promise<GameState> {
  await game.setAim(280, 10); // straight up
  await game.shoot();
  let state: GameState = await game.getState();
  let frames = 0;
  const chunk = 30;
  while (state.projectile && frames < maxFrames) {
    const step = Math.min(chunk, maxFrames - frames);
    await game.updateN(1 / 60, step);
    frames += step;
    state = await game.getState();
  }
  return state;
}