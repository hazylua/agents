// The Worker that serves hazylua.dev/agents/*, and the same at its workers.dev address: static files only, no code.
// Each repository published on hazylua.dev has its own Worker, named hazylua-<repository>, which owns the path named
// after the repository and nothing outside it. `node build.mjs` writes the files to dist/, whose root is the domain's
// root, and `cf deploy dist` uploads them.
import { defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "hazylua-agents",
    compatibilityDate: "2026-11-20",
    // A second address on workers.dev, beside the domain's routes below: some network filters block a young domain such
    // as hazylua.dev but let workers.dev through. Both serve the same files under /agents.
    workersDev: true,
    assets: {
      // /agents/ serves agents/index.html, which build.mjs fills with the whole suite as plain text.
      htmlHandling: "auto-trailing-slash",
    },
    triggers: [
      triggers.fetch({ pattern: "hazylua.dev/agents", zone: "hazylua.dev" }),
      triggers.fetch({ pattern: "hazylua.dev/agents/*", zone: "hazylua.dev" }),
    ],
  },
});
