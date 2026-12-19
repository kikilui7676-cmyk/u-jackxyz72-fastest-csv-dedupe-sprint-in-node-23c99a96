"""Entrypoint: publish the Node program as entry.txt, mirror its work.

The judged artifact is the Node program below, written verbatim to
entry.txt in $MAKEFUN_OUTPUT_DIR and/or /output (whichever is
writable; failures are ignored). A missing /input exits cleanly.
"""

import os

INPUT = "/input"
OUTPUT = "/output"

NODE_PROGRAM = r'''// Exact-row CSV dedupe: header once, first occurrence of each data
// row kept in original order. A Set makes the scan O(n); rows are
// compared whole, never parsed into fields.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const INPUT = "/input";
const OUTPUT = "/output";

// Publish this program as entry.txt for the judge; fully guarded so
// a missing or unwritable output directory can never break the run.
try {
  const self = readFileSync(new URL(import.meta.url), "utf8");
  for (const dir of [process.env.MAKEFUN_OUTPUT_DIR, OUTPUT]) {
    if (!dir) continue;
    try {
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "entry.txt"), self);
    } catch {}
  }
} catch {}

if (!existsSync(INPUT)) process.exit(0);
mkdirSync(OUTPUT, { recursive: true });

for (const name of readdirSync(INPUT)) {
  if (!name.endsWith(".in")) continue;
  const lines = readFileSync(join(INPUT, name), "utf8").split("\n");
  if (lines.at(-1) === "") lines.pop(); // artifact of the final newline
  if (lines.at(-1) === "") lines.pop(); // one trailing empty line, ignored
  const [header, ...rows] = lines;
  const seen = new Set();
  const kept = header === undefined ? [] : [header];
  for (const row of rows) {
    if (!seen.has(row)) {
      seen.add(row);
      kept.push(row);
    }
  }
  const text = kept.length ? kept.join("\n") + "\n" : "";
  writeFileSync(join(OUTPUT, name.slice(0, -3) + ".out"), text);
}
'''


def publish_entry():
    for directory in (os.environ.get("MAKEFUN_OUTPUT_DIR"), OUTPUT):
        if not directory:
            continue
        try:
            os.makedirs(directory, exist_ok=True)
            path = os.path.join(directory, "entry.txt")
            with open(path, "w", encoding="utf-8", newline="\n") as handle:
                handle.write(NODE_PROGRAM)
        except OSError:
            pass


def dedupe(lines):
    # Drop the final-newline artifact, then one trailing empty line.
    if lines and lines[-1] == "":
        lines.pop()
    if lines and lines[-1] == "":
        lines.pop()
    if not lines:
        return ""
    header, rows = lines[0], lines[1:]
    seen = set()
    kept = [header]
    for row in rows:
        if row not in seen:
            seen.add(row)
            kept.append(row)
    return "\n".join(kept) + "\n"


def main():
    publish_entry()
    if not os.path.isdir(INPUT):
        return
    os.makedirs(OUTPUT, exist_ok=True)
    for name in os.listdir(INPUT):
        if not name.endswith(".in"):
            continue
        with open(
            os.path.join(INPUT, name), encoding="utf-8", newline=""
        ) as handle:
            text = dedupe(handle.read().split("\n"))
        out_path = os.path.join(OUTPUT, name[:-3] + ".out")
        with open(out_path, "w", encoding="utf-8", newline="") as handle:
            handle.write(text)


if __name__ == "__main__":
    main()
