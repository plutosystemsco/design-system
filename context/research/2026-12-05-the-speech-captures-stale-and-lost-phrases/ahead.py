"""Was the log's phrase read before VoiceOver captioned it? A bound from guidepup's own loop.

Usage: python3 -I ahead.py <attempts.json> <timeline.tsv> <ocr.txt> [poll-ms]
Under VoiceOver a window is two captures (tests/sr/sr.ts `capture()`): the
action's, then the wait's. guidepup ends a capture only after 25 polls see
no new phrase (constants.js), each poll at least 50 ms plus one osascript
launch (poll-ms, default 105: 50 + the fastest launch EXECUTED here, 55 ms),
and after logging a phrase it first sleeps words / 7.5 s + 50 ms
(VoiceOverClient.js:213-217). So the action capture's last phrase L was
logged no later than
    T(wait's first phrase captioned) - 25 * poll - sleep(L).
If L's own caption comes later than that, guidepup read L from `last
phrase` before the panel showed it. Prints each window where the bound can
be taken, its numbers, and AHEAD or not.
"""
import json, re, sys

table, tsv, ocrf = sys.argv[1:4]
poll = (float(sys.argv[4]) if len(sys.argv) > 4 else 105) / 1000


def norm(s):
    s = s.lower().replace('’', "'")
    s = re.sub(r'^[x×•*\s]+', '', s)
    s = s.replace("'", '').replace(',', ' ')
    s = re.sub(r'[^a-z0-9 ]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


ocr = {}
for l in open(ocrf, encoding='utf-8'):
    if '\t' in l:
        p, t = l.rstrip('\n').split('\t', 1)
        ocr[p] = t.replace(' / ', ' ')
caps = {}
for l in open(tsv, encoding='utf-8'):
    k, w, t, p = l.rstrip('\n').split('\t')
    if t != 'prev':
        caps.setdefault((k, w), []).append((float(t), norm(ocr.get(p, ''))))
n = ahead = 0
for x in json.load(open(table)):
    k = f"{x['run']} {x['browser'][:3]} {x['file'][:-6]} {x['title'][:24]} r{x['retry']}"
    for w, log in (x['windows'] or {}).items():
        if 'item text' in w or len(log) != 2 or (k, w) not in caps:
            continue
        cs = caps[(k, w)]
        last = re.split(r'(?<=\.) ', log[0])[-1]
        first_wait = re.split(r'(?<=\.) ', log[1])[0]
        tl = next((t for t, c in cs if norm(last)[:24] and norm(last)[:24] in c), None)
        tw = next((t for t, c in cs if norm(first_wait)[:24] and norm(first_wait)[:24] in c), None)
        if tl is None or tw is None:
            continue
        sleep = len(last.split()) / 7.5 + 0.05
        bound = tw - 25 * poll - sleep
        n += 1
        ahead += tl > bound
        print(f'{k} {w}: "{last[:30]}" captioned {tl:.2f} s; wait\'s first captioned {tw:.2f} s; '
              f'logged by {bound:.2f} s -> {"AHEAD" if tl > bound else "-"} ({tl - bound:+.2f} s)')
print(f'# {ahead} of {n} windows: the log read the phrase before its caption (poll {poll * 1000:.0f} ms)')
