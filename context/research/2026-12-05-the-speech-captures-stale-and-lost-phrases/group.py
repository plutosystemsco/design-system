"""The group phrase in the error-summary tests' windows: captioned, and logged.

Usage: python3 -I group.py <attempts.json> <timeline.tsv> <ocr.txt>
"There is a problem, and 1 more item, group" is VoiceOver's summary of the
focused nameless root (the 022ak memo's term). For each kept attempt of the
four summary tests, and each judged window, says whether a caption after the
window opened holds it, and whether the log does.
"""
import json, re, sys

table, tsv, ocrf = sys.argv[1:4]


def norm(s):
    s = s.lower().replace(',', ' ')
    s = re.sub(r'[^a-z0-9 ]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


G = 'and 1 more item group'
ocr = {}
for l in open(ocrf, encoding='utf-8'):
    if '\t' in l:
        p, t = l.rstrip('\n').split('\t', 1)
        ocr[p] = norm(t)
caps = {}
for l in open(tsv, encoding='utf-8'):
    k, w, t, p = l.rstrip('\n').split('\t')
    if t != 'prev':
        caps.setdefault((k, w), []).append(ocr.get(p, ''))
n = shown = logged = 0
for x in json.load(open(table)):
    if x['file'] not in ('error-summary.sr.ts', 'settings.sr.ts', 'sign-in.sr.ts', 'sign-up.sr.ts') or not x['clip']:
        continue
    k = f"{x['run']} {x['browser'][:3]} {x['file'][:-6]} {x['title'][:24]} r{x['retry']}"
    for w in ('after', 'first', 'second'):
        if (k, w) not in caps:
            continue
        s = any(G in c for c in caps[(k, w)])
        g = G in norm(' '.join(x['windows'].get(w, [])))
        n, shown, logged = n + 1, shown + s, logged + g
        print(f"{x['browser'][:3]}\t{x['file'][:-6]}\t{x['title'][:24]}\tr{x['retry']}\t{w}\t"
              f"{'captioned' if s else '-'}\t{'logged' if g else '-'}")
print(f'# {n} windows: the group phrase captioned in {shown}, logged in {logged}')
