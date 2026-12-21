import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { copyProblems } from "./copy.mjs";

const added = (filename, ...lines) => ({
  filename,
  status: "modified",
  patch: [`@@ -1,0 +1,${lines.length} @@`, ...lines.map((l) => `+${l}`)].join("\n"),
});
const MESSAGES = ["src/**/locales/*.json"];

describe("copyProblems", () => {
  it("rejects the phrases UI.md bans in message files", () => {
    const problems = copyProblems(
      [
        added(
          "src/app/locales/en.json",
          '  "saved": "Successfully saved",',
          '  "failed": "Oops! Something went wrong.",',
          '  "help": "Click here to learn more.",',
          '  "label": "A name is enough to start.",',
          '  "email": "E-mail (optional)",',
          '  "done": "All set!",',
        ),
      ],
      MESSAGES,
    );
    assert.deepEqual(
      problems.map((p) => p.line),
      [1, 2, 2, 3, 4, 5, 6],
    );
  });

  it("accepts plain copy and leaves other files alone", () => {
    const problems = copyProblems(
      [
        added("src/app/locales/en.json", '  "saved": "Saved",', '  "email": "Email (optional)",', '  "now": "Just now",'),
        added("src/app/flows.ts", 'log("Successfully saved!");'),
      ],
      MESSAGES,
    );
    assert.deepEqual(problems, []);
  });

  it("checks nothing when the workflow names no message files", () => {
    assert.deepEqual(copyProblems([added("src/app/locales/en.json", '"a": "Oops!"')], []), []);
  });
});
