"""Per shard: the [sr:captions] lines of a run's log, and the captions.json of its video artifacts.
Usage: shards.py <log> <artifact dir> <steps tsv>"""
import re, sys, os, json, glob, statistics
from datetime import datetime
log, art, steps = sys.argv[1:4]
line_re = re.compile(r"\[sr:captions\] (.*), attempt (\d+): (\d+) windows?, (\d+) captions, ([\d.]+) s; the shard's reading ([\d.]+) of 120 s, the step at ([\d.]+) minutes")
per = {}
other = []
for line in open(log, encoding='utf-8', errors='replace'):
    p = line.split('\t', 2)
    if len(p) < 3 or '[sr:captions]' not in p[2] or "helper's record" in p[2]: continue
    m = line_re.search(p[2])
    job = p[0]
    if not m:
        other.append((job, p[2].strip()[:300])); continue
    per.setdefault(job, []).append(dict(test=m.group(1), attempt=int(m.group(2)), windows=int(m.group(3)), captions=int(m.group(4)),
                                        s=float(m.group(5)), total=float(m.group(6)), at=float(m.group(7))))
def d(t): return datetime.fromisoformat(t.replace('Z', '+00:00'))
stepmin = {}
for line in open(steps):
    j, s, c, a, b = line.rstrip('\n').split('\t')
    if 'test:sr' in s: stepmin[j] = ((d(b) - d(a)).total_seconds() / 60, c)
allsec = []
print(f"{'shard':24s} {'read':>4s} {'capt':>5s} {'secs':>6s} {'max':>5s} {'budget':>7s} {'step min':>8s}")
for job in sorted(set(per) | set(stepmin)):
    L = per.get(job, [])
    allsec += [x['s'] for x in L]
    tot = L[-1]['total'] if L else 0
    print(f"{job:24s} {len(L):4d} {sum(x['captions'] for x in L):5d} {sum(x['s'] for x in L):6.1f} {max([x['s'] for x in L] or [0]):5.1f} {tot:5.1f}/120 {stepmin.get(job, ('?',))[0]:8.2f} {stepmin.get(job, ('', ''))[1]}")
print('attempts read', len(allsec), 'median s', statistics.median(allsec) if allsec else None, 'max', max(allsec) if allsec else None,
      'over 10 s', sum(1 for s in allsec if s > 10))
print('other lines', other[:20])
# captions.json: notRead reasons, per-frame cost
nr = {}
perframe = []
frames = 0; caps = 0; unread = 0; att = 0
for cj in glob.glob(os.path.join(art, 'video-voiceover-*', '*', 'captions.json')):
    c = json.load(open(cj)); att += 1
    if c.get('notRead'): nr[c['notRead']] = nr.get(c['notRead'], 0) + 1
    n = len(glob.glob(os.path.join(os.path.dirname(cj), 'captions', '*.png')))
    frames += n
    for w in c['windows']:
        for x in (w.get('leadIn') or []) + ([w['opening']] if w.get('opening') else []) + w['captions']:
            caps += 1
            if x['ink'] and not x['text']: unread += 1
    if n and c.get('readMs'): perframe.append(c['readMs'] / n)
print('captions.json', att, 'notRead', nr, 'frames', frames, 'captions incl lead/opening', caps, 'unread (ink, no text)', unread)
print('readMs per frame: median', round(statistics.median(perframe)), 'ms; min', round(min(perframe)), 'max', round(max(perframe)))
