"""Every caption the panel showed in every window of every VoiceOver run, as PNG crops to be read.

Usage: python3 -I timeline.py <ffmpeg> <artifacts-dir> clips.txt <out-dir> > timeline.tsv
The method is the speech-capture memo's timeline.py
(../2026-12-05-the-speech-captures-stale-and-lost-phrases/), driven here
by clips.py's table instead of its attempts file. For each run and each
window, the caption band (x 110-690, y 600-690 of the 1024x768 clip) is
read at 30 fps from 0.5 s before the window opens to its end. A caption
is a band that holds still for 3 frames (100 ms) and differs from the
last caption kept (more than 150 pixels by more than 40 grey levels, the
022ak memo's panel.py thresholds). Each is saved as a PNG of that frame.
The first is the caption showing as the window opens ("prev").
Prints a TSV row per caption: pair, case, repeat, window, seconds from
the window's start ("prev" for the opening caption), png path.
"""
import os, subprocess, sys

import numpy as np
from PIL import Image

ff, root, table, outdir = sys.argv[1:5]
X, Y, W, H, FPS = 110, 600, 580, 90, 30
os.makedirs(outdir, exist_ok=True)


def band_frames(clip, t0, t1):
    cmd = [ff, '-loglevel', 'error', '-ss', f'{max(t0, 0)}', '-to', f'{t1}', '-i', clip,
           '-vf', f'crop={W}:{H}:{X}:{Y},fps={FPS},format=gray', '-f', 'rawvideo', '-']
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.uint8).reshape(-1, H, W)


def differs(a, b):
    return (np.abs(a.astype(np.int16) - b.astype(np.int16)) > 40).sum() > 150


for line in open(table, encoding='utf-8'):
    if line.startswith('#'):
        continue
    browser, shard, check, case, repeat, clip, wins = line.rstrip('\n').split('\t')
    pair = 'VO chr' if browser == 'chromium' else 'VO wk'
    path = os.path.join(root, clip, 'voiceover.mp4')
    for w in wins.split(' '):
        name, span = w.rsplit('=', 1)
        s, e = (float(x) for x in span.split('-'))
        t0 = max(s - 0.5, 0)
        fr = band_frames(path, t0, e)
        kept = None
        tag = f"{browser[:3]}-{case.replace('?', '_')}-r{repeat}-{name.replace(':', '').replace(' ', '_')}"
        for i in range(len(fr) - 2):
            if differs(fr[i], fr[i + 1]) or differs(fr[i + 1], fr[i + 2]):
                continue
            if kept is not None and not differs(fr[i], kept):
                continue
            kept = fr[i]
            t = t0 + i / FPS - s
            label = 'prev' if t < 0 else f'{t:05.2f}'
            png = os.path.join(outdir, f'{tag}-{label}.png')
            Image.fromarray(fr[i]).save(png)
            print(f'{pair}\t{case}\tr{repeat}\t{name}\t{"prev" if t < 0 else f"{t:.2f}"}\t{png}')
