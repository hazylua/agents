import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { commentProblems, globToRegExp } from "./comments.mjs";

const patch = (...rows) => [`@@ -1,0 +1,${rows.length} @@`, ...rows].join("\n");
const added = (filename, ...lines) => ({ filename, status: "modified", patch: patch(...lines.map((l) => `+${l}`)) });
const problemsIn = (files, options) => commentProblems(files, options).problems;

describe("commentProblems", () => {
  it("rejects doc comments that repeat the field, as past changes added them", () => {
    const problems = problemsIn([added("src/reports/rules.ts", "  /** income minus expenses */", "  net: Money;")]);
    assert.deepEqual(problems, [{ file: "src/reports/rules.ts", line: 1, endLine: 1, text: "income minus expenses" }]);
  });

  it("reports a multi-line comment once, from its first line", () => {
    const problems = problemsIn([
      added("src/a.ts", "/**", " * Income, expenses and net over all the transactions,", " * one row per currency.", " */", "export function totals() {}"),
    ]);
    assert.equal(problems.length, 1);
    assert.equal(problems[0].line, 1);
    assert.equal(problems[0].endLine, 4);
  });

  it("doesn't take a note about !important for a /*! comment", () => {
    const files = [added("a.css", "/* Autofill paints its own background,", "   !important wins over it. */", ":autofill { background: none !important; }")];
    assert.equal(problemsIn(files).length, 1);
  });

  it("reads the :// of an address in page text as text", () => {
    const files = [
      added("index.html", '<a href="/">hazylua<span class="scheme">://</span></a>', "<p>Served at https://hazylua.dev/ and its mirror.</p>"),
      added("Page.astro", "<p>See https://hazylua.dev/finances/ for the app.</p>", "<!-- the old banner -->"),
    ];
    assert.deepEqual(problemsIn(files), [{ file: "Page.astro", line: 2, endLine: 2, text: "the old banner" }]);
  });

  it("allows a comment that links the outside constraint it explains", () => {
    const files = [
      added(
        "check.mjs",
        "// GitHub lists at most 250 commits of a pull request:",
        "// https://docs.github.com/en/rest/pulls/pulls#list-commits-on-a-pull-request",
        "for (let page = 1; page <= 3; page++) {}",
      ),
    ];
    assert.deepEqual(problemsIn(files), []);
  });

  it("allows license headers, tool directives and comments a linter requires", () => {
    const files = [
      added("a.ts", "// SPDX-License-Identifier: MIT", "// @ts-expect-error the library's types miss this overload", "x();"),
      added("b.ts", "// eslint-disable-next-line no-console -- printing is the command's output", "console.log(1);"),
      added("c.rs", "    // SAFETY: the handle stays open until the guard drops.", "    unsafe { close(handle) };"),
      added("d.py", "import os  # noqa: F401"),
      added("e.sh", "#!/usr/bin/env bash"),
      added("f.user.js", "// ==UserScript==", "// @name        Full thread", "// ==/UserScript=="),
    ];
    assert.deepEqual(problemsIn(files), []);
  });

  it("rejects narration, trailing comments and Rust doc comments", () => {
    const problems = problemsIn([
      added("a.ts", "const limit = 15; // the shortest password"),
      added("b.rs", "/// Returns the segment index.", "pub fn index() {}"),
      added("c.py", "# loop over the rows", "for row in rows: pass"),
      added("d.astro", "<!-- the page head -->", "<header></header>"),
      added("e.css", "/* Buttons */", ".button { color: red; }"),
    ]);
    assert.deepEqual(
      problems.map((p) => `${p.file}:${p.text}`),
      [
        "a.ts:the shortest password",
        "b.rs:Returns the segment index.",
        "c.py:loop over the rows",
        "d.astro:the page head",
        "e.css:Buttons",
      ],
    );
  });

  it("treats a JSX comment on its own line as one block", () => {
    const problems = problemsIn([added("a.astro", "{/* SELF's Sidebar, a popover", "   so the phone opens it as a drawer */}", "<nav></nav>")]);
    assert.equal(problems.length, 1);
  });

  it("doesn't mistake code for comments", () => {
    const files = [
      added("a.ts", 'const url = "https://example.com/a//b";', "const pattern = /https?:\\/\\//i;", "const glob = '**/*.ts';"),
      added("b.ts", "const text = `", "// inside a template literal", "`;"),
      added("c.css", "* { box-sizing: border-box; }", "a[href^='//'] { color: red; }"),
      added("d.sh", 'echo "$#" ${#name}'),
    ];
    assert.deepEqual(problemsIn(files), []);
  });

  it("checks only added lines, carrying block comments over from context", () => {
    const file = {
      filename: "a.ts",
      status: "modified",
      patch: ["@@ -1,3 +1,4 @@", " /**", "- * Old text.", "+ * New text.", "  */", " // unchanged comment"].join("\n"),
    };
    assert.deepEqual(problemsIn([file]).map((p) => [p.line, p.text]), [[2, "New text."]]);
  });

  it("allows doc comments only on the public API the repository names", () => {
    const files = [
      added("systems/self/impl/web/button.ts", "/** Renders a button with the given label. */", "export function button() {}"),
      added("systems/self/impl/web/state.ts", "// keep in sync", "export const x = 1;"),
      added("src/app/button.ts", "/** Renders a button. */", "export function button() {}"),
    ];
    const problems = problemsIn(files, { publicApi: ["systems/*/impl/**"] });
    assert.deepEqual(problems.map((p) => p.file), ["systems/self/impl/web/state.ts", "src/app/button.ts"]);
  });

  it("skips ignored, removed, non-code and patchless files", () => {
    const { problems, skipped } = commentProblems(
      [
        added("vendor/self-web/components.css", "/* vendored */"),
        added("server/worker-configuration.d.ts", "// generated"),
        added("notes/extra.ts", "// mine"),
        added("README.md", "<!-- a note -->"),
        { filename: "src/old.ts", status: "removed", patch: patch("-// gone") },
        { filename: "src/huge.ts", status: "added" },
      ],
      { ignore: ["notes/**"] },
    );
    assert.deepEqual(problems, []);
    assert.deepEqual(skipped, ["src/huge.ts"]);
  });
});

describe("globToRegExp", () => {
  it("matches across folders with ** and within one with *", () => {
    assert.ok(globToRegExp("**/vendor/**").test("my-history/vendor/self-web/a.css"));
    assert.ok(globToRegExp("**/vendor/**").test("vendor/a.css"));
    assert.ok(globToRegExp("src/*.ts").test("src/a.ts"));
    assert.ok(!globToRegExp("src/*.ts").test("src/a/b.ts"));
  });
});
