import sys
from datetime import datetime
def d(t): return datetime.fromisoformat(t.replace('Z', '+00:00'))
for name in sys.argv[1:]:
    print('==', name)
    for line in open(name):
        j, s, c, a, b = line.rstrip('\n').split('\t')
        if 'ocr' in s or 'test:sr' in s:
            print(f"{j:24s} {s[:34]:34s} {c:8s} {a[11:19]} {(d(b)-d(a)).total_seconds()/60:6.2f} min")
