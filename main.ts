// Fastest CSV dedupe: whole-line, first occurrence wins, header printed once.
//
// Reads every /input/<id>.in and writes /output/<id>.out.
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR override those folders when set.
//
// Rules, exactly as briefed:
//   - the header (first line) is printed once, unchanged;
//   - exact duplicate data rows are removed, first occurrence kept,
//     original order preserved;
//   - rows are compared as whole lines (no CSV parsing, no trimming);
//   - one trailing empty line is ignored;
//   - every output line ends with a newline.
//
// Because the header goes into the seen-set like any other line, a data
// row identical to the header is a duplicate of a line already printed
// and is dropped: the header really does appear exactly once.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function dedupe(text) {
  if (text === "") return "";
  const lines = text.split("\n");
  // A final "\n" is a line terminator, not an extra line: drop the
  // empty piece split() leaves behind it. What then remains last, if
  // empty, is a genuine trailing empty line ("...\n\n"), and the
  // brief says a single one of those is ignored. Interior empty
  // lines are real rows and stay, deduplicated like any row. A lone
  // empty header ("\n") is kept: it is the header, printed once.
  // CRLF input keeps its "\r" at the end of each line, so lines are
  // compared and re-emitted byte-for-byte, "\r\n" included; a CRLF
  // trailing empty line is the piece "\r".
  if (text.endsWith("\n")) lines.pop();
  const last = lines[lines.length - 1];
  if (lines.length > 1 && (last === "" || last === "\r")) lines.pop();

  const seen = new Set();
  const kept = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // One hash lookup instead of has()+add(): add() returns the set,
    // and its size grows only when the line is new.
    const size = seen.size;
    if (seen.add(line).size !== size) kept.push(line);
  }
  return kept.length === 0 ? "" : kept.join("\n") + "\n";
}

mkdirSync(outputDir, { recursive: true });
for (const name of readdirSync(inputDir)) {
  if (!name.endsWith(".in")) continue;
  const text = readFileSync(join(inputDir, name), "utf8");
  writeFileSync(join(outputDir, name.slice(0, -3) + ".out"), dedupe(text));
}
