"""Pick N caption frames at random (seeded) from a run's video artifacts, with their captions.json text.
Usage: sample.py <artifact dir> <n> <seed> <out tsv>"""
import json, sys, os, glob, random
art, n, seed, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
pool = []
for cj in sorted(glob.glob(os.path.join(art, 'video-voiceover-*', '*', 'captions.json'))):
    c = json.load(open(cj))
    if c.get('notRead'): continue
    for w in c['windows']:
        for kind, xs in (('lead', w.get('leadIn') or []), ('opening', [w['opening']] if w.get('opening') else []), ('caption', w['captions'])):
            for x in xs:
                if not x['ink']: continue
                pool.append((os.path.join(os.path.dirname(cj), x['frame']), kind, w['name'], x['atMs'], x['text']))
random.Random(seed).shuffle(pool)
pick = pool[:n]
with open(out, 'w') as f:
    for i, p in enumerate(pick, 1):
        f.write(f"{i}\t{p[0]}\t{p[1]}\t{p[2]}\t{p[3]}\t{p[4]}\n")
print(len(pool), 'inked frames in the pool;', len(pick), 'picked')
