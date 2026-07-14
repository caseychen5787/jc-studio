# J&C Studio

> Interactive entertainment for the world. 🎮

The founding monorepo-ready web/game scaffold for **J&C Studio**. It gives the
team a fast, typed, tested foundation to prototype and ship interactive
entertainment products.

The first playable prototype is **Merge** — a juicy 2048-style sliding-tile
game. Combine matching tiles to reach 2048 using arrow keys, WASD, or swipe.
Its rules live as a pure, fully unit-tested module (`src/game/merge.ts`) with a
thin React view (`src/components/MergeGame.tsx`), doubling as a living example of
the studio's "portable core logic, thin UI" convention.

## Tech stack

| Concern     | Choice                                        |
| ----------- | --------------------------------------------- |
| Language    | TypeScript (strict)                           |
| UI          | React 18                                      |
| Build/dev   | Vite 5                                        |
| Tests       | Vitest + Testing Library (jsdom)              |
| Lint/format | ESLint (flat config) + Prettier               |
| CI          | GitHub Actions — lint, typecheck, test, build |
| Deploy      | GitHub Actions → GitHub Pages                 |

## Prerequisites

- **Node.js ≥ 20** (see `engines` in `package.json`) and npm ≥ 10 (bundled with
  Node 20). Check with `node -v`.
- **git** to clone the repo.

No database, backend, or API keys are required — the app is a fully static
client-side build.

## Getting started

From clone to running app in three commands:

```bash
git clone https://github.com/caseychen5787/jc-studio.git
cd jc-studio
npm install      # install dependencies
npm run dev      # start the dev server → http://localhost:5173
```

Open http://localhost:5173 in a browser and the Merge game loads. Edits to
`src/` hot-reload instantly. Before opening a PR, run the same checks CI does:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

## Scripts

| Command                | What it does                                        |
| ---------------------- | --------------------------------------------------- |
| `npm run dev`          | Start the Vite dev server with HMR                  |
| `npm run build`        | Typecheck and produce a production build in `dist/` |
| `npm run preview`      | Preview the production build locally                |
| `npm test`             | Run the unit/component test suite once              |
| `npm run test:watch`   | Run tests in watch mode                             |
| `npm run lint`         | Lint the codebase                                   |
| `npm run typecheck`    | Type-check without emitting                         |
| `npm run format`       | Format the codebase with Prettier                   |
| `npm run format:check` | Verify formatting (used in CI)                      |

## Project layout

```
src/
  App.tsx               App shell (fires the `load` event; mounts game + feedback + dashboard)
  main.tsx              React entry point
  index.css             Global styles / design tokens
  components/
    MergeGame.tsx       Merge game — thin React view (input, animation, persistence)
    MergeGame.test.tsx  Component tests
    Feedback.tsx        Player feedback capture (emoji reaction + one-line note)
    Feedback.test.tsx   Feedback → dashboard flow tests
    StatsPanel.tsx      In-app analytics dashboard (events + feedback, toggle/?debug)
  analytics/
    analytics.ts        Dependency-free event tracker + feedback store
    analytics.test.ts   Unit tests for the tracker/store
  game/
    merge.ts            Pure, framework-free game logic (slide/merge/spawn/win)
    merge.test.ts       Unit tests for the game rules
  test/
    setup.ts            Test environment setup
```

New game/product logic should live under `src/game/` as **pure, testable
modules**, with React components under `src/components/` staying thin. This keeps
core rules portable across future titles.

## Architecture

The guiding principle is **portable core logic, thin UI** — the same pattern
every future title should follow.

```
 ┌─────────────────────────────┐        ┌──────────────────────────────┐
 │  src/game/merge.ts           │        │  src/components/MergeGame.tsx │
 │  Pure rules engine           │        │  React view                   │
 │  • Board = number[][]        │◀──────▶│  • keyboard / WASD / swipe    │
 │  • move(board, dir) → result │  calls │  • animation + scoreboard     │
 │  • newGame / spawnTile / …   │        │  • best score → localStorage  │
 │  • no React, no DOM, no I/O  │        │  • no game rules of its own   │
 └─────────────────────────────┘        └──────────────────────────────┘
```

- **`src/game/` is framework-free.** Functions are pure: given a `Board` and a
  `Direction`, `move()` returns a new board, score gained, and whether anything
  moved. Randomness is injected as an `Rng` argument so tests are deterministic.
  This layer has no `import` from React and never touches the DOM or storage.
- **`src/components/` is the only place with side effects** — reading input,
  scheduling animation, and persisting the best score to `localStorage` (key
  `jcmerge.best`, with a try/catch so private-mode/SSR degrade gracefully).
- **No server.** Everything runs in the browser; `npm run build` emits a static
  bundle to `dist/` that GitHub Pages serves. There is no runtime backend to
  provision.
- **Base path is build-time configurable** via `VITE_BASE_PATH` (see
  `vite.config.ts`) so one build works both under `/<repo>/` on Pages and at `/`
  on a custom domain.

To add a new game, drop a pure module in `src/game/`, unit-test its rules, then
write a thin component in `src/components/` that drives it.

## Analytics & feedback

Because the site is static (no backend), telemetry is captured client-side by
`src/analytics/analytics.ts` and fanned out three ways:

1. **Console log** — every event is logged as `[analytics] <name> <props>`, so
   you can watch engagement live in DevTools.
2. **Local store** — events and feedback are persisted to `localStorage` as
   bounded ring buffers, so they are retrievable after the fact.
3. **Optional remote sink** — if `VITE_ANALYTICS_URL` is set at build time, each
   event is also beaconed there via `navigator.sendBeacon` (falling back to
   `fetch(..., { keepalive: true })`). The same call sites then feed a real
   dashboard with **zero code changes**.

Instrumented events: **`load`** (page open), **`start`** (each new game),
**`complete`** (win/loss, with score + best tile), **`share`** (Share button),
and **`feedback`**. Player feedback is an emoji reaction plus an optional
one-line note (`src/components/Feedback.tsx`).

Both acceptance signals are demonstrable in the browser without any server:
open the **📊 Show analytics** panel (or load the page with `?debug`) to see the
captured event stream and stored feedback, refresh, or clear it
(`src/components/StatsPanel.tsx`).

## Conventions

- **TypeScript strict** everywhere; `npm run typecheck` must pass (CI enforces).
- **Tests are colocated** next to the code they cover (`*.test.ts` /
  `*.test.tsx`) and run under Vitest + jsdom. Prefer exhaustive unit tests on
  pure `game/` logic over component tests.
- **Formatting and linting are enforced by CI** — run `npm run format` and
  `npm run lint` before pushing. Prettier config lives in `.prettierrc.json`.
- **Branch → PR → merge to `main`.** CI (`ci.yml`) gates every PR; merging to
  `main` auto-deploys (`deploy.yml`). Keep `main` releasable at all times.
- **Conventional-style commit subjects** (`feat:`, `fix:`, `chore:`, `docs:`)
  with the issue key in the subject or body, matching existing history.

## CI/CD

- **`ci.yml`** runs on every push and pull request to `main`: lint → format
  check → typecheck → test → build, and uploads the `dist` artifact.
- **`deploy.yml`** publishes `main` to **GitHub Pages** on every push. The Vite
  `base` path is derived from the repository name via `VITE_BASE_PATH` so the
  same build works on Pages and on a custom domain.

### Live staging URL

Every merge to `main` automatically builds and publishes to the public staging
site:

**https://caseychen5787.github.io/jc-studio/**

No manual step is required after a merge — GitHub Actions builds `dist/` and
deploys it to Pages. Watch a deploy with `gh run watch` or in the repo's
**Actions** tab.

### One-time Pages setup

In the GitHub repo, go to **Settings → Pages → Build and deployment → Source**
and select **GitHub Actions**. The first push to `main` will then publish the
live site. _(Already configured for this repo.)_

### Rollback

The live site always reflects the latest successful deploy from `main`. To roll
back to a known-good version:

1. **Revert the bad commit (preferred, keeps history linear):**

   ```bash
   git revert <bad-commit-sha>   # or a range: <first>^..<last>
   git push origin main
   ```

   The push re-runs `deploy.yml` and republishes the reverted state within a
   couple of minutes.

2. **Re-publish an older good commit without a revert (fast hotfix):**
   Trigger the deploy workflow against a previous commit from the **Actions →
   Deploy to GitHub Pages → Run workflow** menu, or from the CLI:

   ```bash
   gh workflow run deploy.yml --ref main
   ```

   To pin an exact prior build, reset `main` to the good SHA on a branch and
   fast-forward, or `git revert` forward as in option 1 (avoid force-pushing
   `main`).

3. **Verify the rollback landed:**

   ```bash
   gh run watch                                    # follow the deploy
   curl -s -o /dev/null -w '%{http_code}\n' \
     https://caseychen5787.github.io/jc-studio/    # expect 200
   ```

Because each deploy fully replaces the published artifact, there is no partial
state to clean up — a successful re-deploy is the rollback.

## Troubleshooting

- **`npm run dev` says the port is in use** — Vite will pick the next free port
  (e.g. 5174); use the URL it prints, or free 5173.
- **Node version errors on `npm install`** — ensure `node -v` is ≥ 20; older
  majors are unsupported. Use `nvm install 20 && nvm use 20`.
- **Tests fail with a `NODE_ENV`/devDependency error in a locked-down or CI-like
  shell** — the test scripts already wrap Vitest in `cross-env NODE_ENV=test`.
  If dependencies were installed with `NODE_ENV=production`, reinstall dev deps
  with `npm install --include=dev`.
- **The deployed site 404s on assets** — the `VITE_BASE_PATH` didn't match the
  serving path. Pages builds set it to `/<repo>/`; a custom domain should build
  with `VITE_BASE_PATH=/`.

## License

MIT © 2026 J&C Studio
