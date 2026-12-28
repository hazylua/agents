// Builds what hazylua.dev/agents/* serves into dist/, whose root is the domain's root. The point is that an agent or
// harness can fetch one URL and get every instruction file, so the main page is plain text, not HTML:
//   agents/index.html      the page at /agents/: the whole suite in one markdown document, served as text/plain
//   agents/llms-full.txt   the same document, under the name llms.txt readers look for
//   agents/llms.txt        an index in the llms.txt format, linking each file
//   agents/VERSION         the suite's version, one integer from VERSION in the repository, so a reader can check it
//                          cheaply and fetch everything again only when it changes
//   agents/<file>.md       each instruction file as-is, at the path it has in the repository (AGENTS.md, stacks/web.md)
//   _headers               the text type for the main page and the .md files, which browsers would otherwise download
// Tooling, not part of any instruction: plain Node 22 or later, no dependencies beyond wrangler for deploying.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
const dist = join(here, "dist");
const root = join(dist, "agents"); // the path this repository owns on hazylua.dev, by its name

// What each file is for, in reading order. A markdown file in the repository root or stacks/ that isn't listed here is
// still published, after these, so a new file is never left out; give it a line here to place and describe it.
const KNOWN = [
  ["AGENTS.md", "Start here. How to write, code, keep history clean and write instructions."],
  ["ARCHITECTURE.md", "How to structure, write and test code."],
  ["UI.md", "How interface text and behavior read. Read it for tasks that change what a user sees."],
  ["PUBLISHING.md", "How a repository publishes on hazylua.dev. Read it for tasks that build or deploy a site."],
  ["SOUL.md", "Who the agent is."],
  ["MEMORY.md", "What the agent remembers between tasks."],
];
const STACK_NOTE = "A starter stack, used when ARCHITECTURE.md points to it.";
const SKIP = new Set(["README.md"]); // about the repository, not an instruction

const version = readFileSync(join(repo, "VERSION"), "utf8").trim();
if (!/^[1-9]\d*$/.test(version)) throw new Error(`VERSION must hold one positive integer, found "${version}"`);

const mdIn = (dir) =>
  existsSync(join(repo, dir))
    ? readdirSync(join(repo, dir)).filter((n) => n.endsWith(".md") && !SKIP.has(n)).sort().map((n) => (dir ? `${dir}/${n}` : n))
    : [];
const found = [...mdIn(""), ...mdIn("stacks")];
const ordered = [...KNOWN.map(([p]) => p).filter((p) => found.includes(p)), ...found.filter((p) => !KNOWN.some(([k]) => k === p))];

// A file holding only its title is a placeholder; publishing it would cost readers a fetch for nothing.
const files = ordered
  .map((path) => ({ path, text: readFileSync(join(repo, path), "utf8").replace(/\r\n/g, "\n").trimEnd() + "\n" }))
  .filter((f) => f.text.split("\n").filter((l) => l.trim() && !/^#\s/.test(l)).length > 0)
  .map((f) => ({ ...f, note: KNOWN.find(([p]) => p === f.path)?.[1] ?? (f.path.startsWith("stacks/") ? STACK_NOTE : "") }));

const listing = files.map((f) => `- [${f.path}](${f.path})${f.note ? `: ${f.note}` : ""}`).join("\n");
const intro = `Instruction files for coding agents. Follow them unless the user's instructions for the task say otherwise.`;
const versionNote = `Version ${version}. The version goes up with every change to any file. If you keep a copy, note its version and fetch [VERSION](VERSION), which holds only the number; fetch the files again when it differs.`;

const full = `# Agent instructions

${versionNote}

${intro} This document holds every file, in order, each between \`<!-- file: <path> -->\` and \`<!-- end: <path> -->\`. Links between files use the paths below. To keep them in a project, save each section under its path.

${listing}

${files.map((f) => `<!-- file: ${f.path} -->\n\n${f.text}\n<!-- end: ${f.path} -->`).join("\n\n")}
`;

const index = `# Agent instructions

> ${intro}

${versionNote}

The whole suite in one file: [llms-full.txt](llms-full.txt), also served at this folder's own address.

## Files

${listing}
`;

rmSync(dist, { recursive: true, force: true });
for (const f of files) {
  mkdirSync(dirname(join(root, f.path)), { recursive: true });
  writeFileSync(join(root, f.path), f.text);
}
mkdirSync(root, { recursive: true });
cpSync(join(repo, "brand"), join(root, "brand"), { recursive: true });
writeFileSync(join(root, "index.html"), full);
writeFileSync(join(root, "llms-full.txt"), full);
writeFileSync(join(root, "llms.txt"), index);
writeFileSync(join(root, "VERSION"), `${version}\n`);

// The main page is markdown under an index.html name, so it answers at /agents/; say what it really is. text/plain,
// not text/markdown, because some browsers download text/markdown instead of showing it. A * also matches across /, so
// /agents/*.md covers stacks/ too.
const text = "  Content-Type: text/plain; charset=utf-8\n";
writeFileSync(
  join(dist, "_headers"),
  ["/agents", "/agents/", "/agents/index.html", "/agents/*.md", "/agents/VERSION"].map((p) => `${p}\n${text}`).join(""),
);
console.log(`dist/ ready: version ${version}, ${files.length} instruction files for /agents/ (${files.map((f) => f.path).join(", ")})`);
