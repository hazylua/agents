# agents

Instruction files for coding agents: [AGENTS.md](AGENTS.md) is the entry point, [ARCHITECTURE.md](ARCHITECTURE.md) covers code, and [stacks/](stacks/) holds starter stacks.

They're published at <https://hazylua.dev/agents/>, which returns every file in one plain-text document, so an agent can load the whole suite with one fetch. [llms.txt](https://hazylua.dev/agents/llms.txt) lists the files, and each one is also served on its own, such as <https://hazylua.dev/agents/AGENTS.md>. `tools/cloudflare` builds the files, and the Deploy workflow publishes them on every push to `main`.
