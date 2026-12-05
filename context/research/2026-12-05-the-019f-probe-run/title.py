"""The title fault (019c) under VoiceOver: in each insertion window, the
group phrase "There is a problem and N more item(s) group" (the title said
in the focus phrase), and the named root's "Error summary group".
Also windows that lost a message (a message counted 0 times)."""
import json, sys
from collections import defaultdict

R = [json.loads(l) for l in open(sys.argv[1])]
PAIR = {('voiceover','chromium'):'VO chr',('voiceover','webkit'):'VO wk',('nvda','chromium'):'N-chr',('nvda','firefox'):'N-ff'}
WINS = {'K1': ['after'], 'K2': ['first', 'second'], 'K3': ['insertion'], 'K4': ['after']}
MSGS = ['Enter a project name', "Enter the owner's email address", 'Choose who can see the project']
tally = defaultdict(lambda: [0, 0, 0, 0, []])
for r in R:
    pair = PAIR[(r['reader'], r['browser'])]
    for w in WINS[r['check']]:
        text = ' '.join(r['windows'].get(w, []))
        named = r['page'] in ('g-list-named-root', 'h-combined')
        nofocus = 'nofocus' in r['mode']
        key = (pair, 'nofocus' if nofocus else ('named root' if named else 'nameless root'))
        t = tally[key]
        t[0] += 1
        if 'more item' in text and 'group' in text:
            t[1] += 1
            t[4].append('%s %s%s r%d %s' % (r['check'], r['page'], r['mode'], r['repeat'], w))
        if 'Error summary group' in text:
            t[2] += 1
        if r['page'] != 'e-list-text-only' and any(text.count(m) == 0 for m in MSGS):
            t[3] += 1
for k in sorted(tally):
    t = tally[k]
    print(k, 'windows=%d title-in-group-phrase=%d error-summary-group=%d lost-a-message=%d' % tuple(t[:4]))
    for x in t[4]:
        print('    ', x)
