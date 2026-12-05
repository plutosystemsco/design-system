"""Every window of the 022be probe run, by check, page, mode and pair.

Usage: python3 -I phrases.py records.jsonl > phrases.txt
Each run is one line per window: the repeat, the window's name, and its
phrases joined by " | ". The "open" and "start" windows (the reader
reaching the page, a 022ad restart, a 022aw retry) are left out: they are
not the case's question. Advisory faults (F1, L1, L2, computed by the
probe file and judging nothing) follow each run, when there are any.
"""
import json, sys

ORDER = ['status', 'two-regions', 'spinner']
MODES = ['', '?w1', '?w2', '?w3', '?different', '?rewrite', '?insert']
PAIRS = [('nvda', 'chromium'), ('nvda', 'firefox'),
         ('voiceover', 'chromium'), ('voiceover', 'webkit')]
SHORT = {('nvda', 'chromium'): 'N-chr', ('nvda', 'firefox'): 'N-ff',
         ('voiceover', 'chromium'): 'VO chr', ('voiceover', 'webkit'): 'VO wk'}

recs = [json.loads(l) for l in open(sys.argv[1], encoding='utf-8')]
cases = sorted({(r['check'], r['page'], r['mode']) for r in recs},
               key=lambda k: (ORDER.index(k[0]), MODES.index(k[2])))
for k in cases:
    print('=' * 78)
    print(f'{k[0]}  {k[1]}{k[2] or " (plain)"}')
    for p in PAIRS:
        rs = sorted((r for r in recs if (r['check'], r['page'], r['mode']) == k
                     and (r['reader'], r['browser']) == p),
                    key=lambda r: r['repeat'])
        print(f'  -- {SHORT[p]} ({len(rs)} runs)')
        for r in rs:
            for name, ph in r['windows'].items():
                if name.startswith('open') or name.startswith('start'):
                    continue
                print(f'    r{r["repeat"]} {name:8} {" | ".join(ph)}')
            adv = {w: [f.get('rule', '?') + ':' + str(f.get('text', ''))[:40] for f in fs]
                   for w, fs in (r.get('advisory') or {}).items() if fs}
            if adv:
                print(f'    r{r["repeat"]} advisory {json.dumps(adv, ensure_ascii=False)}')
