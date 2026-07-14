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

## Getting started

```bash
npm install      # install dependencies
npm run dev      # start the dev server (http://localhost:5173)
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
  App.tsx               App shell
  main.tsx              React entry point
  index.css             Global styles / design tokens
  components/
    MergeGame.tsx       Merge game — thin React view (input, animation, persistence)
    MergeGame.test.tsx  Component tests
  game/
    merge.ts            Pure, framework-free game logic (slide/merge/spawn/win)
    merge.test.ts       Unit tests for the game rules
  test/
    setup.ts            Test environment setup
```

New game/product logic should live under `src/game/` as **pure, testable
modules**, with React components under `src/components/` staying thin. This keeps
core rules portable across future titles.

## CI/CD

- **`ci.yml`** runs on every push and pull request to `main`: lint → format
  check → typecheck → test → build, and uploads the `dist` artifact.
- **`deploy.yml`** publishes `main` to **GitHub Pages** on every push. The Vite
  `base` path is derived from the repository name via `VITE_BASE_PATH` so the
  same build works on Pages and on a custom domain.

### One-time Pages setup

In the GitHub repo, go to **Settings → Pages → Build and deployment → Source**
and select **GitHub Actions**. The first push to `main` will then publish the
live site.

## License

MIT © 2026 J&C Studio
