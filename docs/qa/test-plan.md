# Bubble Blast — Test Plan

**Project:** Bubble Blast
**Document version:** 1.0
**Author:** QA Engineer
**Related documents:** `requirements.md`, `user-stories.md`, `test-cases.csv`, `traceability-matrix.csv`, `bug-reports.md`, `test-summary.md`

---

## 1. Testing objectives

- Verify that all **implemented** functional requirements (FR-001 … FR-055) behave as specified.
- Verify that the game is playable, balanced, and responsive across desktop, tablet, and mobile.
- Verify that saved progress, level progression, scoring, and special bubbles work correctly.
- Verify that the previously reported defects (BUG-001 … BUG-003) are resolved.
- Provide regression coverage so that new features do not break existing functionality.

## 2. Scope and out-of-scope

**In scope**
- Game mechanics: aiming, shooting, flight, wall bouncing, collision, grid snapping, shot blocking, bubble swap.
- Color matching, falling bubbles, scoring, combos, floating score.
- Special bubbles: bomb, rainbow, fire, freeze, and their gradual introduction.
- Levels: 20 levels, continuous board movement, speed acceleration, danger warning, game over, level complete, unlock, level selection, three-star rating, victory screen.
- Animations and effects: glossy bubbles, particles, impact, recoil, transitions, background, confetti.
- Responsive design (mobile/tablet/desktop), fullscreen, resize safety.
- Saved progress (localStorage) and restore.
- Audio: sound effects, background music, separate controls.
- Controls: Start, Pause/Resume, Restart, Sound, Music, Fullscreen.

**Out of scope**
- Proposed features (FR-100 … FR-104): online leaderboard, achievements, daily challenges, haptics, localization.
- Server-side or backend functionality (none exists).
- Performance/load testing beyond basic frame-rate sanity checks.
- Security testing (no authentication or user data beyond localStorage).

## 3. Test environment

| Item | Value |
|------|-------|
| Application | Bubble Blast (Vite + TypeScript, Canvas) |
| Local dev server | `npm run dev` (default http://localhost:5173) |
| Production build | `npm run build` (tsc + vite build) |
| Unit tests | `npm test` (Vitest) |
| Target browsers | Latest Chrome, Firefox, Edge, Safari |
| Desktop resolutions | 1920×1080, 1440×900, 1366×768 |
| Mobile resolution | 390×844 (and 375×667 for regression) |
| OS | Windows (primary), macOS (secondary) |

## 4. Testing types

- **Functional testing** — verify each requirement behaves as specified.
- **Positive testing** — verify expected success paths (shooting, matching, level completion).
- **Negative testing** — verify invalid/blocked actions (shooting while in flight, locked levels, aiming downward).
- **Boundary value analysis** — match size = 3, combo thresholds (3/5/8/12), danger line boundary, freeze timer, 5-miss row penalty, speed cap.
- **Equivalence partitioning** — color groups, level tiers, special-bubble availability by tier.
- **Edge cases** — empty board victory, board reaching danger line, fire exiting the top, rainbow with no neighbor, bomb at board edge.
- **UI testing** — button states, HUD updates, overlays, level selection.
- **Responsive testing** — mobile/tablet/desktop layouts, resize behavior, fullscreen.
- **Regression testing** — re-verify previously working features after changes.
- **Browser compatibility** — smoke checks across target browsers (planned; not yet executed).

## 5. Entry and exit criteria

**Entry criteria**
- The application builds successfully (`npm run build`).
- Unit tests pass (`npm test`).
- A stable local environment is available.

**Exit criteria**
- All high- and medium-priority test cases are executed.
- No open critical or high-severity defects.
- All previously reported defects (BUG-001 … BUG-003) are verified as fixed or explicitly accepted.
- Test summary report is produced.

## 6. Risks and priorities

| Risk | Impact | Priority | Mitigation |
|------|--------|----------|------------|
| Board movement speed balance varies by device/frame rate | High | High | Time-based movement (delta time); verify consistent speed across frame rates. |
| Special bubbles (random) are hard to reproduce deterministically | Medium | Medium | Unit-test pure logic (grid matching); manual tests rely on repeated play. |
| Responsive layout breaks on unusual viewports | Medium | Medium | Test at defined breakpoints and a few extra sizes. |
| localStorage unavailable (private mode) | Low | Low | Code degrades gracefully (defaults); verify no crash. |
| Audio requires a user gesture to start | Low | Low | Audio context starts on first Start click. |

## 7. Test data

- Test levels: 1 (stationary), 2 (slow), 4 (moderate), 6 (faster), 11 (advanced), 16 (expert), 20 (final).
- Scoring constants: 10 points per matched bubble, 20 per falling bubble, freeze bonus 50.
- Combo thresholds: 3, 5, 8, 12.
- Danger line: y = 620; warning margin 70 px.
- Freeze duration: 5 s; bomb radius: 95 px.
- Speed: +3% per 30 s, cap 1.3×.