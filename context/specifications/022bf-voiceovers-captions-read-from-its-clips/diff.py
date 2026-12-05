"""Pixel difference and ink of grey band crops, by 022ak's panel.py thresholds.

Usage: python3 -I diff.py <a.png> <b.png> [...]: for each pair (a, b), the count of pixels
differing by more than 40 grey levels; then, for each file, its ink (pixels more than 40
levels from the band's median).
"""
import sys

import numpy as np
from PIL import Image

files = sys.argv[1:]
im = {f: np.asarray(Image.open(f).convert('L'), dtype=np.int16) for f in files}
for i in range(0, len(files) - 1, 2):
    a, b = files[i], files[i + 1]
    print(f'differ\t{a.split("/")[-1]}\t{b.split("/")[-1]}\t{int((np.abs(im[a] - im[b]) > 40).sum())}')
for f in files:
    x = im[f]
    print(f'ink\t{f.split("/")[-1]}\t{int((np.abs(x - np.median(x)) > 40).sum())}')
