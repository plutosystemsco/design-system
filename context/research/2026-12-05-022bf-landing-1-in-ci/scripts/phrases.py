"""Print the last phrases.json and faults.json of each attempt of the tests whose title contains a string, in one browser.
Usage: phrases.py <report.json> <title substring> <project>"""
import json, sys, base64
rep, sub, proj = sys.argv[1:4]
r = json.load(open(rep))
def walk(s, trail):
    for sp in s.get('specs', []):
        for t in sp['tests']:
            if sub in sp['title'] and t['projectName'] == proj and any('voiceover' in x for x in sp.get('tags', [])):
                print('##', sp['title'], t['projectName'], t['status'])
                for i, res in enumerate(t['results'], 1):
                    def last(n):
                        for a in reversed(res.get('attachments', [])):
                            if a['name'] == n and a.get('body'): return json.loads(base64.b64decode(a['body']))
                    print('  attempt', i, res['status'])
                    print('    phrases', json.dumps((last('phrases.json') or {}).get('windows'))[:900])
                    f = last('faults.json') or []
                    print('    faults', json.dumps([{k: v for k, v in q.items() if k not in ('dom',)} for q in f])[:600])
                    print('    dom', json.dumps(f[0].get('dom') if f else None)[:300])
    for x in s.get('suites', []): walk(x, trail + [x['title']])
for s in r['suites']: walk(s, [])
