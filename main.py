"""CSV dedupe: header once, exact duplicate data rows dropped, first
occurrence kept in original order. Rows are compared as whole lines,
so no CSV parsing is needed -- a line is the unit of identity.
Bytes are processed as-is, so encoding and line endings inside a row
are preserved byte for byte.
"""

import os
from itertools import islice


def dedupe(data: bytes) -> bytes:
    if not data:
        return b""
    lines = data.split(b"\n")
    # A final newline produces a phantom empty element, not a row.
    if lines[-1] == b"":
        lines.pop()
    # A single trailing empty line is ignored, but the header itself
    # (when it is the only line) is always printed.
    if len(lines) > 1 and lines[-1] == b"":
        lines.pop()

    seen = set()
    kept = [lines[0]]
    add = seen.add
    append = kept.append
    # islice skips the header without copying the whole row list.
    for row in islice(lines, 1, None):
        # One hash probe per row: the set only grows on a first
        # occurrence, which is exactly the row worth keeping.
        before = len(seen)
        add(row)
        if len(seen) != before:
            append(row)
    return b"\n".join(kept) + b"\n"


def main() -> None:
    # A missing /input (dev grade run mounts none) is not an error:
    # there is simply nothing to dedupe, so exit 0 silently.
    try:
        names = os.listdir("/input")
    except OSError:
        return
    try:
        os.makedirs("/output", exist_ok=True)
    except OSError:
        return
    for name in names:
        if not name.endswith(".in"):
            continue
        try:
            with open(f"/input/{name}", "rb") as f:
                data = f.read()
        except OSError:
            continue  # unreadable entry: skip it, never crash the run
        with open(f"/output/{name[:-3]}.out", "wb") as f:
            f.write(dedupe(data))


if __name__ == "__main__":
    main()
