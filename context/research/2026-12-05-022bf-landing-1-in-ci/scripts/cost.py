"""Durations of VoiceOver tests that passed at the first attempt in both runs. Usage: cost.py <report A> <report B>"""
import json, sys, os, statistics
def load(p):
    out = {}
    def walk(s):
        for sp in s.get('specs', []):
            for t in sp['tests']:
                if not any('voiceover' in x for x in sp.get('tags', [])): continue
                rs = t['results']
                if len(rs) == 1 and rs[0]['status'] == 'passed':
                    out[(t['projectName'], os.path.basename(sp['file']), sp['title'])] = rs[0]['duration'] / 1000
        for x in s.get('suites', []): walk(x)
    for s in json.load(open(p))['suites']: walk(s)
    return out
a, b = load(sys.argv[1]), load(sys.argv[2])
for proj in ('chromium', 'webkit'):
    keys = [k for k in a if k in b and k[0] == proj]
    da = [a[k] for k in keys]; db = [b[k] for k in keys]
    diffs = [b[k] - a[k] for k in keys]
    print(f"{proj}: {len(keys)} tests passed first time in both; sum {sum(da)/60:.1f} -> {sum(db)/60:.1f} min; "
          f"median {statistics.median(da):.1f} -> {statistics.median(db):.1f} s; median change {statistics.median(diffs):+.2f} s")
