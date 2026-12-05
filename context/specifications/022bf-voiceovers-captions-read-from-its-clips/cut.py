"""Cut band crops (x 110-690, y 600-690 of the 1024x768 clip) at given times in an attempt's 'after' window.

Usage: python3 -I cut.py <runs-dir> <out-dir> <ffmpeg>
Writes <out-dir>/<name>.png per case and prints an index row per case.
"""
import json, os, subprocess, sys

runs, out, ff = sys.argv[1:4]
CW = 'video-voiceover-webkit-1/composer.sr.ts-Stop-from-t-35904-area-and-its-name-is-spoken-webkit'
P2 = 'video-voiceover-chromium-3/pagination.sr.ts-P2-the-en-38eb7--to-Page-12-which-is-spoken-chromium'
P3 = 'video-voiceover-webkit-3/pagination.sr.ts-P3-the-en-6a3a6-evious-page-which-is-spoken-webkit'
S8 = 'video-voiceover-webkit-5/toast.sr.ts-S8-after-the-t-5e34b-itle-comes-before-the-toast-webkit'
ES = 'video-voiceover-chromium-2/error-summary.sr.ts-the-in-8da53--twice-in-a-row-none-before-chromium'
CASES = [
    ('composer-wk-r0-opening', CW, -0.20),
    ('composer-wk-r0-message', CW, 0.45),
    ('composer-wk-r0-stopped', CW, 5.60),
    ('composer-wk-r0-hint-cut', CW, 7.20),
    ('p2-chr-r0-opening', P2, -0.20),
    ('p2-chr-r0-page-12-name', P2, 0.85),
    ('p2-chr-r0-status', P2, 4.15),
    ('p3-wk-r0-opening', P3, -0.20),
    ('p3-wk-r0-next-page', P3, 0.20),
    ('p3-wk-r0-previous-page', P3, 0.50),
    ('s8-wk-r0-route', S8, 0.62),
    ('s8-wk-r0-toast', S8, 1.05),
    ('es-chr-r0-opening', ES, -0.20),
    ('es-chr-r0-problem-a', ES, 0.62),
    ('es-chr-r0-problem-b', ES, 0.90),
    ('es-chr-r0-long', ES, 3.30),
    ('composer-wk-r0-clip-start', CW, None),
]
os.makedirs(out, exist_ok=True)
print('name\tclip folder\twindow\tseconds from window start\tseconds in clip')
for name, folder, t in CASES:
    d = os.path.join(runs, folder)
    rec = json.load(open(os.path.join(d, 'recording.json')))
    start = [w for w in rec['windows'] if w['name'] == 'after'][-1]['startMs'] / 1000
    at = 0.2 if t is None else start + t
    subprocess.run([ff, '-loglevel', 'error', '-y', '-ss', f'{at:.3f}', '-i', os.path.join(d, 'voiceover.mp4'),
                    '-frames:v', '1', '-vf', 'crop=580:90:110:600,format=gray', os.path.join(out, name + '.png')], check=True)
    print(f'{name}\t{folder}\tafter\t{"-" if t is None else f"{t:.2f}"}\t{at:.3f}')
