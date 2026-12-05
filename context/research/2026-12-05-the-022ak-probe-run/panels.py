"""The caption panel's changes in every window of chosen checks, all VoiceOver runs.

Usage: python3 -I panels.py <ffmpeg> <artifacts-dir> clips.txt <check> [<check> ...] > panels.txt
Reads clips.txt (clips.py's output) for each run's clip and window times,
and counts, per window, the moments the panel's text band changes (as
panel.py measures them: more than 150 pixels moving by more than 40 grey
levels between frames 1/30 s apart; a burst within 0.5 s counts once).
A window with 0 changes is one in which the panel held still: VoiceOver
showed no new caption. Each change's time is given in seconds from the
window's start.
"""
import os, subprocess, sys

import numpy as np

ff, root, table = sys.argv[1], sys.argv[2], sys.argv[3]
checks = set(sys.argv[4:])
X, Y, W, H, FPS = 110, 600, 580, 90, 30


def changes(clip, t0, t1):
    cmd = [ff, '-loglevel', 'error', '-ss', f'{t0}', '-to', f'{t1}', '-i', clip,
           '-vf', f'crop={W}:{H}:{X}:{Y},fps={FPS},format=gray', '-f', 'rawvideo', '-']
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    fr = np.frombuffer(raw, dtype=np.uint8).reshape(-1, H, W).astype(np.int16)
    out, last = [], -9.0
    for i in range(1, len(fr)):
        if (np.abs(fr[i] - fr[i - 1]) > 40).sum() > 150:
            t = i / FPS
            if t - last > 0.5:
                out.append(t)
            last = t
    return out


for line in open(table, encoding='utf-8'):
    browser, shard, check, case, repeat, clip, wins = line.rstrip('\n').split('\t')
    if check not in checks:
        continue
    path = os.path.join(root, clip, 'voiceover.mp4')
    parts = []
    for w in wins.split(' '):
        name, span = w.rsplit('=', 1)
        a, b = (float(x) for x in span.split('-'))
        ts = changes(path, a, b)
        parts.append(f"{name}: {len(ts)} [{', '.join(f'{t:.1f}' for t in ts)}]")
    print(f'VO {browser[:3]}\t{case}\tr{repeat}\t' + '\t'.join(parts))
