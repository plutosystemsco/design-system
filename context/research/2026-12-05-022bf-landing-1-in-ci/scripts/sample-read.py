"""Write the 20-frame read: each sampled frame's captions.json text beside what was read by eye.
Usage: sample-read.py <sample tsv> <out txt>"""
import sys
mine = {
    1: ("main", "agree"),
    2: ("Message Enter to send. Shift Enter for a new line., text entry area", "agree"),
    3: ("You are currently on a main, inside of web content.", "agree"),
    4: ("actions available, You are currently on a text area. To Show Writing Tools, press Control-Option-Command-Space first to bring up the action menu. Press Control-", "agree"),
    5: ("You are currently on a button. To click this button, press Control-Option-Space.", "agree"),
    6: ("There is a problem Enter a project name Enter a project name Enter the owner's email address Enter the owner's email address Choose who can see the project Choose", "agree"),
    7: ("Save two records, button, main", "agree"),
    8: ("You are currently on a button. To click this button, press Control-Option-Space.", "agree"),
    9: ("You are currently on a main, inside of web content.", "agree"),
    10: ("Save two records, button, main", "agree"),
    11: ("Stopped", "agree"),
    12: ("You are currently on a main, inside of web content.", "agree"),
    13: ("You are currently on a button. To click this button, press Control-Option-Space.", "agree"),
    14: ("You are currently on a text field. To enter text in this field, type.", "DIFFERS: the last word, 'type.', is read as Cyrillic 'гуре.'"),
    15: ("You are currently on a button. To click this button, press Control-Option-Space.", "agree"),
    16: ("Stopped", "agree"),
    17: ("Projects", "agree"),
    18: ("Success: Record A saved.", "agree"),
    19: ("You are currently on a text field. To enter text in this field, type.", "DIFFERS: the last word, 'type.', is read as Cyrillic 'гуре.'"),
    20: ("You are currently on a main, inside of web content.", "agree"),
}
src, dst = sys.argv[1], sys.argv[2]
rows = [l.rstrip('\n').split('\t') for l in open(src, encoding='utf-8')]
out = ["# 20 caption frames of push run 47582789563, picked at random (seed 20261205) from its 501 inked frames",
       "# outside the one attempt not read. Read by eye on frames-sample20.png (1 to 20, top to bottom).",
       "# n\tartifact / attempt\tkind window atMs\tcaptions.json text\tread by eye\tverdict"]
for r in rows:
    n = int(r[0]); p = r[1].split('/')
    out.append(f"{n}\t{p[1]} / {p[2]}\t{r[2]} {r[3]} {r[4]}\t{r[5]}\t{mine[n][0]}\t{mine[n][1]}")
agree = sum(1 for v in mine.values() if v[1] == 'agree')
out.append(f"# {agree} of 20 agree word for word; {20 - agree} differ, each in one word of a hint no test judges.")
open(dst, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(out[-1])
