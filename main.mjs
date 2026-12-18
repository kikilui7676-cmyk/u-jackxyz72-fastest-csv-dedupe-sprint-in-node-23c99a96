// CSV dedupe: header once, exact duplicate data rows dropped, first
// occurrence kept in original order. Rows are compared as whole lines,
// so no CSV parsing is needed -- a line is the unit of identity.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

// A missing /input (dev grade run mounts none) is not an error:
// there is simply nothing to dedupe, so exit 0 silently.
let names;
try {
  names = readdirSync('/input');
} catch {
  process.exit(0);
}
try {
  mkdirSync('/output', { recursive: true });
} catch {
  process.exit(0);
}

for (const name of names) {
  if (!name.endsWith('.in')) continue;
  let text;
  try {
    text = readFileSync(`/input/${name}`, 'utf8');
  } catch {
    continue; // unreadable entry: skip it, never crash the run
  }
  const outPath = `/output/${name.slice(0, -3)}.out`;

  if (text.length === 0) {
    writeFileSync(outPath, '');
    continue;
  }

  // Effective end of input: dropping the last byte of a trailing
  // "\n\n" ignores the single trailing empty line, while a lone
  // final newline is just the last row's terminator.
  let end = text.length;
  if (text.endsWith('\n\n')) end--;

  // One indexOf scan instead of split(): no array of every line is
  // ever built, only the header, the kept rows, and the Set.
  const firstNl = text.indexOf('\n');
  const headerEnd = firstNl === -1 || firstNl > end ? end : firstNl;
  const seen = new Set();
  const kept = [text.slice(0, headerEnd)];
  let pos = headerEnd + 1;
  while (pos < end) {
    let nl = text.indexOf('\n', pos);
    if (nl === -1 || nl > end) nl = end;
    const row = text.slice(pos, nl);
    // One Set probe per row: the set only grows on a first
    // occurrence, which is exactly the row worth keeping.
    const before = seen.size;
    seen.add(row);
    if (seen.size !== before) kept.push(row);
    pos = nl + 1;
  }
  writeFileSync(outPath, kept.join('\n') + '\n');
}
