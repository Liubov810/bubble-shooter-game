export const GAME_WIDTH = 560;
export const GAME_HEIGHT = 800;

export const BUBBLE_RADIUS = 20;
/** Distance between adjacent bubble centers on a row. */
export const SPACING = BUBBLE_RADIUS * 2;
/** Vertical distance between two staggered rows. */
export const HEX_STEP = SPACING * (Math.sqrt(3) / 2);
/** Number of bubbles on an even (full) row. */
export const COLS = Math.round(GAME_WIDTH / SPACING);

export const INITIAL_ROWS = 5;
export const GRID_TOP = 44;

export const SHOOTER_X = GAME_WIDTH / 2;
export const SHOOTER_Y = 680;
export const DANGER_Y = 620;

export const BUBBLE_SPEED = 500; // px per second
export const MAX_FLIGHT_SECONDS = 3;

export const MIN_MATCH = 3;
export const MISSES_BEFORE_ROW = 5;

// ---- Levels ----
export const MAX_LEVEL = 20;
export const SPEED_INTERVAL = 30; // seconds between +speedStep increments
export const SPEED_STEP = 0.03; // +3% per interval (gentle, fair)
export const SPEED_CAP_FACTOR = 1.3; // max board speed = initialSpeed * factor
export const WARNING_MARGIN = 70; // px above danger line that triggers the warning
export const STAR_TARGET_L1 = 55; // seconds for 3 stars on the tutorial tier

// ---- Animation timing (seconds) ----
export const TRAIL_LENGTH = 12;
export const GRAVITY = 900;
export const POP_DURATION = 0.28;
export const FALL_DURATION = 0.9;
export const IMPACT_DURATION = 0.25;
export const RECOIL_DURATION = 0.22;
export const RECOIL_MAX_OFFSET = 8;

export const SCORE_PER_MATCH = 10;
export const SCORE_PER_FALL = 20;

// ---- Special bubbles ----
export const FREEZE_SECONDS = 5;
export const FREEZE_BONUS = 50;
export const BOMB_RADIUS = 95; // px blast radius
export const COMBO_STEPS = [3, 5, 8, 12]; // combo counts that trigger a message
export const COMBO_MESSAGES = ["Nice!", "Amazing!", "Perfect!", "Super Combo!"];
export const FADE_SPEED = 2.5; // screen fade-in per second after starting a level

export const BUBBLE_COLORS: readonly string[] = [
  "#ff5f6d",
  "#ffa14e",
  "#ffd24e",
  "#3ddc9b",
  "#42a5ff",
  "#b46bff",
  "#ff5fb3",
];