"""The caption-panel frames this memo cites, cut from the clips into four sheets.

Usage: python3 -I frames.py <ffmpeg> <artifacts-dir> <out-dir>
Each row is VoiceOver's caption panel (the clip's band x 100-700, y 588-703)
at one moment, labelled with the pair, case, repeat, window and the time
in seconds from that window's start (clips.txt gives each window's place
in its clip). Times are 0.35 s after a change panels.txt found, or late in
a window that held still.
"""
import os, subprocess, sys

from PIL import Image, ImageDraw

ff, root, out = sys.argv[1:4]
V = 'video-voiceover-'
TR = 'probe-022ak.probe.ts-two-r-4731c-rt-and-a-status-in-one-task-'
AN = 'probe-022ak.probe.ts-alert-'
IN = 'probe-022ak.probe.ts-inser-'
ST = 'probe-022ak.probe.ts-statu-'
SHEETS = {
    'frames-two-regions.png': [
        ('VO chr two-regions r0 after +1.05', V + 'chromium-1/' + TR + 'chromium', 27.9 + 1.05),
        ('VO chr two-regions r0 after +3.15', V + 'chromium-1/' + TR + 'chromium', 27.9 + 3.15),
        ('VO wk two-regions r2 after +0.85', V + 'webkit-5/' + TR + 'webkit-repeat2', 29.9 + 0.85),
        ('VO wk two-regions r2 after +2.95', V + 'webkit-5/' + TR + 'webkit-repeat2', 29.9 + 2.95),
        ('VO chr two-regions r1 after +10.4 (one change)', V + 'chromium-3/' + TR + 'chromium-repeat1', 33.6 + 10.4),
        ('VO wk two-regions r0 after +10.5 (one change)', V + 'webkit-1/' + TR + 'webkit', 26.6 + 10.5),
    ],
    'frames-page-i.png': [
        ('VO chr page I r0 after +0.95', V + 'chromium-2/' + IN + '998a3-med-root-page-I-s-insertion-chromium', 28.2 + 0.95),
        ('VO chr page I r0 after +2.6', V + 'chromium-2/' + IN + '998a3-med-root-page-I-s-insertion-chromium', 28.2 + 2.6),
        ('VO wk page I r0 after +0.7', V + 'webkit-2/' + IN + '998a3-med-root-page-I-s-insertion-webkit', 24.9 + 0.7),
        ('VO wk page I r0 after +2.3', V + 'webkit-2/' + IN + '998a3-med-root-page-I-s-insertion-webkit', 24.9 + 2.3),
        ('VO chr page I ?message r1 after +1.2', V + 'chromium-3/' + IN + 'f37ed--message-page-I-s-insertion-chromium-repeat1', 32.6 + 1.2),
        ('VO chr page I ?message r1 after +3.6 (no alert)', V + 'chromium-3/' + IN + 'f37ed--message-page-I-s-insertion-chromium-repeat1', 32.6 + 3.6),
    ],
    'frames-alert-names.png': [
        ('VO chr all five r0 after +2.1', V + 'chromium-2/' + AN + 'ec9c3--alert-s-five-message-forms-chromium', 26.4 + 2.1),
        ('VO wk all five r0 after +1.9', V + 'webkit-2/' + AN + 'ec9c3--alert-s-five-message-forms-webkit', 22.6 + 1.9),
        ('VO chr ?only=3 r0 after +1.4', V + 'chromium-1/' + AN + '62a13--alert-s-five-message-forms-chromium', 24.6 + 1.4),
        ('VO wk ?summary r0 after +0.95 (group phrase)', V + 'webkit-2/' + AN + '59575--alert-s-five-message-forms-webkit', 22.9 + 0.95),
        ('VO chr ?summary r0 after +0.9 (group phrase)', V + 'chromium-2/' + AN + '59575--alert-s-five-message-forms-chromium', 28.6 + 0.9),
        ('VO chr ?summary r0 after +3.5 (cut at Charlie)', V + 'chromium-2/' + AN + '59575--alert-s-five-message-forms-chromium', 28.6 + 3.5),
    ],
    'frames-status.png': [
        ('VO chr W0 r0 first +5.0', V + 'chromium-1/' + ST + '9731d--the-same-status-text-twice-chromium', 27.5 + 5.0),
        ('VO chr W0 r0 again +5.0 (held still)', V + 'chromium-1/' + ST + '9731d--the-same-status-text-twice-chromium', 36.8 + 5.0),
        ('VO chr ?different r0 again +1.4', V + 'chromium-1/' + ST + 'dd540--the-same-status-text-twice-chromium', 37.4 + 1.45),
        ('VO wk W0 r0 again +5.0 (held still)', V + 'webkit-1/' + ST + '9731d--the-same-status-text-twice-webkit', 35.8 + 5.0),
    ],
}
LABEL, ROW_H, CROP = 330, 115, (100, 588, 700, 703)
os.makedirs(out, exist_ok=True)
for name, rows in SHEETS.items():
    sheet = Image.new('RGB', (LABEL + CROP[2] - CROP[0], ROW_H * len(rows)), 'white')
    draw = ImageDraw.Draw(sheet)
    for i, (label, clip, t) in enumerate(rows):
        png = os.path.join(out, '_frame.png')
        subprocess.run([ff, '-loglevel', 'error', '-y', '-ss', f'{t:.2f}', '-i',
                        os.path.join(root, clip, 'voiceover.mp4'), '-frames:v', '1', png], check=True)
        sheet.paste(Image.open(png).convert('RGB').crop(CROP), (LABEL, ROW_H * i))
        draw.text((8, ROW_H * i + 48), label, fill='black')
    os.remove(os.path.join(out, '_frame.png'))
    # Grey, 16 levels: enough to read the captions, a fraction of the size.
    sheet.convert('L').quantize(16).save(os.path.join(out, name), optimize=True)
    print(name, len(rows))
