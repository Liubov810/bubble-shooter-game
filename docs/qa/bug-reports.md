# Bubble Blast — Bug Reports

**Project:** Bubble Blast
**Document version:** 1.0
**Author:** QA Engineer

The defects below were **reported by the user** during manual play of earlier versions. They are recorded here as **historical user-reported defects**. No screenshots, dates, or test-execution results are invented. Each defect is marked **Pending Retest** until it is formally re-verified against the current build.

> Status legend: **Pending Retest** = reported historically, not yet formally re-verified on the current build.

---

## BUG-001 — Projectile teleports to its destination instead of flying

- **Bug ID:** BUG-001
- **Title:** Bubble projectile appears instantly at its destination instead of visibly flying
- **Environment:** Desktop browser, earlier build
- **Preconditions:** Game is in the playing state; a level is started.
- **Steps to reproduce:**
  1. Start a level.
  2. Click to shoot a bubble.
  3. Observe the bubble's movement.
- **Expected result:** The bubble visibly travels from the shooter to the impact point.
- **Actual result:** The bubble instantly appears at its destination; the flight is not visible.
- **Severity:** High
- **Priority:** High
- **Status:** Pending Retest

---

## BUG-002 — Desktop board is too narrow

- **Bug ID:** BUG-002
- **Title:** Desktop game board is too narrow and looks like a mobile layout
- **Environment:** Desktop browser, earlier build
- **Preconditions:** The game is opened on a desktop viewport.
- **Steps to reproduce:**
  1. Open the game on a desktop viewport (e.g., 1920×1080).
  2. Observe the game area.
- **Expected result:** The game area uses the available desktop space with appropriate side panels.
- **Actual result:** The board is narrow and resembles a mobile layout.
- **Severity:** Medium
- **Priority:** Medium
- **Status:** Pending Retest

---

## BUG-003 — Level 4 descends too quickly

- **Bug ID:** BUG-003
- **Title:** Level 4 bubbles descend too quickly, causing Game Over in approximately 10 seconds
- **Environment:** Desktop browser, earlier build
- **Preconditions:** The game is in the playing state on Level 4.
- **Steps to reproduce:**
  1. Start Level 4.
  2. Play without clearing bubbles.
  3. Observe the time until Game Over.
- **Expected result:** The board descends at a balanced speed, giving the player a reasonable survival window.
- **Actual result:** The board descends too quickly and Game Over occurs in approximately 10 seconds.
- **Severity:** High
- **Priority:** High
- **Status:** Pending Retest

---

## Notes

- These defects were addressed in later builds (see `requirements.md` for the current implemented behavior, e.g., FR-004 visible flight, FR-045/FR-046 responsive layout, FR-030 idle survival targets).
- Formal re-testing of BUG-001, BUG-002, and BUG-003 against the current build is required before they can be marked **Fixed/Verified**.