"""When VoiceOver's caption panel changes inside a window of a clip.

Usage: python3 -I panel.py <ffmpeg> <clip.mp4> <startMs> <endMs>

Crops the panel (x 104-696, y 596-696 of the 1024x768 frame), reads it at
30 fps from the window's start to its end, and prints each time (seconds
from the window's start) the crop changes by more than a threshold.
"""
import subprocess
import sys

ff, clip, s, e = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
W, H = 592, 100
cmd = [
    ff, "-loglevel", "error", "-ss", f"{s / 1000:.3f}", "-to", f"{e / 1000:.3f}",
    "-i", clip, "-vf", f"crop={W}:{H}:104:596,format=gray", "-r", "30",
    "-f", "rawvideo", "-",
]
raw = subprocess.run(cmd, capture_output=True, check=True).stdout
n = len(raw) // (W * H)
prev = None
for i in range(n):
    f = raw[i * W * H:(i + 1) * W * H]
    if prev is not None:
        d = sum(1 for a, b in zip(f[::4], prev[::4]) if abs(a - b) > 40)
        if d > 150:
            print(f"{i / 30:.2f}s changed ({d} sampled px)")
    prev = f
print(f"{n} frames read, {n / 30:.1f}s")
