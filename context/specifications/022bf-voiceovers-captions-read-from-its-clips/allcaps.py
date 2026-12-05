"""Every caption of every window of every kept clip, by timeline.py's method, as PNGs to be read.

Usage: python3 -I allcaps.py <ffmpeg> <out-dir> <run-label>=<run-dir> [...]
For each recording.json with a voiceover.mp4 (chart.sr.ts excluded, as the memo's all.sh does), each
window: the band (x 110-690, y 600-690) at 30 fps in grey from 0.5 s before the window to its end;
a caption is a band held still for 3 frames that differs from the last kept (more than 150 pixels
by more than 40 grey levels). Prints: run, clip folder, window, seconds from the window's start
("prev" before it), png path.
"""
import glob, json, os, subprocess, sys

import numpy as np
from PIL import Image

ff, outdir = sys.argv[1:3]
X, Y, W, H, FPS = 110, 600, 580, 90, 30


def differs(a, b):
    return (np.abs(a.astype(np.int16) - b.astype(np.int16)) > 40).sum() > 150


for spec in sys.argv[3:]:
    label, root = spec.split('=', 1)
    for rec_path in sorted(glob.glob(os.path.join(root, '*', '*', 'recording.json'))):
        d = os.path.dirname(rec_path)
        folder = os.path.basename(d)
        clip = os.path.join(d, 'voiceover.mp4')
        if folder.startswith('chart.sr.ts') or not os.path.exists(clip):
            continue
        rec = json.load(open(rec_path))
        for k, w in enumerate(rec['windows']):
            s, e = w['startMs'] / 1000, w['endMs'] / 1000
            t0 = max(s - 0.5, 0)
            cmd = [ff, '-loglevel', 'error', '-ss', f'{t0}', '-to', f'{e}', '-i', clip,
                   '-vf', f'crop={W}:{H}:{X}:{Y},fps={FPS},format=gray', '-f', 'rawvideo', '-']
            raw = subprocess.run(cmd, check=True, capture_output=True).stdout
            fr = np.frombuffer(raw, dtype=np.uint8).reshape(-1, H, W)
            kept = None
            for i in range(len(fr) - 2):
                if differs(fr[i], fr[i + 1]) or differs(fr[i + 1], fr[i + 2]):
                    continue
                if kept is not None and not differs(fr[i], kept):
                    continue
                kept = fr[i]
                t = t0 + i / FPS - s
                label_t = 'prev' if t < 0 else f'{t:.2f}'
                png = os.path.join(outdir, f'{label}-{abs(hash(folder)) % 10**8}-{k}-{i}.png')
                Image.fromarray(fr[i]).save(png)
                print(f'{label}\t{folder}\t{w["name"]}\t{label_t}\t{png}', flush=True)
