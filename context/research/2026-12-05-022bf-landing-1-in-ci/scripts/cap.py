"""Print an attempt's captions.json compactly: windows, focus names, lead-in, opening, captions."""
import json, sys, os
for d in sys.argv[1:]:
    c = json.load(open(os.path.join(d, 'captions.json')))
    rec = json.load(open(os.path.join(d, 'recording.json')))
    print('##', d.split('/')[-2], '/', d.split('/')[-1], 'readMs', c['readMs'], 'notRead', c['notRead'], 'kept', rec.get('kept'),
          'panelText', json.dumps(rec.get('panelText'))[:300] if 'panelText' in rec else '-')
    for w in c['windows']:
        print(f"  window {w['name']} {w['startMs']}..{w['endMs']} focus={w.get('focusNames')}")
        for x in w.get('leadIn', []) or []:
            print(f"    lead {x['atMs']:6d} hold {x['holdMs']:5d} ink={x['ink']!s:5} same={x['sameAs']} {x['text']!r}")
        o = w.get('opening')
        if o:
            print(f"    OPEN {o['atMs']:6d} hold {o['holdMs']:5d} ink={o['ink']!s:5} same={o['sameAs']} {o['text']!r}")
        else:
            print('    OPEN none')
        for x in w['captions']:
            print(f"    cap  {x['atMs']:6d} hold {x['holdMs']:5d} ink={x['ink']!s:5} same={x['sameAs']} {x['text']!r}")
