"""Every caption text of a run, with non-Latin letters flagged. Usage: texts.py <artifact dir> <out tsv>"""
import json, sys, os, glob, re, collections
art, out = sys.argv[1], sys.argv[2]
rows = []
for cj in sorted(glob.glob(os.path.join(art, 'video-voiceover-*', '*', 'captions.json'))):
    c = json.load(open(cj))
    att = cj.split('/')[-3] + '/' + cj.split('/')[-2]
    for w in c['windows']:
        for kind, xs in (('lead', w.get('leadIn') or []), ('opening', [w['opening']] if w.get('opening') else []), ('caption', w['captions'])):
            for x in xs:
                rows.append((att, w['name'], kind, x['atMs'], x['holdMs'], x['ink'], x['sameAs'], x['text'] or '',
                             os.path.join(os.path.dirname(cj), x['frame'] or '')))
with open(out, 'w') as f:
    for r in rows: f.write('\t'.join(str(v) for v in r) + '\n')
nonlatin = [r for r in rows if re.search(r'[^\x00-\x7f‘’“”…×]', r[7])]
print(len(rows), 'captions;', len(nonlatin), 'with a non-ASCII letter')
cnt = collections.Counter()
for r in nonlatin:
    for m in re.findall(r'\S*[^\x00-\x7f‘’“”…]\S*', r[7]): cnt[m] += 1
print(cnt.most_common(20))
