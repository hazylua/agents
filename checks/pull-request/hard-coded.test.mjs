import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canHoldText, hardCodedProblems, hardCodedText } from "./hard-coded.mjs";

const texts = (filename, ...lines) => hardCodedText(lines.join("\n"), filename).map((found) => found.text);

describe("hardCodedText", () => {
  it("finds text between tags and in text attributes", () => {
    assert.deepEqual(
      texts(
        "src/reports/List.tsx",
        "export const List = ({ onDelete }: Props) => (",
        '  <p className="muted row" title="Saved reports">',
        "    No saved reports",
        "    <button aria-label={`Delete ${name}`} onClick={() => onDelete(a < b)}>Delete</button>",
        "  </p>",
        ");",
      ),
      ["Saved reports", "No saved reports", "Delete {…}", "Delete"],
    );
  });

  it("finds text in both branches of a condition", () => {
    assert.deepEqual(texts("a.js", "button.textContent = isOn ? 'Stop' : 'Start';"), ["Stop", "Start"]);
  });

  it("finds sentences in plain strings and templates", () => {
    assert.deepEqual(texts("a.ts", "const words = [`${count} accounts`, 'Not connected', { message: 'Saved' }];"), [
      "{…} accounts",
      "Not connected",
      "Saved",
    ]);
  });

  it("finds text inside HTML strings", () => {
    assert.deepEqual(texts("a.js", 'panel.innerHTML = `<style>a { color: red; }</style><b id="x">${n} Ready</b>`;'), ["{…} Ready"]);
  });

  it("reads an Astro file's frontmatter, body and scripts", () => {
    assert.deepEqual(
      texts(
        "src/pages/index.astro",
        "---",
        'const empty = "No accounts yet";',
        "---",
        "<h1>Overview</h1>",
        '{open ? <p>{t("a.b")}</p> : <p>Closed</p>}',
        '<script>alert("Saved");</script>',
        "<style>h1 { color: red; }</style>",
      ),
      ["No accounts yet", "Overview", "Closed", "Saved"],
    );
  });

  it("finds text in Rust, past lifetimes, characters and raw strings", () => {
    assert.deepEqual(
      texts(
        "src/app/mod.rs",
        "fn hint<'a>(name: &'a str) -> String {",
        "    let quote = '\"';",
        '    let raw = r#"say "x""#;',
        '    ui.label("Clips");',
        '    format!("Couldn\'t save {name}: \\',
        '             try again")',
        "}",
      ),
      ["Clips", "Couldn't save {…}: try again"],
    );
  });

  it("accepts message keys and strings that aren't text", () => {
    assert.deepEqual(
      texts(
        "src/a.tsx",
        'import { t } from "../i18n";',
        'const query = "SELECT id FROM accounts where id = 1";',
        'headers.set("Cache-Control", "no-store");',
        'const usage = "usage: build --out <folder>";',
        "const words = /It's a \"quoted\" word/;",
        'const isReady = useState<Map<string, number>>("idle");',
        "const view = (",
        '  <Panel className={open ? "is-open row" : "row"} title={t("panel.title")} label="compact">',
        '    {t("panel.body")} &middot; <a href="a.json">a.json</a> <kbd>Ctrl</kbd> <span translate="no">hazylua</span>',
        "  </Panel>",
        ");",
      ),
      [],
    );
  });

  it("accepts a copy of a message file, but not an assignment to a property", () => {
    assert.deepEqual(texts("a.js", 'const MESSAGES = { "en": { "list.empty": "No saved reports" } };'), []);
    assert.deepEqual(texts("a.js", 'list.empty = "No saved reports";', 'const labels = { "empty": "No saved reports" };'), [
      "No saved reports",
      "No saved reports",
    ]);
  });

  it("reads past comments between a JSX element's attributes", () => {
    const element = [
      "const mark = (",
      "  <rect",
      "    // An SVG mark can't be an <img>, so it has a role.",
      "    /* It's drawn > once */",
      "    data-hit",
      '    aria-label="Total"',
      "    onPointerEnter={() => show(mark)}",
      "  />",
      ");",
    ];
    assert.deepEqual(texts("a.tsx", ...element), ["Total"]);
  });

  it("accepts logs, developer errors and Rust's inline tests", () => {
    assert.deepEqual(texts("a.ts", 'console.log("Read the file");', 'throw new TypeError(`Expected one row, got ${n}`);'), []);
    assert.deepEqual(
      texts(
        "a.rs",
        'tracing::warn!("The device went away");',
        'file.context("Can\'t open the file")?;',
        "#[cfg(test)]",
        "mod tests {",
        '    fn names() { check("Not a real label"); }',
        "}",
        'fn after() { ui.label("Clips"); }',
      ),
      ["Clips"],
    );
  });
});

describe("hardCodedProblems", () => {
  it("reports only the text on added lines, with its line", () => {
    const file = {
      filename: "src/a.tsx",
      status: "modified",
      patch: ["@@ -1,3 +1,4 @@", " <div>", "   <p>Old text</p>", "+  <p>New text</p>", " </div>"].join("\n"),
    };
    assert.deepEqual(hardCodedProblems(file, "<div>\n  <p>Old text</p>\n  <p>New text</p>\n</div>"), [
      { file: "src/a.tsx", line: 3, endLine: 3, text: "New text" },
    ]);
  });
});

describe("canHoldText", () => {
  it("skips message files, ignored files, tests and removed files", () => {
    const options = { messages: ["index.html"], ignore: ["examples/**"] };
    const isRead = (filename, status = "modified") => canHoldText({ filename, status }, options);
    assert.equal(isRead("src/a.tsx"), true);
    for (const skipped of ["index.html", "examples/a.html", "src/a.test.tsx", "e2e/a.ts", "src/en.json", "vendor/a.js"]) {
      assert.equal(isRead(skipped), false, skipped);
    }
    assert.equal(isRead("src/a.tsx", "removed"), false);
  });
});
