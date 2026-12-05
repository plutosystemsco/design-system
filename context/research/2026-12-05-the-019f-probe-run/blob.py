"""Print the attachments (facts, faults, phrases) of tests whose title holds a word.

Usage: python3 -I blob.py <unzipped blob dir> <title substring>
"""
import json, sys, os, base64

d, needle = sys.argv[1], sys.argv[2]
tests = {}
events = [json.loads(l) for l in open(os.path.join(d, 'report.jsonl'))]


def walk(node, path):
    for t in node.get('entries', None) or node.get('suites', []) or []:
        if 'testId' in t:
            tests[t['testId']] = ' > '.join(path + [t.get('title', '')])
        else:
            walk(t, path + [t.get('title', '')])


for e in events:
    if e.get('method') == 'onProject':
        walk(e['params']['project'], [])

retry_of = {}
for e in events:
    m, p = e.get('method'), e.get('params', {})
    if m == 'onTestBegin':
        retry_of[p['result']['id']] = p['result'].get('retry')
    if m == 'onAttach':
        if needle not in tests.get(p['testId'], ''):
            continue
        for a in p['attachments']:
            body = a.get('base64')
            if body:
                text = base64.b64decode(body).decode('utf-8', 'replace')
            elif a.get('path'):
                fp = os.path.join(d, a['path'])
                text = open(fp, encoding='utf-8', errors='replace').read() if os.path.exists(fp) else '(missing %s)' % a['path']
            else:
                text = ''
            print('=== retry %s %s' % (retry_of.get(p['resultId']), a.get('name')))
            print(text[:5000])
    if m == 'onTestEnd':
        if needle in tests.get(p['test']['testId'], ''):
            print('=== END retry %s status %s' % (retry_of.get(p['result']['id']), p['result'].get('status')))
