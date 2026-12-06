"""The summary's capture marks, mapped to their frame files and opening frames. Usage: marks.py <report txt> <artifact dir> <out tsv>"""
import sys, re, glob, os
rep, art, out = sys.argv[1:4]
slug = {'composer.sr.ts › Stop': 'composer.sr.ts-Stop-from-t-35904', 'pagination.sr.ts › P2': 'pagination.sr.ts-P2-the-en',
        'pagination.sr.ts › P3': 'pagination.sr.ts-P3-the-en', 'toast.sr.ts › S8': 'toast.sr.ts-S8-after', 'toast.sr.ts › S10': 'toast.sr.ts-S10-both'}
rows = []
for line in open(rep, encoding='utf-8'):
    m = re.match(r'- capture: \[voiceover-(\w+)\] (.+?), attempt (\d)+: (\w+) (".*?"), captioned at ([\d.]+) s \((".*?")\), frame (\S+)', line.strip())
    if not m: continue
    br, title, att, rule, text, at, cap, frame = m.groups()
    key = next(k for k in slug if title.startswith(k))
    suf = {'1': '', '2': '-retry1', '3': '-retry2'}[att]
    dirs = [d for d in glob.glob(os.path.join(art, f'video-voiceover-{br}-*', slug[key] + '*'))
            if d.endswith(f'-{br}{suf}')]
    assert len(dirs) == 1, (title, dirs)
    d = dirs[0]
    rows.append((f'{key.split(" › ")[1]} VO {br[:3]} a{att}', rule, text, at, cap, os.path.join(d, frame), os.path.join(d, frame.split('/')[0], frame.split('/')[1].split('-')[0] + '-opening.png')))
with open(out, 'w') as f:
    for i, r in enumerate(rows, 1): f.write(f'{i}\t' + '\t'.join(r) + '\n')
print(len(rows))
