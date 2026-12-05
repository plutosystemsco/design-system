"""Faults and windows of chosen tests in one pair.

Usage: python3 -I show.py attempts.json <pair> <file> <title-prefix>
"""
import json, sys

a = json.load(open(sys.argv[1]))
pair, f, t = sys.argv[2:5]
for x in sorted(a, key=lambda x: x['retry']):
    if x['reader'] + '-' + x['browser'] != pair or x['file'] != f or not x['title'].startswith(t):
        continue
    print('##', f, '|', x['title'][:70], '| retry', x['retry'], '|', x['status'])
    for fl in x['atts'].get('faults.json') or []:
        print('   FAULT', fl['rule'], '|', fl['message'][:300])
    if not x['atts'].get('faults.json') and x['errors']:
        print('   ERROR', x['errors'][0][:300].replace('\n', ' '))
    for w, ph in (x['atts'].get('phrases.json') or {}).get('windows', {}).items():
        if 'item text' in w:
            continue
        print('   [%s]' % w, ' || '.join(ph)[:400])
