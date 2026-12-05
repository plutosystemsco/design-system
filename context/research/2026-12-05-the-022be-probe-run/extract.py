"""One JSON record per `[probe 022be]` line of a run log, with its job and time.

Usage: gh run view <id> --log > log.txt; python3 -I extract.py log.txt records.jsonl
Prints the count per pair, and the lost-run rule's split (022be, "What to read"):
a record whose status is not "passed", or whose error is not null, is lost.
"""
import json, sys
from collections import Counter

src, out = sys.argv[1], sys.argv[2]
TAG = '[probe 022be] '
recs = []
with open(src, encoding='utf-8', errors='replace') as f:
    for line in f:
        i = line.find(TAG)
        if i < 0:
            continue
        parts = line.split('\t')
        job = parts[0]
        ts = parts[2][:28] if len(parts) >= 3 else ''
        try:
            r = json.loads(line[i + len(TAG):])
        except Exception as e:
            print('bad', job, e, file=sys.stderr)
            continue
        r['_job'] = job
        r['_ts'] = ts
        recs.append(r)
with open(out, 'w') as f:
    for r in recs:
        f.write(json.dumps(r, ensure_ascii=False) + '\n')


def pair(r):
    return f"{r['reader']}/{r['browser']}"


lost = [r for r in recs if r['status'] != 'passed' or r.get('error')]
print('records', len(recs))
print('per pair', dict(Counter(pair(r) for r in recs)))
print('status', dict(Counter(r['status'] for r in recs)))
print('lost', len(lost), dict(Counter(pair(r) for r in lost)))
for r in lost:
    print(' ', pair(r), r['check'], r['page'] + r['mode'], 'repeat', r['repeat'],
          r['status'], str(r.get('error') or '')[:400])
