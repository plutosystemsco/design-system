"""Assemble the evidence text files from the scratch outputs. Usage: assemble.py <scratch dir> <evidence dir>"""
import sys, os, collections
s, e = sys.argv[1], sys.argv[2]
r = lambda n: open(os.path.join(s, n), encoding='utf-8').read()
w = lambda n, t: open(os.path.join(e, n), 'w', encoding='utf-8').write(t)

w('runs.txt', "\n".join([
    "# 022bf landing 1 in CI: the runs' VoiceOver steps and the [sr:captions] lines.",
    "# Push run 47582789563 (d72bbf2); probe run 47582810584 (d72bbf2, -f probe=022be); run B, push run 47540849215 (0e4acb0), for comparison.",
    "# Step times: 'gh api repos/<repo>/actions/runs/<id>/jobs', each step's started_at and completed_at. Lines: 'gh run view <id> --log'.",
    "", "## The helper's build step and the test step, per shard (the first file is the push run, the second the probe run, the third run B)",
    r('o-steps.txt'),
    "## The helper's record, as the push run's voiceover (chromium, 1) printed it.",
    "## All 20 voiceover jobs of both runs print the same image, macOS, clang, SDK, source, binary and revision3: true.",
    r('o-ocr.txt'),
    "## Per shard, from the [sr:captions] lines: attempts read, captions, reading seconds, the slowest attempt, the budget's use, the test step's minutes.",
    "## Then, from the captions.json files: notRead reasons, frames, unread captions (ink, no text), and readMs over frames (decode, PNG and OCR together).",
    "### Push run 47582789563", r('ev-shards-push.txt'),
    "### Probe run 47582810584", r('ev-shards-probe.txt'),
    "## The focus-name read's cost: VoiceOver tests that passed at the first attempt in both run B and the push run (no clip kept, so no reading).",
    r('o-cost.txt'),
]))

hdr = ("# Every presence fault of every failed VoiceOver attempt of push run 47582789563, and what resolves() answers,\n"
       "# recomputed here with tests/sr/captions-match.ts at d72bbf2 from the run's report.json (scripts/whynot.ts).\n"
       "# It gives the same 20 marks as the run's summary (summary-push.md), and the reason for every other.\n"
       "# browser\ttest\tattempt\trule\ttext\tanswer\n")
w('marks.txt', hdr + r('whynot-push.tsv') +
  "\n# The 20 marks' frames, top to bottom in frames-marks.png, each read by eye: 20 of 20 agree with the caption text the mark cites.\n" +
  "".join('\t'.join(l.rstrip('\n').split('\t')[:6]) + '\n' for l in open(os.path.join(s, 'marks.tsv'), encoding='utf-8')))

w('ocr-rerun.txt', "# Every frame of push run 47582789563 re-read here, with ocr.m compiled from d72bbf2 by this Mac's clang (macOS 26.5.2, M1 Pro),\n"
  "# lines joined by captions-match.ts's rule, and compared with the runner's text (macOS 26.7.2). scripts/rerun.py.\n"
  "# The 81 chart frames were never read on the runner (the attempt's 20 s bound), so they differ from '' by construction.\n" + r('rerun-push.txt'))

w('composer-chr-a1-30fps.txt', "# The composer, VO chr, attempt 1 of push run 47582789563: every frame of the band from 17.0 s of the clip, 30 a second\n"
  "# (the window opens at 17.023 s), read with the same helper. f013 and f014 (about 0.38 and 0.41 s into the window) show the\n"
  "# textarea's announcement for two frames: one short of decision 5's 3-frame hold, so captions.json has no caption for it.\n"
  "# frames-composer-chr-a1-30fps.png shows f009 to f016.\n" + r('ev-composer-30fps.txt'))

pr = r('panel-reads.tsv')
w('panel-reads.txt', "# Criterion 1.12: every panelText read of probe run 47582810584, and the shard's next attempt (scripts/panel.py).\n" + r('ev-panel.txt') +
  "\n# Each read beside its frame: the band cut from the clip at the read's atMs and read with the helper (scripts/panelframes.py).\n"
  "# frames-panel-reads.png shows the 30 frames in this order.\n# shard\tattempt\tatMs\tthe read's text\tthe frame's text\tframe\n" + pr)

rows = [l.rstrip('\n').split('\t') for l in open(os.path.join(s, 'recall.tsv'), encoding='utf-8')]
missed = collections.Counter((x[0], x[3], x[5]) for x in rows if x[4] == 'MISSED')
heldc = collections.Counter((x[0], x[3], x[5]) for x in rows if x[4] == 'held')
lines = ["# Criterion 1.12's recall, probe run 47582810584, by captions-match.ts's holds() at d72bbf2 (scripts/recall.ts).",
         "# Unit: each phrase of the log in each window of each passing VoiceOver attempt, leaving out the phrases the opening caption holds.",
         "# Whole phrases (the criterion's words): 280 phrases; 35 held by the opening caption; 245 considered; 66 held by a caption in the window (0.269).",
         "#   VO chr 26 of 120; VO wk 40 of 125.",
         "# Each phrase cut at its sentence ends ('. ', '? ', '! '): 643 parts; 158 held by the opening caption; 485 considered; 485 held (1.000).",
         "#   VO chr 240 of 240; VO wk 245 of 245.",
         "# Why the two differ: guidepup's log joins outputs that the panel shows one at a time (a name and role, then the hint, then a status).",
         "", "## Whole phrases a caption in the window holds (count, pair, window, phrase)"]
lines += [f"{n}\t{k[0]}\t{k[1]}\t{k[2]}" for k, n in sorted(heldc.items(), key=lambda kv: -kv[1])]
lines += ["", "## Whole phrases no single caption in the window holds (count, pair, window, phrase)"]
lines += [f"{n}\t{k[0]}\t{k[1]}\t{k[2]}" for k, n in sorted(missed.items(), key=lambda kv: -kv[1])]
w('recall.txt', '\n'.join(lines) + '\n')
print('ok')
