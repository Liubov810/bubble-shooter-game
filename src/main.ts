import "./style.css";
import { GAME_HEIGHT, GAME_WIDTH, MAX_LEVEL } from "./config";
import { Game, Phase } from "./game";
import { getLevelConfig } from "./levels";
import { clampLevel, loadProgress, Progress, recordCompletion, saveProgress } from "./progress";
import {
  drawBackground,
  drawDangerLine,
  drawEffects,
  drawFloatTexts,
  drawGrid,
  drawOverlay,
  drawParticles,
  drawProjectile,
  drawShooter,
  drawTrajectory,
  drawTransition,
} from "./render";
import {
  isMusicEnabled,
  isSoundEnabled,
  playGameOver,
  playVictory,
  setMusicEnabled,
  setSoundEnabled,
  startMusic,
  stopMusic,
} from "./audio";
import { installTestApi, isTestMode } from "./testApi";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas")!;
const ctx = canvas.getContext("2d")!;

function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME_WIDTH * dpr;
  canvas.height = GAME_HEIGHT * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

const game = new Game();
let progress: Progress = loadProgress();
let selectedLevel = clampLevel(progress.unlocked);

// ---- HUD ----
const scoreEl = document.getElementById("score")!;
const highEl = document.getElementById("high-score")!;
const levelEl = document.getElementById("level")!;

// ---- Controls ----
const startBtn = document.getElementById("btn-start") as HTMLButtonElement;
const pauseBtn = document.getElementById("btn-pause") as HTMLButtonElement;
const restartBtn = document.getElementById("btn-restart") as HTMLButtonElement;
const soundBtn = document.getElementById("btn-sound") as HTMLButtonElement;

// ---- Overlays ----
const menuOverlay = document.getElementById("overlay-menu")!;
const completeOverlay = document.getElementById("overlay-complete")!;
const gameoverOverlay = document.getElementById("overlay-gameover")!;
const levelGrid = document.getElementById("level-grid")!;
const completeStars = document.getElementById("complete-stars")!;
const completePoints = document.getElementById("complete-points")!;
const completeTime = document.getElementById("complete-time")!;
const nextBtn = document.getElementById("btn-next") as HTMLButtonElement;

function buildLevelGrid(): void {
  levelGrid.innerHTML = "";
  for (let i = 1; i <= MAX_LEVEL; i++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "level-cell";
    btn.textContent = String(i);
    if (i > progress.unlocked) {
      btn.disabled = true;
    } else {
      btn.addEventListener("click", () => startPlaying(i));
    }
    const stars = progress.stars[i] ?? 0;
    if (stars > 0) btn.classList.add("completed");
    if (i === selectedLevel) btn.classList.add("current");
    const span = document.createElement("span");
    span.className = "cell-stars";
    span.textContent = stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "—";
    btn.appendChild(span);
    levelGrid.appendChild(btn);
  }
}

function startPlaying(level: number): void {
  startMusic();
  game.startLevel(level, progress.scores[level] ?? 0);
  selectedLevel = level;
  hideOverlays();
}

function showMenu(): void {
  game.showMenu();
  buildLevelGrid();
  hideOverlays();
  menuOverlay.classList.remove("hidden");
  updateControls();
}

function hideOverlays(): void {
  menuOverlay.classList.add("hidden");
  completeOverlay.classList.add("hidden");
  gameoverOverlay.classList.add("hidden");
}

function starsForLevel(level: number, time: number): number {
  const target = getLevelConfig(level).targetTime;
  if (time <= target) return 3;
  if (time <= target * 2) return 2;
  return 1;
}

function handleCompletion(): void {
  const level = game.level;
  const time = Math.round(game.completionTime);
  const stars = starsForLevel(level, time);

  recordCompletion(progress, level, game.score, stars, time);
  saveProgress(progress);
  buildLevelGrid();

  completeStars.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
  completePoints.textContent = String(game.score);
  completeTime.textContent = `${time}s`;
  nextBtn.hidden = level >= MAX_LEVEL;

  game.spawnVictoryConfetti();
  playVictory();

  hideOverlays();
  completeOverlay.classList.remove("hidden");
}

// ---- Buttons ----
startBtn.addEventListener("click", () => startPlaying(selectedLevel));
pauseBtn.addEventListener("click", () => {
  game.togglePause();
  updateControls();
});
restartBtn.addEventListener("click", () => startPlaying(game.level));

nextBtn.addEventListener("click", () => startPlaying(game.level + 1));
document.getElementById("btn-menu-complete")!.addEventListener("click", showMenu);
document.getElementById("btn-retry")!.addEventListener("click", () => startPlaying(game.level));
document.getElementById("btn-menu-over")!.addEventListener("click", showMenu);

const musicBtn = document.getElementById("btn-music") as HTMLButtonElement;

soundBtn.addEventListener("click", () => {
  const on = !isSoundEnabled();
  setSoundEnabled(on);
  soundBtn.setAttribute("aria-pressed", String(on));
  soundBtn.textContent = on ? "🔊 Sound" : "🔇 Muted";
});

musicBtn.addEventListener("click", () => {
  const on = !isMusicEnabled();
  setMusicEnabled(on);
  if (on) startMusic();
  else stopMusic();
  musicBtn.setAttribute("aria-pressed", String(on));
  musicBtn.textContent = on ? "🎵 Music" : "🎵 Muted";
});

const fullscreenBtn = document.getElementById("btn-fullscreen") as HTMLButtonElement;
fullscreenBtn.addEventListener("click", () => {
  if (document.fullscreenElement) {
    document.exitFullscreen?.();
  } else {
    document.documentElement.requestFullscreen?.();
  }
});

// ---- Pointer input (mouse + touch) ----
function toGameCoords(clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * GAME_WIDTH,
    y: ((clientY - rect.top) / rect.height) * GAME_HEIGHT,
  };
}

const INDICATOR_RADIUS = 34;
function isSwapZone(x: number, y: number): boolean {
  const current = { x: 58, y: GAME_HEIGHT - 40 };
  const next = { x: GAME_WIDTH - 58, y: GAME_HEIGHT - 40 };
  return (
    Math.hypot(x - current.x, y - current.y) < INDICATOR_RADIUS ||
    Math.hypot(x - next.x, y - next.y) < INDICATOR_RADIUS
  );
}

canvas.addEventListener("pointermove", (e) => {
  if (game.phase !== "playing") return;
  const { x, y } = toGameCoords(e.clientX, e.clientY);
  game.setAim(x, y);
});

canvas.addEventListener("pointerdown", (e) => {
  if (game.phase !== "playing") return;
  const { x, y } = toGameCoords(e.clientX, e.clientY);
  game.setAim(x, y);
});

canvas.addEventListener("pointerup", (e) => {
  if (game.phase !== "playing") return;
  const { x, y } = toGameCoords(e.clientX, e.clientY);
  if (isSwapZone(x, y)) {
    game.swapBubbles();
  } else {
    game.shoot();
  }
});

// ---- Game loop ----
function updateHUD(): void {
  scoreEl.textContent = String(game.score);
  highEl.textContent = String(game.highScore);
  levelEl.textContent = String(game.level);
}

function updateControls(): void {
  const phase: Phase = game.phase;
  startBtn.disabled = phase === "playing" || phase === "paused";
  pauseBtn.disabled = !(phase === "playing" || phase === "paused");
  pauseBtn.textContent = phase === "paused" ? "▶ Resume" : "⏸ Pause";

  menuOverlay.classList.toggle("hidden", phase !== "menu");
  completeOverlay.classList.toggle("hidden", phase !== "levelcomplete");
  gameoverOverlay.classList.toggle("hidden", phase !== "gameover");
}

let last = performance.now();
let prevPhase: Phase = game.phase;

function frame(now: number): void {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  // In test mode the bridge drives the game with a controlled clock, so the
  // autonomous update is disabled unless __AUTOPLAY__ is set back to true.
  if ((window as unknown as { __AUTOPLAY__?: boolean }).__AUTOPLAY__ !== false) {
    game.update(dt);
  }

  if (game.phase !== prevPhase) {
    if (game.phase === "levelcomplete") handleCompletion();
    else if (game.phase === "gameover") playGameOver();
    prevPhase = game.phase;
  }

  drawBackground(ctx, now);
  drawDangerLine(ctx, game.dangerNear, now);
  drawGrid(ctx, game.grid, game.boardOffset, now);
  drawEffects(ctx, game.elapsed, game.pops, game.falls, game.impacts);
  drawParticles(ctx, game.particles);
  drawFloatTexts(ctx, game.elapsed, game.floatTexts);
  drawTrajectory(ctx, game.trajectory);
  if (game.projectile) {
    drawProjectile(ctx, game.projectile, game.trail, game.currentColor, game.currentType);
  }
  drawShooter(
    ctx,
    now,
    game.currentColor,
    game.nextColor,
    game.currentType,
    game.nextType,
    game.aimAngle,
    game.recoilOffset,
    !game.projectile,
  );
  drawOverlay(ctx, game.phase);
  drawTransition(ctx, game.fade);

  updateHUD();
  updateControls();

  requestAnimationFrame(frame);
}

buildLevelGrid();
showMenu();
requestAnimationFrame(frame);

if (isTestMode()) {
  installTestApi({ game, getProgress: () => progress });
}