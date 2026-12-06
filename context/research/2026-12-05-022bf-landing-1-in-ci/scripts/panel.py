"""Every panelText read of a probe run, with the next attempt's first window in the same shard.
Usage: panel.py <artifact dir>"""
import json, sys, os, glob
from datetime import datetime, timedelta
art = sys.argv[1]
for shard in sorted(glob.glob(os.path.join(art, 'video-voiceover-*'))):
    recs = []
    for f in glob.glob(os.path.join(shard, '*', 'recording.json')):
        r = json.load(open(f)); t0 = datetime.fromisoformat(r['firstFrameAt'].replace('Z', '+00:00'))
        recs.append((t0, os.path.basename(os.path.dirname(f)), r))
    recs.sort()
    reads = [(i, x) for i, x in enumerate(recs) if 'panelText' in x[2]]
    print(f"== {os.path.basename(shard)}: {len(recs)} recorded attempts, {len(reads)} with panelText")
    for i, (t0, name, r) in reads:
        p = r['panelText']
        at = t0 + timedelta(milliseconds=p['atMs'])
        nxt = recs[i + 1] if i + 1 < len(recs) else None
        gap = ''
        if nxt:
            w = nxt[2]['windows'][0] if nxt[2].get('windows') else None
            if w:
                start = nxt[0] + timedelta(milliseconds=w['startMs'])
                gap = f"; next attempt's first window starts {(start - at).total_seconds():.1f} s after the read began"
        body = ('text ' + repr(p['text'][:200])) if 'text' in p else ('ERROR ' + repr(p.get('error'))[:300])
        lastw = r['windows'][-1] if r.get('windows') else None
        print(f"  {name[:60]} atMs {p['atMs']} (last window ends {lastw['endMs'] if lastw else '?'}){gap}\n     {body}")
