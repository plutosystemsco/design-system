"""Clean runs (no advisory fault) out of runs, per check, page+mode and pair."""
import json, sys
from collections import defaultdict

R = [json.loads(l) for l in open(sys.argv[1])]
PAIR = {('nvda','chromium'):'N-chr',('nvda','firefox'):'N-ff',('voiceover','chromium'):'VO chr',('voiceover','webkit'):'VO wk'}
ORDER = ['N-chr', 'N-ff', 'VO chr', 'VO wk']
g = defaultdict(lambda: [0, 0])
rules = defaultdict(set)
for r in R:
    k = (r['check'], r['page'] + r['mode'], PAIR[(r['reader'], r['browser'])])
    g[k][1] += 1
    adv = r.get('advisory') or {}
    fs = [f for v in adv.values() for f in v]
    if not fs:
        g[k][0] += 1
    for f in fs:
        if f['rule'] != 'X0':
            rules[k].add(f['rule'])
rows = sorted({(c, p) for c, p, _ in g})
for c, p in rows:
    cells = []
    for pr in ORDER:
        n = g.get((c, p, pr))
        if not n:
            cells.append('-')
        else:
            cells.append('%d/%d %s' % (n[0], n[1], ','.join(sorted(rules[(c, p, pr)]))))
    print('| %s | %s | %s |' % (c, p, ' | '.join(cells)))
