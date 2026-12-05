"""Every window of the 022ak probe run, by check, page, mode and pair.

Usage: python3 -I phrases.py records.jsonl > phrases.txt
Each run is one line per window: the repeat, the window's name, and its
phrases joined by " | ". Identical lines across repeats are kept apart, so
a count can be read straight off the file. The "open" and "start" windows
(the reader reaching the page, a 022ad restart, a 022aw retry) are left
out: they are not the case's question. VoiceOver's "<window>: item text"
is VoiceOver's item text after the window, as the harness records it.
"""
import json, sys

ORDER = ['pagination', 'tooltip', 'status', 'spinner', 'two-regions',
         'alert-names', 'insertion', 'second-submit', 'at-load']
PAIRS = [('nvda', 'chromium'), ('nvda', 'firefox'),
         ('voiceover', 'chromium'), ('voiceover', 'webkit')]
SHORT = {('nvda', 'chromium'): 'N-chr', ('nvda', 'firefox'): 'N-ff',
         ('voiceover', 'chromium'): 'VO chr', ('voiceover', 'webkit'): 'VO wk'}

recs = [json.loads(l) for l in open(sys.argv[1], encoding='utf-8')]
cases = []
for r in recs:
    k = (r['check'], r['page'], r['mode'])
    if k not in cases:
        cases.append(k)
cases.sort(key=lambda k: (ORDER.index(k[0]), k[1], k[2]))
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
                print(f'    r{r["repeat"]} {name:6} {" | ".join(ph)}')
