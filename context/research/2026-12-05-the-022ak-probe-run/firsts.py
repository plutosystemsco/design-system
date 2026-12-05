"""The caption each VoiceOver window shows first, matched against reference frames.

Usage: python3 -I firsts.py <ffmpeg> <artifacts-dir> clips.txt panels.txt <refs-dir> <case> [...] > firsts.txt
For each run of the named cases (page + mode, as clips.txt writes them),
takes the panel's first change in each non-before window (panels.txt),
grabs the panel's text band 0.35 s after it, and names the reference PNG
in <refs-dir> it matches best (mean absolute grey difference; a match
under 6 is the same caption, by eye on the references). The references
are this folder's `ref-*.png`, cut from the clips with the same crop.
"""
import glob, os, re, subprocess, sys

import numpy as np
from PIL import Image

ff, root, table, panels, refs = sys.argv[1:6]
cases = set(sys.argv[6:])
X, Y, W, H = 110, 600, 580, 90


def band(clip, t):
    cmd = [ff, '-loglevel', 'error', '-ss', f'{t}', '-i', clip, '-frames:v', '1',
           '-vf', f'crop={W}:{H}:{X}:{Y},format=gray', '-f', 'rawvideo', '-']
    raw = subprocess.run(cmd, check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.uint8).reshape(H, W).astype(np.int16)


ref = {os.path.basename(p)[4:-4]: np.asarray(Image.open(p).convert('L'), dtype=np.int16)
       for p in sorted(glob.glob(os.path.join(refs, 'ref-*.png')))}
starts = {}
for line in open(table, encoding='utf-8'):
    b, _, _, case, rep, clip, wins = line.rstrip('\n').split('\t')
    for w in wins.split(' '):
        name, span = w.rsplit('=', 1)
        starts[(b[:3], case, rep, name)] = (clip, float(span.split('-')[0]))
for line in open(panels, encoding='utf-8'):
    cells = line.rstrip('\n').split('\t')
    b, case, rep = cells[0].split()[1], cells[1], cells[2][1:]
    if case not in cases:
        continue
    for cell in cells[3:]:
        name, rest = cell.split(': ', 1)
        if name == 'before':
            continue
        times = [float(x) for x in re.findall(r'[\d.]+', rest.split('[', 1)[1])]
        if not times:
            print(f'VO {b}\t{case}\tr{rep}\t{name}\t(no change)')
            continue
        clip, t0 = starts[(b, case, rep, name)]
        got = band(os.path.join(root, clip, 'voiceover.mp4'), t0 + times[0] + 0.35)
        best = sorted((float(np.abs(got - r).mean()), k) for k, r in ref.items())[0]
        print(f'VO {b}\t{case}\tr{rep}\t{name}\tfirst caption: {best[1]} ({best[0]:.1f})')
