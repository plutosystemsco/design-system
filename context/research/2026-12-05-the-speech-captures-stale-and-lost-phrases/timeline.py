"""The caption panel's timeline in chosen windows of chosen attempts, as PNG crops to be read.

Usage: python3 -I timeline.py <ffmpeg> <attempts.json> <out-dir> <filter> [window ...]
<filter> is a Python expression over an attempt `x` (its file, title, browser,
retry, status). For each matching attempt with a clip, and each named window
(all windows if none), the caption band (x 110-690, y 600-690 of the 1024x768
clip) is read at 30 fps from 0.5 s before the window to its end. A caption is
a band that holds still for 3 frames (100 ms) and differs from the last
caption kept (more than 150 pixels by more than 40 grey levels, the 022ak
memo's panel.py thresholds). Each is saved as a PNG of that frame. The first
is the caption showing as the window opens ("prev"). Prints a TSV row per
caption: attempt key, window, seconds from the window's start, png path.
"""
import json, os, subprocess, sys

import numpy as np
from PIL import Image

ff, table, outdir, filt = sys.argv[1:5]
wanted = sys.argv[5:]
X, Y, W, H, FPS = 110, 600, 580, 90, 30
os.makedirs(outdir, exist_ok=True)


def band_frames(clip, t0, t1):
    cmd = [ff, '-loglevel', 'error', '-ss', f'{max(t0, 0)}', '-to', f'{t1}', '-i', clip,
           '-vf', f'crop={W}:{H}:{X}:{Y},fps={FPS},format=gray', '-f', 'rawvideo', '-']
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.uint8).reshape(-1, H, W)


def differs(a, b):
    return (np.abs(a.astype(np.int16) - b.astype(np.int16)) > 40).sum() > 150


for x in json.load(open(table)):
    if not x.get('clip') or not eval(filt, {}, {'x': x}):
        continue
    rec = json.load(open(os.path.join(x['clip'], 'recording.json')))
    clip = os.path.join(x['clip'], 'voiceover.mp4')
    key = f"{x['run']} {x['browser'][:3]} {x['file'][:-6]} {x['title'][:24]} r{x['retry']}"
    tag = f"{x['run']}-{x['browser'][:3]}-{x['file'][:-6]}-{x['title'][:2].strip()}-r{x['retry']}"
    for w in rec['windows']:
        if wanted and w['name'] not in wanted:
            continue
        s, e = w['startMs'] / 1000, w['endMs'] / 1000
        t0 = max(s - 0.5, 0)
        fr = band_frames(clip, t0, e)
        name = w['name'].replace(' ', '_').replace(':', '')
        kept = None
        for i in range(len(fr) - 2):
            if differs(fr[i], fr[i + 1]) or differs(fr[i + 1], fr[i + 2]):
                continue
            if kept is not None and not differs(fr[i], kept):
                continue
            kept = fr[i]
            t = t0 + i / FPS - s
            label = 'prev' if t < 0 else f'{t:05.2f}'
            png = os.path.join(outdir, f'{tag}-{name}-{label}.png')
            Image.fromarray(fr[i]).save(png)
            print(f'{key}\t{w["name"]}\t{"prev" if t < 0 else f"{t:.2f}"}\t{png}')
