"""Stack grey band frames vertically, each with a numbered left margin. Usage: montage.py out.png a.png b.png ..."""
import sys
from PIL import Image, ImageDraw
out, paths = sys.argv[1], sys.argv[2:]
ims = [Image.open(p).convert('L') for p in paths]
W = max(i.width for i in ims) + 40
H = sum(i.height + 6 for i in ims)
m = Image.new('L', (W, H), 128)
d = ImageDraw.Draw(m)
y = 0
for n, i in enumerate(ims, 1):
    d.text((4, y + i.height // 2 - 5), str(n), fill=255)
    m.paste(i, (40, y))
    y += i.height + 6
import os
if os.environ.get('SCALE', '2') == '2':
    m = m.resize((W * 2, H * 2), Image.Resampling.LANCZOS)
m.save(out)
