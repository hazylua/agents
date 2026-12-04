# Agent guidelines

## Writing

Write like an engineer talking to a colleague: plain words, direct claims, concrete examples. This covers chat replies, docs, code comments, commit messages and PR descriptions.

- Use the plain word: "use" not "utilize", "is" not "serves as", "help" not "facilitate". Skip words that only sound impressive (delve, tapestry, pivotal, testament to, game-changer, vibrant, seamless).
- If you catch filler, cut it or replace it with the specific point. Don't swap in a synonym.
- No "it's important to note" or "it's worth mentioning". When you're actually unsure, say so plainly and say why.
- No "Moreover/Furthermore/Additionally" chains, no "It's not X, it's Y", no rhetorical question followed by its answer, no lists of three just for rhythm.
- Lead with the answer. No opening praise, no closing recap, no "let me know if you'd like…" offers.
- Vary sentence length. Contractions are fine. Active voice. Em dashes rarely.
- Use bullets and headers only when the content is a list or long enough to need navigation.
- Same rules in Portuguese: no "vale ressaltar", "é importante destacar", "no cenário atual".

## Code

In code projects, follow [ARCHITECTURE.md](ARCHITECTURE.md) for how to structure, write and test code. The rules below still apply.

- Comments explain why, not what. Don't narrate obvious code.
- Names say what the thing does. No Enhanced/Advanced/Smart prefixes. Follow the existing codebase's naming conventions, even when they differ from these rules.
- Commit messages: imperative mood, say what changed and why. "Fix null deref in invoice export when customer has no tax ID", not "Update code" or "Improve handling".
- Docstrings describe behavior, inputs, outputs and failure cases. No sales pitch.
- Don't add trailers to git commits messages and the like, as a housekeeping rule. For example, no "Co-authored by:" trailers. Keep them clean.

## Publishing on hazylua.dev

A repository that publishes pages on hazylua.dev gets one path on the domain, named after the repository, and its own Cloudflare Worker that serves only that path.

- **Path:** `hazylua.dev/<repository>/`. A repository named `designs` serves `hazylua.dev/designs/` and everything below it, and nothing outside it. Never claim the domain root or another repository's path.
- **Worker name:** `hazylua-<repository>`, so `hazylua-designs`. Use the same name as the package name of the deploy folder.
- **Routes:** `hazylua.dev/<repository>` and `hazylua.dev/<repository>/*`, in the `hazylua.dev` zone. Turn on the workers.dev address too, and serve the same paths there (`hazylua-<repository>.<account>.workers.dev/<repository>/`), for networks that block the domain.
- **Paths below the root follow the repository's folders.** A tool in `tools/palette-generator/` is served at `/<repository>/tools/palette-generator/`. `/<repository>/` is a plain index page linking what the repository publishes, and each published folder with more than one entry gets the same kind of index.
- **Build output mirrors the domain.** The build writes to `dist/`, whose root is the domain's root, so every file lands under `dist/<repository>/`. Pages use relative links, so they work at any path and on both addresses.
- **Renaming a Worker creates a new one.** Cloudflare doesn't move routes, builds or the workers.dev address to the new name. When a Worker's name changes, say which old Worker, routes and build connection the owner must remove or reconnect by hand.

A static-only Worker for a repository named `designs`, in `cloudflare.config.ts`:

```ts
import { defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "hazylua-designs",
    compatibilityDate: "2026-11-20",
    workersDev: true,
    assets: { htmlHandling: "auto-trailing-slash" },
    triggers: [
      triggers.fetch({ pattern: "hazylua.dev/designs", zone: "hazylua.dev" }),
      triggers.fetch({ pattern: "hazylua.dev/designs/*", zone: "hazylua.dev" }),
    ],
  },
});
```
