"""Stack a timeline's caption crops into one labelled sheet, for reading by eye.

Usage: python3 -I sheet.py <timeline.tsv> <out.png> <grep> [scale]
Rows whose attempt key contains <grep> are drawn in order, each crop under a
label: the attempt key, the window and the time from the window's start.
"""
import sys

from PIL import Image, ImageDraw

tsv, out, grep = sys.argv[1:4]
scale = float(sys.argv[4]) if len(sys.argv) > 4 else 0.6
rows = [l.rstrip('\n').split('\t') for l in open(tsv) if grep in l.split('\t')[0]]
tiles = []
for k, w, t, p in rows:
    im = Image.open(p).convert('RGB')
    im = im.resize((int(im.width * scale), int(im.height * scale)))
    tile = Image.new('RGB', (im.width + 300, im.height + 2), 'white')
    d = ImageDraw.Draw(tile)
    d.text((4, 4), f'{k[-34:]}', fill='black')
    d.text((4, 20), f'{w} {t}', fill='blue')
    tile.paste(im, (300, 0))
    tiles.append(tile)
H = sum(t.height for t in tiles)
sheet = Image.new('RGB', (max(t.width for t in tiles), H), 'white')
y = 0
for t in tiles:
    sheet.paste(t, (0, y))
    y += t.height
sheet.convert("L").quantize(colors=16).save(out, optimize=True)
print(len(tiles), 'tiles', sheet.size)
