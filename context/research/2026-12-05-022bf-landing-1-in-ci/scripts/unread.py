"""Where are the unread captions (ink, no text)? Usage: unread.py <artifact dir>"""
import json, sys, os, glob, collections
art = sys.argv[1]
by = collections.Counter(); tot = collections.Counter(); ex = []
for cj in sorted(glob.glob(os.path.join(art, 'video-voiceover-*', '*', 'captions.json'))):
    c = json.load(open(cj)); key = os.path.basename(os.path.dirname(cj))[:40] + ' ' + cj.split('/')[-3][-10:]
    for w in c['windows']:
        for x in (w.get('leadIn') or []) + ([w['opening']] if w.get('opening') else []) + w['captions']:
            tot[key] += 1
            if x['ink'] and not x['text']:
                by[key] += 1
                if len(ex) < 400: ex.append(os.path.join(os.path.dirname(cj), x['frame']))
for k, v in by.most_common(): print(f"{v:4d}/{tot[k]:4d} {k}")
open(os.path.join(art, '..', 'unread-frames.txt'), 'w').write('\n'.join(ex))
