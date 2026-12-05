"""Every speech-test attempt of a push run, all pairs: status, error, phrases, faults, facts.

Usage: python3 -I extract.py <run-dir> > attempts.json
<run-dir> holds `gh run download`'s sr-* folders, each with blob-report/*.zip.
"""
import base64, glob, json, os, sys, zipfile

root = sys.argv[1]
out = []
for z in sorted(glob.glob(os.path.join(root, 'sr-*', 'blob-report', '*.zip'))):
    shard = z.split(os.sep)[-3][3:]  # nvda-chromium-1, voiceover-webkit-2
    reader, browser, n = shard.split('-')
    with zipfile.ZipFile(z) as f:
        lines = f.read('report.jsonl').decode('utf-8').splitlines()
    tests = {}

    def walk(suite):
        for t in suite.get('entries', []):
            if 'entries' in t:
                walk(t)
            else:
                tests[t['testId']] = {'title': t['title'], 'file': os.path.basename(t['location']['file'])}

    res = {}
    for l in lines:
        o = json.loads(l)
        m, p = o.get('method'), o.get('params', {})
        if m == 'onProject':
            for s in p['project']['suites']:
                walk(s)
        elif m == 'onTestBegin':
            res[p['result']['id']] = {'retry': p['result']['retry'], 'testId': p['testId'], 'att': [], 'start': p['result'].get('startTime')}
        elif m == 'onAttach':
            res.setdefault(p['resultId'], {'att': []})['att'] += p['attachments']
        elif m == 'onTestEnd':
            r = res.setdefault(p['result']['id'], {'att': []})
            r['status'] = p['result']['status']
            r['testId'] = p['test']['testId']
            r['errors'] = [e.get('message', '') for e in p['result'].get('errors', [])]
            r['duration'] = p['result'].get('duration')
    for rid, r in res.items():
        t = tests.get(r.get('testId'), {})
        atts = {}
        for a in r['att']:
            if a.get('base64'):
                try:
                    atts[a['name']] = json.loads(base64.b64decode(a['base64']))
                except Exception:
                    atts[a['name']] = base64.b64decode(a['base64']).decode('utf-8', 'replace')
        out.append({
            'shard': shard, 'reader': reader, 'browser': browser,
            'file': t.get('file'), 'title': t.get('title'), 'retry': r.get('retry'),
            'status': r.get('status'), 'errors': r.get('errors', []),
            'start': r.get('start'),
            'atts': atts,
        })
json.dump(out, sys.stdout, indent=1)
