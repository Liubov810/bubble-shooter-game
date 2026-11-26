import { GAME_WIDTH } from "./config";

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

/** Advance the projectile by dt seconds. */
export function stepProjectile(p: Projectile, dt: number): void {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

/** Reflect the projectile off the left/right walls. Returns true if it bounced. */
export function bounceWall(p: Projectile): boolean {
  if (p.x - p.r < 0) {
    p.x = p.r;
    p.vx = Math.abs(p.vx);
    return true;
  }
  if (p.x + p.r > GAME_WIDTH) {
    p.x = GAME_WIDTH - p.r;
    p.vx = -Math.abs(p.vx);
    return true;
  }
  return false;
}