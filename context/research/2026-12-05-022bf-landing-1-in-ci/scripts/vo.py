"""List every VoiceOver test that did not pass first time: per attempt, status and its last faults.json rules."""
import json, sys, base64, os

def walk(s, trail, out):
    for sp in s.get('specs', []):
        for t in sp['tests']:
            tags = [x.lstrip('@') for x in sp.get('tags', [])]
            reader = next((x[7:] for x in tags if x.startswith('reader-')), None)
            out.append(dict(file=os.path.basename(sp['file']), title=' › '.join(trail + [sp['title']]),
                            project=t['projectName'], reader=reader, status=t['status'], results=t['results']))
    for x in s.get('suites', []):
        walk(x, trail + [x['title']], out)

def last(res, name, base):
    for a in reversed(res.get('attachments', [])):
        if a['name'] == name:
            try:
                if a.get('body'):
                    return json.loads(base64.b64decode(a['body']))
                p = a.get('path')
                if p:
                    # paths are the runner's; try relative under the report dir
                    for cand in [p, os.path.join(base, 'data', os.path.basename(p))]:
                        if os.path.exists(cand):
                            return json.load(open(cand))
            except Exception as e:
                return f'ERR {e}'
            return 'MISSING'
    return None

rep = sys.argv[1]
base = os.path.dirname(rep)
r = json.load(open(rep))
out = []
for s in r.get('suites', []):
    walk(s, [], out)
vo = [x for x in out if x['reader'] == 'voiceover']
print('voiceover records', len(vo))
for x in sorted(vo, key=lambda x: (x['file'], x['title'], x['project'])):
    if x['status'] == 'expected' and len(x['results']) == 1:
        continue
    print(f"\n[{x['project']}] {x['file']} › {x['title'][:90]} :: {x['status']}")
    for i, res in enumerate(x['results']):
        f = last(res, 'faults.json', base)
        rules = []
        if isinstance(f, list):
            rules = [(q.get('rule'), (q.get('text') if not isinstance(q.get('text'), list) else '|'.join(q['text'])), q.get('window')) for q in f]
        c = last(res, 'captions.json', base)
        cn = None if c is None else ('notRead=' + str(c.get('notRead')) if isinstance(c, dict) else c)
        print(f"   attempt {i+1}: {res['status']:9s} {res['duration']/1000:6.1f}s faults={rules} captions={cn}")
