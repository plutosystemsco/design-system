"""Read each kept attempt's captions against its log, in the window its rules judge.

Usage: python3 -I judge.py <attempts.json> <timeline.tsv> <ocr.txt> [--brief]
For each attempt and judged window (the last window the test records, or
both windows of a test that judges two): the captions (time, OCR text), the
log's phrases, and for each fault's quoted text:
  shown   a caption after the window opened holds it (normalised as the
          suite's `normalise()`; P2's "Page 12 of 12" taken out first, as
          the test does);
  logged  the log holds it.
  CAPTURE  shown and not logged: the capture lost it (a harness fault)
  UNSAID   not shown: VoiceOver did not caption it in the window
  BOTH     shown and logged: the fault is not a loss (a double, an order)
Also marks each logged part that no caption in the window shows while the
caption showing as the window opened does ("stale").
"""
import json, re, sys

table, tsv, ocrf = sys.argv[1:4]
brief = '--brief' in sys.argv
JUDGED = {'second submit': ('first', 'second'), 'S2 the count': ('second',), 'S4 repeat': ('second',)}


def norm(s):
    s = s.lower().replace('’', "'")
    s = re.sub(r'^[x×•\s]+', '', s)
    s = s.replace("'", '').replace('"', '').replace(',', ' ')
    s = re.sub(r'[^a-z0-9 ]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


ocr = {}
for l in open(ocrf, encoding='utf-8'):
    if '\t' in l:
        p, t = l.rstrip('\n').split('\t', 1)
        ocr[p] = t.replace(' / ', ' ')
caps = {}
order = []
for l in open(tsv, encoding='utf-8'):
    k, w, t, p = l.rstrip('\n').split('\t')
    if k not in order:
        order.append(k)
    caps.setdefault(k, {}).setdefault(w, []).append((t, ocr.get(p, '?')))
atts = {}
for x in json.load(open(table)):
    atts[f"{x['run']} {x['browser'][:3]} {x['file'][:-6]} {x['title'][:24]} r{x['retry']}"] = x
for k in order:
    x = atts[k]
    wins = [w for w in (x['windows'] or {}) if 'item text' not in w]
    judged = next((v for t, v in JUDGED.items() if t in x['title']), wins[-1:])
    strip = norm('Page 12 of 12') if x['title'].startswith('P2') else None
    verdicts = []
    for w in judged:
        cs = caps[k].get(w, [])
        log = (x['windows'] or {}).get(w, [])
        shown = ' | '.join(norm(c) for t, c in cs if t != 'prev')
        prev = ' | '.join(norm(c) for t, c in cs if t == 'prev')
        logged = ' | '.join(norm(p) for p in log)
        if strip:
            shown, logged = shown.replace(strip, ' '), logged.replace(strip, ' ')
        if not brief:
            print(f'== {k} [{x["status"]}] window {w}')
            for t, c in cs:
                print(f'   caption {t:>6}  {c[:150]}')
            print(f'   log      {" || ".join(log)[:300]}')
        for q in x['faults'] or []:
            for m in re.findall(r'"([^"]+)"', q.get('message', ''))[:1]:
                n = norm(m)
                s, g = n in shown, n in logged
                v = 'CAPTURE' if s and not g else ('UNSAID' if not s else 'BOTH')
                verdicts.append(f'{w}:{q["rule"]} "{m}" {v}')
        for p in log:
            for part in re.split(r'(?<=\.) ', p):
                n = norm(part)
                if n and n not in shown and n in prev:
                    verdicts.append(f'{w}: stale "{part[:60]}"')
    print(f'{k} [{x["status"]}]: ' + ('; '.join(dict.fromkeys(verdicts)) or 'no fault'))
