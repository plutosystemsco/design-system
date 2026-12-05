# The `022be` probe run

- **Status:** complete.
- **Date:** 2026-12-05
- **Author:** a researcher
- **Question:** `022be`'s nine bare-HTML cases ran under all four reader and browser pairs, five times each, and every VoiceOver attempt was recorded. What did each pair say, per case and repeat, by the log and, under VoiceOver, by the caption clips? Is each pair calibrated? Does any workaround (W1 `aria-relevant` with removals, W2 a trailing no-break space, W3 two alternating regions) read the repeat in every run of a calibrated VoiceOver-with-Chrome pair and in every run of the other three? If one does, what does `Status` adopt, and at what cost? If none does, what does the evidence support under `022af` decision 3 for a line naming Chromium? And what do the toaster's rewrite (rows 23, 24) and the spinner's insertion (row 21's item path) show?
- **Stands on:** [`022be`](../specifications/022be-the-status-re-probe-with-words-between.md), its "What to read" and Landing notes (R2, the calibration rule), and its pages ([folder](2026-12-05-the-status-re-probe-with-words-between/)); [the `022ak` probe run](2026-12-05-the-022ak-probe-run.md), cited as *the 022ak memo* (§2.3, §3.1, §3.2, §3.6; rows 18, 20, 21, 23, 24); [Chromium's part in VoiceOver with Chrome](2026-12-04-chromiums-part-in-voiceover-with-chrome.md), cited as *the Chromium memo* (§2.3, §2.6, §2.7, §2.8); [the speech capture's stale and lost phrases](2026-12-05-the-speech-captures-stale-and-lost-phrases.md), cited as *the capture memo* (§2.1, §2.2, §5); [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) decision 3, as amended 2026-12-05; roadmap rows `022ac`, `022bc`, `022bd`, `022be` and §6 Q12.
- **What it decides:** roadmap row `022ac` (which workaround `Status` takes, or a `022af` line naming Chromium). It also bears on row 21's item path (the spinner), rows 23 and 24 (the toaster), and `022bd`.
- **Evidence beside it:** [`2026-12-05-the-022be-probe-run/`](2026-12-05-the-022be-probe-run/):
  - `phrases.txt`: every window of every run, by case and pair, from the log, with each run's advisory faults.
  - `captions.txt`: every caption the panel showed in every VoiceOver window, with its time, beside the log of the same window.
  - `counts.txt`: the counts each question turns on, one cell per run.
  - `clips.txt`: each VoiceOver run matched to its clip, with its windows' times. `runs.txt`: the run's jobs, times, tallies and the harness's own events.
  - `frames-status-w0.png`, `frames-status-workarounds.png`, `frames-two-regions.png`, `frames-spinner.png`: the caption-panel frames this memo cites, labelled.
  - The scripts that made them: `extract.py`, `phrases.py`, `clips.py`, `timeline.py`, `captions.py`, `counts.py`, `runs.py`, `frames.py`. Captions were read with [the capture memo's `ocr.m`](2026-12-05-the-speech-captures-stale-and-lost-phrases/ocr.m), unchanged.

## How to read this memo

- **READ:** the run's jobs, log and artifacts, fetched on 2026-12-05 with `gh run view 47572965441 --json jobs`, `--log` and `gh run download`, into a scratch folder outside the repository; a file of this repository at `31d1af4` (`release/0.13.0`); or a named memo.
- **EXECUTED:** a count, table or frame made here by the scripts beside this memo, from those files, on an M1 Pro with macOS 26.5.2. Frames were cut with the `ffmpeg` that `ffmpeg-static` 5.3.0 installs (SHA-256 `a90e3db6…`, as `matrix.yml` pins it). Captions were read with macOS Vision through `ocr.m`, compiled here with the system's `clang`, and checked by eye on the sheets.
- **INFERRED:** our reasoning.
- **No screen reader ran here.** Every phrase is READ from the run's `[probe 022be]` lines, through guidepup's capture. Every caption is READ from `022as`'s clips. The clips are silent (*the 022ak memo*, "How to read this memo").

**Terms.** As in `022be`. A _pair_ is one reader with one browser: N-chr, N-ff, VO chr, VO wk. A _run_ is one of a case's five repeats, r0 to r4. A _window_ is one named capture of phrases. The _log_ is guidepup's phrase capture. The _panel_ is VoiceOver's caption panel. A _caption_ is one text the panel holds for at least 100 ms. The _opening caption_ is the one showing as a window opens. A cell "1/1" is "log/panel"; "@1.40" is the caption's time in seconds from the window's start.

## The answer

| Question | Answer | Strength |
|---|---|---|
| Records, and lost runs | 180 records, 45 a pair. Every one `passed` with `error: null`. **None lost** | EXECUTED |
| The precondition: other words said between | **Holds in all 90 VoiceOver runs by the clip; fails in all 90 by the log.** The panel shows "Filter, button", then "Save, button", then the hint (50 of 50 status runs), and `again` opens on the hint. The log lost "Filter" every time. NVDA said "Filter, button. Save, button" in all 50 | EXECUTED, clip-checked |
| Is each pair calibrated? | **VO chr is, 5 of 5 and 5 of 5.** W0 missed the repeat in every run: the panel held still on the hint for the whole window, and the log holds only the stale hint. `?different` read "4 results" in every run, by the log and the panel. VO wk, N-chr and N-ff read W0's repeat in every run: not calibrated, as `022be` allowed | EXECUTED, clip-checked |
| W1, `aria-relevant` with removals | **Not a way around.** The log and the panel hold "3 results" in every run of every pair. But under both VoiceOver pairs the caption comes at 0.33–0.67 s, before the write: VoiceOver speaks the old text as the region is emptied. What it says at the write leaves no trace | EXECUTED (times); INFERRED (what it means) |
| W2, a trailing no-break space | **Reads in every run of every pair: 20 of 20.** VO chr's panel shows "3 results" at 1.33–1.53 s, after the write, as for a first write | EXECUTED, clip-checked |
| W3, two alternating regions | **Reads in every run of every pair: 20 of 20**, panel at 1.17–1.40 s. Costlier than W2, and its third write is untested | EXECUTED; cost INFERRED |
| What `Status` adopts | **W2.** Rows 18 and 20 are Kuiper's by `022af` decision 3's third test. No line names Chromium for them | INFERRED |
| Two regions, the toaster's rewrite | **The rewrite does not bring the success back.** VO chr shows it after the error in 1 of 5 runs (0 of 5 without the rewrite); VO wk in 1 of 5 (3 of 5 without), and once more as a flash cut by the error. NVDA says both, 20 of 20 | EXECUTED, clip-checked |
| The spinner inserted with its label | **No pair says it: 0 of 20.** The panel held still in all 10 VoiceOver runs. A changed label reads in every pair, 20 of 20. The item's own path is Kuiper's fault | EXECUTED, clip-checked |
| N-ff, the alert twice (`022bd`) | Confirmed: "alert, Error: …" after the live text, 10 of 10 | EXECUTED |

## 1. The run

### 1.1 What ran

- **READ:** run `47572965441`, `matrix (probe 022be)`, `workflow_dispatch` on `release/0.13.0`, head `1a061c6`, 2026-12-05 21:45:20 to 22:42:30 UTC (57.2 minutes). Conclusion `success`; `gate (probe): pass` (`runs.txt`).
- **READ:** `1a061c6` is an ancestor of `31d1af4`. `git diff 1a061c6 31d1af4` touches no file of this set: not `tests/sr/probe*.ts`, not the pages' folder, not `matrix.yml`, not `playwright.sr.config.ts`. It changes only `error-summary.sr.ts`, `page-states.sr.ts` and one mutation patch. So the set ran as `022be` landed it.
- **READ, jobs:** `build`, `report`, `gate` and all sixteen reader shards succeeded. `checks`, `browsers` and `perf` were skipped, as a probe run skips them.
- **READ, times:** NVDA test steps 6.4 to 7.5 minutes, 15 runs a shard; `022be` expected near 7.6. VoiceOver test steps 7.3 to 9.7 minutes, 9 runs a shard; `022be` expected near 14.4. The VoiceOver jobs started 35 to 46 minutes after `build` ended, in two waves on five runners. INFERRED: they waited for macOS runners.

### 1.2 Records, and the lost-run rule

- **EXECUTED** (`extract.py`): the log holds **180** `[probe 022be]` lines, **45** each for N-chr, N-ff, VO chr and VO wk. Every one has `status: "passed"` and `error: null`. Every DOM fact held in every run.
- **So, by `022be`'s lost-run rule, no record is dropped.** Each of the nine cases has five runs in every pair.

### 1.3 The harness's own events

**READ** (`runs.txt`, the `[sr]` lines). Each run went on to pass with its windows:

- **`022aw` fired twice,** both under VO chr, both on W0 (shard 5, r4; shard 2, r1): "VoiceOver cannot be started ← … spawnSync /usr/bin/osascript ETIMEDOUT". Each retried once after 5 s, and VoiceOver started. Each struck before the case's first window.
- **`022ad` restarted VoiceOver once:** VO wk shard 2, `two-regions?rewrite` r1, a 60 s stall in `navigateToWebContent()`, "Keep holding Shift for VoiceOver Recovery mode" last said (`022aq`). Before the first window.
- **No `022ao` retry and no `022ai` setup retry** fired.

### 1.4 How the clips were read

- **EXECUTED** (`clips.py`): all 90 VoiceOver runs have a clip and a `recording.json`, matched by its first frame's time.
- **EXECUTED** (`timeline.py`, `captions.py`): the panel band was read at 30 fps in every window, from 0.5 s before it opens to its end. 1,033 captions were kept and read by OCR. Two captions in a row that read alike are one: the panel fades its text in.
- **EXECUTED, OCR's misreads:** the panel's close box is sometimes read into the first word ("XError"). `counts.py` reads it as "Error". No other misread bears on a count. Every claim below was checked by eye on the frames.

## 2. Status: `status-words-between` (rows 18, 20)

### 2.1 The precondition: words said between

**EXECUTED** (`counts.txt`, `frames-status-w0.png`):

- **NVDA:** the `between` window logs "Filter, button. Save, button" in all 25 runs of each pair.
- **VoiceOver, the panel:** "Filter, button" at 0.27–0.63 s, "Save, button" at 1.73–2.20 s, then the button's hint at about 4 s. In all 25 runs of each pair.
- **VoiceOver, the log:** "Save button. You are currently on a button. …" in all 50. "Filter" is missing from every one, so `advisory.between` holds F1 for "Filter" in all 50.
- **The opening caption of `again`:** the hint, "You are currently on a button. To click this button, press Control-Option-Space.", in all 50. Never "3 results".
- **INFERRED:** the log's loss of "Filter" is the capture memo's L1: "Save" was queued about 1.5 s later, and the slot ran ahead. The panel is VoiceOver's own record (`022af` decision 3, as amended). So the precondition holds in every run, and every `again` window can be read: "3 results" differs from the opening caption.

### 2.2 Per pair and mode: the count in `again`

**EXECUTED** (`counts.txt`). A cell per run, r0 to r4. NVDA: the log. VoiceOver: log/panel@time.

| Mode | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| W0, Kuiper's `Status` | 1 1 1 1 1 | 1 1 1 1 1 | **0/0 ×5** | 1/1 @1.10–1.23 ×5 |
| W1, `aria-relevant` with removals | 1 1 1 1 1 | 1 1 1 1 1 | 1/1 **@0.47–0.67** ×5 | 1/1 **@0.33–0.53** ×5 |
| W2, a trailing no-break space | 1 1 1 1 1 | 1 1 1 1 1 | 1/1 @1.33–1.53 ×5 | 1/1 @1.10–1.23 ×5 |
| W3, two regions alternating | 1 1 1 1 1 | 1 1 1 1 1 | 1/1 @1.17–1.40 ×5 | 1/1 @1.10–1.20 ×5 |
| `?different`, "4 results" | 1 1 1 1 1 | 1 1 1 1 1 | 1/1 @1.23–1.47 ×5 | 1/1 @1.10–1.20 ×5 |

- **EXECUTED, the first write** (`first`, "3 results", all modes): read in every run of every pair. Under VoiceOver its caption comes at **1.03–1.83 s** (all 50 runs). The page writes 750 ms after the press.
- **EXECUTED, what was said, word for word:**
  - NVDA, every mode: "3 results" (or "4 results") alone. No word for W1's removal. No word for W2's no-break space: the log holds "3 results".
  - VoiceOver, W0 under VO chr: the panel holds the hint for the whole window, 12 to 18 s. The log holds the hint alone: stale, as the capture memo's S1 says (the previous entry was a joined pair of phrases).
  - VoiceOver, W1 to W3, `?different`, and W0 under VO wk: one caption, "3 results" (or "4 results"), and nothing after it. The log holds the same, alone.

### 2.3 Calibration

- **EXECUTED: VO chr is calibrated.** W0 missed the repeat in every one of its 5 runs, by the log and by the panel. `?different` read "4 results" in every one of its 5 runs, by both. That is `022be`'s rule (Landing notes, R2), met whole.
- **EXECUTED: the miss is an absence the clip can show.** Every caption inside each W0 `again` window was read: there is only the opening caption, the hint. "3 results" differs from it. The frames are in `frames-status-w0.png` (r0 to r4 at +3.0 s; r0's Filter, Save and opening caption). That is what the amended `022af` decision 3 asks of a clip.
- **EXECUTED: the other three pairs read W0** in every run. So they are not calibrated. `022be` said they need not be: NVDA read W0 in `022ak`'s run too.
- **INFERRED: rows 18 and 20 are reproduced.** With other words said between, VoiceOver with Chrome still does not say a status's repeated text. *The 022ak memo* could not show this (§2.3 there). Now the page, the log and the panel agree with the item's tests (*the capture memo* §3.3: S2 under VO chr, "3 results" never captioned, 3 of 3).
- **INFERRED: VoiceOver's skip is per region.** Between the writes VoiceOver said "Filter, button", "Save, button" and a hint. So it did not skip "3 results" for matching its last phrase. It skipped it because the region's text matched what it last read there, and Chromium never told it the region was emptied (*the Chromium memo* §2.3).

### 2.4 W1: what VoiceOver says is the removal

- **EXECUTED** (`counts.txt`, `frames-status-workarounds.png`): under W1, VoiceOver's "3 results" caption comes at 0.47–0.67 s (VO chr) and 0.33–0.53 s (VO wk), 10 of 10. Every first write's caption, every W2, W3 and `?different` repeat, and VO wk's W0 repeat, comes at 1.03 s or later (85 of 85 such windows). The page writes 750 ms after the press.
- **INFERRED: VoiceOver says the old text when W1's region is emptied.** The caption comes before the write could exist. With `aria-relevant` holding removals, Chromium posts a change when the region empties (*the Chromium memo* §2.3, EXECUTED there), and WebKit announces removals when asked (§2.7 there, READ). VoiceOver then speaks the removed text, as WAI-ARIA's removals ask.
- **INFERRED: so W1 does not show the repeat.** At the write the panel already shows "3 results", so a repeat would leave no trace. And the phrase heard is the *previous* status, said at the clear.
- **INFERRED, its cost in Kuiper's items:** every `Status` clear would speak the old text again under VoiceOver, in both browsers.
  - The toaster empties its polite announcer 1000 ms after each message (`toast-queue.ts:524–535`, READ). Each toast would be said twice.
  - The search field empties its status at each keystroke (*the Chromium memo* §2.1, READ). The old count would be said as the person types, before the new one.
  - WAI-ARIA 1.2 asks that removals be used sparingly (*the Chromium memo* §2.7, READ).
- **NVDA:** one "3 results" in `again`, in all 10 runs. Whether from the clear or the write, the log cannot tell (no times within a window).

### 2.5 W2 and W3: both read the repeat everywhere

- **EXECUTED:** W2 and W3 each read "3 results" in `again` in every run of every pair: 20 of 20 each. Under VoiceOver the caption follows the write, at the times a first write takes.
- **EXECUTED, W2's text:** every run's DOM fact holds: the region says "3 results" and U+00A0. No pair said a word for the no-break space.
- **So each meets `022be`'s rule:** read in `again` in every run of the calibrated pair (VO chr) and in every run of the other three.

### 2.6 What `Status` adopts, and what it costs

**INFERRED, W2 over W3.**

| | W2, a trailing no-break space | W3, two regions alternating |
|---|---|---|
| Heard here | 20 of 20 | 20 of 20 |
| Markup | one region, unchanged | two regions; `bind:ref`, `class` and the other attributes must choose one or both; `getByRole("status")` finds two |
| A third identical write | differs from the second (the space alternates), so it is a change | goes back to region one, whose last text it repeats: by §2.3's per-region skip, likely silent under VO chr. Not probed |
| Kind of change | small: `status.svelte`'s text, no prop | a specification: the item's DOM and `ref` change |

**W2's costs**, each to be stated in the change and its changelog:

- **The region's text is not always `text`.** On a repeat it ends in U+00A0. An app or test reading the region's `textContent` exactly would see it. INFERRED: Playwright's `toHaveText` folds whitespace; the builder checks the suite's status-text assertions (62 `toHaveText` lines in `tests/e2e` name a status, EXECUTED by `grep`).
- **Braille.** A braille display may show a trailing blank cell. INFERRED; no braille output is in the matrix.
- **It rests on two engines' present behaviour.** Chromium 156 keeps a trailing U+00A0 in the tree's text and drops a plain space (*the Chromium memo*, `space-probe.txt`, EXECUTED there). VoiceOver compares the text with the space in it. A later Chromium or VoiceOver that trims it would undo the fix. The speech tests S2 and S4 under VO chr would show it in the next push run.
- **Readers outside the matrix** (JAWS, Narrator, TalkBack, VoiceOver on iOS) are unheard.
- **The comment and page change.** `status.svelte` says "Setting the same text twice is not announced again; put a working message between results." That stops being true.

**What W2 likely mends beyond rows 18 and 20, INFERRED:** every `Status` consumer that repeats a text, in VO chr. The code block's second "Copied" (`code-block-copy-button.svelte:86`). And the toaster's rewrite (§3), which writes the same words again: with W2 it becomes a change.

## 3. Two regions: `two-regions-rewrite` (rows 23, 24)

**EXECUTED** (`counts.txt`, `captions.txt`, `frames-two-regions.png`). The error is "Error: Couldn't save Record B"; the success, "Success: Record A saved". VoiceOver cells: log/panel@time.

| Mode | Message | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|---|
| plain (alert, then status, one task) | error | 5 of 5 | 5 of 5, **twice** | 1/1 ×5 @0.50–0.67 | 1/1, 0/1, 0/1, 0/1, 1/1 @0.37–0.60 |
| | success | 5 of 5 | 5 of 5 | **0/0 ×5** | 0/1 @0.47 (cut), 1/1 @2.43, 1/1 @2.57, 1/1 @2.50, 0/0 |
| `?rewrite` (status, then alert; status rewritten after 1 s) | error | 5 of 5 | 5 of 5, **twice** | 1/1, 0/1, 1/1, 1/1, 1/1 @0.50–0.60 | 1/1 ×4, 0/1 @0.37–0.53 |
| | success | 5 of 5 | 5 of 5 | 0/0, **1/1 @2.80**, 0/0, 0/0, 0/0 | 0/1 @0.40 (cut), 0/0, 0/0, 0/0, **1/1 @2.40** |

- **EXECUTED, VoiceOver's panel:** in every run it shows the error. The success follows it in VO chr 1 of 5 with the rewrite, 0 of 5 without. In VO wk, 1 of 5 with the rewrite, 3 of 5 without. Twice the success shows for 0.13 s and is cut by the error (VO wk plain r0, `?rewrite` r0).
- **EXECUTED, the log:** it lost a captioned message in 7 of the 20 VoiceOver runs: VO chr `?rewrite` r1's error; VO wk plain r1 to r3's error; VO wk `?rewrite` r4's error; and both cut successes (VO wk plain r0, `?rewrite` r0). The capture memo's L1 again.
- **EXECUTED, NVDA:** both messages in every run. N-chr: once each, the error first in 9 of 10. N-ff: the success, the error, then "alert, Error: Couldn't save Record B" again, 10 of 10.
- **INFERRED, the rewrite:** it does not make VoiceOver say the polite message, in either browser. Where the success follows the error (2.40–2.80 s), the clip cannot say whether it is the first write, queued, or the rewrite.
- **INFERRED, why not under WebKit:** the toaster empties and rewrites within one frame. *The Chromium memo* (§2.5, READ at WebKit `main`) found WebKit re-announces identical text only after the region "stayed cleared" 100 ms. Whether `webkit-2370` has that rule is not READ.
- **INFERRED, so for rows 23 and 24:** VoiceOver drops a polite message set in the same moment as an assertive one, in both browsers, most of the time. The capture loses some of what it does say. The toaster's rewrite, as built, does not mend it. Under W2 the rewrite becomes a changed text; whether VoiceOver then says it is unheard.
- **For `022bd`:** N-ff's double alert holds on this page too, with and without the rewrite.

## 4. Spinner: `spinner-insert` (row 21; the item's path)

**EXECUTED** (`counts.txt`, `frames-spinner.png`):

| Mode | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| `?different`, the label changed | 5 of 5 | 5 of 5 | 1/1 ×5 @0.47–0.80 | 1/1 ×5 @0.37–0.50 |
| `?insert`, the labelled spinner inserted | **0 of 5** | **0 of 5** | **0/0 ×5** | **0/0 ×5** |

- **EXECUTED:** the calibration holds, as in `022ak`: a changed label is read in every pair.
- **EXECUTED, `?insert`:** NVDA's `after` window is empty in all 10 runs. VoiceOver's panel holds "You are currently on a main, inside of web content." for the whole window, 12 to 16 s, in all 10. The log holds that phrase, stale. Every DOM fact held: the region was inserted with "Loading builds" already in it, in one append.
- **INFERRED: a spinner that appears with its label is said by no pair.** That is how an app shows one: Kuiper's `Spinner` renders its `role="status"` and its label together, inside `{#if label}` (`spinner.svelte`, READ). A live region must be in the page before its text changes; `Status` says so in its own comment. So the fault is Kuiper's, in every pair, not Chromium's. *The Chromium memo* §2.8 flagged it as untested.
- **For row 21:** its test (`022bc`) writes a changed label into a region already present, and passes. The item's own path is a separate defect (§6, `022bl`).

## 5. Against `022af` decision 3

| Row | 1. Conforms | 2. One strong piece | 3. No way around | Mark |
|---|---|---|---|---|
| 18, 20 | `Status` conforms | yes: Chromium's source and tracker 470127832 (*the Chromium memo* §2.3, §2.6); now also this probe with its clip channel | **fails: W2 reads in every pair** (§2.5) | **Kuiper's:** `022ac` builds W2 |
| 21 | the spinner conforms | — | the test fix landed (`022bc`) | closed as the suite's |
| 21, the item's path | no: a region inserted with its text | — | known: mount the region first | **Kuiper's:** `022bl` |
| 23, 24 | the toaster conforms | the clip shows VoiceOver dropping the polite message, both browsers; the culprit would be VoiceOver, with no source and no public tracker | **open:** a later rewrite, a delayed polite write, or W2 in `Status` are unheard | no line |

- **INFERRED, rows 18 and 20:** decision 3 says that if conforming markup is known that every pair reads, the fault is Kuiper's to work around. W2 is such markup. So no line may name Chromium for them, however strong the source and the tracker. Chromium is still the cause. Draft A in *the Chromium memo* §7 stays the owner's to file or not; it now supports no line.
- **INFERRED, had no workaround read:** this run would have met the third test for a `chromium` line: VO chr calibrated, W0's absence shown by the clip with kept frames, and the second test already met. It did not come to that.

## 6. Recommended next changes

IDs checked at `31d1af4` and on every local branch: no specification, roadmap row, test, script or branch uses `022bl` or `022bm`. None is written. Each ruling below is the design lead's (roadmap §6 Q12).

1. **`022ac` the status says a repeated text** (the existing row, now decided). **Small change, lane I.** `Status` writes a trailing U+00A0 when its new non-empty text equals the last non-empty text it wrote, and removes it on the next such repeat, so each write differs from the one before. A different text is written as given. No prop, token or dependency changes. The item's comment, its page and the changelog say what changes (§2.6), with the `textContent` note for apps. Its check, seen failing first: search-field S2 and toast S4 under VO chr, which fail today in every attempt ([run 9's memo](2026-12-04-the-ninth-matrix-run.md) §4.7; *the capture memo* §3.2, §3.3); a browser check that three equal texts with clears between are written "3 results", "3 results" + U+00A0, "3 results", and a different text plainly; the suite's status-text assertions still pass; axe on the item's page, unchanged, in every engine.
   - *Recommended ruling:* **build W2 in `Status`. Rows 18 and 20 are Kuiper's, by `022af` decision 3's third test, and take no reader line. W1 is not a way around: under VoiceOver it speaks the cleared text, and would say every toast twice. W3 is not taken: it reads here, but doubles the item's DOM and likely fails a third repeat.**
2. **`022bl` the labelled spinner is said when it appears** (new). **Small change, lane I, after `022ac`** (one build a lane). The labelled spinner's region renders empty and takes its label after mount, two frames later, as `022au` measured for page-states' loading view. No prop changes. Its check, seen failing first: a speech test of a spinner that appears with its label, in all four pairs (0 of 20 here). *Recommended ruling:* the item's own path is Kuiper's; build it before the 0.13.0 tag, since every app shows its spinner this way.
3. **`022bm` the toaster's polite message beside an alert, re-heard** (new). **Research, lane E,** after the first push run on `022ac`. Read S8 and S10's clips under both VoiceOver pairs (`022bf`'s captions where landed). If the success is still dropped, probe a rewrite after the alert's speech, or after a clear of 100 ms or more. *Recommended ruling:* no line for rows 23 and 24 until a conforming way around is ruled out.

**For `022bd`, no new ID:** N-ff's double alert holds here, 10 of 10, on a page without the toaster.

**Rulings this memo recommends, in one place:**

- VO chr is calibrated on this page; the other three pairs need not be.
- `022ac` takes W2. Rows 18 and 20 are Kuiper's. No `chromium` line for them.
- A workaround counts only when what the reader says follows the write. W1's caption precedes it.
- The spinner's insertion is Kuiper's (`022bl`).
- Rows 23 and 24 take no line yet (`022bm`).

## 7. What this memo did not see

- **VoiceOver's sound.** The clips are silent. A caption is taken as output.
- **What VoiceOver said at W1's write.** The panel already showed "3 results" (§2.4).
- **NVDA's own log.** `022af`'s NVDA channel is not built; NVDA's phrases are guidepup's capture. NVDA's timing within a window is not recorded.
- **A third identical write** under W2 or W3. The page writes twice.
- **W2 inside Kuiper's items.** This is a bare page. `022ac`'s speech tests are the proof.
- **Braille, and readers outside the matrix.**
- **axe on this set's pages.**
- **Which success write VoiceOver said** where it followed the error (§3).
- **WebKit's tree** at the run's build (`webkit-2370`).
- **The benchmark scorecard.** It is re-run when a specification lands, not for a memo (`AGENTS.md`).
