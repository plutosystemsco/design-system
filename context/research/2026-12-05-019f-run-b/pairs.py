"""The six summary tests (and the link tests): faults and every window, per pair.

Usage: python3 -I pairs.py attempts.json [pair ...]
A pair is reader-browser, e.g. voiceover-chromium. Default: all four.
"""
import json, sys

a = json.load(open(sys.argv[1]))
pairs = sys.argv[2:] or ['nvda-chromium', 'nvda-firefox', 'voiceover-chromium', 'voiceover-webkit']
want = [('error-summary.sr.ts', 'the insertion'), ('error-summary.sr.ts', 'the second submit'),
        ('settings.sr.ts', 'a save with an empty name'), ('sign-in.sr.ts', 'an empty submit'),
        ('sign-up.sr.ts', 'an empty submit'), ('sign-in.sr.ts', 'a refused sign-in'),
        ('error-summary.sr.ts', 'each link'), ('settings.sr.ts', "the summary's link"),
        ('sign-in.sr.ts', 'a summary link'), ('sign-in.sr.ts', 'a valid submit')]
for pair in pairs:
    print('=' * 20, pair)
    for f, t in want:
        xs = sorted([x for x in a if x['reader'] + '-' + x['browser'] == pair and x['file'] == f
                     and x['title'].startswith(t)], key=lambda x: x['retry'])
        for x in xs:
            print('##', f, '|', t, '| retry', x['retry'], '|', x['status'], '|', x['shard'])
            for fl in x['atts'].get('faults.json') or []:
                print('   FAULT', fl['rule'], '|', fl['message'])
            for w, ph in (x['atts'].get('phrases.json') or {}).get('windows', {}).items():
                print('   [%s]' % w, ' || '.join(ph))
