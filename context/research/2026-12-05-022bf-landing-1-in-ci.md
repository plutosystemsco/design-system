# `022bf` landing 1 in CI

- **Status:** complete.
- **Date:** 2026-12-05
- **Author:** a researcher
- **Question:** `022bf` landing 1 (VoiceOver's captions read from its clips) landed at `d72bbf2`. Its first push run and its first probe run are its evidence. Are criteria 1.11 and 1.12 met, as the Landing notes word what each run must show? What does the probe run answer to decision 1: is the caption panel's text exposed to System Events? And what does that answer mean for landing 2?
- **Stands on:** [`022bf`](../specifications/022bf-voiceovers-captions-read-from-its-clips.md), cited as *the spec*: decisions 1, 5 to 10, criteria 1.11 and 1.12, the Landing notes ("What the next push run must show", "What the next probe run must show", and the change review's Low 6 and Low 7); its [spec review](../reviews/022bf-voiceovers-captions-read-from-its-clips-spec-2026-12-05.md) and [change review](../reviews/022bf-voiceovers-captions-read-from-its-clips-pr-2026-12-05.md); [the speech capture's stale and lost phrases](2026-12-05-the-speech-captures-stale-and-lost-phrases.md), cited as *the capture memo*; [`019f` run B](2026-12-05-019f-run-b.md), whose push run is the comparison; roadmap §6 Q9 and Q12.
- **What it decides:** nothing. It gives the design lead the evidence for landing 1's Landing notes, the answer to decision 1, and one finding for landing 2.
- **Evidence beside it:** [`2026-12-05-022bf-landing-1-in-ci/`](2026-12-05-022bf-landing-1-in-ci/):
  - `runs.txt`: each VoiceOver job's build and test steps in all three runs; the helper's record; per shard, the attempts read, captions, reading time, budget and step minutes; the focus-name read's cost.
  - `summary-push.md` and `summary-run-b.md`: the two push runs' job summaries, as the `report` job printed them.
  - `marks.txt`: every presence fault of every failed VoiceOver attempt, and what `resolves()` answers for it; the 20 marks and their frames.
  - `sample20.txt` and `frames-sample20.png`: 20 frames picked at random, each read by eye against its `captions.json` text.
  - `frames-marks.png`: the 20 marks' frames.
  - `ocr-rerun.txt`: every frame of the push run re-read on this Mac, beside the runner's text.
  - `composer-chr-a1-30fps.txt`, `frames-composer-chr-a1.png`, `frames-composer-chr-a1-30fps.png`, `composer-chr-a1-at-0.68s.png`: finding 1's attempt, frame by frame.
  - `panel-reads.txt` and `frames-panel-reads.png`: the 30 `panelText` reads, each beside its frame.
  - `recall.txt`: criterion 1.12's recall, two ways.
  - `scripts/`: the scripts that made them. `whynot.ts` and `recall.ts` import the landing's own `tests/sr/captions-match.ts`.

## How to read this memo

- **READ:** a run's jobs, steps, log and artifacts, fetched on 2026-12-05 with `gh api …/runs/<id>/jobs`, `gh run view <id> --log` and `gh run download <id>`, into a scratch folder outside the repository. The runs are push run [47582789563](https://github.com/plutosystemsco/design-system/actions/runs/47582789563) (`d72bbf2`), probe run [47582810584](https://github.com/plutosystemsco/design-system/actions/runs/47582810584) (`d72bbf2`, `-f probe=022be`), and run B, push run [47540849215](https://github.com/plutosystemsco/design-system/actions/runs/47540849215) (`0e4acb0`). Also a file of this repository at `d72bbf2`.
- **EXECUTED:** a count, table or reading made here by the scripts beside this memo, on an M1 Pro with macOS 26.5.2. Frames were cut with `ffmpeg-static`'s binary from the main checkout's `node_modules`. The landing's helper, `tests/sr/ocr.m` at `d72bbf2`, was compiled here with the system's `clang` into the scratch folder, for the re-reads. Frames were read by eye on the sheets beside this memo.
- **INFERRED:** our reasoning.
- **No screen reader ran here.** Every caption is the runner's, from its `captions.json`, or a frame of its clip.

**Terms.** As in *the spec*. A _pair_ is VO chr (VoiceOver with Chromium) or VO wk (VoiceOver with WebKit). _a1_ to _a3_ are a test's attempts. A _mark_ is a line of the summary's "VoiceOver's capture faults" section. The _push run_ is 47582789563; the _probe run_ is 47582810584.

## The answer

| Question | Answer | Strength |
|---|---|---|
| Criterion 1.11 | **Met.** Every part (a) to (f) the Landing notes ask for holds. One mark rests on the wrong caption: finding 1 | READ; EXECUTED |
| (a) The helper | Built in all 20 VoiceOver jobs of both runs, in 3 to 19 s. `revision3: true`. Image `macos26 20261130.0538.1`, macOS 26.7.2, `clang` 21.0.0 (clang-2100.1.1.101), SDK 26.5. Source `f413001c…`, binary `ebfdb937…`, the same in every job | READ |
| (a) The source hash | `f413001c…` is `tests/sr/ocr.m` at `d72bbf2`. The Landing notes expect `94d4cb70…`; that is `ocr.m` at `6b17cfe`, before the change review's Low 8 fix (`77dc0f6`). The note is stale, not the build | EXECUTED |
| (b) Every kept attempt read | **68 of 68** kept attempts have a `captions.json` and a `[sr:captions]` line (probe run: 90 of 90). One `notRead`: the chart, VO wk a1, "the attempt's bound (20 s)". No "no helper", no "Vision revision 3 missing" | READ |
| (c) The deadline | Every test step ends inside 40 minutes. Longest: **29.35 min** (VO chr shard 3); run B's longest was 30.33. Median attempt **3.8 s** to read; 1 of 68 above 10 s (the chart, at its bound). Probe run: median 6.1 s, 3 of 90 above 10 s (10.4, 11.6, 13.0). No step above 37 minutes. The bounds need no revisit | READ |
| (d) The marks | **20 marks.** P2 in both pairs (VO chr a1; VO wk a1 to a3), P3 VO wk (3), the composer in both pairs (3 and 3), S8 VO wk (a1, a2). Not marked: the skip links, S3, page-states. The spinner did not fail. S8 VO chr is marked on a1 and a3: it did not fail as before (below). S10 VO chr is marked on all three: not in the notes' list, and right. One "captions not read" line: the chart | READ; EXECUTED |
| (e) No verdict changes | VO chr 15 failed, 0 flaky in run B; **13 and 1** here. VO wk 9 and 0; **8 and 2**. Each inside two. The focus-name read's cost is lost in the run-to-run spread: tests that passed first time in both runs moved by a median −2.9 s (VO chr) and +0.5 s (VO wk) | READ; EXECUTED |
| (f) The 20 frames | **18 of 20 agree** word for word. 2 differ, each in one word: "type." read as Cyrillic "гуре.", in a hint no test judges. The 20 marks' frames also agree, 20 of 20 | EXECUTED |
| Criterion 1.12 | **Met.** All 10 VoiceOver shards hold 3 reads each: 30 | READ |
| Decision 1's answer | **Not exposed.** All 30 reads returned `{ text: "" }`: no error, no timeout, no text. The panel showed a caption at every read's start (30 of 30) | READ; EXECUTED |
| Recall | By whole log phrases: **66 of 245 (0.27)**. Every miss is a phrase guidepup joined from outputs the panel shows one at a time. By sentence: **485 of 485 (1.00)** | EXECUTED |
| Overlap past the 5 s bound | **None.** No read reached its bound. The next attempt's first window opened 26.5 s or more after each read began | READ |
| What it means for landing 2 | Landing 2 is built on OCR, as written. It removes `panelText()` and its call. No amendment for decision 1 | INFERRED, from *the spec*'s decision 1 |
| Finding 1 (proposed `022bn`) | A caption of **another element's name** made a mark. The composer's F1 "Message" was marked at "Send message, button", the button focus left, renamed as Stop ended. Decision 8 does not rule it out. Landing 2 would resolve on it | EXECUTED |

## 1. Criterion 1.11: the push run

### 1.1 The helper (a)

- The build step `bun tests/sr/ocr-build.ts` passed in all 10 VoiceOver jobs of the push run, in 0.05 to 0.32 minutes. It did the same in the probe run's 10, in 0.07 to 0.13 minutes. (READ, `runs.txt`.)
- Each printed the same `ocr.json`: `revision3: true`, revisions 1 to 3, default and current 3, image `macos26 20261130.0538.1`, macOS 26.7.2, `clang` 21.0.0, SDK 26.5. (READ.)
- The source hash, `f413001c…`, is the SHA-256 of `tests/sr/ocr.m` at `d72bbf2`. (EXECUTED.)
- The Landing notes' item (a) names `94d4cb70…`. That is `ocr.m` at `6b17cfe`. The change review's Low 8 fix (`77dc0f6`) changed the file after the note was written. (EXECUTED, `git show <commit>:tests/sr/ocr.m | shasum -a 256`.) So (a) holds; its hash wants correcting in the notes.

### 1.2 Every kept attempt (b)

- The push run kept 68 attempts in nine shards. VO wk shard 4 failed nothing and kept none. (READ.)
- Each of the 68 has a `captions.json`, in its `video-voiceover-…` artifact with its frames, and one `[sr:captions]` line in its job's log. (READ, `runs.txt`.)
- One has a `notRead`: the chart, VO wk a1, "the attempt's bound (20 s)". Its 82 captions were cut but not read in 20 s. Its `[sr:captions]` line gives 20.1 s and does not say it was cut; `captions.json` and the summary do. (READ.)
- No attempt says "no helper" or "Vision revision 3 missing". (READ.)
- Outside the chart, every caption with ink has text: 0 unread of 512. (EXECUTED.)
- The probe run read all 90 of its attempts, none `notRead`, 0 unread. (READ; EXECUTED.)

### 1.3 The deadline and the cost (c, f)

Per shard, push run (READ, `runs.txt`):

| Shard | Attempts read | Captions | Reading (s) | Slowest (s) | Budget used | Test step (min) | Run B (min) |
|---|---|---|---|---|---|---|---|
| VO chr 1 | 6 | 41 | 20.3 | 3.8 | 20 of 120 | 28.27 | 30.18 |
| VO chr 2 | 9 | 95 | 60.2 | 8.9 | 60 of 120 | 27.73 | 25.48 |
| VO chr 3 | 11 | 83 | 44.0 | 6.0 | 44 of 120 | 29.35 | 30.33 |
| VO chr 4 | 6 | 62 | 30.8 | 5.7 | 31 of 120 | 23.60 | 23.07 |
| VO chr 5 | 9 | 64 | 38.1 | 6.5 | 38 of 120 | 17.92 | 20.28 |
| VO wk 1 | 7 | 120 | 39.8 | 20.1 | 40 of 120 | 29.15 | 25.68 |
| VO wk 2 | 3 | 15 | 12.7 | 7.0 | 13 of 120 | 19.02 | 21.95 |
| VO wk 3 | 11 | 73 | 33.3 | 3.7 | 33 of 120 | 28.40 | 24.97 |
| VO wk 4 | 0 | 0 | 0 | — | 0 of 120 | 17.77 | 18.90 |
| VO wk 5 | 6 | 41 | 18.3 | 3.7 | 18 of 120 | 16.07 | 14.72 |

- **The deadline.** Every test step ends inside 40 minutes. The longest is 29.35. No step passed 37. The latest reading began at the step's 24.7th minute, far from the 34-minute cutoff. (READ.)
- **A typical attempt** took 3.8 s to read (median of 68). One took more than 10 s: the chart, cut at its 20 s bound. (READ.) *The spec*'s guess was 1.5 to 4 s (decision 9). The probe run's attempts hold more captions, about 11 each, and took a median 6.1 s. (READ.)
- **The budget.** No shard used more than 60 of its 120 s, in either run. (READ.)
- **The time a caption.** `captions.json` records `readMs`, the attempt's whole reading: decodes, frames and OCR. It records no OCR time alone. So criterion 1.11's "median OCR time a caption" can be given only as reading time a frame: **502 ms** on the push run, 509 ms on the probe run (median over attempts of `readMs` over frames). (EXECUTED.) The same helper on this Mac took 91 to 139 ms a frame, launches included. (EXECUTED, `ocr-rerun.txt`.) INFERRED: the decode is most of the runner's cost, as it was locally (*the spec*'s `readings.txt`: 62 s of decoding beside 46.5 s of OCR).

### 1.4 The marks (d)

The summary's section reads "VoiceOver's capture faults (20)". (READ, `summary-push.md`.) `whynot.ts` recomputes it from the run's `report.json` with the landing's own `resolves()`: the same 20 marks, and a reason for every other presence fault. (EXECUTED, `marks.txt`.)

| Cell | Attempts failed | Marked | Caption | Strength |
|---|---|---|---|---|
| P2 VO chr | a1 (then passed: flaky) | a1 | "Page 12, current page, button, list 6 items" at 0.33 s | READ; frame read |
| P2 VO wk | a1 to a3 | all 3 | "Page 12, current page, button…" at 0.40 to 0.50 s | READ; frames read |
| P3 VO wk | a1 to a3 | all 3 | "Previous page, button" at 0.33 to 0.47 s | READ; frames read |
| The composer VO chr | a1 to a3 | all 3 | a1: "Send message, button" at 0.27 s (finding 1); a2, a3: "Message Enter to send…" at 0.40 s | READ; frames read |
| The composer VO wk | a1 to a3 | all 3 | a2: "Send message, button" at 0.33 s (finding 1); a1, a3: "Message Enter to send…" | READ; frames read |
| S8 VO wk | a1 to a3 | a1, a2 | "Route" at 2.67 and 2.73 s, then "Success: Project created." | READ; frames read |
| S8 VO wk a3 | X0 | no | the toast never captioned; an X0 is not a presence fault | READ |
| S8 VO chr | a1 to a3 | **a1, a3** | "Route" at 0.67 s, then "Success: Project created." at 1.13 s | READ; frames read |
| S8 VO chr a2 | X0 | no | the toast never captioned | READ |
| S10 VO chr | a1 to a3 | **all 3** | "Error: Couldn't save Record B." at 2.57 to 2.60 s | READ; frames read |
| S10 VO wk | a1 to a3 | no | "Success: Record A saved" never captioned | READ |
| The skip links, both pairs | a1 to a3 each | no | "Projects", "Marketing bar" never captioned in the window | READ |
| S3 VO wk | a1, a2 (then passed) | no | "Search projects" never captioned | READ |
| Page-states, both pairs | VO chr a1 to a3; VO wk a1 | no | "Loading projects" never captioned | READ |
| S2 VO chr | a1 to a3 | no | an earlier caption holds "3 results" (condition 5) | READ |

- **What the Landing notes expected holds.** The cells they name as marked are marked. The cells they name as not marked are not. (READ.)
- **S8 VO chr is marked, and rightly.** The notes expected it unmarked "if they fail as before": as an X0, the toast never captioned. Here a1 and a3 failed on B1, and their panel shows "Route" then the toast, the shape *the capture memo* found in S8 VO wk. a2 failed as before, an X0, and is not marked. (READ; frames read.)
- **S10 VO chr is marked, and rightly.** The panel shows the error at 2.6 s and the success at 4.7 s. The log lost the error. (READ; frames read.) The Landing notes' list does not name S10. *The capture memo* counts S10 as the capture's when VoiceOver says both toasts, as here (its §3.2 and its S10 row). (READ.)
- **The spinner and P3 VO chr did not fail** in this run, so they have nothing to mark. (READ.)
- **The 20 marks' frames.** Each was read by eye against the caption text its mark cites: 20 of 20 agree. (EXECUTED, `frames-marks.png`.)

### 1.5 No verdict changes (e)

| Pair | Run B failed | Run B flaky | Push run failed | Push run flaky | Inside two? |
|---|---|---|---|---|---|
| VO chr | 15 | 0 | 13 | 1 | yes |
| VO wk | 9 | 0 | 8 | 2 | yes |

- (READ, `summary-push.md` and `summary-run-b.md`.) Run B is `0e4acb0`; this is `d72bbf2`. Between them each pair gained one test (88 to 89).
- What moved: P2 failed in neither pair in run B; here it is flaky under VO chr and fails under VO wk. P3 VO chr and S1 VO chr failed in run B and pass here. S3 VO wk and page-states VO wk went from failed to flaky. (READ.) INFERRED: these are the capture's known flips (*the capture memo* §3), not the landing.
- **The focus-name read's cost** (the change review's Low 6). Every window under VoiceOver with a recording now starts after one `page.evaluate`. Tests that passed at the first attempt in both runs are the cleanest measure: no clip is kept for them, so no reading runs. VO chr: 72 such tests, median −2.9 s a test. VO wk: 78, median +0.5 s. (EXECUTED, `runs.txt`.) INFERRED: the read costs less than the run-to-run spread.
- The focus names were read in 104 of 105 windows. The one `null` is the chart's 25-step `steps` window, which no rule of decision 8 reads. (EXECUTED.)

### 1.6 Twenty frames against their text (f)

- 20 frames were picked at random (seed 20261205) from the push run's 501 inked frames, outside the one attempt not read. Each was read by eye on the sheet before its `captions.json` text was looked at. (EXECUTED, `sample20.txt`.)
- **18 of 20 agree** word for word.
- **2 differ**, frames 14 and 19, the same hint: the panel shows "…To enter text in this field, type." and the text reads "…in this field, гуре." The last word is read as Cyrillic.
- The sample leans to VoiceOver's hints, which are most of what the panel shows. The 20 marks' frames, read the same way, agree 20 of 20 (§1.4).

**The Cyrillic misread, counted.** Of the push run's 20 captions of that hint, 13 end "гуре." and 2 "typе." (with a Cyrillic "е"); 5 read "type.". The probe run has none. (EXECUTED.) The same helper on this Mac reads the runner's frames the same way, byte for byte: so it is the frames, not the runner's Vision. (EXECUTED.) *The spec*'s 810 captions read "type." in 36 of 36, from frames cut with the button glyph in them (its `captions.tsv`). (READ.) INFERRED: a lone short word on its own line, without the glyph, tips Vision to another script. It costs only resolutions: no judged text holds "type", and decision 7 holds a short word exact.

**The runner against this Mac.** Every frame of the push run was re-read here. Of the 513 frames the runner read, **510 are identical**; 3 differ by one space ("ona" for "on a", read better here). (EXECUTED, `ocr-rerun.txt`.) So Vision on macOS 26.7.2 (the runner) and 26.5.2 (here) agree, as decision 4's record assumes.

## 2. Finding 1: a mark from another element's name

**What happened.** The composer test presses Stop. Focus moves from the Stop button to the textarea, "Message". As streaming ends, the button is renamed "Send message". F1 asks that "Message" be spoken whole. (READ, `tests/sr/composer.sr.ts`; `src/lib/registry/ui/composer/composer.svelte:176`, one button whose `aria-label` is "Stop response" while busy and "Send message" after.)

In VO chr a1 the captions are: the opening "Estima", then "Responding" (0.17 s), "Send message, button" (0.27 s), "Enter" (0.43 s and 0.57 s), "Stopped", and the text area's hint. (READ, `captions.json`.) The mark cites "Send message, button": it holds the word "Message". (READ, `summary-push.md`.) The same caption begins VO wk a2's window, at 0.33 s. (READ.)

**Why decision 8 lets it through.** Every condition holds:

- the caption is in the window, on new pixels, and nothing earlier holds "Message" (conditions 1 to 5);
- the focus names were read at the window's start, when the button was still "Stop response" (condition 6);
- the DOM fact holds: focus is on the textbox "Message" (condition 7). (READ, `faults.json`'s `dom`.)

So the evidence is another element's name. The button that focus left was renamed in the window. "Message" is one word of that name. (EXECUTED, `resolves()` in `marks.txt`.)

**What the clip shows.** Frame by frame, VoiceOver did announce the textarea in a1. "Message Enter to send. Shift Enter for a new line., text entry area" shows for two frames, about 0.38 and 0.41 s, then gives way to "Enter". (EXECUTED, `composer-chr-a1-30fps.txt`, `frames-composer-chr-a1-30fps.png`; the full frame at 0.68 s, `composer-chr-a1-at-0.68s.png`.) Two frames is one short of decision 5's 3-frame hold, so `captions.json` has no caption for it. So this mark's conclusion is right, but only by luck: the caption it cites is not the evidence. In VO wk a2 the right caption follows at 0.50 s. (READ.)

**Why it matters for landing 2.** Landing 2 resolves on the same `resolves()`. A test whose element is renamed in its window, with a judged text that is a word of the new name, would pass on that name alone. The composer is such a test today. (INFERRED.)

**What would close it** (for the design lead, roadmap §6 Q12):

1. **Recommended: for F1, a caption resolves only when its words begin with the text.** VoiceOver announces a focused element's name first. All 18 other marks' captions begin with their text: "Page 12, …", "Previous page, button", "Message Enter to send…". S8's and S10's are B1 and L1, which this leaves alone. VO chr a1 would then not resolve, failing safe; VO wk a2 would resolve at 0.50 s. (READ, the marks' captions; INFERRED, the rule.)
2. Read the focused element's names again at the window's end, and add them to condition 6. This fails: at the end the button is "Send message", which holds "Message", so no composer attempt would resolve. (INFERRED.)
3. Exclude one-word texts from resolution. Narrower, and it drops "Route", S8's `first`. (INFERRED.)

**Proposed ID:** `022bn`, if still free (EXECUTED: free on `release/0.13.0` and every committed branch, 2026-12-05). It is a change to decision 8, before landing 2 is built. So it is best made as a dated amendment of `022bf`, re-reviewed for that change alone, with criterion 2.3 gaining the shape: a judged one-word F1 text that is a word of the name the focus left, renamed in the window.

## 3. Criterion 1.12: the probe run

### 3.1 The reads

- Every VoiceOver shard ran tests, and each has exactly 3 `recording.json`s with `panelText`, on its first three recorded attempts: **30 reads**. The push run has none, as it should. (READ, `panel-reads.txt`.)
- **Every read returned `{ text: "" }`.** No read gave an error. No read reached "no answer within 5 s". (READ.)
- **Each read beside its frame.** The band was cut from the clip at each read's `atMs` and read with the helper. All 30 frames show a caption: "3 results" in 25, the button's hint in 5. (EXECUTED, `frames-panel-reads.png`.) So the panel held text each time System Events was asked, and the answer held none.
- What empty means. `PANEL_SCRIPT` adds a "window: <name>" line for each window of the process "VoiceOver" it finds. An empty answer means it found no window it could name, and no element with a value or description. (READ, `tests/sr/record.ts:578–597`.) INFERRED: the panel is not a window System Events sees under that process, or not one with values.

### 3.2 The answer

**Not exposed.** By decision 1, "not exposed" is: no read gives any text from the panel; every read errors, times out, finds no VoiceOver window, or gives only empty values. All 30 gave empty values. (READ; the rule is *the spec*'s.)

**What it means for landing 2.** *The spec*'s branch: landing 2 is built as written, on OCR, and removes `panelText()` and its call. No dated amendment for decision 1, and no comparison run. (READ, decision 1.) Finding 1 asks for a separate amendment, to decision 8 (§2).

### 3.3 Recall

Criterion 1.12 asks for recall: of the phrases the log holds in passing probe windows that the opening caption does not hold, the share a caption in the window holds, by decision 7. (EXECUTED, `recall.txt`, with the landing's own `holds()`.)

| Unit | Phrases | Held by the opening | Considered | Held in the window | Recall |
|---|---|---|---|---|---|
| Whole log phrases (the criterion's words) | 280 | 35 | 245 | 66 | **0.27** (VO chr 26 of 120; VO wk 40 of 125) |
| Each phrase cut at its sentence ends | 643 | 158 | 485 | 485 | **1.00** |

- **Why the two differ.** guidepup's log joins outputs the panel shows one at a time. "Save button main. You are currently on a button. To click this button, press Control-Option-Space." is one log phrase and three captions. Every one of the 179 phrases no caption holds is such a join. Every phrase of one output is held, the statuses ("3 results", "4 results", "Loading builds", both toasts) all among them. (EXECUTED.)
- INFERRED: recall by whole phrase understates the reader. The texts landing 2 judges are single outputs: a name, a status, a title. For those the reader held every one in this probe set. Recall bounds how often landing 2 can resolve, not whether it resolves falsely (*the spec*, criterion 1.12).
- Recall cannot see a caption the hold rule drops. Finding 1's two-frame caption is one (§2). INFERRED: such drops cost resolutions, never make them.

### 3.4 Overlap past the read's bound (the change review's Low 7)

- No read ended in "no answer within 5 s". So no System Events walk was seen to outlive its bound. (READ.)
- Each read began 9 to 117 ms after its attempt's last window closed. The shard's next attempt opened its first window 26.5 to 42.9 s after the read began. (READ, `panel-reads.txt`.)
- So no overlap is seen, and the amendment Low 7 named (walking only the panel window's static texts) is not needed. It is moot in any case: landing 2 removes the read.

## 4. Notes for landing 2's builder

None of these is a finding. Each is evidence the builder may want.

- **The source hash in the Landing notes** (§1.1): `f413001c…`, not `94d4cb70…`.
- **The hold rule drops a real two-frame caption** (§2). It fails safe. INFERRED: worth a line in decision 8's "What remains", beside the hold's reason.
- **The Cyrillic "type"** (§1.6). It fails safe. The guard's corpus (`captions.tsv`) does not hold it. INFERRED: adding this run's 594 captions to the guard's corpus would keep it honest against the band's new edge.
- **The chart costs 20 s of its shard's budget** for a C1 and an X0 that no mark and no hold reads (§1.2). INFERRED: landing 2 could skip reading a failed attempt with no holdable fault, as it skips a passing one.
- **The `[sr:captions]` line of a cut attempt** does not say it was cut; `captions.json` and the summary do (§1.2).
- **The push run's gate failed** on `checks`, `browsers` (WebKit shards 4 and 8), `perf` and NVDA with Chromium shard 2, beside VoiceOver. Those jobs were not read here.

## 5. Landing notes, for the design lead to paste

> **Landing 1 in CI, 2026-12-05** ([memo](../research/2026-12-05-022bf-landing-1-in-ci.md)).
>
> **Criterion 1.11, push run 47582789563 (`d72bbf2`): met.**
>
> - a. The helper built in all 10 VoiceOver jobs, in 3 to 19 s: `revision3: true`, image `macos26 20261130.0538.1`, macOS 26.7.2, `clang` 21.0.0 (clang-2100.1.1.101), SDK 26.5, source `f413001c…`, binary `ebfdb937…`. The source is `ocr.m` at `d72bbf2`; the `94d4cb70…` above was `ocr.m` before Low 8's fix.
> - b. 68 of 68 kept attempts have a `captions.json` and a `[sr:captions]` line. One `notRead`: the chart, VO wk a1, "the attempt's bound (20 s)". No "no helper", no "revision 3 missing".
> - c. Every test step ended inside 40 minutes; the longest 29.35 (run B: 30.33). A typical attempt took 3.8 s to read; one above 10 s, the chart at its bound. No shard used more than 60 of its 120 s. The bounds stand.
> - d. "VoiceOver's capture faults (20)": P2 in both pairs, P3 VO wk, the composer in both pairs, S8 VO wk, as expected; the skip links, S3 and page-states not marked; the spinner did not fail. S8 VO chr is marked on its two B1 attempts, which captioned "Route" then the toast; its X0 attempt is not. S10 VO chr is marked on all three: the panel shows the error the log lost. One "captions not read" line: the chart.
> - e. VO chr 13 failed and 1 flaky (run B 15 and 0); VO wk 8 and 2 (9 and 0). Inside two. Tests that passed first time in both runs moved by a median −2.9 s (VO chr) and +0.5 s (VO wk): the focus-name read is lost in the spread.
> - f. Per shard, in the memo's §1.3. Reading time a frame, decode and OCR together: median 502 ms (OCR alone is not recorded). A reviewer who wrote neither read 20 random frames against their text: 18 of 20 agree; 2 read the hint's "type." as Cyrillic "гуре.". The 20 marks' frames agree 20 of 20.
>
> **Criterion 1.12, probe run 47582810584 (`-f probe=022be`): met.** 30 reads, 3 in each of the 10 VoiceOver shards. Every read returned empty text, with no error and no timeout, while the panel showed a caption at every read (30 of 30). **Decision 1's answer: not exposed.** So landing 2 is built on OCR as written, and removes `panelText()` and its call. Recall: 66 of 245 whole log phrases (0.27), because guidepup joins outputs the panel shows one at a time; 485 of 485 cut at sentence ends (1.00). No read reached its 5 s bound; no overlap.
>
> **Finding, for landing 2 (proposed `022bn`).** The composer's F1 "Message" was marked on VO chr a1 and VO wk a2 at "Send message, button": the name of the button focus left, renamed in the window. Decision 8 does not rule it out. The clip shows the textarea announced for two frames in a1, below the hold, so that mark's conclusion was right by luck. Recommended before landing 2: a dated amendment of decision 8, re-reviewed, so that for F1 a caption resolves only when its words begin with the text.
