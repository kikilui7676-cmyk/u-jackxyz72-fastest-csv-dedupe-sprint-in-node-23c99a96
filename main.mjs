// Exact-row CSV dedupe: header once, first occurrence of each data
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
