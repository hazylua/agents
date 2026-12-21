import { globToRegExp } from "./comments.mjs";

const BANNED = [
  [/\bsuccessfully\b/i, 'Drop "successfully": "Saved", not "Successfully saved".'],
  [/\boops\b/i, 'Drop "Oops": say what happened and what to do next.'],
  [/\bsomething went wrong\b/i, 'Say what went wrong and what to do next instead of "Something went wrong".'],
  [/\bclick here\b/i, 'Name where the link goes instead of "click here".'],
  [/\bis enough\b/i, 'Drop the permissive "is enough": state the instruction.'],
  [/\bsimply\b/i, 'Drop "simply".'],
  [/\bE-mail\b/i, 'Write "email".'],
  [/!["'`],?\s*$/, "Drop the exclamation mark."],
];

function addedLines(patch) {
  const lines = [];
  let lineNumber = 0;
  for (const row of patch.split("\n")) {
    const hunk = row.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunk) {
      lineNumber = Number(hunk[1]);
      continue;
    }
    if (row.startsWith("-") || row.startsWith("\\")) continue;
    if (row.startsWith("+")) lines.push({ line: lineNumber, text: row.slice(1) });
    lineNumber++;
  }
  return lines;
}

export function copyProblems(files, messageGlobs) {
  if (!messageGlobs.length) return [];
  const patterns = messageGlobs.map(globToRegExp);
  const problems = [];
  for (const file of files) {
    if (file.status === "removed" || !file.patch || !patterns.some((p) => p.test(file.filename))) continue;
    for (const { line, text } of addedLines(file.patch)) {
      for (const [pattern, fix] of BANNED) {
        if (pattern.test(text)) problems.push({ file: file.filename, line, text: text.trim(), fix });
      }
    }
  }
  return problems;
}
