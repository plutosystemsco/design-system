"""Re-read every frame of a captions tsv with a local helper; compare with the runner's text after the reader's join.
Usage: rerun.py <helper> <captions tsv>"""
import sys, subprocess, time
helper, tsv = sys.argv[1], sys.argv[2]
rows = [l.rstrip('\n').split('\t') for l in open(tsv, encoding='utf-8')]
rows = [r for r in rows if r[8].endswith('.png')]

def join(lines):
    # captions-match.ts joinLines: a space, or nothing after a line ending in "-"
    out = ''
    for ln in lines:
        ln = ln.strip()
        if not ln: continue
        if not out: out = ln
        elif out.endswith('-'): out += ln
        else: out += ' ' + ln
    return out

t0 = time.time(); got = {}
for i in range(0, len(rows), 50):
    chunk = rows[i:i + 50]
    p = subprocess.run([helper] + [r[8] for r in chunk], capture_output=True, text=True)
    for line in p.stdout.splitlines():
        path, rev, text = (line.split('\t', 2) + ['', ''])[:3]
        got[path] = join(text.split('\x1f'))
dt = time.time() - t0
same = diff = 0
for r in rows:
    if got.get(r[8]) == r[7]: same += 1
    else:
        diff += 1
        print('DIFF', r[0][-60:], r[2], r[3], repr(r[7]), '->', repr(got.get(r[8])))
print(f'{len(rows)} frames, {same} identical, {diff} differ, {dt:.1f} s locally ({dt / len(rows) * 1000:.0f} ms a frame)')
