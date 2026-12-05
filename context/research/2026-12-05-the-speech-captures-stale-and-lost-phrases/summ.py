"""Print each job's Playwright summary (failed and flaky test lines) from a `gh run view --log-failed` file.

Usage: python3 -I summ.py <log>
"""
import re, sys

blocks = {}
cur = {}
for line in open(sys.argv[1], encoding='utf-8', errors='replace'):
    parts = line.rstrip('\n').split('\t', 2)
    if len(parts) < 3:
        continue
    job, _, rest = parts
    text = re.sub(r'^\S+Z ', '', rest)
    m = re.match(r'\s+(\d+) (failed|flaky)$', text)
    if m:
        cur[job] = m.group(2)
        blocks.setdefault(job, []).append(text.strip())
        continue
    if cur.get(job) and re.match(r'\s+\[(chromium|webkit|firefox)\] ', text):
        blocks[job].append('  ' + text.strip())
        continue
    if cur.get(job) and text.strip() and not text.startswith('    '):
        cur[job] = None
for job in sorted(blocks):
    print('==', job)
    for l in blocks[job]:
        print(l)
