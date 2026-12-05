#!/bin/sh
# all.sh <run>: every kept VoiceOver attempt of the run, every window, read and judged.
S=${SCRATCH:?set SCRATCH to the folder holding the downloaded runs}
FF=${FFMPEG:-node_modules/ffmpeg-static/ffmpeg}
run=$1
mkdir -p "$S/tl"
python3 -I "$S/tools/timeline.py" "$FF" "$S/$run.json" "$S/tl/$run-all" "x['file']!='chart.sr.ts'" > "$S/tl/$run-all.tsv"
cut -f4 "$S/tl/$run-all.tsv" | xargs "$S/tools/ocr" > "$S/tl/$run-all.ocr"
python3 -I "$S/tools/judge.py" "$S/$run.json" "$S/tl/$run-all.tsv" "$S/tl/$run-all.ocr" > "$S/tl/$run-judged.txt"
wc -l "$S/tl/$run-all.tsv" "$S/tl/$run-judged.txt"
