"""Cut the kept frames for 022bj's memo from 022ak's probe-run clips.

Usage: python3 -I cut.py <ffmpeg> <dl-folder> <out-folder>

Each line of PLAN: the frame's bare name, the clip folder (under the
download folder), the window's name, and the offset in seconds from the
window's start (its startMs in recording.json, timed from the clip's first
frame). A frame is the caption panel's crop (600 x 110 at x 100, y 590 of
the 1024 x 768 clip) unless its name ends in "-full.png".
"""
import json
import pathlib
import subprocess
import sys

ff, dl, out = sys.argv[1], pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)

CHR_I = "chr2/probe-022ak.probe.ts-inser-998a3-med-root-page-I-s-insertion-chromium"
CHR_I2 = "chr2/probe-022ak.probe.ts-secon-cfff6-I-s-unchanged-second-submit-chromium"
CHR_I_R2 = "chr5/probe-022ak.probe.ts-inser-998a3-med-root-page-I-s-insertion-chromium-repeat2"
CHR_I2_R2 = "chr5/probe-022ak.probe.ts-secon-cfff6-I-s-unchanged-second-submit-chromium-repeat2"
CHR_A1 = "chr1/probe-022ak.probe.ts-alert-c343c--alert-s-five-message-forms-chromium"
CHR_A3 = "chr1/probe-022ak.probe.ts-alert-62a13--alert-s-five-message-forms-chromium"
WK_I = "wk2/probe-022ak.probe.ts-inser-998a3-med-root-page-I-s-insertion-webkit"
WK_A1 = "wk1/probe-022ak.probe.ts-alert-c343c--alert-s-five-message-forms-webkit"

PLAN = [
    ("vo-chr-i-insertion-r0-0.10s.png", CHR_I, "after", 0.10),
    ("vo-chr-i-insertion-r0-1.20s.png", CHR_I, "after", 1.20),
    ("vo-chr-i-insertion-r0-3.00s.png", CHR_I, "after", 3.00),
    ("vo-chr-i-insertion-r0-3.00s-full.png", CHR_I, "after", 3.00),
    ("vo-chr-i-second-r0-0.10s.png", CHR_I2, "second", 0.10),
    ("vo-chr-i-second-r0-1.20s.png", CHR_I2, "second", 1.20),
    ("vo-chr-i-second-r0-3.00s.png", CHR_I2, "second", 3.00),
    ("vo-chr-i-insertion-r2-0.10s.png", CHR_I_R2, "after", 0.10),
    ("vo-chr-i-insertion-r2-1.20s.png", CHR_I_R2, "after", 1.20),
    ("vo-chr-i-insertion-r2-3.00s.png", CHR_I_R2, "after", 3.00),
    ("vo-chr-i-second-r2-0.10s.png", CHR_I2_R2, "second", 0.10),
    ("vo-chr-i-second-r2-1.20s.png", CHR_I2_R2, "second", 1.20),
    ("vo-chr-i-second-r2-3.00s.png", CHR_I2_R2, "second", 3.00),
    ("vo-chr-only1-r0-0.10s.png", CHR_A1, "after", 0.10),
    ("vo-chr-only1-r0-2.00s.png", CHR_A1, "after", 2.00),
    # The change review, Low 2: the page under the caption, so the form
    # (?only=1, a link) is seen in the frame, not only in cut.txt.
    ("vo-chr-only1-r0-2.00s-full.png", CHR_A1, "after", 2.00),
    ("vo-chr-only3-r0-0.10s.png", CHR_A3, "after", 0.10),
    ("vo-chr-only3-r0-2.00s.png", CHR_A3, "after", 2.00),
    # The same for ?only=3, a button named by its text.
    ("vo-chr-only3-r0-2.00s-full.png", CHR_A3, "after", 2.00),
    ("vo-wk-i-insertion-r0-0.10s.png", WK_I, "after", 0.10),
    ("vo-wk-i-insertion-r0-1.00s.png", WK_I, "after", 1.00),
    ("vo-wk-i-insertion-r0-3.00s.png", WK_I, "after", 3.00),
    ("vo-wk-only1-r0-0.10s.png", WK_A1, "after", 0.10),
    ("vo-wk-only1-r0-2.00s.png", WK_A1, "after", 2.00),
]

for name, folder, window, offset in PLAN:
    rec = json.loads((dl / folder / "recording.json").read_text())
    w = next(x for x in rec["windows"] if x["name"] == window)
    at = w["startMs"] / 1000 + offset
    assert at * 1000 < w["endMs"], (name, at, w)
    vf = [] if name.endswith("-full.png") else ["-vf", "crop=600:110:100:590"]
    subprocess.run(
        [ff, "-loglevel", "error", "-y", "-ss", f"{at:.3f}",
         "-i", str(dl / folder / "voiceover.mp4"), "-frames:v", "1", *vf,
         str(out / name)],
        check=True,
    )
    print(f"{name}\t{folder.split('/')[0]}\t{pathlib.Path(folder).name}\t"
          f"{window} {w['startMs']}-{w['endMs']} ms\t+{offset:.2f} s\tclip {at:.3f} s")
