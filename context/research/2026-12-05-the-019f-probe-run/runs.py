"""Push runs 11 and 12, the probe run's shard outcomes, and the dropdown's
windows from the blob reports.

Usage: python3 -I runs.py <scratch dir> > runs.txt
<scratch dir> holds run11/log.txt, run12/log.txt, probe/log.txt and the
unzipped blob reports run11/art/blob-{chr2,wk2} and run12/art/blob-{chr2,wk2}.
"""
import json, os, re, subprocess, sys

here = os.path.dirname(os.path.abspath(__file__))
s = sys.argv[1]


def run(script, *args):
    return subprocess.run([sys.executable, '-I', os.path.join(here, script), *args],
                          capture_output=True, text=True, check=True).stdout


for name, rid, sha in [('Run 11', '47469706983', '164dc72'), ('Run 12', '47474209246', 'f52ac09'),
                       ('Probe run', '47479479248', 'f52ac09')]:
    key = {'Run 11': 'run11', 'Run 12': 'run12', 'Probe run': 'probe'}[name]
    print('#### %s, %s, on %s: each reader shard\'s closing counts, failed and flaky tests (summary.py)' % (name, rid, sha))
    print(run('summary.py', os.path.join(s, key, 'log.txt')))

print('#### "Escape in the sub-menu" (dropdown-menu.sr.ts:72): the parent window and VoiceOver\'s item text')
print('# From each shard\'s blob report (blob.py). Run 11 is before 022al; run 12 carries it.')
for key, label in [('run11/art/blob-chr2', 'run 11, VO chr 2'), ('run11/art/blob-wk2', 'run 11, VO wk 2'),
                   ('run12/art/blob-chr2', 'run 12, VO chr 2'), ('run12/art/blob-wk2', 'run 12, VO wk 2')]:
    txt = run('blob.py', os.path.join(s, key), 'Escape in the sub-menu')
    print('## %s' % label)
    for m in re.finditer(r'=== retry (\d) phrases.json\n(\{.*?\n\})\n', txt, re.S):
        w = json.loads(m.group(2))['windows']
        print('  attempt %s' % m.group(1))
        for k in ('parent', 'parent: item text', 'sub-menu', 'sub-menu: item text', 'escape'):
            if k in w:
                print('    %-20s %s' % (k, ' | '.join(w[k])))
    for m in re.finditer(r'=== retry (\d) faults.json\n(\[.*?\n\])\n', txt, re.S):
        for f in json.loads(m.group(2)):
            print('  attempt %s fault %s: %s' % (m.group(1), f['rule'], f['message'][:260]))
    for m in re.finditer(r'=== END retry (\d) status (\w+)', txt):
        print('  attempt %s ended %s' % (m.group(1), m.group(2)))
