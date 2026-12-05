"""Every VoiceOver test attempt of a push run: its status, its windows' phrases, and its clip.

Usage: python3 -I attempts.py <run-dir> <run-label> > attempts.json
<run-dir> holds `gh run download`'s sr-voiceover-* and video-voiceover-* folders.
Each attempt is read from its shard's blob report (onTestBegin/onTestEnd and the
last phrases.json and faults.json attached), and matched to the clip folder
Playwright named for it (file, the title's slug tail, project, retry), whose
recording.json gives the windows' times in the clip.
"""
import base64, glob, json, os, re, sys, zipfile

root, label = sys.argv[1], sys.argv[2]


def slug(s):
    return re.sub(r'[^A-Za-z0-9]+', '-', s).strip('-')


clips = {}
for rec in glob.glob(os.path.join(root, 'video-voiceover-*', '*', 'recording.json')):
    folder = os.path.basename(os.path.dirname(rec))
    clips[folder] = os.path.dirname(rec)

out = []
for z in sorted(glob.glob(os.path.join(root, 'sr-voiceover-*', 'blob-report', '*.zip'))):
    shard = z.split(os.sep)[-3]
    browser = 'chromium' if 'chromium' in shard else 'webkit'
    with zipfile.ZipFile(z) as f:
        lines = f.read('report.jsonl').decode('utf-8').splitlines()
    tests = {}

    def walk(suite, path):
        for t in suite.get('entries', []):
            if 'entries' in t:
                walk(t, path + [t.get('title', '')])
            else:
                tests[t['testId']] = {'title': t['title'], 'file': t['location']['file']}

    attach = {}
    for l in lines:
        o = json.loads(l)
        m, p = o.get('method'), o.get('params', {})
        if m == 'onProject':
            for s in p['project']['suites']:
                walk(s, [])
        elif m == 'onTestBegin':
            attach[p['result']['id']] = {'retry': p['result']['retry'], 'testId': p['testId'], 'att': []}
        elif m == 'onAttach':
            attach.setdefault(p['resultId'], {'att': []})['att'] += p['attachments']
        elif m == 'onTestEnd':
            r = attach.setdefault(p['result']['id'], {'att': []})
            r['status'] = p['result']['status']
            r['testId'] = p['test']['testId']
    for rid, r in attach.items():
        t = tests.get(r.get('testId'), {})
        phrases, faults = None, None
        for a in r['att']:
            if a.get('name') == 'phrases.json' and a.get('base64'):
                phrases = json.loads(base64.b64decode(a['base64']))
            if a.get('name') == 'faults.json' and a.get('base64'):
                faults = json.loads(base64.b64decode(a['base64']))
        fname = os.path.basename(t.get('file', ''))
        tail = slug(t.get('title', ''))
        suffix = browser + (f"-retry{r['retry']}" if r.get('retry') else '')
        clip = None
        for folder, d in clips.items():
            if not folder.startswith(fname + '-') or not folder.endswith('-' + suffix):
                continue
            if os.path.basename(os.path.dirname(d)) != 'video-' + shard[3:]:
                continue
            mid = folder[len(fname) + 1:-(len(suffix) + 1)]
            # Playwright keeps the slug whole, or cuts it to head-hash-tail.
            parts = mid.split('-')
            head, back = parts[0], mid[-12:]
            if tail.startswith(mid) or (tail.lower().startswith(head.lower()) and tail.endswith(back)):
                clip = d
        out.append({
            'run': label, 'shard': shard, 'browser': browser, 'file': fname,
            'title': t.get('title'), 'retry': r.get('retry'), 'status': r.get('status'),
            'windows': (phrases or {}).get('windows'), 'faults': faults,
            'clip': clip,
        })
json.dump(out, sys.stdout, indent=1)
