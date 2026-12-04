# Web starter stack

The default stack for new web projects: a full-stack Astro app with React islands, PostgreSQL and a headless UI. It comes from the `finances` project and drops what was specific to it (Pluggy, money rules, the reports).

Use it for a new web project unless the task names another stack. In an existing project, its stack wins (see "Existing code" in [ARCHITECTURE.md](../ARCHITECTURE.md)). Leave out the pieces a project doesn't need: a static site has no database, adapter or Actions.

Versions below are the ones `finances` started on in December 2026. Check current stable releases before pinning.

## Stack

| Concern | Choice | Notes |
| --- | --- | --- |
| Framework | Astro 7, `output: "server"`, `@astrojs/node` standalone | Routing, SSR, API endpoints, middleware and Astro Actions. No separate backend, no Next.js, TanStack Start or Router alongside it |
| UI | React 19 islands through `@astrojs/react` | Astro components for static layout. Hydrate an island only where there's interaction, never a whole page |
| Language | TypeScript, `astro/tsconfigs/strictest` | Node 22 LTS or later |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite`, utilities only | No Preflight, no default theme. The default app is unstyled (see "Headless UI") |
| Database | PostgreSQL 18, Drizzle ORM, Drizzle Kit | Local Postgres through `compose.yaml` |
| Validation | Zod 4 | Infer types with `z.infer`. Environment variables use `astro:env` instead |
| Server state in the browser | `@tanstack/react-query` | Calls Astro Actions or API endpoints |
| Tables | `@tanstack/react-table`, headless | When a feature has a real table |
| Charts | Modular D3 (`d3-scale`, then `d3-shape` and others as needed) | React owns the DOM. D3 only computes scales and paths |
| i18n | i18next | Per [ARCHITECTURE.md](../ARCHITECTURE.md) "Internationalization" |
| Package manager | pnpm | |
| Lint and format | Oxlint and Oxfmt | Never run a second linter or formatter beside them |
| Diagnostics | `astro check` | |
| Boundaries | dependency-cruiser | Enforces the bucket rules |
| Tests | Vitest for unit and integration, Playwright for the browser | |
| Git hooks | Husky and lint-staged | |

Add TanStack Form, Virtual or Store only for a concrete need: Form for complex forms (Zod stays the only validation), Virtual when a list is measured to be slow, Store when local state, Query and URL parameters can't cover it.

State, in order of preference: React local state, TanStack Query for server state, URL parameters for shareable filters, Astro server state. Never copy server state into a second client store.

## Layout

Domain buckets as in [ARCHITECTURE.md](../ARCHITECTURE.md), with Astro's required folders on top:

```
src/
  pages/          # Astro routes, thin handlers
  actions/        # Astro Actions, thin handlers
  middleware.ts
  app/            # wiring: the Drizzle client, the layout, islands that combine buckets
  shared/         # no domain knowledge: Result type, dates, formatting, the database factory
  <domain>/       # one bucket per domain: types, rules, flows, tables, store, components, index.ts
e2e/              # Playwright, since these tests cross buckets
drizzle/          # generated migrations
```

- Handlers (`.astro` pages, Actions, endpoints, middleware) parse input with Zod, call one flow and format the output. Map result errors to `ActionError` codes or HTTP statuses there.
- Each bucket keeps its Drizzle schema in `tables.ts`. Drizzle Kit reads `src/*/tables.ts`.
- The Drizzle client is created once in `app/` and passed to store functions as an argument. Flows open the transaction and never hold it across an outside HTTP call.
- React components never import `store`, `flows`, `tables` or `actions`. Data arrives through props or TanStack Query. When browser code needs a bucket, give the bucket a `ui.ts` (components, labels, pure rules, types) and a `queries.ts` (Query keys and Action calls) that never reach the database, and import those instead of `index.ts`.
- Expected failures return a `Result`:

```ts
// src/shared/result.ts
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
```

## Headless UI

The default app ships no visual design: no colors, fonts, spacing scale, borders or reset. A styling system is added later as an adapter, without changing components.

- Tailwind loads utilities only. No component hardcodes Tailwind classes or depends on Tailwind in its API.
- Components expose `className`, `style`, `data-*` state attributes (`data-selected`, `data-sort-direction`) and composition, so an adapter can style them.
- Semantic HTML and accessible keyboard behavior come first. Don't swap semantic elements for `div`s.
- A Playwright test guards the rule: with no reset, `body` keeps its 8px margin and `h1` its 32px size.

## Setup

Scaffold with `pnpm create astro`, then add the pieces below.

`astro.config.ts`:

```ts
import node from "@astrojs/node";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField } from "astro/config";

export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  env: {
    schema: {
      DATABASE_URL: envField.string({ context: "server", access: "secret", url: true }),
    },
  },
});
```

`src/app/tailwind.css`, imported once by the layout:

```css
/* Utilities only: no Preflight, no default theme. A styling adapter brings its own @theme. */
@import "tailwindcss/utilities.css" layer(utilities);
```

`tsconfig.json`:

```json
{
  "extends": "astro/tsconfigs/strictest",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"],
  "compilerOptions": { "jsx": "react-jsx", "jsxImportSource": "react" }
}
```

`drizzle.config.ts`:

```ts
import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const url = process.env["DATABASE_URL"];

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/*/tables.ts",
  out: "./drizzle",
  casing: "snake_case",
  strict: true,
  // generate works without a database; migrate needs DATABASE_URL.
  ...(url ? { dbCredentials: { url } } : {}),
});
```

`compose.yaml`, with `.env.example` holding `DATABASE_URL=postgres://<app>:<app>@localhost:5432/<app>`:

```yaml
services:
  postgres:
    image: postgres:18
    environment:
      POSTGRES_USER: <app>
      POSTGRES_PASSWORD: <app>
      POSTGRES_DB: <app>
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql

volumes:
  postgres-data:
```

`.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["typescript", "unicorn", "oxc", "import", "react", "jsx-a11y", "vitest"],
  "categories": { "correctness": "error", "suspicious": "error" },
  "rules": {
    "typescript/no-explicit-any": "error",
    "typescript/no-non-null-assertion": "error",
    "typescript/consistent-type-imports": "error",
    "import/no-cycle": "error",
    "import/no-unassigned-import": ["error", { "allow": ["**/*.css"] }]
  },
  "ignorePatterns": ["dist/**", ".astro/**", "drizzle/**"]
}
```

`package.json` scripts and hooks:

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "check": "astro check",
    "lint": "oxlint && depcruise src",
    "format": "oxfmt",
    "format:check": "oxfmt --check",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "verify": "pnpm check && pnpm lint && pnpm format:check && pnpm test",
    "prepare": "husky"
  },
  "lint-staged": {
    "*.{ts,tsx,js,mjs,cjs,json,jsonc,css,md}": ["oxfmt --no-error-on-unmatched-pattern"],
    "*.{ts,tsx,js,mjs,cjs,astro}": ["oxlint"]
  }
}
```

`.husky/pre-commit`:

```sh
pnpm exec lint-staged
pnpm exec depcruise src
```

`vitest.config.ts` includes `src/**/*.test.{ts,tsx}`, so tests sit next to their code. `playwright.config.ts` runs against the built server (`pnpm build && node dist/server/entry.mjs`), not `astro preview`, which detaches when run without a TTY.

### dependency-cruiser

`.dependency-cruiser.cjs` turns the bucket rules into errors. The `finances` repo has the full file; these are its rules:

| Rule | Fails when |
| --- | --- |
| `no-circular` | Any import cycle |
| `import-buckets-through-index` | A bucket imports another bucket's file other than `index.ts` (`app/` and `shared/` are exempt as targets) |
| `only-entry-points-import-app` | Anything but `pages/`, `actions/`, `middleware.ts` or `app/` imports `app/` |
| `shared-has-no-domain-knowledge` | `shared/` imports a bucket |
| `domain-is-pure` | `types` or `rules` import Astro, React, Drizzle, `pg` or a bucket's `store`, `flows`, `tables` or `actions` |
| `components-stay-client-safe` | A `.tsx` file imports server-only code, Drizzle or `pg` |
| `not-to-unresolvable` | An import doesn't resolve (Astro's `astro:*` modules are exempt) |
| `not-to-dev-dep` | Runtime code in `src/` imports a devDependency |

Set `tsPreCompilationDeps: true` and point `tsConfig` at `tsconfig.json` so type-only imports and path aliases resolve.

## Done means

- `pnpm verify` passes: Astro check, Oxlint, dependency-cruiser, Oxfmt and Vitest.
- Rules are pure and unit-tested without mocks. Store and flows have a few integration tests against a real Postgres.
- Every input boundary is parsed with Zod in its handler.
- No styling was added to the default app.
