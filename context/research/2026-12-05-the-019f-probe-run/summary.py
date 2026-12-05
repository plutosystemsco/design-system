"""Per reader job: Playwright's closing counts and the failed/flaky test titles.

Usage: python3 -I summary.py log.txt
"""
import re, sys
from collections import defaultdict

jobs = defaultdict(list)
for line in open(sys.argv[1], encoding='utf-8', errors='replace'):
    parts = line.rstrip('\n').split('\t', 2)
    if len(parts) < 3: continue
    job, step, rest = parts
    if not job.startswith(('voiceover', 'nvda')): continue
    if 'test:sr' not in step and step != 'UNKNOWN STEP': continue
    text = rest[29:] if len(rest) > 29 and rest[4] == '-' else rest
    jobs[job].append(text)

count_re = re.compile(r'^\s+(\d+) (failed|flaky|passed|did not run|skipped|interrupted)')
for job in sorted(jobs):
    lines = jobs[job]
    # The closing block starts at the last line that is just "  N failed" or similar.
    counts = {}
    block = None
    cur = None
    titles = defaultdict(list)
    for t in lines:
        m = count_re.match(t)
        if m:
            cur = m.group(2)
            counts[cur] = int(m.group(1))
            continue
        if cur in ('failed', 'flaky', 'did not run', 'interrupted') and re.match(r'^\s+\[', t):
            titles[cur].append(t.strip()[:160])
        elif cur and not t.strip():
            pass
    print('##', job, counts)
    for k, v in titles.items():
        for x in v:
            print('   ', k, '|', x)
