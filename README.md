# Bubble Blast 🫧

A classic Bubble Shooter game built with **TypeScript**, **HTML**, **CSS** and **Vite**, rendered on a `<canvas>` element. Fully automated browser tests run on **GitHub Actions** (CI) so nothing executes on a local machine.

**🔗 Live demo:** <https://Liubov810.github.io/bubble-shooter-game/>

![CI](https://github.com/Liubov810/bubble-shooter-game/actions/workflows/ci.yml/badge.svg)
![Deploy](https://github.com/Liubov810/bubble-shooter-game/actions/workflows/deploy.yml/badge.svg)

## ✨ Implemented features

- **20 handcrafted levels** with progressive difficulty (colors, density, board size, descent speed).
- **Continuously descending board** — each level has a target idle-survival time; speed increases over time.
- **Smooth projectile physics**: aiming by pointer, wall bouncing, gradual flight, grid snapping.
- **Match-3+ bubble removal** with disconnect detection (dangling bubbles fall and score).
- **Special bubbles**: 🌈 rainbow (wildcard match), 💣 bomb (radius blast), 🔥 fire (path destruction), ❄️ freeze (stops the board for 5s).
- **Combo system** with floating messages, score pop-ups, particles and confetti on level completion.
- **Synthesized audio** (Web Audio API) — sound effects and a looping background music track with separate toggles.
- **Progress persistence** in `localStorage` — unlocked levels, scores, stars and best times.
- **Responsive layout** for mobile, tablet and desktop, plus a fullscreen toggle.
- **Unit tests (Vitest)** and **end-to-end tests (Playwright)**.

## 🧰 Technology stack

| Layer | Technology |
|-------|-----------|
| Language | TypeScript |
| Build tool | Vite |
| Rendering | HTML5 Canvas |
| Unit tests | Vitest |
| E2E tests | Playwright |
| Audio | Web Audio API |
| CI | GitHub Actions |

## 🗂️ Project structure

```
bubble-shooter-game/
├── .github/workflows/ci.yml   # CI pipeline (runs on GitHub runners)
├── docs/qa/                   # QA documentation
├── src/                       # Application source
│   ├── main.ts                # Entry point, game loop, UI wiring
│   ├── game.ts                # Core game logic
│   ├── grid.ts                # Grid model, matching, special bubbles
│   ├── levels.ts              # Level config and board generation
│   ├── physics.ts             # Projectile movement and collisions
│   ├── scoring.ts             # Score helpers
│   ├── progress.ts            # localStorage persistence
│   ├── render.ts              # Canvas rendering
│   ├── audio.ts               # Synthesized sound / music
│   ├── testApi.ts             # Test-only bridge (window.__BUBBLE_BLAST__)
│   └── *.test.ts              # Vitest unit tests (co-located)
├── tests/                     # Playwright E2E tests
│   ├── pages/gamePage.ts      # Page Object Model
│   ├── fixtures.ts            # Test fixtures (loads app + bridge)
│   ├── data.ts                # Shared test data
│   ├── helpers.ts             # Test helpers (controlled clock, etc.)
│   └── *.spec.ts              # E2E suites
├── playwright.config.ts       # Playwright configuration
└── vite.config.ts             # Vite + Vitest configuration
```

## 📋 QA documentation

Automated tests and QA artifacts are kept in the repository:

| Document | Purpose |
|----------|---------|
| `docs/qa/requirements.md` | Functional and non-functional requirements |
| `docs/qa/user-stories.md` | User stories mapped to requirements |
| `docs/qa/test-plan.md` | Overall test strategy and approach |
| `docs/qa/test-cases.csv` | Detailed test cases |
| `docs/qa/traceability-matrix.csv` | Requirements ↔ test case mapping |
| `docs/qa/bug-reports.md` | Reported defects |
| `docs/qa/test-summary.md` | Test execution summary (template) |

## 🧪 Testing

### Unit tests (Vitest)

```bash
npm test
```

Runs all unit tests in `src/**/*.test.ts` (game logic, grid matching, scoring, progress). No browser is launched.

### End-to-end tests (Playwright)

```bash
npm run test:e2e              # headless, all configured browsers
npm run test:e2e:headed       # headed, all configured browsers
npm run test:e2e:ui           # Playwright UI mode
npm run test:e2e:report       # open the last HTML report
```

> **Important:** Playwright tests launch real browsers. By design they run on
> **GitHub Actions** (CI) and are not executed on a local machine.

The E2E suites drive the game deterministically through a test-only bridge
(`window.__BUBBLE_BLAST__`) that is exposed only in dev/test mode — never in
the production build. Tests use a controlled clock instead of visual
assumptions or flaky waits.

### Page Object Model

DOM interactions and the test bridge are wrapped in `tests/pages/gamePage.ts`.
Each spec uses a shared fixture (`tests/fixtures.ts`) that loads the app,
installs the bridge and waits until it is ready. Helpers in `tests/helpers.ts`
provide deterministic stepping of the game clock and idle-survival measurement.

## 🚀 Deployment

The game is deployed to **GitHub Pages** by the `Deploy to GitHub Pages`
workflow (`.github/workflows/deploy.yml`). It runs automatically **after the
CI workflow succeeds** for `main`, or can be triggered manually via
**Actions → Deploy to GitHub Pages → Run workflow**.

- The `base` path is set to `./` (relative), so all JS/CSS assets load
  correctly under the `/bubble-shooter-game/` project path.
- Deployment uses the official GitHub Pages actions
  (`configure-pages`, `upload-pages-artifact`, `deploy-pages`).
- After deployment, a **post-deployment smoke suite** runs against the live
  URL to verify assets, console errors, game startup and `localStorage`.
- Live URL: <https://Liubov810.github.io/bubble-shooter-game/>

## 🚀 Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+ (v20 recommended)

### Install dependencies

```bash
npm install
```

### Run the development server

```bash
npm run dev
```

### Build for production

```bash
npm run build
```

### Preview the production build

```bash
npm run preview
```

## 🗺️ Roadmap

### ✅ Completed

- Game loop and Canvas rendering
- Hex bubble grid and collision detection
- Aiming, shooting and wall-bouncing projectiles
- Match-3+ removal and dangling-bubble falls
- 20 levels with a continuously descending board
- Special bubbles (rainbow, bomb, fire, freeze)
- Combo scoring, particles and confetti effects
- Synthesized audio (SFX + music) with toggles
- Progress saved to `localStorage`
- Responsive mobile / tablet / desktop layouts
- Unit tests (Vitest) and E2E tests (Playwright)
- CI pipeline on GitHub Actions
- QA documentation suite
- GitHub Pages deployment with post-deployment smoke tests

### 🔜 Planned

- Extra power-ups / new special bubble types
- Additional level themes and visual variants
- Local leaderboard refinement