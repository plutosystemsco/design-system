"""The captions of every VoiceOver window, read, beside guidepup's log of the same window.

Usage: python3 -I captions.py timeline.tsv timeline.ocr records.jsonl > captions.txt
timeline.tsv is timeline.py's output; timeline.ocr is the speech-capture
memo's ocr.m run on its PNGs (macOS Vision, "<png>\t<text>" a line).
Two captions in a row that read the same are one caption: the panel fades
its text in, so one caption can be kept twice by timeline.py. The leading
"x" or "*" is the panel's close box, read as a letter, and is dropped.
Prints, per run and window: the log's phrases, then each caption's time in
seconds from the window's start ("prev" is the caption showing as the
window opened) and its text.
"""
import json, re, sys

tsv, ocr, recs = sys.argv[1:4]
text = {}
for line in open(ocr, encoding='utf-8'):
    png, _, t = line.rstrip('\n').partition('\t')
    text[png] = re.sub(r'^[xX*×]\s+', '', t.strip())

caps = {}
for line in open(tsv, encoding='utf-8'):
    pair, case, rep, win, t, png = line.rstrip('\n').split('\t')
    lst = caps.setdefault((pair, case, rep), {}).setdefault(win, [])
    words = text.get(png, '<unread>')
    if lst and lst[-1][1] == words:
        continue
    lst.append((t, words))

logs = {}
for line in open(recs, encoding='utf-8'):
    r = json.loads(line)
    if r['reader'] != 'voiceover':
        continue
    pair = 'VO chr' if r['browser'] == 'chromium' else 'VO wk'
    logs[(pair, r['page'] + r['mode'], f"r{r['repeat']}")] = r['windows']

for key in sorted(caps):
    pair, case, rep = key
    print('=' * 78)
    print(f'{pair}  {case}  {rep}')
    log = logs.get(key, {})
    for win, lst in caps[key].items():
        if win.startswith('open'):
            continue
        print(f'  [{win}] log: {" | ".join(log.get(win, []))}')
        for t, words in lst:
            print(f'      {t:>6}  {words}')
