/** Shared test data and constants mirroring the game configuration. */

export const COLORS = {
  RED: "#ff5f6d",
  ORANGE: "#ffa14e",
  YELLOW: "#ffd24e",
  GREEN: "#3ddc9b",
  BLUE: "#42a5ff",
  PURPLE: "#b46bff",
  PINK: "#ff5fb3",
} as const;

export const SPECIAL = {
  RAINBOW: "sp:rainbow",
  BOMB: "sp:bomb",
  FIRE: "sp:fire",
  FREEZE: "sp:freeze",
} as const;

export const PHASE = {
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  GAMEOVER: "gameover",
  LEVEL_COMPLETE: "levelcomplete",
} as const;

/** Default (fixed) shooter aim that points straight up. */
export const AIM_UP = { x: 280, y: 10 } as const;

export const SCORE = {
  PER_MATCH: 10,
  PER_FALL: 20,
  FREEZE_BONUS: 50,
} as const;

export const LEVEL_TIERS = {
  L1: { colors: 3, rows: 4, stationary: true, specialChance: 0 },
  L2: { targetSurvival: 300 },
  L3: { targetSurvival: 240 },
  L4: { targetSurvival: 180 },
  L6: { targetSurvival: 120 },
  L11: { targetSurvival: 90 },
  L16: { targetSurvival: 60 },
} as const;