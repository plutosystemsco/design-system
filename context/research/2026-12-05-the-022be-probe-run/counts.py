"""The counts each of 022be's questions turns on, one cell per run, from the log and the clips.

Usage: python3 -I counts.py records.jsonl captions.txt > counts.txt
records.jsonl is extract.py's output; captions.txt is captions.py's.
A phrase is found in a window when a phrase of the window holds it, after
lower-casing and folding every run of spaces and punctuation to one space
(as the suite's normalise() does, roughly). A caption is found when a
caption inside the window (not "prev", the one showing as it opened)
holds it, folded the same way; OCR's "XError" (the panel's close box run
into the word) is read as "Error". For VoiceOver each cell is
"log/panel", 1 or 0; for NVDA, the log alone. Times are the caption's
seconds from the window's start.
"""
import json, re, sys
from collections import defaultdict

recs = [json.loads(l) for l in open(sys.argv[1], encoding='utf-8')]


def fold(s):
    s = s.replace(' ', ' ').lower()
    s = re.sub(r'^x(?=error)', '', s)
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', s).split())


# captions.txt -> {(pair, case, rep): {win: [(t, text)]}}
caps = defaultdict(dict)
key = win = None
for line in open(sys.argv[2], encoding='utf-8'):
    m = re.match(r'^(VO \w+)  (\S+)  (r\d)$', line.rstrip('\n'))
    if m:
        key = m.groups()
        continue
    m = re.match(r'^  \[([^\]]+)\]', line)
    if m:
        win = m.group(1)
        caps[key][win] = []
        continue
    m = re.match(r'^\s+(prev|[\d.]+)\s+(.*)$', line.rstrip('\n'))
    if m and key:
        caps[key][win].append((m.group(1), m.group(2)))

PAIRS = [('nvda', 'chromium', 'N-chr'), ('nvda', 'firefox', 'N-ff'),
         ('voiceover', 'chromium', 'VO chr'), ('voiceover', 'webkit', 'VO wk')]


def logged(r, win, text):
    return any(fold(text) in fold(p) for p in r['windows'].get(win, []))


def captioned(pair, r, win, text):
    lst = caps.get((pair, r['page'] + r['mode'], f"r{r['repeat']}"), {}).get(win, [])
    return [t for t, c in lst if t != 'prev' and fold(text) in fold(c)]


def opening(pair, r, win):
    lst = caps.get((pair, r['page'] + r['mode'], f"r{r['repeat']}"), {}).get(win, [])
    return next((c for t, c in lst if t == 'prev'), '')


def cell(r, pair, win, text):
    lg = int(logged(r, win, text))
    if r['reader'] == 'nvda':
        return str(lg)
    ts = captioned(pair, r, win, text)
    return f"{lg}/{int(bool(ts))}" + (f"@{ts[0]}" if ts else '')


def runs(page, mode, p):
    return sorted((r for r in recs if r['page'] == page and r['mode'] == mode
                   and (r['reader'], r['browser']) == p[:2]), key=lambda r: r['repeat'])


def table(title, page, modes, win, texts):
    print(f'## {title}  (window "{win}"; cells r0..r4)')
    for mode in modes:
        for text in texts(mode):
            row = [f'{(mode or "plain"):11} {text!r:34}']
            for p in PAIRS:
                row.append(f'{p[2]}: ' + ' '.join(cell(r, p[2], win, text) for r in runs(page, mode, p)))
            print(' | '.join(row))
    print()


S = 'status-words-between'
SMODES = ['', '?w1', '?w2', '?w3', '?different']
table('Status, the precondition: Filter said in between', S, SMODES, 'between', lambda m: ['Filter'])
table('Status, the precondition: Save said in between', S, SMODES, 'between', lambda m: ['Save'])
print('## Status, the precondition: the caption showing as "again" opened (VoiceOver)')
for mode in SMODES:
    for p in PAIRS[2:]:
        ops = [opening(p[2], r, 'again') for r in runs(S, mode, p)]
        ok = sum(1 for o in ops if 'results' not in fold(o))
        print(f'{(mode or "plain"):11} {p[2]:6}: {ok} of {len(ops)} not "N results"; {sorted(set(o[:60] for o in ops))}')
print()
table('Status, the answer: the count in "again"', S, SMODES, 'again',
      lambda m: ['4 results' if m == '?different' else '3 results'])
table('Status, the first write in "first"', S, SMODES, 'first', lambda m: ['3 results'])
T = 'two-regions-rewrite'
table('Two regions', T, ['', '?rewrite'], 'after', lambda m: ["Couldn't save Record B", 'Record A saved'])
P = 'spinner-insert'
table('Spinner', P, ['?different', '?insert'], 'after', lambda m: ['Loading builds'])
