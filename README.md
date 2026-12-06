# agents

Instruction files for coding agents: [AGENTS.md](AGENTS.md) is the entry point, [ARCHITECTURE.md](ARCHITECTURE.md) covers code, and [stacks/](stacks/) holds starter stacks.

They're published at <https://hazylua.dev/agents/>, which returns every file in one plain-text document, so an agent can load the whole suite with one fetch. [llms.txt](https://hazylua.dev/agents/llms.txt) lists the files, and each one is also served on its own, such as <https://hazylua.dev/agents/AGENTS.md>. `tools/cloudflare` builds the files, and the Deploy workflow publishes them on every push to `main`.

`VERSION` holds the suite's version, one integer. Every pull request raises it by one, and the Version workflow fails a pull request that doesn't. The published files carry it, and <https://hazylua.dev/agents/VERSION> returns only the number, so an agent with a saved copy can tell when to fetch again.

## License

Anyone may use, change and share these files for free for noncommercial purposes. Selling them or using them commercially is not allowed. The instruction files (the Markdown files) are under [CC BY-NC 4.0](LICENSE-CONTENT), and the code in `tools/` is under [PolyForm Noncommercial 1.0.0](LICENSE). Both cover every version of the repository, including commits made before the license files were added.
