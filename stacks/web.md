# Web starter stack

The default stack for new web projects. It has a small core that every project gets, plus modules a project adds when it needs them. A static profile page is the core alone. An app with accounts, stored data and interactive reports is the core with most modules.

Use it for a new web project unless the task names another stack. In an existing project, its stack wins (see "Existing code" in [ARCHITECTURE.md](../ARCHITECTURE.md)).

Pick modules from what the project needs today, not what it might need later. Adding a module later is cheap: it's new dependencies, a config entry and a folder, with no change to existing buckets. Each module below says when to add it and what it depends on.

Versions are current as of December 2026. Check current stable releases before pinning.

## Core

| Concern | Choice | Notes |
| --- | --- | --- |
| Framework | Astro 7, static output | Routing, layouts, content. Vite through Astro. No Next.js or TanStack Start alongside it |
| Language | TypeScript, `astro/tsconfigs/strictest` | Node 22 LTS or later |
| Package manager | pnpm | |
| Lint and format | Oxlint and Oxfmt | Never run a second linter or formatter beside them |
| Diagnostics | `astro check` | |
| Unit tests | Vitest | Tests sit next to their code |
| Boundaries | dependency-cruiser | Enforces the bucket rules |
| Git hooks | Husky and lint-staged | |

The UI is headless: the default app ships no colors, fonts, spacing scale, borders or CSS reset, and a design system comes in later as an adapter (see the Styling module). Use semantic HTML and keyboard-accessible behavior. Don't swap semantic elements for `div`s.

### Layout

Domain buckets as in [ARCHITECTURE.md](../ARCHITECTURE.md), with Astro's folders on top:

```
src/
  pages/          # Astro routes
  app/            # wiring: the layout, and whatever the modules add
  shared/         # no domain knowledge: Result type, dates, formatting
  <domain>/       # one bucket per domain, with index.ts as its public surface
```

Modules add `actions/` and `middleware.ts` (Server), `tables.ts` and `store.ts` in buckets (Database), `.tsx` components in buckets (React), `e2e/` (Browser tests). Create a folder when its first file lands.

Expected failures return a `Result`, defined in `src/shared/result.ts`:

```ts
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
```

### Core config

`tsconfig.json`:

```json
{
  "extends": "astro/tsconfigs/strictest",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

`.oxlintrc.json` (add `react` and `jsx-a11y` to `plugins` with the React module):

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["typescript", "unicorn", "oxc", "import", "vitest"],
  "categories": { "correctness": "error", "suspicious": "error" },
  "rules": {
    "typescript/no-explicit-any": "error",
    "typescript/no-non-null-assertion": "error",
    "typescript/consistent-type-imports": "error",
    "import/no-cycle": "error",
    "import/no-unassigned-import": ["error", { "allow": ["**/*.css"] }]
  },
  "ignorePatterns": ["dist/**", ".astro/**"]
}
```

`package.json`:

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

`vitest.config.ts` includes `src/**/*.test.{ts,tsx}`.

## Modules

### Server

Add it when the project needs anything at request time: API endpoints, form handling, sign-in, Astro Actions, middleware or server-rendered pages. A site that can be built once and served as files doesn't need it.

- Astro `output: "server"` with an adapter for the host: `@astrojs/node` in standalone mode by default, or the host's own adapter (for example `@astrojs/cloudflare` on Cloudflare Workers). A mostly static site can keep static output and opt single routes into SSR with `export const prerender = false`.
- Zod 4 validates every untrusted input in its handler, before it reaches a flow. Infer types with `z.infer` instead of keeping a hand-written copy.
- Environment variables use `astro:env`, not a parallel Zod schema.
- Handlers (pages, Actions, endpoints, middleware) parse input, call one flow and format the output. They map result errors to `ActionError` codes or HTTP statuses.

`astro.config.ts`:

```ts
import node from "@astrojs/node";
import { defineConfig } from "astro/config";

export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
});
```

### Database

Needs Server. Add it when the project stores its own data.

- PostgreSQL 18, Drizzle ORM and Drizzle Kit. Local Postgres runs through `compose.yaml`.
- Each bucket keeps its schema in `tables.ts` and its queries in `store.ts`. Drizzle Kit reads `src/*/tables.ts`.
- The Drizzle client is created once in `app/` and passed to store functions as an argument. A flow opens the transaction and passes it down, and never holds it across an outside HTTP call.

Add `DATABASE_URL` to the `astro:env` schema:

```ts
env: {
  schema: {
    DATABASE_URL: envField.string({ context: "server", access: "secret", url: true }),
  },
},
```

`drizzle.config.ts`, where the database URL is optional because `drizzle-kit generate` works without a database and only `migrate` needs it:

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

Scripts: `"db:generate": "drizzle-kit generate"` and `"db:migrate": "drizzle-kit migrate"`. Add `drizzle/**` to Oxlint's `ignorePatterns` and `drizzle/meta/**` to Oxfmt's.

### React

Add it when a page needs client-side interaction that a plain `<script>` in an Astro component can't handle cleanly: shared state across controls, a form with live validation, a sortable table.

- React 19 through `@astrojs/react`. Astro components stay the default for layout and static content. Hydrate an island only where there's interaction, never a whole page.
- A component lives in the bucket of the feature it shows. State is plain data; changes go through named reducer functions in the same bucket.
- Components get data through props (or TanStack Query, below). They never import `store`, `flows`, `tables` or `actions`. When browser code needs a bucket that has server code, give the bucket a `ui.ts` (components, labels, pure rules, types) and import that instead of `index.ts`.
- Expose `className`, `style`, `data-*` state attributes (`data-selected`, `data-sort-direction`) and composition, so a styling adapter can style components without changing them.

Add `integrations: [react()]` to `astro.config.ts`, `"jsx": "react-jsx"` and `"jsxImportSource": "react"` to `tsconfig.json`'s `compilerOptions`, and `react` and `jsx-a11y` to Oxlint's plugins.

### Data UI

Needs React. Add each package for a concrete use, not by default:

| Package | Add when |
| --- | --- |
| `@tanstack/react-query` | Islands load or change server data (needs Server). Query keys, options and Action calls go in the bucket's `queries.ts` |
| `@tanstack/react-table`, headless | A feature has a real table: sorting, filtering, pagination |
| `@tanstack/react-virtual` | A list is measured to be slow |
| `@tanstack/react-form` | A form is complex enough that field management pays off. Zod stays the only validation |
| `@tanstack/store` | Local state, Query and URL parameters can't cover the shared state |

State, in order of preference: React local state, TanStack Query for server state, URL parameters for shareable filters, Astro server state. Never copy server state into a second client store. Don't add TanStack Router or Start: Astro routes.

### Charts

Needs React. Use D3's modular packages, starting with `d3-scale` and adding `d3-shape`, `d3-format` or others when a chart needs them. React owns the DOM; D3 only computes scales and paths. Charts get normalized data through props. Marks paint with `currentColor` so any stylesheet can override them, and each chart offers the same data as a table.

### Styling

Add it when the project adopts a design system, or needs utility classes for one.

The look comes from the project's design system and nothing else. Until the project adopts one, the app stays headless. Don't fill the gap with a third-party component kit or theme (shadcn/ui, Starwind, DaisyUI, MUI, Chakra and the like) or a font the design system doesn't name: each brings its own look, props and theme machinery, and the design system would have to undo them before it could come in.

- Implement the design system's tokens and components in the project, as an adapter over the headless components. Keep its token names and roles; translate only their form (`color-bg` becomes `--color-bg` in CSS).
- Record the design system version the project follows in a `DESIGN_SYSTEM_VERSION` file at its root: one line, `MAJOR.MINOR.PATCH`. Create it when the project adopts the system.
- When the design system releases, read its changelog from the recorded version on, apply every breaking change, take what helps from the additions, then raise the recorded version. Never record a version you haven't fully applied.
- To change a component, or add one the design system lacks, follow "Components" in [UI.md](../UI.md): if the spec doesn't already say it, it changes in the same task. Never borrow a component from a kit.
- Serve the fonts the design system names with the app, from a package such as `@fontsource/*` or the project's own files, never from a font service at runtime. Use `font-display: optional`, so a face that isn't ready by first paint is skipped for that visit instead of swapping in.

- Tailwind CSS v4 through `@tailwindcss/vite`, loading utilities only: no Preflight, no default theme. A design system supplies its own `@theme` as an adapter.
- No component hardcodes Tailwind classes or depends on Tailwind in its API.

`src/app/tailwind.css`, imported once by the layout:

```css
@import "tailwindcss/utilities.css" layer(utilities);
```

Add `vite: { plugins: [tailwindcss()] }` to `astro.config.ts`.

### i18n

Add it when the project has user-facing text, per "Internationalization" in [ARCHITECTURE.md](../ARCHITECTURE.md). Use i18next, with message keys prefixed by the owning bucket. Format dates, numbers and currency with `Intl`.

### Browser tests

Add it when a page has behavior worth checking in a browser: navigation, forms, islands. Playwright, with tests in the top-level `e2e/` because they cross buckets. Script: `"test:e2e": "playwright test"`.

Run tests against the production build, not the dev server. With the Server module and the Node adapter, the web server command is `pnpm build && node dist/server/entry.mjs` (`astro preview` detaches when run without a TTY). For static output, build and serve `dist/` with a static file server.

Add a test that guards the headless rule: with no CSS reset, `body` keeps its 8px margin and `h1` its 32px font size.

## dependency-cruiser rules

`.dependency-cruiser.cjs` turns the bucket rules into errors. Copy it as is: the patterns for modules a project doesn't use match nothing, so they cost nothing and start working when the module is added. When a module brings a new framework package, add it to `FRAMEWORK_PACKAGES`.

A bucket is any folder directly under `src/` except the Astro entry points (`pages/`, `actions/`, `middleware.ts`) and `app/`, which wires buckets together. The `comment` on each rule is the message dependency-cruiser prints when the rule fails.

```js
const ENTRY_POINTS = "^src/(app|pages|actions)/|^src/middleware\\.ts$";
const DOMAIN_FILES = "^src/[^/]+/(types|rules)(\\.ts$|/)";
const SERVER_ONLY = "^src/[^/]+/(store|flows|tables|actions)(\\.ts$|/)";
const FRAMEWORK_PACKAGES = "node_modules/(astro|@astrojs|react|react-dom|drizzle-orm|pg)/";

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment:
        "No cycles between modules. If two buckets need each other, the shared part is its own bucket.",
      from: {},
      to: { circular: true },
    },
    {
      name: "import-buckets-through-index",
      severity: "error",
      comment:
        "Buckets import each other only through index.ts. shared/ is a set of standalone modules, imported directly.",
      from: { path: "^src/([^/]+)/" },
      to: {
        path: "^src/[^/]+/",
        pathNot: ["^src/$1/", "^src/[^/]+/index\\.ts$", "^src/app/", "^src/shared/"],
      },
    },
    {
      name: "only-entry-points-import-app",
      severity: "error",
      comment: "app/ knows every bucket, so only Astro entry points may import it.",
      from: { path: "^src/", pathNot: ENTRY_POINTS },
      to: { path: "^src/app/" },
    },
    {
      name: "shared-has-no-domain-knowledge",
      severity: "error",
      comment: "shared/ never imports a domain bucket.",
      from: { path: "^src/shared/" },
      to: { path: "^src/", pathNot: "^src/shared/" },
    },
    {
      name: "domain-is-pure",
      severity: "error",
      comment: "types and rules never import a framework, the database or server-only code.",
      from: { path: DOMAIN_FILES, pathNot: "\\.test\\.ts$" },
      to: { path: [FRAMEWORK_PACKAGES, SERVER_ONLY] },
    },
    {
      name: "components-stay-client-safe",
      severity: "error",
      comment:
        "React components get data through props or TanStack Query, never from store or flows.",
      from: { path: "\\.tsx$" },
      to: { path: [SERVER_ONLY, "node_modules/(pg|drizzle-orm)/"] },
    },
    {
      name: "not-to-unresolvable",
      severity: "error",
      comment:
        "Every import must resolve. Astro virtual modules (astro:*) are resolved by Astro at build time.",
      from: {},
      to: { couldNotResolve: true, pathNot: "^astro:" },
    },
    {
      name: "not-to-dev-dep",
      severity: "error",
      comment: "Runtime code must not depend on devDependencies.",
      from: { path: "^src/", pathNot: "\\.test\\.tsx?$" },
      to: { dependencyTypes: ["npm-dev"], dependencyTypesNot: ["type-only"] },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      mainFields: ["module", "main", "types", "typings"],
    },
  },
};
```

When a bucket wraps an outside system (a payment provider, a bank API), add its folder to `SERVER_ONLY` so domain code and components can't reach it.

## Done means

The general rule is "Done means" in [ARCHITECTURE.md](../ARCHITECTURE.md). For this stack:

- `pnpm verify` passes: Astro check, Oxlint, dependency-cruiser, Oxfmt and Vitest.
- Rules are pure and unit-tested without mocks. With the Database module, store and flows have a few integration tests against a real Postgres.
- With the Server module, every input boundary is parsed with Zod in its handler.
- With the Browser tests module, `pnpm test:e2e` passes against the production build, and each changed page was opened and looked at, not only tested.
- No styling was added to the default app unless the project adopted a design system, and no third-party component kit was added at all. A project that adopted one has a current `DESIGN_SYSTEM_VERSION`.
