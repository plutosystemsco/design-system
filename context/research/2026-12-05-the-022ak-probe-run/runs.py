"""The probe run's jobs, their test steps, and the harness's own events.

Usage: gh run view <id> --json databaseId,displayTitle,event,headBranch,headSha,createdAt,updatedAt,conclusion,jobs > jobs.json
       python3 -I runs.py jobs.json log.txt > runs.txt
Prints the run's header, one line per job (conclusion, job minutes, test
step minutes), each shard's Playwright tally line, gate's verdict, and
every `[sr] …` line (a 022ad restart, a 022aw retry, a 022ao retry).
"""
import json, re, sys
from datetime import datetime

run = json.load(open(sys.argv[1], encoding='utf-8'))
log = open(sys.argv[2], encoding='utf-8', errors='replace').read().splitlines()


def t(s):
    return datetime.fromisoformat(s.replace('Z', '+00:00'))


def mins(a, b):
    return (t(b) - t(a)).total_seconds() / 60 if a and b else float('nan')


print(f"run {run['databaseId']}  {run['displayTitle']}  {run['event']}  {run['headBranch']}  "
      f"{run['headSha'][:7]}  {run['createdAt']} to {run['updatedAt']} "
      f"({mins(run['createdAt'], run['updatedAt']):.1f} min)  {run['conclusion']}")
print()
for j in sorted(run['jobs'], key=lambda j: j['name']):
    step = next((s for s in j.get('steps', []) if 'test:sr' in s['name']), None)
    st = f"  test step {mins(step['startedAt'], step['completedAt']):5.1f} min" if step else ''
    print(f"{j['name']:24} {j['conclusion']:8} job {mins(j['startedAt'], j['completedAt']):5.1f} min{st}")
print()
for line in log:
    parts = line.split('\t')
    if len(parts) < 3:
        continue
    job, text = parts[0], parts[2][29:] if len(parts[2]) > 29 else parts[2]
    if re.match(r'\s+\d+ (passed|failed|flaky)', text) or text.startswith('gate (probe)'):
        print(f'{job:24} {text.strip()}')
print()
for line in log:
    parts = line.split('\t')
    if len(parts) >= 3 and '[sr] ' in parts[2] and '[probe' not in parts[2]:
        print(f"{parts[0]:24} {parts[2][:19]} {parts[2][parts[2].find('[sr] '):]}")
