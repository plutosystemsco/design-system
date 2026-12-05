"""Time 20 osascript launches of each script, one process a read, as guidepup's poll does.

`return 1` sends no Apple event: it is the launch alone. The Finder read sends one.
"""
import subprocess, time

for label, script in (('return 1 (launch alone)', 'return 1'),
                      ('Finder: name of home (one Apple event)', 'tell application "Finder" to return name of home')):
    ts = []
    for i in range(20):
        t = time.time()
        subprocess.run(['/usr/bin/osascript', '-e', script], capture_output=True)
        ts.append(time.time() - t)
    ts.sort()
    print('one process a read, %s: median %.0f ms, min %.0f, max %.0f (20 reads)'
          % (label, ts[10] * 1000, ts[0] * 1000, ts[-1] * 1000))
