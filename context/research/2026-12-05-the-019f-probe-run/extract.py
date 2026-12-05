"""One JSON record per `[probe 019f]` line of a run log, with its job and time.

Usage: gh run view <id> --log > log.txt; python3 -I extract.py log.txt records.jsonl
"""
import json, sys
src, out = sys.argv[1], sys.argv[2]
recs = []
with open(src, encoding='utf-8', errors='replace') as f:
    for line in f:
        i = line.find('[probe 019f] ')
        if i < 0: continue
        job = line.split('\t',1)[0]
        ts = line.split('\t')[2][:28] if line.count('\t')>=2 else ''
        try:
            r = json.loads(line[i+13:])
        except Exception as e:
            print('bad', job, e, file=sys.stderr); continue
        r['_job'] = job; r['_ts'] = ts
        recs.append(r)
with open(out,'w') as f:
    for r in recs: f.write(json.dumps(r, ensure_ascii=False)+'\n')
print(len(recs))
from collections import Counter
print(Counter((r['reader'],r['browser']) for r in recs))
print(Counter(r['status'] for r in recs))
