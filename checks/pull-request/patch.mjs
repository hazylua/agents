export function addedLines(patch) {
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
