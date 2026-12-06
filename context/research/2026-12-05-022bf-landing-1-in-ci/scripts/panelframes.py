"""For each panelText read, cut the band at its atMs from the clip and read it with the helper.
Usage: panelframes.py <ffmpeg> <helper> <artifact dir> <out dir> <out tsv>"""
import json, sys, os, glob, subprocess
ff, helper, art, outdir, tsv = sys.argv[1:6]
os.makedirs(outdir, exist_ok=True)
rows = []
for f in sorted(glob.glob(os.path.join(art, 'video-voiceover-*', '*', 'recording.json'))):
    r = json.load(open(f))
    if 'panelText' not in r: continue
    d = os.path.dirname(f); shard = f.split('/')[-3].replace('video-voiceover-', '')
    test = os.path.basename(d).split('-')[3]  # the probe's hash part
    p = r['panelText']; t = p['atMs'] / 1000
    png = os.path.join(outdir, f"{shard}-{os.path.basename(d)[-40:]}-{p['atMs']}.png")
    subprocess.run([ff, '-v', 'error', '-y', '-ss', f'{t:.3f}', '-i', os.path.join(d, r['clip']), '-frames:v', '1',
                    '-vf', 'crop=555:90:135:600,format=gray', png], check=True)
    rows.append((shard, os.path.basename(d), p['atMs'], json.dumps(p.get('text', p.get('error'))), png))
out = subprocess.run([helper] + [x[4] for x in rows], capture_output=True, text=True).stdout.splitlines()
read = {l.split('\t')[0]: l.split('\t', 2)[2].replace('\x1f', ' ') for l in out}
with open(tsv, 'w') as fh:
    for x in rows:
        fh.write('\t'.join(str(v) for v in x[:4]) + '\t' + read.get(x[4], '?') + '\t' + os.path.basename(x[4]) + '\n')
        print(x[0], x[1][-45:], x[2], 'read', x[3], '| frame:', read.get(x[4], '?'))
