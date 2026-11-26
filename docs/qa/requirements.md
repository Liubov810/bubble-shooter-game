# Bubble Blast — Functional Requirements

**Project:** Bubble Blast (Canvas / TypeScript / Vite arcade game)
**Document version:** 1.0
**Author:** QA Engineer
**Scope:** This document defines the functional requirements of the current implementation. Each requirement carries a unique ID (`FR-xxx`). The **Status** column marks a requirement as **Implemented** (verified present in the source code at the time of writing) or **Proposed** (not implemented; documented for future work).

> Note: "Implemented" means the behavior exists in the codebase (see referenced module). It does **not** mean it has passed formal QA execution.

---

## 1. Game mechanics

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-001 | Aiming | The player can aim the shooter using a mouse or touchscreen. Aim is derived from the pointer position relative to the shooter. | Implemented | `src/main.ts`, `src/game.ts` |
| FR-002 | Aiming trajectory | A dotted trajectory previews the flight path, including wall bounces, before shooting. | Implemented | `src/render.ts`, `src/game.ts` |
| FR-003 | Shoot bubble | Clicking/tapping the play field fires the current bubble in the aimed direction. | Implemented | `src/main.ts`, `src/game.ts` |
| FR-004 | Visible projectile flight | The fired bubble travels from the shooter to the impact point and is visibly animated each frame (not teleported). | Implemented | `src/game.ts`, `src/render.ts` |
| FR-005 | Wall bouncing | The projectile reflects off the left/right walls while flying. | Implemented | `src/physics.ts` |
| FR-006 | Collision detection | The projectile collides with grid bubbles and the top boundary during flight. | Implemented | `src/game.ts` |
| FR-007 | Grid snapping | A stopped projectile snaps into the nearest valid cell of the staggered hexagonal grid; overlapping cells are prevented via neighbour fallback. | Implemented | `src/game.ts`, `src/grid.ts` |
| FR-008 | Shot blocking | A new shot is blocked while a projectile is still in flight. | Implemented | `src/game.ts` |
| FR-009 | Swap bubbles | The player can swap the current and next bubbles by tapping either indicator. | Implemented | `src/main.ts`, `src/game.ts` |

## 2. Color matching

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-010 | Match detection | A group of 3 or more connected same-colored bubbles is detected after a bubble is placed. | Implemented | `src/grid.ts`, `src/game.ts` |
| FR-011 | Remove matches | Matched groups are removed from the board. | Implemented | `src/game.ts` |
| FR-012 | Falling bubbles | Bubbles that are no longer connected to the top row fall and are removed. | Implemented | `src/game.ts`, `src/grid.ts` |
| FR-013 | Bubble generation | New shooter bubbles use colors that remain on the board. | Implemented | `src/game.ts` |

## 3. Special bubbles

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-014 | Bomb bubble | A bomb destroys all bubbles within a blast radius (95 px) when placed. | Implemented | `src/game.ts` |
| FR-015 | Rainbow bubble | A rainbow acts as a wildcard and matches any color group. | Implemented | `src/grid.ts`, `src/game.ts` |
| FR-016 | Fire bubble | A fire bubble flies through the board and destroys bubbles along its path. | Implemented | `src/game.ts` |
| FR-017 | Freeze bubble | A freeze bubble stops the downward board movement for 5 seconds when placed. | Implemented | `src/game.ts` |
| FR-018 | Gradual specials | Special bubbles are introduced gradually by level tier (rainbow/freeze from L4, bomb from L6, fire from L11). | Implemented | `src/levels.ts` |
| FR-019 | Earnable bonuses | Special bubbles are earned through normal gameplay (randomly granted to the shooter queue); no in-app purchases. | Implemented | `src/levels.ts`, `src/game.ts` |

## 4. Scoring and rewards

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-020 | Match points | The player earns 10 points per matched bubble. | Implemented | `src/scoring.ts`, `src/config.ts` |
| FR-021 | Falling points | The player earns 20 points per falling bubble. | Implemented | `src/scoring.ts`, `src/config.ts` |
| FR-022 | Combo multiplier | Consecutive clearing shots increase a combo multiplier applied to earned points. | Implemented | `src/game.ts` |
| FR-023 | Combo messages | Animated messages (Nice!, Amazing!, Perfect!, Super Combo!) appear at combo counts 3/5/8/12. | Implemented | `src/game.ts`, `src/config.ts` |
| FR-024 | Floating score | Animated floating score numbers appear when points are earned. | Implemented | `src/game.ts`, `src/render.ts` |
| FR-025 | Level high score | The best score for the current level is tracked and displayed. | Implemented | `src/main.ts`, `src/progress.ts` |

## 5. Levels and progression

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-026 | 20 levels | The game contains 20 playable levels. | Implemented | `src/config.ts`, `src/levels.ts` |
| FR-027 | Level 1 tutorial | Level 1 is a stationary tutorial board (no downward movement). | Implemented | `src/levels.ts` |
| FR-028 | Continuous movement | From Level 2 onward the board descends continuously using delta time. | Implemented | `src/game.ts` |
| FR-029 | Speed acceleration | Board speed increases by 3% every 30 s of active play, capped at 1.3× initial speed. | Implemented | `src/config.ts`, `src/game.ts` |
| FR-030 | Idle survival targets | Base descent speed is derived from the distance to the danger line and a per-tier idle survival target (L2≈300 s, L3≈240 s, L4–5≈180 s, L6–10≈120 s, L11–15≈90 s, L16–20≈60 s). | Implemented | `src/levels.ts` |
| FR-031 | Danger warning | A warning (pulsing line, vignette, "DANGER") appears when bubbles are within 70 px of the danger line. | Implemented | `src/game.ts`, `src/render.ts` |
| FR-032 | Game over | Game over triggers when any bubble reaches the danger line (y + radius ≥ 620). | Implemented | `src/game.ts`, `src/config.ts` |
| FR-033 | Level complete | A level is complete when all bubbles are cleared. | Implemented | `src/game.ts` |
| FR-034 | Unlock next level | Completing a level unlocks the next level. | Implemented | `src/progress.ts` |
| FR-035 | Level selection screen | The player can select any unlocked level from a level selection screen. | Implemented | `src/main.ts`, `index.html` |
| FR-036 | Three-star rating | Levels award 1–3 stars based on completion time vs. the level target time. | Implemented | `src/main.ts`, `src/levels.ts` |
| FR-037 | Victory screen | A victory screen shows points, stars, completion time, and a Next Level button. | Implemented | `index.html`, `src/main.ts` |

## 6. Animations and effects

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-038 | Glossy bubbles | Bubbles are rendered with glossy radial-gradient lighting and shadows. | Implemented | `src/render.ts` |
| FR-039 | Popping particles | Matched/exploded bubbles emit colorful particles. | Implemented | `src/game.ts`, `src/render.ts` |
| FR-040 | Impact effect | An expanding ring appears where a projectile lands. | Implemented | `src/game.ts`, `src/render.ts` |
| FR-041 | Shooter recoil | The shooter recoils briefly on firing. | Implemented | `src/game.ts`, `src/render.ts` |
| FR-042 | Screen transition | A fade-in transition plays when a level starts. | Implemented | `src/game.ts`, `src/render.ts` |
| FR-043 | Background animation | The background has animated glows and twinkling stars. | Implemented | `src/render.ts` |
| FR-044 | Victory confetti | Celebration particles are emitted on level completion. | Implemented | `src/game.ts`, `src/main.ts` |

## 7. Responsive design

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-045 | Responsive layouts | Separate layouts exist for mobile (<600 px), tablet (600–959 px), and desktop (≥960 px). | Implemented | `src/style.css` |
| FR-046 | Desktop space usage | On desktop the board scales to roughly 88% of the viewport height with side panels. | Implemented | `src/style.css` |
| FR-047 | Fullscreen mode | A Fullscreen button toggles browser fullscreen. | Implemented | `src/main.ts`, `index.html` |
| FR-048 | Resize safety | Resizing the window does not reset the current game; pointer coordinates remain accurate via bounding-box mapping. | Implemented | `src/main.ts` |

## 8. Saved progress

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-049 | Progress persistence | Unlocked level, per-level scores, stars, and times are saved to `localStorage` (key `bubble-blast-progress-v1`). | Implemented | `src/progress.ts` |
| FR-050 | Progress restore | Saved progress is restored after a browser refresh. | Implemented | `src/progress.ts`, `src/main.ts` |

## 9. Audio

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-051 | Sound effects | Synthesized sound effects for shooting, bouncing, popping, explosion, freeze, combo, victory, and game over. | Implemented | `src/audio.ts` |
| FR-052 | Background music | A looping background music arpeggio is available. | Implemented | `src/audio.ts` |
| FR-053 | Separate audio controls | Sound and music have separate toggle buttons. | Implemented | `src/main.ts`, `index.html` |

## 10. Controls

| ID | Title | Description | Status | Source |
|----|-------|-------------|--------|--------|
| FR-054 | Control buttons | Start, Pause/Resume, Restart, Sound, Music, and Fullscreen buttons are provided. | Implemented | `index.html`, `src/main.ts` |
| FR-055 | Pause freeze | Pause freezes the board, the projectile, and gameplay timers; Resume continues from the same state. | Implemented | `src/game.ts` |

## 11. Proposed features (not implemented)

| ID | Title | Description | Status |
|----|-------|-------------|--------|
| FR-100 | Online leaderboard | Global high-score leaderboard synced to a server. | Proposed |
| FR-101 | Achievements | Achievement system (e.g., "clear 5 levels in a row"). | Proposed |
| FR-102 | Daily challenges | Rotating daily challenge levels. | Proposed |
| FR-103 | Mobile haptics | Vibration feedback on mobile devices. | Proposed |
| FR-104 | Localization | Support for multiple languages. | Proposed |