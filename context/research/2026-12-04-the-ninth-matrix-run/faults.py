"""faults.py <jobs dir> [maxlen]: per failing or flaky test, each attempt's error, rule faults and phrases."""
import os
import re
import sys

d = sys.argv[1]
maxlen = int(sys.argv[2]) if len(sys.argv) > 2 else 700
head = re.compile(r"^  (\d+)\) \[(chromium|firefox|webkit)\] › (.*)$")
summary = re.compile(r"^  \d+ (failed|flaky|passed|skipped|did not run|interrupted)")
retry = re.compile(r"^    Retry #(\d+) ")

for name in sorted(os.listdir(d)):
    if not (name.startswith("nvda") or name.startswith("voiceover")):
        continue
    lines = open(os.path.join(d, name), encoding="utf-8").read().split("\n")
    blocks = []
    cur = None
    for ln in lines:
        m = head.match(ln)
        if m:
            cur = {"title": m.group(3).strip(), "attempts": [[]]}
            blocks.append(cur)
            continue
        if cur is None:
            continue
        if summary.match(ln):
            cur = None
            continue
        if retry.match(ln):
            cur["attempts"].append([])
            continue
        cur["attempts"][-1].append(ln)
    print(f"##### {name}")
    for b in blocks:
        print(f"--- {b['title']}")
        for i, att in enumerate(b["attempts"]):
            text = "\n".join(att)
            err = next((l.strip() for l in att if l.strip().startswith("Error") or "Error:" in l), "")
            rules = re.findall(r'"message": "((?:[^"\\]|\\.)*)",\s*\n\s*\+\s*"rule": "(\w+)"', text)
            status = "passed" if not text.strip() else ""
            print(f"  [{i}] {status}{err[:maxlen]}")
            for msg, rule in rules:
                print(f"      {rule}: {msg[:300]}")
            for l in att:
                if re.search(r"Test timeout|exceeded|not running|Unable to send|within \d+ s|cannot be started", l):
                    print(f"      ! {l.strip()[:300]}")
