"""022ap: print an issues.chromium.org issue's updates (comments and field changes), oldest first.

Fetch the updates first, outside this script, for example:
  curl -s -X POST https://issues.chromium.org/action/issues/<id>/updates \
    -H 'Content-Type: application/json' --data '[<id>,null,200]' -o <id>.updates.json
Usage: python3 -I tracker-updates.py <id>.updates.json

The endpoint answers with an anti-XSSI first line, then JSON. Each field change is
stored as [name, null, [old, new]], each value wrapped as [type, [value]].
"""
import json
import sys
import datetime

raw = open(sys.argv[1]).read()
d = json.loads(raw[raw.index("\n") + 1:])
updates = d[0][1][0]


def ts(t):
    return datetime.datetime.utcfromtimestamp(t[0]).strftime("%Y-%m-%d %H:%M") if t else ""


def unwrap(v):
    if not v:
        return None
    try:
        return json.dumps(v[1])[:120]
    except Exception:
        return json.dumps(v)[:120]


def fields(changes):
    out = []
    for c in changes or []:
        try:
            pair = c[2] or [None, None]
            old = unwrap(pair[0]) if len(pair) > 0 else None
            new = unwrap(pair[1]) if len(pair) > 1 else None
            out.append("%s: %s -> %s" % (c[0], old, new))
        except Exception:
            out.append(json.dumps(c)[:160])
    return out


rows = []
for u in updates:
    author = str(u[0][1]) if u[0] else "?"
    when = ts(u[1])
    comment = None
    if len(u) > 2 and u[2]:
        try:
            comment = u[2][0] if isinstance(u[2][0], str) else json.dumps(u[2])[:3000]
        except Exception:
            comment = json.dumps(u[2])[:3000]
    ch = fields(u[5]) if len(u) > 5 else []
    rows.append((when, author, comment, ch))

for when, author, comment, ch in sorted(rows, key=lambda r: r[0]):
    print("=== %s  %s" % (when, author))
    for c in ch:
        print("  [field] " + c)
    if comment:
        print("  " + str(comment).replace("\n", "\n  ")[:3000])
