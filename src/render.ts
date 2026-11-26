import {
  BUBBLE_RADIUS,
  DANGER_Y,
  FALL_DURATION,
  GAME_HEIGHT,
  GAME_WIDTH,
  IMPACT_DURATION,
  POP_DURATION,
  SHOOTER_X,
  SHOOTER_Y,
} from "./config";
import { BubbleType, cellCenter, decodeValue, Grid, parseKey } from "./grid";
import type { FallEffect, FloatText, ImpactEffect, Particle, Phase, Point, PopEffect } from "./game";
import type { Projectile } from "./physics";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Lighten (positive) or darken (negative) a #rrggbb color. */
function shade(hex: string, percent: number): string {
  const num = parseInt(hex.slice(1), 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  const factor = 1 + percent / 100;
  const sr = clamp(Math.round(r * factor), 0, 255);
  const sg = clamp(Math.round(g * factor), 0, 255);
  const sb = clamp(Math.round(b * factor), 0, 255);
  return `rgb(${sr}, ${sg}, ${sb})`;
}

/** Convert a #rrggbb color to an rgba() string with the given alpha. */
function withAlpha(hex: string, alpha: number): string {
  const num = parseInt(hex.slice(1), 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Draw a glossy, three-dimensional bubble. */
export function drawGlossyBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  grad.addColorStop(0, shade(color, 55));
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, shade(color, -38));

  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = shade(color, -30);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Main specular highlight.
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.42, r * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.fill();

  // Small bright dot.
  ctx.beginPath();
  ctx.arc(x - r * 0.44, y - r * 0.58, r * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fill();

  ctx.restore();
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

const STARS: Star[] = Array.from({ length: 42 }, (_, i) => ({
  x: (i * 37.7) % GAME_WIDTH,
  y: (i * 61.3) % (GAME_HEIGHT * 0.85),
  r: 0.6 + ((i * 13) % 10) / 10,
  phase: (i * 1.7) % (Math.PI * 2),
  speed: 0.0009 + ((i % 5) / 10) * 0.0008,
}));

/** Fill the purple-to-blue gradient background with drifting glows and twinkles. */
export function drawBackground(ctx: CanvasRenderingContext2D, time: number): void {
  const bg = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  bg.addColorStop(0, "#3a1d78");
  bg.addColorStop(0.5, "#5b2a9d");
  bg.addColorStop(1, "#2b3fa8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  const orbs = [
    { fx: 0.2, fy: 0.15, r: 160, color: "#ff5fb3", dx: 0.0004, dy: 0.0003 },
    { fx: 0.85, fy: 0.3, r: 190, color: "#9a6bff", dx: -0.0003, dy: 0.0004 },
    { fx: 0.5, fy: 0.75, r: 150, color: "#42a5ff", dx: 0.0003, dy: -0.0003 },
  ];

  for (const orb of orbs) {
    const x = GAME_WIDTH * orb.fx + Math.sin(time * orb.dx * 1000) * 30;
    const y = GAME_HEIGHT * orb.fy + Math.cos(time * orb.dy * 1000) * 20;
    const g = ctx.createRadialGradient(x, y, 0, x, y, orb.r);
    g.addColorStop(0, withAlpha(orb.color, 0.28));
    g.addColorStop(1, withAlpha(orb.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  ctx.save();
  for (const star of STARS) {
    const a = 0.2 + 0.6 * Math.abs(Math.sin(time * star.speed * 1000 + star.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw the bubbles currently on the board (shifted down by `offset` px). */
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  grid: Grid,
  offset: number,
  time: number,
): void {
  for (const key of grid.keys()) {
    const { row, col } = parseKey(key);
    const value = grid.get(key)!;
    const { color, type } = decodeValue(value);
    const { x, y } = cellCenter(row, col, offset);
    const pulse = 1 + 0.03 * Math.sin(time * 0.002 + row * 0.7 + col * 0.5);
    drawGlossyBubble(ctx, x, y, BUBBLE_RADIUS * pulse, color);
    if (type !== "normal") drawSpecialIcon(ctx, x, y, type, time);
  }
}

/** Draw a small icon inside a special bubble. */
function drawSpecialIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: BubbleType,
  time: number,
): void {
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold ${BUBBLE_RADIUS * 0.95}px system-ui, sans-serif`;
  const glyph =
    type === "bomb" ? "💣" : type === "fire" ? "🔥" : type === "freeze" ? "❄️" : "🌈";
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 4;
  ctx.fillText(glyph, x, y + 1);
  ctx.restore();
  if (type === "freeze") {
    // pulsing icy ring
    const pulse = 0.6 + 0.4 * Math.abs(Math.sin(time * 0.006));
    ctx.save();
    ctx.strokeStyle = `rgba(160, 220, 255, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, BUBBLE_RADIUS + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** Draw ambient particles (pops, sparks, confetti). */
export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const t = p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Draw animated floating score / message texts. */
export function drawFloatTexts(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  texts: FloatText[],
): void {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const f of texts) {
    const age = elapsed - f.born;
    const t = age / f.life;
    const y = f.y - t * 40;
    const alpha = Math.max(0, 1 - t);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = f.big
      ? "bold 34px system-ui, sans-serif"
      : "bold 22px system-ui, sans-serif";
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 6;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.restore();
  }
  ctx.restore();
}

/** Draw a screen fade transition overlay (0 = transparent, 1 = opaque). */
export function drawTransition(ctx: CanvasRenderingContext2D, fade: number): void {
  if (fade <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, fade);
  ctx.fillStyle = "#160b3a";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.restore();
}

/** Draw the dotted aiming trajectory. */
export function drawTrajectory(ctx: CanvasRenderingContext2D, points: Point[]): void {
  ctx.save();
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const alpha = 0.55 * (1 - i / points.length);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw the in-flight bubble with a fading trail behind it. */
export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  trail: Point[],
  color: string,
  type: BubbleType,
): void {
  ctx.save();
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    const tRatio = (i + 1) / trail.length;
    ctx.globalAlpha = type === "fire" ? 0.55 * tRatio : 0.3 * tRatio;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(t.x, t.y, BUBBLE_RADIUS * (0.35 + 0.5 * tRatio), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawGlossyBubble(ctx, p.x, p.y, BUBBLE_RADIUS, color);
  if (type !== "normal") drawSpecialIcon(ctx, p.x, p.y, type, performance.now());
}

/** Draw popping, falling and impact effects. */
export function drawEffects(
  ctx: CanvasRenderingContext2D,
  elapsed: number,
  pops: PopEffect[],
  falls: FallEffect[],
  impacts: ImpactEffect[],
): void {
  for (const imp of impacts) {
    const t = (elapsed - imp.born) / IMPACT_DURATION;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.strokeStyle = withAlpha(imp.color, 1);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(imp.x, imp.y, BUBBLE_RADIUS + t * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const pop of pops) {
    const t = (elapsed - pop.born) / POP_DURATION;
    const r = BUBBLE_RADIUS * Math.max(0, 1 - t);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    drawGlossyBubble(ctx, pop.x, pop.y, Math.max(r, 0.1), pop.color);
    ctx.restore();
  }

  for (const fall of falls) {
    const t = (elapsed - fall.born) / FALL_DURATION;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    drawGlossyBubble(ctx, fall.x, fall.y, BUBBLE_RADIUS, fall.color);
    ctx.restore();
  }
}

/** Draw a subtle danger line near the bottom, pulsing when bubbles are close. */
export function drawDangerLine(
  ctx: CanvasRenderingContext2D,
  warning: boolean,
  time: number,
): void {
  ctx.save();
  const pulse = warning ? 0.55 + 0.45 * Math.abs(Math.sin(time * 0.008)) : 0.5;
  ctx.setLineDash([8, 8]);
  ctx.lineDashOffset = warning ? -time * 0.01 : 0;
  ctx.strokeStyle = `rgba(255, 95, 109, ${pulse})`;
  ctx.lineWidth = warning ? 3.5 : 2;
  ctx.beginPath();
  ctx.moveTo(0, DANGER_Y);
  ctx.lineTo(GAME_WIDTH, DANGER_Y);
  ctx.stroke();

  if (warning) {
    const fade = 0.12 * Math.abs(Math.sin(time * 0.008));
    const vignette = ctx.createLinearGradient(0, DANGER_Y - 70, 0, GAME_HEIGHT);
    vignette.addColorStop(0, "rgba(255, 95, 109, 0)");
    vignette.addColorStop(1, `rgba(255, 95, 109, ${fade})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, DANGER_Y - 70, GAME_WIDTH, GAME_HEIGHT - (DANGER_Y - 70));

    ctx.setLineDash([]);
    ctx.fillStyle = `rgba(255, 200, 200, ${0.7 + 0.3 * Math.abs(Math.sin(time * 0.008))})`;
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ DANGER", GAME_WIDTH / 2, DANGER_Y - 12);
  }
  ctx.restore();
}

function drawBase(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const top = y + BUBBLE_RADIUS;
  const height = 48;
  const half = 36;

  const grad = ctx.createLinearGradient(0, top, 0, top + height);
  grad.addColorStop(0, "#9a6bff");
  grad.addColorStop(1, "#2b1b5e");
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(x - half, top);
  ctx.lineTo(x + half, top);
  ctx.lineTo(x + half - 8, top + height);
  ctx.lineTo(x - half + 8, top + height);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, top + 6, half - 6, 6, 0, 0, Math.PI);
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawSideIndicator(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  color: string,
  time: number,
): void {
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y - 30);

  ctx.beginPath();
  ctx.arc(x, y, 24, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const pulse = 1 + 0.05 * Math.sin(time * 0.003);
  drawGlossyBubble(ctx, x, y, 20 * pulse, color);
  ctx.restore();
}

/** Draw the bottom shooter, its aim line and the current / next bubble indicators. */
export function drawShooter(
  ctx: CanvasRenderingContext2D,
  time: number,
  currentColor: string,
  nextColor: string,
  currentType: BubbleType,
  nextType: BubbleType,
  aimAngle: number,
  recoilOffset: number,
  showBubble: boolean,
): void {
  const x = SHOOTER_X;
  const bob = Math.sin(time * 0.002) * 3;
  const y = SHOOTER_Y + bob + recoilOffset;

  // Short aim line from the bubble in the current aim direction.
  if (showBubble) {
    const lineLen = 46;
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y - BUBBLE_RADIUS);
    ctx.lineTo(x + Math.cos(aimAngle) * lineLen, y - BUBBLE_RADIUS + Math.sin(aimAngle) * lineLen);
    ctx.stroke();
    ctx.restore();
  }

  drawBase(ctx, x, y);
  if (showBubble) {
    drawGlossyBubble(ctx, x, y, BUBBLE_RADIUS, currentColor);
    if (currentType !== "normal") drawSpecialIcon(ctx, x, y, currentType, time);
  }

  drawSideIndicator(ctx, "CURRENT", 58, GAME_HEIGHT - 40, currentColor, time);
  if (currentType !== "normal") drawSpecialIcon(ctx, 58, GAME_HEIGHT - 40, currentType, time);
  drawSideIndicator(ctx, "NEXT", GAME_WIDTH - 58, GAME_HEIGHT - 40, nextColor, time);
  if (nextType !== "normal") drawSpecialIcon(ctx, GAME_WIDTH - 58, GAME_HEIGHT - 40, nextType, time);
}

/** Draw a full-screen overlay for the paused phase. */
export function drawOverlay(ctx: CanvasRenderingContext2D, phase: Phase): void {
  if (phase !== "paused") return;

  ctx.save();
  ctx.fillStyle = "rgba(10, 8, 40, 0.55)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
  ctx.font = "bold 44px system-ui, sans-serif";
  ctx.fillText("Paused", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);

  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  ctx.font = "18px system-ui, sans-serif";
  ctx.fillText("Press Resume to continue", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 30);

  ctx.restore();
}