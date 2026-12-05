"""phrases_all.py <dir of shard folders>: every test's windows from each shard's blob report.

For each shard folder <name>/x/report.jsonl: the test title, its attempts' outcomes,
and each attempt's phrases.json windows. Item text windows are kept, since they
say where VoiceOver's cursor was.
"""
import base64
import json
import os
import sys

root = sys.argv[1]
for shard in sorted(os.listdir(root)):
    path = os.path.join(root, shard, "x", "report.jsonl")
    if not os.path.exists(path):
        print(f"##### {shard}: no blob report")
        continue
    titles, status, order = {}, {}, []

    def walk(suite, file=""):
        file = suite.get("title", "") if suite.get("type") == "file" or not file else file
        for t in (suite.get("tests") or []) + (suite.get("entries") or []):
            if "testId" in t:
                titles[t["testId"]] = f'{file} › {t.get("title", "")}'
            else:
                walk(t, file)
        for s in suite.get("suites", []) or []:
            walk(s, file)

    attempts = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            ev = json.loads(line)
            m, p = ev.get("method"), ev.get("params", {})
            if m == "onProject":
                for s in p["project"].get("suites", []):
                    walk(s)
            elif m == "onTestEnd":
                status[p["result"]["id"]] = p["result"].get("status")
            elif m == "onAttach":
                for a in p.get("attachments", []):
                    if a.get("name") == "phrases.json" and a.get("base64"):
                        w = json.loads(base64.b64decode(a["base64"]))
                        attempts.append((p.get("testId"), p.get("resultId"), w.get("windows", w)))
    print(f"##### {shard}")
    for tid, rid, win in attempts:
        print(f"--- {titles.get(tid, tid)} [{status.get(rid, '?')}]")
        for k, v in win.items():
            print(f"   {k}: {json.dumps(v, ensure_ascii=False)}")
