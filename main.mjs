// CSV dedupe: header once, exact duplicate data rows dropped, first
// occurrence kept in original order. Rows are compared as whole lines,
// so no CSV parsing is needed -- a line is the unit of identity.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

mkdirSync('/output', { recursive: true });

for (const name of readdirSync('/input')) {
  if (!name.endsWith('.in')) continue;
  const text = readFileSync(`/input/${name}`, 'utf8');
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
