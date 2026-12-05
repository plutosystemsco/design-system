#!/bin/sh
# sheets.sh <evidence-dir>: the labelled caption sheets the memo cites.
S=${SCRATCH:?set SCRATCH to the folder holding the downloaded runs}
E=$1
pick() { # pick <out> <pattern> [...]: rows of both runs' timelines whose key and window match a pattern
  out=$1; shift
  : > "$S/tl/pick.tsv"
  for p in "$@"; do grep -h -E "$p" "$S/tl/r15-all.tsv" "$S/tl/r16-all.tsv" >> "$S/tl/pick.tsv"; done
  python3 -I "$S/tools/sheet.py" "$S/tl/pick.tsv" "$E/$out" "" 0.6
}
pick frames-p2.png "^r15 chr pagination P2.* r0	after" "^r15 web pagination P2.* r1	after"
pick frames-composer.png "^r15 chr composer.* r0	after" "^r15 web composer.* r0	after"
pick frames-p3.png "^r15 web pagination P3.* r[012]	after"
pick frames-skip-links.png "^r15 chr app-shell.* r0	after" "^r15 web marketing-bar.* r0	after"
pick frames-stale.png "^r15 web search-field S3.* r0	after" "^r15 chr spinner.* r0	after" "^r15 chr toast S4.* r0	second"
pick frames-toasts.png "^r16 web toast S8.* r0	after" "^r15 chr toast S10.* r0	after"
pick frames-short.png "^r16 web search-field S2.* r0	second"
