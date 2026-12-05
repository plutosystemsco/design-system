"""Counts of the title and each message per window, per pair, page and mode.

Usage: python3 -I counts.py records.jsonl CHECK WINDOW
Prints one row per page, mode and pair: for each repeat, the counts
title/m1/m2/m3[/para], and a group-phrase marker.
"""
import json, sys
from collections import defaultdict

R = [json.loads(l) for l in open(sys.argv[1])]
check, win = sys.argv[2], sys.argv[3]
PAIR = {('nvda','chromium'):'N-chr',('nvda','firefox'):'N-ff',('voiceover','chromium'):'VO chr',('voiceover','webkit'):'VO wk'}
ORDER = ['N-chr', 'N-ff', 'VO chr', 'VO wk']
TITLE = 'There is a problem'
MSGS = ['Enter a project name', "Enter the owner's email address", 'Choose who can see the project']
PARA = 'We could not create your project. Try again.'

g = defaultdict(dict)
for r in R:
    if r['check'] != check: continue
    w = r['windows'].get(win)
    if w is None: continue
    text = ' '.join(w)
    c = [text.count(TITLE)] + [text.count(m) for m in MSGS]
    if 'message' in r['mode']:
        c.append(text.count(PARA))
    mark = ''
    if 'more item' in text: mark = '*'
    if 'Error summary group' in text: mark = '+'
    g[(r['page'], r['mode'])][(PAIR[(r['reader'], r['browser'])], r['repeat'])] = '/'.join(map(str, c)) + mark

for (page, mode) in sorted(g):
    row = g[(page, mode)]
    cells = []
    for p in ORDER:
        reps = [row.get((p, i), '-') for i in range(3)]
        cells.append(' '.join(reps))
    print('| %s%s | %s |' % (page, mode, ' | '.join(cells)))
