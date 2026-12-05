"""Every speech test that failed or was flaky, per pair, in each run given.

Usage: python3 -I failing.py <label>=<attempts.json> [...]
"""
import collections, json, sys

for arg in sys.argv[1:]:
    label, path = arg.split('=', 1)
    a = json.load(open(path))
    d = collections.defaultdict(list)
    for x in a:
        d[(x['reader'] + '-' + x['browser'], x['file'], x['title'][:70])].append(x['status'])
    print('==', label)
    for k, v in sorted(d.items()):
        if any(s not in ('passed', 'skipped') for s in v):
            print('  %-19s %-20s %-72s %s (%d attempts)' % (k[0], k[1], k[2], 'flaky' if 'passed' in v else 'failed', len(v)))
