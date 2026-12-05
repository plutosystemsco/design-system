"""The caption-panel frames this memo cites, cut from the clips into labelled sheets.

Usage: python3 -I frames.py <ffmpeg> <artifacts-dir> clips.txt <out-dir>
Each row is VoiceOver's caption panel (the clip's band x 100-700,
y 588-703) at one moment, labelled with the pair, case, repeat, window
and the time in seconds from that window's start. clips.txt (clips.py)
gives each window's place in its clip. Times are a little after a caption
that captions.txt lists, or, for a window that held still, late in it.
"""
import os, subprocess, sys

from PIL import Image, ImageDraw

ff, root, table, out = sys.argv[1:5]
where = {}
for line in open(table, encoding='utf-8'):
    if line.startswith('#'):
        continue
    browser, shard, check, case, repeat, clip, wins = line.rstrip('\n').split('\t')
    for w in wins.split(' '):
        name, span = w.rsplit('=', 1)
        where[(browser, case, int(repeat), name)] = (clip, float(span.split('-')[0]))

C, K = 'chromium', 'webkit'
S, T, P = 'status-words-between', 'two-regions-rewrite', 'spinner-insert'
SHEETS = {
    'frames-status-w0.png': [
        ('VO chr W0 r0 between +0.6 (Filter)', C, S, 0, 'between', 0.6),
        ('VO chr W0 r0 between +2.1 (Save)', C, S, 0, 'between', 2.1),
        ('VO chr W0 r0 again +0.0 (opening caption)', C, S, 0, 'again', 0.0),
    ] + [(f'VO chr W0 r{i} again +3.0 (held still)', C, S, i, 'again', 3.0) for i in range(5)] + [
        ('VO chr ?different r0 again +1.6 (4 results)', C, S + '?different', 0, 'again', 1.6),
        ('VO wk W0 r0 again +1.5 (3 results)', K, S, 0, 'again', 1.5),
    ],
    'frames-status-workarounds.png': [
        ('VO chr ?w1 r0 again +0.2 (before the removal)', C, S + '?w1', 0, 'again', 0.2),
        ('VO chr ?w1 r0 again +0.7 (3 results, before the write)', C, S + '?w1', 0, 'again', 0.7),
        ('VO wk ?w1 r3 again +0.55 (3 results, before the write)', K, S + '?w1', 3, 'again', 0.55),
        ('VO chr ?w2 r0 again +1.0 (not yet)', C, S + '?w2', 0, 'again', 1.0),
        ('VO chr ?w2 r0 again +1.6 (3 results)', C, S + '?w2', 0, 'again', 1.6),
        ('VO chr ?w3 r0 again +1.0 (not yet)', C, S + '?w3', 0, 'again', 1.0),
        ('VO chr ?w3 r0 again +1.5 (3 results)', C, S + '?w3', 0, 'again', 1.5),
        ('VO wk ?w2 r0 again +1.5 (3 results)', K, S + '?w2', 0, 'again', 1.5),
    ],
    'frames-two-regions.png': [
        ('VO chr ?rewrite r0 after +1.0 (error)', C, T + '?rewrite', 0, 'after', 1.0),
        ('VO chr ?rewrite r0 after +8.0 (held: no success)', C, T + '?rewrite', 0, 'after', 8.0),
        ('VO chr ?rewrite r1 after +1.0 (error)', C, T + '?rewrite', 1, 'after', 1.0),
        ('VO chr ?rewrite r1 after +3.1 (success)', C, T + '?rewrite', 1, 'after', 3.1),
        ('VO wk ?rewrite r0 after +0.45 (success, cut)', K, T + '?rewrite', 0, 'after', 0.45),
        ('VO wk ?rewrite r0 after +8.0 (held: error)', K, T + '?rewrite', 0, 'after', 8.0),
        ('VO wk plain r1 after +2.8 (success after error)', K, T, 1, 'after', 2.8),
    ],
    'frames-spinner.png': [
        ('VO chr ?different r0 after +0.9 (Loading builds)', C, P + '?different', 0, 'after', 0.9),
        ('VO chr ?insert r0 after +3.0 (held still)', C, P + '?insert', 0, 'after', 3.0),
        ('VO chr ?insert r0 after +9.0 (held still)', C, P + '?insert', 0, 'after', 9.0),
        ('VO wk ?insert r0 after +3.0 (held still)', K, P + '?insert', 0, 'after', 3.0),
        ('VO wk ?insert r0 after +9.0 (held still)', K, P + '?insert', 0, 'after', 9.0),
    ],
}
LABEL, ROW_H, CROP = 360, 115, (100, 588, 700, 703)
os.makedirs(out, exist_ok=True)
tmp = os.path.join(out, '_frame.png')
for name, rows in SHEETS.items():
    sheet = Image.new('RGB', (LABEL + CROP[2] - CROP[0], ROW_H * len(rows)), 'white')
    draw = ImageDraw.Draw(sheet)
    for i, (label, browser, case, rep, win, dt) in enumerate(rows):
        clip, start = where[(browser, case, rep, win)]
        subprocess.run([ff, '-loglevel', 'error', '-y', '-ss', f'{start + dt:.2f}', '-i',
                        os.path.join(root, clip, 'voiceover.mp4'), '-frames:v', '1', tmp], check=True)
        sheet.paste(Image.open(tmp).convert('RGB').crop(CROP), (LABEL, ROW_H * i))
        draw.text((8, ROW_H * i + 48), label, fill='black')
    os.remove(tmp)
    # Grey, 16 levels: enough to read the captions, a fraction of the size.
    sheet.convert('L').quantize(16).save(os.path.join(out, name), optimize=True)
    print(name, len(rows))
