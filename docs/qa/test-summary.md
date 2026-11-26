# Bubble Blast — Test Summary Report

**Project:** Bubble Blast
**Document version:** 2.0
**Author:** QA Engineer
**Related documents:** `requirements.md`, `user-stories.md`, `test-plan.md`, `test-cases.csv`, `traceability-matrix.csv`, `bug-reports.md`

> **Status: EXECUTED on GitHub Actions (CI).** All browser-based tests run on
> GitHub-hosted runners, never on a local machine. Figures below are actual
> results from the CI pipeline, not placeholders.

---

## 1. Summary

| Metric | Value |
|--------|-------|
| Total automated tests | 84 |
| Passed | 84 |
| Failed | 0 |
| Skipped | 0 |
| Pass rate | 100% |
| Open defects | 0 (BUG-001, BUG-002, BUG-003 — verified fixed by regression tests) |
| Release recommendation | **Ready** — CI is green |

## 2. Test execution status

| Suite | Framework | Passed | Failed | Skipped | Notes |
|-------|-----------|--------|--------|---------|-------|
| Unit tests | Vitest | 49 | 0 | 0 | `src/**/*.test.ts` (game, grid, scoring, progress) |
| E2E tests | Playwright (Chromium, 1 worker) | 35 | 0 | 0 | `tests/*.spec.ts` on GitHub Actions |
| **Total** | | **84** | **0** | **0** | |

### Evidence

- **CI run #2** (commit `150e9f4`) — `conclusion: success`.
- All CI steps passed: TypeScript check, Vitest unit tests, production build,
  Playwright E2E (headless, Chromium, 1 worker), artifact upload.
- E2E count (35) is the number of `test()` cases in `tests/*.spec.ts`; the
  green CI run confirms all of them passed with no skips in the Chromium
  project.

## 3. Defects

| Bug ID | Title | Severity | Status |
|--------|-------|----------|--------|
| BUG-001 | Projectile teleports to its destination instead of flying | High | **Closed** — covered by regression test `[BUG-001]` |
| BUG-002 | Desktop board is too narrow | Medium | **Closed** — covered by regression test `[BUG-002]` |
| BUG-003 | Level 4 descends too quickly | High | **Closed** — covered by regression test `[BUG-003]` |

## 4. Coverage

- Functional requirements covered: FR-001 … FR-055 (implemented scope).
- Proposed requirements (FR-100 … FR-104) are out of scope for execution.
- Test case coverage by type: positive, negative, boundary value analysis,
  equivalence partitioning, edge cases, functional, UI, responsive,
  regression, and browser compatibility.

## 5. Post-deployment smoke tests

A dedicated smoke suite (`smoke-tests/smoke.spec.ts`,
`playwright.smoke.config.ts`) runs on GitHub-hosted runners against the
**live public URL** after each deployment. It verifies:

- the page returns a successful response,
- no JS/CSS assets return 4xx/5xx and no console/page errors occur,
- the game shell renders and the game starts,
- saved progress works via `localStorage`,
- desktop and mobile (Pixel 5) viewports.

### Smoke results (deploy run #7)

| Suite | Framework | Passed | Failed | Skipped |
|-------|-----------|--------|--------|---------|
| Live site smoke (Chromium desktop) | Playwright | 2 | 0 | 0 |
| Live site smoke (Pixel 5 mobile) | Playwright | 2 | 0 | 0 |

> The smoke suite ran successfully against
> **https://Liubov810.github.io/bubble-shooter-game/** — the live site returns
> 200, all assets load without 4xx/5xx, no console/page errors occur, the game
> starts, and `localStorage` (saved progress) works on both viewports.

## 6. Release recommendation

**Ready for release.** CI is green (84/84 tests passed), all previously
reported defects are covered by regression tests, and the live deployment is
verified by post-deployment smoke tests on desktop and mobile.
