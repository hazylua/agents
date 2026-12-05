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

## Housekeeping

Commit messages, pull request descriptions, tags, release notes and anything else that stays in a project's history must be self-contained. A reader who has only the repository should understand what changed and why, without access to the conversation, tool or person that produced it.

- No trailers. For example, don't add "Co-authored-by:", "Signed-off-by:" or a "Generated with" line.
- No references to outside context: chat threads, sessions, prompts, who asked for the change, or links to the tool that made it. If a reason came from a conversation, write the reason itself.
- A link to the same repository's own issues or pull requests is fine, as long as the message still says what it needs to without following the link.

## Writing instructions

When you write a rule for agents, in this file or any other:

- **State the general rule first, independent of any one tool, host or platform.** Say what must hold and why, in terms that still apply if the tool changes.
- **Then add a section per specific case** (a host, a language, a framework) that says how to meet the rule there: names, config, commands, pitfalls. A specific section adds to the general rule and never contradicts it.
- When only one case exists today, still write the general rule and that one case separately, so a second case is a new section and not a rewrite.

## Publishing on hazylua.dev

A repository that publishes pages on hazylua.dev gets one path on the domain, named after the repository, and one deployment of its own that serves only that path. This holds on any host.

- **Path:** `hazylua.dev/<repository>/`. A repository named `notes` serves `hazylua.dev/notes/` and everything below it, and nothing outside it. Never claim the domain root or another repository's path.
- **Deployment name:** `hazylua-<repository>`, so `hazylua-notes`, for whatever the host calls a deployment (a Worker, a site, a service, an app).
- **Paths below the root follow the repository's folders.** A tool in `tools/converter/` is served at `/<repository>/tools/converter/`. `/<repository>/` is a plain index page linking what the repository publishes, and each published folder with more than one entry gets the same kind of index.
- **Build output mirrors the domain.** The build writes to `dist/`, whose root is the domain's root, so every file lands under `dist/<repository>/`. Pages use relative links, so they work at any path and on any second address the host gives.
- **A fallback address.** Where the host offers its own address beside the domain, turn it on and serve the same paths there, for networks that block a young domain.
- **Renaming a deployment may create a new one.** Check whether the host moves routes, build connections and addresses to the new name. Where it doesn't, say which old deployment, routes and build connection the owner must remove or reconnect by hand.

### On Cloudflare

- The deployment is a Worker named `hazylua-<repository>` serving static assets, with no code unless a page needs a server.
- Routes: `hazylua.dev/<repository>` and `hazylua.dev/<repository>/*`, in the `hazylua.dev` zone. A Pages project can't serve one path of a domain, so use a Worker.
- Fallback address: set `workersDev: true`, which serves the same files at `hazylua-<repository>.<account>.workers.dev/<repository>/`.
- Set `htmlHandling: "auto-trailing-slash"` so `/x/` serves `x/index.html`.
- Deploy with Workers Builds from the default branch: build command `npm run build`, deploy command `npx cf deploy dist`, in the folder holding the config. Workers Builds is tied to the Worker's name, so a config whose name differs from the connected Worker doesn't deploy there.
- Renaming: rename the Worker in the dashboard before merging a config with the new name. That keeps its routes and build connection. Deploying a new name without renaming creates a second Worker and leaves the old one serving its routes.

A static-only Worker for a repository named `notes`, in `cloudflare.config.ts`:

```ts
import { defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "hazylua-notes",
    compatibilityDate: "2026-11-20",
    workersDev: true,
    assets: { htmlHandling: "auto-trailing-slash" },
    triggers: [
      triggers.fetch({ pattern: "hazylua.dev/notes", zone: "hazylua.dev" }),
      triggers.fetch({ pattern: "hazylua.dev/notes/*", zone: "hazylua.dev" }),
    ],
  },
});
```
