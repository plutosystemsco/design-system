"""The memo's tables, from extract.py's records: counts, verdicts, title tally.

Usage: python3 -I tables.py records.jsonl > counts.txt
"""
import json, sys, subprocess, os

here = os.path.dirname(os.path.abspath(__file__))
rec = sys.argv[1]


def run(script, *args):
    out = subprocess.run([sys.executable, '-I', os.path.join(here, script), rec, *args],
                         capture_output=True, text=True, check=True)
    return out.stdout


print('# Probe run 47479479248: counts per window. Made by tables.py.')
print('#')
print('# Counts: title/m1/m2/m3[/paragraph], one cell per repeat 0, 1, 2; "-" a repeat with no record.')
print('# m1 "Enter a project name", m2 "Enter the owner\'s email address", m3 "Choose who can see the project",')
print('# paragraph "We could not create your project. Try again." (?message only).')
print('# "*" the window holds "There is a problem and N more item(s) group" (the title in the focus phrase).')
print('# "+" the window holds "Error summary group" (the named root\'s focus phrase).')
print('# Columns: page and mode | N-chr | N-ff | VO chr | VO wk')
for check, win in [('K1', 'after'), ('K2', 'first'), ('K2', 'second'), ('K3', 'insertion'), ('K4', 'after')]:
    print('\n== %s, window "%s"' % (check, win))
    print(run('counts.py', check, win), end='')
print('\n# Advisory verdicts: runs with no advisory fault, of runs, and the rules that faulted.')
print('# Columns: check | page and mode | N-chr | N-ff | VO chr | VO wk')
print(run('verdicts.py'), end='')
print('\n# The title fault (019c) and lost messages, over every insertion window.')
print(run('title.py'), end='')
