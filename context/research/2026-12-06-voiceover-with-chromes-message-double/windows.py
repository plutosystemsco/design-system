"""For each clip folder given, print its windows (from recording.json) and
when the caption panel changes inside each.

Usage: python3 -I windows.py <ffmpeg> <panel.py> <folder> [<folder> ...]
"""
import json
import pathlib
import subprocess
import sys

ff, panel = sys.argv[1], sys.argv[2]
for folder in sys.argv[3:]:
    p = pathlib.Path(folder)
    rec = json.loads((p / "recording.json").read_text())
    print(f"== {p.name}")
    for w in rec["windows"]:
        out = subprocess.run(
            ["python3", "-I", panel, ff, str(p / "voiceover.mp4"),
             str(w["startMs"]), str(w["endMs"])],
            capture_output=True, text=True, check=True,
        ).stdout.strip().replace("\n", "; ")
        print(f"  {w['name']} {w['startMs']}-{w['endMs']}: {out}")
