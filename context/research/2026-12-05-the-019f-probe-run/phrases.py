"""Every phrase of a 019f probe run, grouped by check, window, page, mode and pair.

Usage: python3 -I phrases.py records.jsonl > phrases.txt
records.jsonl is extract.py's output: one `[probe 019f]` record per line.
Each '##' line names the page, the mode, the pair and the runs. Each phrase
line is [the repeats that said it] and the window's phrases joined by ' | '.
"""
import json, sys
from collections import defaultdict, Counter

R = [json.loads(l) for l in open(sys.argv[1])]
PAIR = {('nvda','chromium'):'N-chr',('nvda','firefox'):'N-ff',('voiceover','chromium'):'VO chr',('voiceover','webkit'):'VO wk'}
SPECS = [
    ('K1', 'after'), ('K1', 'walk: browse mode'), ('K1', 'walk'),
    ('K2', 'first'), ('K2', 'second'),
    ('K3', 'insertion'), ('K3', 'link: Enter a project name'),
    ('K3', "link: Enter the owner's email address"), ('K3', 'link: Choose who can see the project'),
    ('K4', 'before'), ('K4', 'after'),
    ('K1', 'open: retry'), ('K1', 'open: restart'),
]
print('# Probe run 47479479248, "matrix (probe 019f)", on f52ac09: every phrase, grouped.')
print('# Made by phrases.py from the run log\'s [probe 019f] lines (extract.py).')
for check, win in SPECS:
    g = defaultdict(list)
    for r in R:
        if r['check'] != check: continue
        w = r['windows'].get(win)
        if w is None: continue
        g[(r['page'], r['mode'], PAIR[(r['reader'], r['browser'])])].append((r['repeat'], ' | '.join(w)))
    if not g: continue
    print('\n======== %s, window "%s"' % (check, win))
    for k in sorted(g):
        c = Counter(p for _, p in g[k])
        print('## %s%s %s, runs %d' % (k[0], k[1], k[2], len(g[k])))
        for p, n in c.most_common():
            reps = [str(rep) for rep, q in sorted(g[k]) if q == p]
            print('  [%s] %s' % (','.join(reps), p))
