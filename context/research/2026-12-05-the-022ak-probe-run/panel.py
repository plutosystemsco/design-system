"""When VoiceOver's caption panel changes, inside one window of one clip.

Usage: python3 -I panel.py <ffmpeg> <clip.mp4> <start-s> <end-s> [png-dir]
The clip is 1024x768 (022as: the runner's display). The caption panel sits
at the foot of the screen; this crops its text band (x 110-690, y 600-690),
reads it in grey at 30 frames a second, and prints each moment the band's
pixels change by more than a small threshold: the time in the clip, the
size of the change, and the band's mean brightness after it (a dark band
with little text reads low). A redraw of the same words still changes the
band for a few frames, as the panel fades its text in; a panel that holds
still has no change at all. With a png-dir, one frame is written just
after each change, so the words can be read.
"""
import os, subprocess, sys

import numpy as np

ff, clip, t0, t1 = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
outdir = sys.argv[5] if len(sys.argv) > 5 else None
X, Y, W, H, FPS = 110, 600, 580, 90, 30
cmd = [ff, '-loglevel', 'error', '-ss', f'{t0}', '-to', f'{t1}', '-i', clip,
       '-vf', f'crop={W}:{H}:{X}:{Y},fps={FPS},format=gray', '-f', 'rawvideo', '-']
raw = subprocess.run(cmd, check=True, capture_output=True).stdout
frames = np.frombuffer(raw, dtype=np.uint8).reshape(-1, H, W).astype(np.int16)
print(f'# {clip}  {t0:.1f}-{t1:.1f} s  {len(frames)} frames')
prev = frames[0]
print(f'{t0:7.2f}  start            mean {frames[0].mean():6.1f}')
changes = []
for i in range(1, len(frames)):
    d = np.abs(frames[i] - prev)
    moved = (d > 40).sum()
    if moved > 150:
        t = t0 + i / FPS
        changes.append(t)
        print(f'{t:7.2f}  change {moved:6d} px  mean {frames[i].mean():6.1f}')
    prev = frames[i]
if outdir:
    os.makedirs(outdir, exist_ok=True)
    base = os.path.splitext(os.path.basename(os.path.dirname(clip)))[0][-40:]
    # one frame 0.4 s after the first change of each burst
    last = -10.0
    for t in changes:
        if t - last > 1.0:
            png = os.path.join(outdir, f'{base}-{t + 0.4:.1f}.png')
            subprocess.run([ff, '-loglevel', 'error', '-y', '-ss', f'{t + 0.4}', '-i', clip,
                            '-frames:v', '1', '-vf', 'crop=1024:200:0:568', png], check=True)
        last = t
