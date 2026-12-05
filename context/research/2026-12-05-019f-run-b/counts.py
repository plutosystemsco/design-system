"""Counts for criteria 14 and 15, per run, from the log (phrases.json and faults.json).

Usage: python3 -I counts.py attempts.json
Six summary tests; their summary windows are every judged window but the focus
and before windows. Prints, per pair: title faults (attempts), windows holding the
nameless group phrase, windows holding "Error summary group", lost-message windows
(a window with the title and fewer messages than the test judges), and the alert's
own summary ("There is a problem and N more item(s) alert") in the link tests.
"""
import json, re, sys

a = json.load(open(sys.argv[1]))
TESTS = {
    ('error-summary.sr.ts', 'the insertion'): ['Enter a project name', "Enter the owner's email address", 'Choose who can see the project'],
    ('error-summary.sr.ts', 'the second submit'): ['Enter a project name', "Enter the owner's email address", 'Choose who can see the project'],
    ('settings.sr.ts', 'a save with an empty name'): ['Enter your name'],
    ('sign-in.sr.ts', 'an empty submit'): ['Enter your email address', 'Enter your password'],
    ('sign-up.sr.ts', 'an empty submit'): ['Enter your email address', 'Enter a password'],
    ('sign-in.sr.ts', 'a refused sign-in'): ['That email address and password do not match an account. Check them and try again.'],
}
LINKS = [('error-summary.sr.ts', 'each link'), ('settings.sr.ts', "the summary's link"), ('sign-in.sr.ts', 'a summary link')]
GROUP = re.compile(r'There is a problem,? and \d+ more items? group', re.I)
ALERT = re.compile(r'There is a problem,? and \d+ more items? alert', re.I)
NAMED = re.compile(r'Error summary,? group', re.I)

for pair in ['nvda-chromium', 'nvda-firefox', 'voiceover-chromium', 'voiceover-webkit']:
    att = win = grp = named = lost = title = 0
    lost_list = []
    for (f, t), msgs in TESTS.items():
        for x in a:
            if x['reader'] + '-' + x['browser'] != pair or x['file'] != f or not x['title'].startswith(t):
                continue
            att += 1
            if any('"There is a problem"' in fl['message'] for fl in x['atts'].get('faults.json') or []):
                title += 1
            for w, ph in x['atts']['phrases.json']['windows'].items():
                if ':' in w or w in ('before', 'focus'):
                    continue
                s = ' '.join(ph)
                win += 1
                grp += bool(GROUP.search(s))
                named += bool(NAMED.search(s))
                heard = [m for m in msgs if m in s]
                if 'There is a problem' in s and len(heard) < len(msgs):
                    lost += 1
                    lost_list.append(f'{f} {t} r{x["retry"]} [{w}] heard {len(heard)} of {len(msgs)}')
    la = lw = 0
    for f, t in LINKS:
        for x in a:
            if x['reader'] + '-' + x['browser'] != pair or x['file'] != f or not x['title'].startswith(t):
                continue
            for w, ph in x['atts']['phrases.json']['windows'].items():
                if w.startswith('link') and 'item text' not in w:
                    lw += 1
                    la += bool(ALERT.search(' '.join(ph)))
    print(f'{pair}: attempts {att}, title-fault attempts {title}, summary windows {win}, '
          f'group phrase {grp}, "Error summary group" {named}, lost-message windows {lost}; '
          f'link windows {lw}, alert summary in them {la}')
    for l in lost_list:
        print('   lost:', l)
