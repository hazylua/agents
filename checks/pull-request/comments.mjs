const C_LIKE = { line: ["//"], block: [["/*", "*/"]] };
const SYNTAX = {
  c: C_LIKE,
  css: { line: [], block: [["/*", "*/"]] },
  scss: C_LIKE,
  markup: { line: ["//"], block: [["/*", "*/"], ["<!--", "-->"]] },
  hash: { line: ["#"], block: [] },
  lua: { line: ["--"], block: [["--[[", "]]"]] },
};
const EXTENSION_SYNTAX = {
  ...Object.fromEntries(
    "ts tsx mts cts js jsx mjs cjs rs go java kt kts swift c h cc cpp hpp cs scala dart".split(" ").map((e) => [e, "c"]),
  ),
  css: "css",
  scss: "scss",
  less: "scss",
  astro: "markup",
  vue: "markup",
  svelte: "markup",
  html: "markup",
  py: "hash",
  sh: "hash",
  bash: "hash",
  rb: "hash",
  ps1: "hash",
  lua: "lua",
};

export const DEFAULT_IGNORE = [
  "**/vendor/**",
  "**/node_modules/**",
  "**/dist/**",
  "**/generated/**",
  "**/*.min.*",
  "**/worker-configuration.d.ts",
];

const LINK = /https?:\/\/\S/;
const LICENSE = /\bSPDX-License-Identifier\b|\bcopyright\b|\blicensed under\b/i;
const DIRECTIVE =
  /^(@|!(?!important\b)|==\/?UserScript==|#__PURE__|<reference|SAFETY:|eslint|oxlint|biome-ignore|deno-lint-ignore|prettier-ignore|stylelint-|istanbul ignore|[cv]8 ignore|noqa|type:\s*ignore|pyright:|ruff:|fmt:|rustfmt::|-\*-)/i;

export function syntaxOf(filename) {
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  return SYNTAX[EXTENSION_SYNTAX[extension]];
}

export function globToRegExp(glob) {
  let pattern = "";
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (glob.startsWith("**/", i)) {
      pattern += "(?:.*/)?";
      i += 2;
    } else if (glob.startsWith("**", i)) {
      pattern += ".*";
      i += 1;
    } else if (char === "*") pattern += "[^/]*";
    else if (char === "?") pattern += "[^/]";
    else pattern += char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${pattern}$`);
}

export const matchesAny = (path, globs) => globs.some((glob) => globToRegExp(glob).test(path));

function scanLine(text, syntax, state) {
  const segments = [];
  let i = 0;
  let code = "";
  while (i < text.length) {
    if (state.block) {
      const end = text.indexOf(state.block.close, i);
      const stop = end === -1 ? text.length : end + state.block.close.length;
      segments.push({ text: text.slice(i, stop), doc: state.block.doc });
      if (end !== -1) state.block = null;
      i = stop;
      continue;
    }
    const char = text[i];
    if (state.quote) {
      if (char === "\\") i += 2;
      else {
        if (char === state.quote) state.quote = null;
        i++;
      }
      continue;
    }
    if (char === "\\") {
      code += text.slice(i, i + 2);
      i += 2;
      continue;
    }
    const open = syntax.block.find(([start]) => text.startsWith(start, i));
    if (open) {
      const doc = open[0] === "/*" && text[i + 2] === "*" && text[i + 3] !== "/";
      state.block = { close: open[1], doc };
      continue;
    }
    const line = syntax.line.find((start) => text.startsWith(start, i));
    if (line && (line !== "#" || i === 0 || /\s/.test(text[i - 1])) && !(line === "//" && text[i - 1] === ":")) {
      const rest = text.slice(i);
      segments.push({ text: rest, doc: /^\/\/[/!]/.test(rest) && !rest.startsWith("////") });
      break;
    }
    if (char === '"' || char === "'" || char === "`") state.quote = char;
    code += char;
    i++;
  }
  if (state.quote !== "`") state.quote = null;
  return { segments, fullLine: /^[\s{}]*$/.test(code) };
}

export function commentText(segment) {
  return segment
    .replace(/^\s*(\/\/[/!]?|\/\*\*?|<!--|--\[\[|--|#)/, "")
    .replace(/(\*\/|-->|\]\])\s*$/, "")
    .replace(/^\s*\*(?!\/)/, "")
    .trim();
}

export function addedComments(patch, syntax) {
  const comments = [];
  const state = { block: null, quote: null };
  let lineNumber = 0;
  for (const row of patch.split("\n")) {
    const hunk = row.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunk) {
      lineNumber = Number(hunk[1]);
      state.block = null;
      state.quote = null;
      continue;
    }
    if (row.startsWith("-") || row.startsWith("\\")) continue;
    const added = row.startsWith("+");
    const startsInBlock = state.block !== null;
    const { segments, fullLine } = scanLine(row.slice(1), syntax, state);
    if (added && segments.length) {
      comments.push({
        line: lineNumber,
        text: segments.map((s) => commentText(s.text)).join(" ").trim(),
        doc: segments.some((s) => s.doc),
        continues: fullLine && (startsInBlock || segments[0].text.trimStart().startsWith(syntax.line[0] ?? "\0")),
        fullLine,
      });
    }
    lineNumber++;
  }
  return comments;
}

function groupBlocks(comments) {
  const blocks = [];
  for (const comment of comments) {
    const previous = blocks.at(-1);
    const last = previous?.at(-1);
    if (last && comment.fullLine && last.fullLine && comment.line === last.line + 1) previous.push(comment);
    else blocks.push([comment]);
  }
  return blocks;
}

function isAllowed(block, publicApi) {
  return block.some(
    (c) => LINK.test(c.text) || LICENSE.test(c.text) || DIRECTIVE.test(c.text) || (c.doc && publicApi),
  );
}

export function commentProblems(files, { publicApi = [], ignore = [] } = {}) {
  const problems = [];
  const skipped = [];
  for (const file of files) {
    if (file.status === "removed") continue;
    const syntax = syntaxOf(file.filename);
    if (!syntax || matchesAny(file.filename, [...DEFAULT_IGNORE, ...ignore])) continue;
    if (!file.patch) {
      skipped.push(file.filename);
      continue;
    }
    const isPublicApi = matchesAny(file.filename, publicApi);
    for (const block of groupBlocks(addedComments(file.patch, syntax))) {
      if (isAllowed(block, isPublicApi)) continue;
      const text = block.map((c) => c.text).filter(Boolean).join(" ");
      problems.push({
        file: file.filename,
        line: block[0].line,
        endLine: block.at(-1).line,
        text: text.length > 120 ? `${text.slice(0, 117)}...` : text,
      });
    }
  }
  return { problems, skipped };
}
