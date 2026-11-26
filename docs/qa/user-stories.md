# Bubble Blast — User Stories and Acceptance Criteria

**Project:** Bubble Blast
**Document version:** 1.0
**Author:** QA Engineer

Each user story uses the format *"As a player, I want …, so that …"* and carries a unique ID (`US-xxx`). Acceptance criteria use the **Given / When / Then** format and carry unique IDs (`AC-xxx`). Every criterion is written to be measurable and testable.

---

## US-001 — Aim and shoot
**As a player, I want to aim and shoot bubbles with a mouse or touchscreen, so that I can target specific bubbles.**

- **AC-001** Given the game is in the playing state, when I move the pointer over the play field, then the aim direction follows the pointer.
- **AC-002** Given the game is in the playing state, when I click/tap the play field, then the current bubble is fired in the aimed direction.
- **AC-003** Given a projectile is already in flight, when I click/tap again, then no new shot is fired.

## US-002 — Aiming trajectory
**As a player, I want to see a dotted trajectory, so that I can predict where the bubble will land.**

- **AC-004** Given the game is in the playing state and no projectile is in flight, when I move the pointer, then a dotted trajectory is shown that reflects wall bounces and ends at the predicted impact point.

## US-003 — Visible flight and wall bouncing
**As a player, I want the fired bubble to visibly fly and bounce off walls, so that the game feels realistic.**

- **AC-005** Given I fire a bubble, when it travels, then it is visibly animated from the shooter to the impact point (not teleported).
- **AC-006** Given a fired bubble reaches a side wall, when it continues, then it reflects off the wall and continues flying.
- **AC-007** Given a fired bubble reaches the board, when it stops, then it snaps into the nearest valid grid cell.

## US-004 — Matching and falling
**As a player, I want matched bubbles to pop and disconnected bubbles to fall, so that I can clear the board.**

- **AC-008** Given I place a bubble that forms a group of 3 or more same-colored connected bubbles, when the placement resolves, then the group is removed.
- **AC-009** Given a group of fewer than 3 same-colored bubbles is formed, when the placement resolves, then the group is not removed.
- **AC-010** Given bubbles become disconnected from the top row after a match, when the placement resolves, then those bubbles fall and are removed.

## US-005 — Scoring and combos
**As a player, I want to earn points and see combo rewards, so that I can track my performance.**

- **AC-011** Given a match removes N bubbles, when the placement resolves, then the score increases by N × 10.
- **AC-012** Given M bubbles fall, when the placement resolves, then the score increases by M × 20.
- **AC-013** Given consecutive clearing shots, when the combo reaches 3, 5, 8, or 12, then the corresponding message (Nice!/Amazing!/Perfect!/Super Combo!) is shown and the score multiplier increases.

## US-006 — Special bubbles
**As a player, I want special bubbles (bomb, rainbow, fire, freeze), so that I can clear difficult boards.**

- **AC-014** Given a bomb bubble is placed, when it resolves, then all bubbles within the blast radius are destroyed and the bomb is consumed.
- **AC-015** Given a rainbow bubble is placed adjacent to a color group, when it resolves, then it matches that color as a wildcard.
- **AC-016** Given a fire bubble is fired, when it travels, then it destroys bubbles along its path and exits the top of the board.
- **AC-017** Given a freeze bubble is placed, when it resolves, then the board stops descending for 5 seconds and the freeze bubble is consumed.

## US-007 — Level progression
**As a player, I want to progress through 20 levels with increasing difficulty, so that the game stays challenging.**

- **AC-018** Given the game has 20 levels, when I open the level selection screen, then all 20 levels are listed.
- **AC-019** Given I complete a level, when the level resolves, then the next level is unlocked.
- **AC-020** Given a level is locked, when I try to select it, then it cannot be started.

## US-008 — Continuous board movement
**As a player, I want the board to descend continuously, so that there is time pressure.**

- **AC-021** Given I am on Level 1, when time passes without interaction, then the board does not move.
- **AC-022** Given I am on Level 2 or higher, when time passes without interaction, then the board descends continuously.
- **AC-023** Given active play time passes, when 30 s elapse, then the descent speed increases by 3%, up to a maximum of 1.3× the initial speed.

## US-009 — Danger warning
**As a player, I want a warning when bubbles approach the danger line, so that I can react in time.**

- **AC-024** Given the lowest bubble is within 70 px of the danger line, when the frame renders, then a pulsing danger warning is displayed.

## US-010 — Level selection and stars
**As a player, I want to select levels and see my stars, so that I can track my progress.**

- **AC-025** Given the level selection screen, when it renders, then unlocked levels are selectable and locked levels are disabled.
- **AC-026** Given a level was completed, when the level selection screen renders, then the earned stars are shown on that level.
- **AC-027** Given I complete a level, when the victory screen shows, then it displays points, stars, completion time, and a Next Level button.

## US-011 — Saved progress
**As a player, I want my progress saved, so that I do not lose it after a refresh.**

- **AC-028** Given I complete a level, when the level resolves, then unlocked level, score, stars, and time are saved to localStorage.
- **AC-029** Given saved progress exists, when the page is refreshed, then the saved progress is restored.

## US-012 — Pause, resume, restart
**As a player, I want to pause, resume, and restart, so that I can control the game.**

- **AC-030** Given the game is playing, when I press Pause, then the board, projectile, and timers freeze.
- **AC-031** Given the game is paused, when I press Resume, then the game continues from the same state.
- **AC-032** Given the game is playing, when I press Restart, then the current level resets completely (score, board, offset).

## US-013 — Audio controls
**As a player, I want separate sound and music controls, so that I can adjust the audio.**

- **AC-033** Given sound is enabled, when I press the Sound button, then sound effects are muted and the button reflects the state.
- **AC-034** Given music is enabled, when I press the Music button, then background music is muted and the button reflects the state.

## US-014 — Responsive play
**As a player, I want the game to work on desktop and mobile, so that I can play anywhere.**

- **AC-035** Given a mobile viewport (<600 px), when the page renders, then a single-column layout is shown.
- **AC-036** Given a tablet viewport (600–959 px), when the page renders, then a wider single-column layout is shown.
- **AC-037** Given a desktop viewport (≥960 px), when the page renders, then a three-column layout with side panels is shown and the board uses roughly 88% of the viewport height.

## US-015 — Fullscreen
**As a player, I want a fullscreen mode, so that I can play in full screen.**

- **AC-038** Given the game is open, when I press the Fullscreen button, then the browser enters fullscreen; pressing it again exits fullscreen.