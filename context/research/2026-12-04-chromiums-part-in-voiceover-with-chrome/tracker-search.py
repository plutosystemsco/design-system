"""022ap: search issues.chromium.org's public list endpoint (tracker 157, Chromium).

Usage: python3 -I tracker-search.py "query" [n]
Prints: id, status, priority, title, created, last modified (UTC dates).
It calls curl, since this machine's Python has no CA bundle.
"""
import datetime
import json
import subprocess
import sys

STATUS = {1: "New", 2: "Assigned", 3: "Accepted", 4: "Fixed", 5: "Verified",
          6: "NotReproducible", 7: "IntendedBehavior", 8: "Obsolete",
          9: "Infeasible", 10: "Duplicate"}


def search(q, n=25):
    body = json.dumps([None, None, None, None, None, ["157"], [q, None, n, "start_index:0"]]).encode()
    raw = subprocess.run(["curl", "-s", "-X", "POST", "https://issues.chromium.org/action/issues/list",
                          "-H", "Content-Type: application/json", "--data-binary", "@-"],
                         input=body, capture_output=True, check=True).stdout.decode()
    data = json.loads(raw[raw.index("\n") + 1:])
    resp = data[0]
    rows = resp[6][0] if resp[6] else []
    out = []
    for r in rows:
        try:
            iid = r[1]
            core = r[2]
            status = core[2]
            title = core[5]
            created = r[4][0] if r[4] else None
            modified = r[5][0] if r[5] else None
            out.append((iid, STATUS.get(status, status), "P%d" % (core[3] - 1), title,
                        datetime.datetime.utcfromtimestamp(created).date().isoformat() if created else "",
                        datetime.datetime.utcfromtimestamp(modified).date().isoformat() if modified else ""))
        except Exception as e:  # noqa
            out.append(("?", "?", "?", repr(e), "", ""))
    return out


if __name__ == "__main__":
    q = sys.argv[1]
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 25
    print("# query:", q)
    for row in search(q, n):
        print("\t".join(str(x) for x in row))
