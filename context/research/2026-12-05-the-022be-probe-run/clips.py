"""Each VoiceOver run's clip, matched to its probe record (022be; the 022ak memo's clips.py, unchanged but for this line).

Usage: python3 -I clips.py <artifacts-dir> > clips.txt
<artifacts-dir> holds `gh run download`'s folders: `sr-voiceover-<b>-<n>`
(its blob report carries each test's probe.json and recording.json,
inline) and `video-voiceover-<b>-<n>` (one folder per attempt, holding
voiceover.mp4 and the same recording.json). A record is matched to its
clip by recording.json's firstFrameAt, which both copies hold.
Prints one line per run: pair, shard, case, repeat, the clip's folder, and
each window's start and end in the clip, in seconds from its first frame.
"""
import base64, glob, json, os, sys, zipfile

root = sys.argv[1]
by_frame = {}
for rj in glob.glob(os.path.join(root, 'video-voiceover-*', '*', 'recording.json')):
    with open(rj, encoding='utf-8') as f:
        rec = json.load(f)
    by_frame[rec.get('firstFrameAt')] = os.path.relpath(os.path.dirname(rj), root)

rows = []
for z in sorted(glob.glob(os.path.join(root, 'sr-voiceover-*', 'blob-report', '*.zip'))):
    shard = os.path.basename(os.path.dirname(os.path.dirname(z)))
    with zipfile.ZipFile(z) as zf:
        name = [n for n in zf.namelist() if n.endswith('.jsonl')][0]
        lines = zf.read(name).decode('utf-8').splitlines()
    att = {}
    for line in lines:
        e = json.loads(line)
        if e['method'] != 'onAttach':
            continue
        key = e['params']['resultId']
        for a in e['params']['attachments']:
            if 'base64' in a:
                att.setdefault(key, {})[a['name']] = json.loads(
                    base64.b64decode(a['base64']).decode('utf-8'))
    for key, a in att.items():
        p, r = a.get('probe.json'), a.get('recording.json')
        if not p:
            continue
        clip = by_frame.get(r.get('firstFrameAt')) if r else None
        wins = ' '.join(f"{w['name']}={w['startMs']/1000:.1f}-{w['endMs']/1000:.1f}"
                        for w in (r or {}).get('windows', []))
        rows.append((p['browser'], shard, p['check'], p['page'] + p['mode'],
                     p['repeat'], clip or '(no clip)', wins))
rows.sort()
for row in rows:
    print('\t'.join(str(x) for x in row))
print(f'# {len(rows)} runs, {sum(1 for r in rows if r[5] != "(no clip)")} with a clip',
      file=sys.stderr)
