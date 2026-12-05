# The `022ak` probe run

- **Status:** complete.
- **Date:** 2026-12-05
- **Author:** a researcher
- **Question:** `022ak`'s 28 bare-HTML cases ran under all four reader and browser pairs, three times each, and every VoiceOver attempt was recorded. What did each pair say, per page? For rows 18 and 20, and for row 21: does any workaround make a repeated status read in every pair? For row 2: which message forms double under VoiceOver with Chrome? For rows 5 and 6: may `022am` and `022an` be built? For rows 23 and 24, page I and the summary at load: what is heard? And for each reader fault: does it now meet `022af` decision 3's bar, and if not, what is missing?
- **Stands on:** [`022ak`](../specifications/022ak-a-probe-set-for-run-9s-rows.md), its "What to read" and its pages ([folder](2026-12-05-a-probe-set-for-run-9s-rows/)); [the ninth matrix run](2026-12-04-the-ninth-matrix-run.md), cited as *run 9's memo* (rows 2, 5, 6, 18, 20, 21, 23, 24); [Chromium's part in VoiceOver with Chrome](2026-12-04-chromiums-part-in-voiceover-with-chrome.md), cited as *the Chromium memo*; [the `019f` probe run](2026-12-05-the-019f-probe-run.md), cited as *the 019f probe memo*; [`019f`](../specifications/019f-an-error-summary-every-reader-reads-once.md) decisions 4 and 8 and its scope out; [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) decision 3; [`022as`](../specifications/022as-voiceovers-tests-recorded.md) (the clips); [the first speech verdicts](2026-11-16-the-first-speech-verdicts.md) §6 (guidepup's poll).
- **What it blocks:** `022am`, `022an` (both may now be built); `022ac` (it may not yet choose); `019f`'s build notes; a later `019f` follow-up for the summary at load; any `022af` line for rows 2, 18, 20, 21, 23 and 24.
- **Evidence beside it:** [`2026-12-05-the-022ak-probe-run/`](2026-12-05-the-022ak-probe-run/):
  - `phrases.txt`: every window of every run, by case and pair. `counts.txt`: the counts each question turns on, one cell per run.
  - `runs.txt`: the run's jobs, times, tallies and the harness's own events.
  - `clips.txt`: each VoiceOver run matched to its clip, with its windows' times in the clip. `panels.txt`: when VoiceOver's caption panel changed, in every VoiceOver window. `firsts.txt`: the first caption in the summary windows, matched to the `ref-*.png` frames.
  - `frames-*.png`: the caption-panel frames this memo cites, labelled.
  - The scripts that made them: `extract.py`, `phrases.py`, `counts.py`, `runs.py`, `clips.py`, `panel.py`, `panels.py`, `firsts.py`, `frames.py`.

## How to read this memo

- **READ:** the run's jobs, log and artifacts, fetched on 2026-12-05 with `gh run view 47527081539 --json jobs`, `--log` and `gh run download`, into a scratch folder outside the repository; or a file of this repository at `ab13ff4`; or guidepup 0.40.0 (pinned by `bun.lock`, line 152) in `node_modules`.
- **EXECUTED:** a count, table or frame made here by the scripts beside this memo, from those files. The frames were cut with the `ffmpeg` that `ffmpeg-static` 5.3.0 installs.
- **INFERRED:** our reasoning.
- **No screen reader ran here.** Every phrase is READ from the run, through guidepup's capture. Every caption is READ from `022as`'s clips, which show VoiceOver's caption panel. The clips carry no sound (EXECUTED: the audio track's peak is −91 dB).

**Terms.** As in `022ak`. A _pair_ is one reader with one browser: N-chr, N-ff, VO chr, VO wk. A _window_ is one named capture of phrases. A _run_ is one of a case's three repeats (r0, r1, r2). The _log_ is guidepup's phrase capture, as `phrases.json` and the `[probe 022ak]` line hold it. The _panel_ is VoiceOver's caption panel, at the foot of every clip. A _stale phrase_ is one the log puts in a window though VoiceOver said it before the window began. The _group phrase_ is VoiceOver's "There is a problem, and 1 more item, group", its summary of a focused, nameless root.

## The answer

| Question | Answer | Strength |
|---|---|---|
| Records, and lost runs | 336 records, 84 a pair. Every one `passed` with `error: null`. **None lost.** | EXECUTED |
| Rows 18, 20: does W1, W2 or W3 read a repeat in every pair? | **Not answered.** NVDA reads W0, W1, W2 and W3 in both browsers (24 of 24 runs). Under VoiceOver this page cannot show it: an identical repeat leaves no trace in the log or the panel (§2). The calibration W0 is unreadable, not failed | EXECUTED; §2's cause READ |
| Row 21, the spinner | **Row 18's case, no second cause.** VO chr is silent when the same label is written back (3 of 3) and says "Loading builds" (3 of 3). The panel agrees in all six | EXECUTED, clip-checked |
| Row 2, the five forms under VO chr | **Exactly the two-attribute forms double.** Links (by text and by `aria-label`) and the labelled button read twice; the button named by its text and plain text read once. As H4 predicts in 14 of 15 solo runs (the 15th lost its message) and 3 of 3 together | EXECUTED, clip-checked |
| Row 2 under VO wk | The labelled forms (link and button) double; the text-named link, the text-named button and text read once | EXECUTED |
| `?summary` | The same double pattern in both VoiceOver pairs, **plus the group phrase in all 6 VoiceOver clips** (the log shows it in 2). NVDA reads every message twice there, unlike the item | EXECUTED, clip-checked |
| Row 5: does J read whole everywhere? | **Yes, 12 of 12.** `?a` and `?b` say "Previouspage" under N-chr (6 of 6). `022am` may be built | EXECUTED |
| Row 6: does `?later` fail, `?before` fix? | **Yes and yes.** `?later` and `?atfocus` say "Deploy, button" under N-ff (6 of 6). `?before` speaks the tip in all four pairs (12 of 12). `022an` may be built | EXECUTED |
| Rows 23, 24, two regions | **Both causes are real.** In 4 of 6 VoiceOver runs VoiceOver showed only the error. In 2 of 6 it showed both, and the log lost the error | EXECUTED, clip-checked |
| Page I | **As `019f` predicts.** N-chr, N-ff and VO wk: the title, the message and each link once, insertion and second submit, 36 of 36 windows. VO chr: the title once, each message twice, no group phrase (12 of 12 by the clip), and one alert lost by VoiceOver itself | EXECUTED, clip-checked |
| The summary at load | A root described by its title (only while `announce` is false) **brings the title back under VoiceOver, once, and changes nothing under NVDA.** 24 of 24 runs | EXECUTED, clip-checked |
| `022af` lines | **None meets the bar yet.** Row 2 is closest (§5) | INFERRED |

## 1. The run

### 1.1 What ran

- **READ:** run `47527081539`, `matrix (probe 022ak)`, `workflow_dispatch` on `release/0.13.0`, head `4c70a36` ("Context: 022ak landed"), 2026-12-05 13:49:27 to 14:33:12 UTC (43.8 minutes). Conclusion `success`; `gate (probe): pass` (`runs.txt`).
- **READ:** `4c70a36` is an ancestor of `ab13ff4`, and `git diff 4c70a36 ab13ff4` over `tests/sr/`, the pages' folder, `matrix.yml` and the speech config is empty. So the set ran as `022ak` landed it, and still stands.
- **READ, jobs:** `build`, `report`, `gate` and all sixteen reader shards succeeded. `checks`, `browsers` and `perf` were skipped, as a probe run skips them.
- **READ, times:** NVDA test steps 9.6 to 10.7 minutes (28 runs a shard). VoiceOver test steps 12.2 to 15.9 minutes (17, 17, 17, 17, 16 runs). `022ak` expected VoiceOver's longest near 33 minutes; the real longest was 17.3 minutes, job time. The ten VoiceOver shards ran in two waves on five runners.

### 1.2 Records, and the lost-run rule

- **EXECUTED** (`extract.py`): the log holds **336** `[probe 022ak]` lines, **84** each for N-chr, N-ff, VO chr and VO wk. Every one has `status: "passed"` and `error: null`.
- **So, by `022ak`'s lost-run rule, no record is dropped and none is counted as lost.** Each of the 28 cases has three runs in every pair.
- **Why none was lost, INFERRED:** the fault that lost the `019f` probe's one run, `osascript ETIMEDOUT` at VoiceOver's start, came twice here, and `022aw` retried both to a start (§1.3). Without it, two VO wk runs would have been lost. No run timed out.

### 1.3 The harness's own events

**READ** (`runs.txt`, the `[sr]` lines). All five are under VO wk, and each run went on to pass with its windows:

- **`022aw` fired twice**, its first sightings in a run: "VoiceOver cannot be started ← … spawnSync /usr/bin/osascript ETIMEDOUT" before page I's second submit (shard 5) and `status-repeat?w3` (shard 3). Each retried once, after 5 s, and VoiceOver started. The records show a `start: retry` window.
- **`022ad` restarted VoiceOver three times:** `summary-at-load?cg` (shard 5) and `status-repeat?w3` (shards 4 and 1). Each was a 60 s stall in `navigateToWebContent()`, with "Keep holding Shift for VoiceOver Recovery mode" last said (`022aq`).
- **No `022ao` retry and no `022ai` setup retry** fired.
- **INFERRED:** three of the five events fell on `?w3`, one of each of its VO wk runs. Each struck before the case's first window, so the windows are unharmed. Its page differs from `?w1` only after load. A coincidence is the likelier reading.

## 2. What VoiceOver's log can and cannot show

Every VoiceOver phrase below was checked against the panel. Three findings change how this run, and every VoiceOver run, must be read.

### 2.1 How guidepup reads VoiceOver

- **READ** (`@guidepup/guidepup` 0.40.0, `lib/macOS/VoiceOver/VoiceOverClient.js:176–220`; `constants.js:4–10`): after an action, guidepup polls VoiceOver's "last phrase" every 50 ms. While fewer than 12.5 polls have passed, a phrase equal to the one before the capture is skipped. After that, the same phrase is logged as new. `clearSpokenPhraseLog()` (lines 82–88) keeps the last logged phrase as "the one before".
- **READ** (`tests/sr/sr.ts:615–680`): under VoiceOver a window is two captures, the action's and the wait's. The wait's first phrase is dropped when it repeats the action's last (`joinCaptures`).
- *The first speech verdicts* §6 found this rule logging one phrase twice. What follows is new.

### 2.2 Stale phrases: in the log, not said in the window

- **EXECUTED** (`panels.txt`): in all **60** VoiceOver `away` windows (pagination, tooltip, at load) the panel did not change. The log holds "You are currently on a main, inside of web content." in every one.
- **EXECUTED:** the same in all **12** spinner `before` windows.
- **EXECUTED:** in all **30** status `first` windows the panel changed once ("3 results"). The log holds VoiceOver's button hint first, then "3 results". The hint was said in the `before` window.
- **INFERRED:** VoiceOver said nothing new, and guidepup logged its old last phrase once the 12-poll skip ended. 102 windows hold a phrase VoiceOver did not say in them.

### 2.3 An identical repeat leaves no trace

- **INFERRED, from §2.1:** in the status `again` window, VoiceOver's last phrase is already "3 results". If VoiceOver says "3 results" again, the log holds "3 results". If it says nothing, guidepup logs the old "3 results" after 12 polls. The two log alike.
- **EXECUTED** (`panels.txt`, `frames-status.png`): the panel does not redraw when its words are unchanged. "3 results" to "4 results" (`?different`) moves only the digit, 268 pixels. In all 24 W0 to W3 `again` windows the panel held still. In all 6 `?different` ones it changed once.
- **So:** under VoiceOver, neither the log nor the clip can tell a repeated "3 results" from silence. The status page asks exactly that. §3.1 says what follows.

### 2.4 Phrases VoiceOver said and the log lost

- **EXECUTED** (`firsts.txt`, `frames-page-i.png`): on page I, the panel's first caption is "Error summary, group" in 21 windows (VO chr 12, VO wk 9). The log holds "Error summary group" in 2 of them.
- **EXECUTED** (`frames-alert-names.png`): on `alert-names?summary`, the group phrase is the first caption in all 6 VoiceOver windows. The log holds it in 2 (VO chr r1, r2), and in no VO wk window.
- **EXECUTED** (`frames-two-regions.png`): in two-regions VO chr r0 and VO wk r2 the panel shows the error, then the success. The log holds only the success.
- **INFERRED:** in each, a short phrase is followed within about 2 s by a longer one, and the log keeps the longer one. That is the shape of run 9's rows 7 to 17 (a focused element's name missing, the live phrase or hint logged). It is the first time a clip shows it. It makes the capture, not VoiceOver, the likelier cause of those rows. The mechanism inside guidepup is not READ.

## 3. Per page

Counts are in `counts.txt`; full phrases in `phrases.txt`. A cell per run, r0 r1 r2.

### 3.1 `status-repeat` (rows 18, 20)

**EXECUTED, the log:**

| Mode | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| W0 (Kuiper's `Status`) | "3 results" again, 3 of 3 | 3 of 3 | "3 results" (blind, §2.3) | blind |
| W1 `aria-relevant` with removals | 3 of 3 | 3 of 3 | blind | blind |
| W2 a trailing no-break space | 3 of 3 | 3 of 3 | blind | blind |
| W3 two regions, alternating | 3 of 3 | 3 of 3 | blind | blind |
| `?different` "4 results" | 3 of 3 | 3 of 3 | **3 of 3**, panel changed | **3 of 3**, panel changed |

- **EXECUTED:** NVDA reads the repeat in every mode, in both browsers (24 of 24). NVDA added no word for W1's removal and none for W2's no-break space.
- **EXECUTED:** under both VoiceOver pairs, every W0 to W3 `again` window logs "3 results", and the panel holds still (24 of 24).
- **INFERRED, what this does and does not show:**
  - The calibration is not met, and not failed. W0 under VO chr should miss the repeat (rows 18, 20). The page cannot show whether it did (§2.3).
  - No workaround is shown to read in every pair. None is shown to fail.
  - The item's tests could see it because something else was said between: S2 types a letter, which VoiceOver echoes ("i. desi"). The probe presses a silent button.
- **What would answer it:** the same page with a different phrase said between the two writes, outside the windows (for example, focus moves to a second button and back). Then a repeat is a new phrase to both the log and the panel. §6, `022be`.
- **For `022ac`:** it may not choose a workaround from this run. It waits for `022be`.

### 3.2 `spinner-label` (row 21)

| Mode | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| The same label, "Loading runs" | 1 1 1 | 1 1 1 | **0 0 0** | 1 1 1 |
| `?different`, "Loading builds" | 1 1 1 | 1 1 1 | **1 1 1** | 1 1 1 |

- **EXECUTED:** the calibration holds. VO chr's `after` window logs only the stale "You are currently on a main…" (§2.2), and its panel holds still in all three. With "Loading builds" the panel changes once and the log has it, 3 of 3.
- **EXECUTED:** VO wk's panel changes in all six. Here the log is not blind: the phrase before the window was the hint, not the label.
- **INFERRED: row 21 is row 18's case, with no second cause.** Chromium posts no change when the label is emptied (*the Chromium memo* §2.3). The test writes back what VoiceOver last heard from that region. VoiceOver reads a changed label.
- **INFERRED, the test's own words:** `spinner.sr.ts` is titled "speaks its label when it changes". Its comment says no page changes a spinner's label, so the test empties it and writes the same words back. That is a repeat, not a change. §6, `022bc`.

### 3.3 `alert-names` (row 2)

**EXECUTED, the `after` window.** A solo row counts the title, then its one form; the last two rows count the title, then forms 1 to 5. "×3" means all three runs alike; G, the group phrase in the log:

| Mode | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| `?only=1` link, text | 1/1 ×3 | 1/2 ×3 | **1/2 ×3** | 1/1 ×3 |
| `?only=2` link, `aria-label` | 1/1 ×3 | 1/2 ×3 | **1/2, 1/2, 1/0** | **1/2 ×3** |
| `?only=3` button, text | 1/1 ×3 | 1/2 ×3 | **1/1 ×3** | 1/1 ×3 |
| `?only=4` button, `aria-label` | 1/1 ×3 | 1/2 ×3 | **1/2 ×3** | **1/2 ×3** |
| `?only=5` plain text | **1/0 ×3** | 1/1 ×3 | 1/1 ×3 | 1/1 ×3 |
| all five | 1/1/1/1/1/0 ×3 | 1/2/2/2/2/1 ×3 | **1/2/2/1/2/1 ×3** | 1/1/2/1/2/1 ×3 |
| `?summary` | 2/2/2/2/2/1 ×3 | 2/3/3/3/3/2 ×3 | 1/2/2/1/0/0, then 2/2/2/1/2/1 G ×2 | 1/1/2/1/2/1 ×3 |

- **EXECUTED, VO chr: exactly H4's prediction** (*the Chromium memo* §3.5). Forms 1, 2 and 4 twice; forms 3 and 5 once. In every run where the message was heard (14 of 15 solo runs, 3 of 3 together).
- **Plainly:** under VoiceOver with Chrome, **a message doubles when its name sits in two places.** Every link doubles, named by its text or by `aria-label`. A button doubles only when named by `aria-label`. A button named by its text, and plain text, read once.
- **EXECUTED, the panel shows the double** (`frames-alert-names.png`): "Alpha message one Alpha message one • Bravo message two Bravo message two • Charlie message three • Delta message four Delta…". It is VoiceOver's own speech, not the capture's join.
- **EXECUTED, VO wk:** the labelled link and labelled button double (3 of 3 each); the text-named link reads once. *The Chromium memo* §3.3 READ that WebKit puts an `aria-label` in `AXDescription` and leaves a text-named link's empty.
- **INFERRED, so:** VoiceOver doubles a name exposed in both `AXTitle` and `AXDescription`, in either browser. Chromium differs from WebKit in one place: it fills `AXDescription` for a link named by its text (`ax_platform_node_cocoa.mm` 634–636, READ in *the Chromium memo* §3.1). Every error-summary link is that form.
- **The one miss, clip-checked:** VO chr `?only=2` r2. The panel showed "There is a problem • Bravo message two Bravo message two" for about 0.2 s, then "There is a problem" alone, for the rest of the window (EXECUTED). INFERRED: VoiceOver began the alert, then replaced it with the title alone. A lost message of run 9's row 4 kind, VoiceOver's own.
- **`?summary`** (the alert inside a focused nameless root, today's shape):
  - **EXECUTED, VoiceOver:** the double pattern is unchanged. The panel's first caption is the group phrase in all 6 VoiceOver runs, **VO wk included** (`firsts.txt`). The log has it in 2. In VO chr r0, VoiceOver's own caption stops at "Charlie message three": Delta and Echo were never said.
  - **INFERRED:** *the 019f probe memo* §2.2 counted no group phrase in 104 VO wk windows, from the log. This run shows the log loses it. Whether VO wk spoke it in that run is not known.
  - **EXECUTED, NVDA:** both pairs read the root's content as focus lands, then the alert. Each message twice under N-chr, three times under N-ff. The item does not do this (runs 7 to 12; the 019f page A said "section. alert. …"). INFERRED: the order of the focus and alert events differs on this page. It is not the item's shape under NVDA, and it does not bear on page I (§3.7).
- **EXECUTED, NVDA's forms:** N-ff reads every form twice except text (the list item's name, then the control: row 1's mechanism). N-chr drops plain text entirely ("list item, 1 of 1"). So plain text is no way around either.

### 3.4 `pagination-end-words` (row 5)

| Mode | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| `?a` Kuiper's | "Previouspage" ×3 | "Previous, page" ×3 | "Previous page" ×3 | ×3 |
| `?b` space outside the span | "Previouspage" ×3 | "Previous, page" ×3 | ×3 | ×3 |
| `?j` visible word hidden | **"Previous page" ×3** | **×3** | **×3** | **×3** |

- **EXECUTED:** the calibration holds (`?a` under N-chr, 3 of 3). `?b` fails the same way. **J reads "Previous page, button" whole in all four pairs, 12 of 12.**
- **EXECUTED:** VoiceOver's item text is "Previous page button" in all three modes.
- **Strong enough to build on:** yes. A fix known to read in every pair makes row 5 Kuiper's (`022af` decision 3, third test). `022am` may be built.

### 3.5 `tooltip-described` (row 6)

| Mode | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| `?before` | tip ×3 | **tip ×3** | tip ×3 | tip ×3 |
| `?atfocus` | tip ×3 | **"Deploy, button" ×3** | tip ×3 | tip ×3 |
| `?later` (Kuiper's timing) | tip ×3 | **"Deploy, button" ×3** | tip ×3 | tip ×3 |

- **EXECUTED:** `?later` reproduces row 6 under N-ff (3 of 3). `?atfocus` agrees with it, as `022ak` expected. **`?before` speaks "Deploy, button, Deploys main to production" under N-ff, and the tip in every pair: 12 of 12.**
- **INFERRED:** row 6's cause is the timing. N-ff does not speak a description added in the focus event's own task, by the handler or one microtask after.
- **Strong enough to build on:** yes. `022an` may be built. Its design question is §6's.

### 3.6 `two-regions` (rows 23, 24)

| Pair | The log, per run | The panel, per run |
|---|---|---|
| N-chr | both, 3 of 3 (error first twice) | — |
| N-ff | both, 3 of 3, and "alert, Error: …" again | — |
| VO chr | success; error; error | **error, then success**; error; error |
| VO wk | error; error; success | error; error; **error, then success** |

- **EXECUTED** (`panels.txt`, `frames-two-regions.png`): in **4 of 6** VoiceOver runs the panel showed only the error for the whole window, about 10 s. In **2 of 6** it showed the error, then the success about 2 s later, and the log lost the error.
- **INFERRED, both causes are real.** VoiceOver itself drops the polite message when an assertive one is written in the same task, in both browsers, most of the time. And when it says both, the capture can lose one (§2.4).
- **READ, the item is not this page:** the toaster writes the polite message first, lets the error interrupt it, then writes the polite message again 1000 ms later (`toast-queue.ts:496–535`, "The interruption may flush the polite message: write it again after"). The page has no rewrite.
- **INFERRED, a link to rows 18 and 20:** that rewrite is the same words into a region that was emptied. Under VO chr it is row 18's case. Not heard here.
- **EXECUTED, N-ff:** the error is said twice in every run, once as live text and once as "alert, …". S10 judges only L1, so it passes. Noted for the toaster's next review.

### 3.7 Page I, `i-described-named-root` (`019f`'s markup)

**EXECUTED, title/m1/m2/m3[/paragraph]:**

| Window | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| insertion | 1/1/1/1 ×3 | ×3 | 1/2/2/2 ×3 | 1/1/1/1 ×3 |
| insertion `?message` | 1/1/1/1/1 ×3 | ×3 | 1/2/2/2/1; **0/0/0/0/0**; 1/2/2/2/1 | 1/1/1/1/1 ×3 |
| second submit, first | 1/1/1/1 ×3 | ×3 | 1/2/2/2 ×3 | 1/1/1/1 ×3 |
| second submit, second | 1/1/1/1 ×3 | ×3 | 1/2/2/2 ×3 | 1/1/1/1 ×3 |

- **EXECUTED, NVDA:** "Error summary, grouping. alert, There is a problem. Enter a project name, link, same page. …", with the paragraph after the title in `?message`. Identical on the second submit. 24 of 24 windows. **The fixed ids hold: `019f`'s fallback is not needed.**
- **EXECUTED, VO wk:** the title, the paragraph and each link once, 12 of 12 windows. The panel shows "Error summary, group" first on the insertion and the first submit (9 of 9). On the second submit it shows the alert alone (3 of 3).
- **EXECUTED, VO chr:** the title once and each message twice, in 11 of 12 windows. **No group phrase in any:** the panel's first caption is "Error summary, group" in 12 of 12 (`firsts.txt`). The paragraph once.
- **EXECUTED, the one miss, clip-checked:** `?message` r1. The panel shows "Error summary, group", then "You are currently on a group." The alert was never shown. VoiceOver dropped it whole, title included.
- **INFERRED, against `019f`'s prediction** (its decision 7 table): every cell holds. VO chr's message double persists, as decision 8 says.
- **INFERRED, for `019f`'s build:**
  - Decision 8 never excuses a lost title. This run lost one in 1 of 12 VO chr windows. *The 019f probe memo* counted lost messages at 6 of 99. Run B may meet one.
  - Criterion 15 counts "Error summary group" phrases from the log. The log kept 2 of 21 that the panel showed. Count them from the clips.

### 3.8 `summary-at-load` (`019f` decision 4)

**EXECUTED, the `focus` window** (title/m1/m2[/paragraph]; N, "Error summary" said; G, the group phrase):

| Mode | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| `?a` today | "section, There is a problem, heading, level 2, list, Enter a project name, …" 1/1/1 ×3 | the same without "section" | "main There is a problem Enter a project name Enter the owner's email address group" 1/1/1 ×3 | "There is a problem, and 1 more item, group, main" 1/0/0 G ×3 |
| `?cg` `019f`'s root | "section, Error summary, grouping, There is a problem, …" 1/1/1 N ×3 | ×3 | **"main Error summary group" 0/0/0 N ×3** | **0/0/0 N ×3** |
| `?cg&describe-root` | as `?cg` ×3 | as `?cg` ×3 | **"main Error summary There is a problem group" 1/0/0 N ×3** | **×3** |
| `…&message` | as `?cg`, with the paragraph ×3 | ×3 | **"… Error summary There is a problem We could not create your project. Try again. group" 1/0/0/1 ×3** | **×3** |

- **EXECUTED:** `019f`'s named root costs VoiceOver the title at load in both browsers (6 of 6). That is decision 4's accepted cost, now heard.
- **EXECUTED: describing the root by its title, only while `announce` is false, restores it.** VoiceOver says "Error summary There is a problem group": the name, then the title once, in both browsers, 6 of 6. With a message, the title and the message once each, 6 of 6. The panel agrees (one caption, then the hint).
- **EXECUTED, NVDA:** the described root's phrase is word for word the plain `?cg` phrase. No second title. NVDA reads the content as focus lands, in every mode.
- **INFERRED, a correction:** `019f` decision 4 inferred that NVDA says "only 'section'" there today. It reads the title and the messages (`?a`, 6 of 6).
- **Not heard:** every NVDA `focus` window ends at "Enter the owner's email address", in every mode. What NVDA says after it, if anything, is not in the log.
- **Strong enough to build on:** yes, 24 of 24 runs, the same words every run. It is the later lane-I change `019f`'s Landing notes name (§6, `019h`).

## 4. Against `022af` decision 3

`022af` is not built. No reader line can land before it. Each row below says what it has and what it lacks.

| Row | 1. Conforms | 2. One strong piece | 3. No way around | Mark |
|---|---|---|---|---|
| 5 | yes | — | **a way around is known** (J, 12 of 12) | **Kuiper's:** `022am` |
| 6 | yes | — | **known** (`?before`, 12 of 12) | **Kuiper's:** `022an` |
| 18, 20 | `Status` conforms; axe on it still to show | **yes:** Chromium's source and tracker 470127832, accepted (*the Chromium memo* §2.3, §2.6) | **open:** W1 to W3 unheard under VoiceOver (§3.1) | no line yet; `022be` first |
| 21 | the spinner conforms | the same as 18 | the same as 18; and the test asks for a repeat (§3.2) | no line; `022bc` makes it a test fix |
| 2 | the GOV.UK shape; axe on `019f`'s item to show | **not yet** (below) | open on one ruling (below) | no line yet |
| 23, 24 | the toaster conforms | none | not probed with the item's rewrite (§3.6) | no line; partly the capture's, which is Kuiper's |

**Row 2, closer than before:**

- **The probe now isolates it.** H4 holds exactly under VO chr, form by form, and the panel shows the double in VoiceOver's own caption (§3.3). Under `022af` a VoiceOver probe still only supports.
- **The strong piece, missing one of:** (a) the change review reading Chromium's lines (`ax_platform_node_cocoa.mm` 634–636 and `accessibilityTitle`, since `c96f02a2`), now isolated by this probe, as "the lines that produce the behaviour" (*the Chromium memo* §3.6); or (b) Chromium's maintainers confirming draft B, which the owner files.
- **A risk to the tracker route, INFERRED:** VO wk doubles the labelled forms too (§3.3). So VoiceOver speaks a name given in both attributes, in either browser. Chromium may answer that exposing both is intended (`c96f02a2`'s message says it is). By `022af` decision 3, a culprit that calls it intended is not the culprit, and Kuiper must meet it. Route (a) carries the same question for the reviewer: the lines fill `AXDescription` for a text-named link, as WebKit does not, and their own comment (670–671) says "never both".
- **The third test turns on one ruling.** A button named by its text reads once in VO chr, VO wk and N-chr; N-ff doubles it through the list item, which `019f`'s description fixes (*the 019f probe memo* §2.1). So a summary of buttons with `019f`'s markup would likely read once everywhere (INFERRED; not heard as a page). Whether it counts as "a conforming way around" is the design lead's (roadmap §6 Q12). §6 recommends it does not.
- **Draft B can now be completed.** Its "Actual" line: "Inside the alert, a link named by its text, a link named by aria-label, and a button named by aria-label are each spoken twice ('Alpha message one Alpha message one'). A button named by its text, and plain text, once. Under Safari, the two aria-label forms are also spoken twice; the link named by its text once." The last sentence is new, and it is the one Chromium will weigh.

**What is a reader fault here and what is not:** the stale and lost phrases of §2 are the harness's. By `022af` decision 3 the harness is never the culprit. They are Kuiper's to fix in lane E.

## 5. What is strong enough to build on

Every claim here held in every run of its case, and the panel agrees where VoiceOver spoke.

1. **Pagination J** reads "Previous page" whole in all four pairs; Kuiper's markup does not under N-chr. `022am`.
2. **A tooltip's description present before focus** is spoken in all four pairs; added in the focus task, N-ff drops it. `022an`.
3. **Row 21 has one cause:** a changed label is read under VO chr; the same label is not.
4. **Row 2's double follows a name in two attributes**, form by form, in VoiceOver's own caption.
5. **Page I is `019f`'s markup heard whole:** once in three pairs, VO chr's message double only, no group phrase. The fixed ids hold.
6. **A root described while `announce` is false** gives VoiceOver the title once and NVDA nothing new.
7. **The log has stale and lost phrases under VoiceOver**, both clip-checked (§2).

**Not strong enough:** any status workaround (§3.1); rows 23 and 24's split for the item (§3.6); every NVDA claim as `022af` evidence, since no NVDA log was kept (`022af`'s channel is not built).

## 6. Recommended next changes

IDs checked at `ab13ff4`: no specification, roadmap row, test or branch uses `022be` to `022bd` or `019h`. `019g` is avoided (`sr-probe.test.ts` uses it as an unknown set's name). None is written. Each waits for the design lead's ranking. Each ruling below is the design lead's (roadmap §6 Q12).

1. **`022am` pagination's end words read whole** (existing row). Small change, lane I. Build variant J for both end words, Previous and Next: the visible word `aria-hidden`, the whole name in the hidden span (`pagination.svelte:193–195` builds both from `s.previous`, `s.next` and `s.endSuffix`). Its check: P3 under N-chr, failing first. *Recommended ruling:* build it now; row 5 is Kuiper's.
2. **`022an` the tooltip described before focus** (existing row). Small change, lane I. The trigger names a description node that exists before focus. *Recommended ruling:* small change while the trigger's `aria-describedby` names exactly one node, open or closed. N-chr and VoiceOver already speak the tip at focus (`?later`), so two descriptions would double it. If bits-ui's own attribute cannot be kept to one node, stop and write a specification.
3. **`022be` the status, two-regions and spinner probes, re-heard** (new). Small change, lane E: `022ak`'s set widened, no interface. Status: between the two Saves, outside every window, focus moves to a second button and back, so VoiceOver says other words before the repeat. A repeat is then a new phrase to the log and the panel (§2.3). Two regions: a `?rewrite` mode, the polite text written again 1000 ms after an empty, as the toaster does. Spinner: an `?insert` mode, the labelled region inserted with its label, the item's own path (*the Chromium memo* §2.8). Then dispatch it. *Recommended ruling:* build it before `022ac` chooses; `022ac` waits.
4. **`022bb` VoiceOver's capture: stale and lost phrases** (new). Research, lane E. Read guidepup's poll against the clips of a push run's failing VoiceOver tests: rows 7 to 17, 23 and 24, and the summary tests' group phrase. Say which rows are the capture's (Kuiper's, lane E) and what harness change fixes it. *Recommended ruling, on one open choice:* the caption clip counts as VoiceOver's second channel in `022af` decision 3, for a phrase that differs from the caption before it. Its limit: an identical repeat leaves no trace. The culprit rule stays: a VoiceOver line still names Chromium or WebKit, or rests on a confirmed tracker issue. *Why:* the clip is the record `022af` asks for, "of the same moment that does not pass through guidepup's capture", and this run shows the capture is wrong both ways. It amends `022af` before its build.
5. **`022bc` the spinner's speech test writes a changed label** (new). Small change, lane E, one test. `spinner.sr.ts` writes "Loading builds" where it writes "Loading runs" back, as its title says. Its check: the VO chr attempt passes, and NVDA and VO wk still do. *Recommended ruling:* yes. Row 21 closes as the suite's. The repeat case stays with S2 and S4, rows 18 and 20.
6. **`019h` the summary at load says its title** (new). Small change, lane I, after `019f`'s second landing. While `announce` is false, the root has `aria-describedby` naming the title, and the message when there is one. No new prop. Its check: an e2e check of the attribute in both states, and a speech test of the summary at load focused, seen failing under VoiceOver on `019f`'s tree. *Recommended ruling:* build it; it removes `019f` decision 4's accepted cost (§3.8).
7. **`022bd` N-ff speaks the toaster's alert twice** (new). Research, no lane. Read run 12's toast S2 and S10 phrases under N-ff. If the error is said twice there too, the toaster's assertive announcer has a row-1-like double that no rule judges. *Recommended ruling:* rank it below the others; no test fails on it today.

**For `019f`'s builder, no new ID:** count "Error summary group" and the group phrase from the clips, not the log (§2.4). Expect VoiceOver to drop a whole alert about once in twelve VO chr windows (§3.7); decision 8 does not excuse it.

**Rulings this memo recommends, in one place:**

- **A summary of buttons is not a conforming way around row 2.** *Why:* the summary's entries go to places in the page, which is a link's job (`019`; GOV.UK's pattern), and a person hears "button" and must use Space or Enter as for an action. Also, the double is not the summary's: under VO chr every link anywhere doubles (§3.3). Under this ruling, row 2 meets the third test.
- **The caption clip is VoiceOver's second channel**, with the limit above (item 4).
- **Row 2's line names `chromium`**, once a strong piece exists; draft B, completed as §4 says, goes to the owner to file, with VO wk's labelled-form double stated in it.
- **No `022af` line is proposed now.** `022af` is not built, and no row has all three tests.

## 7. What this memo did not see

- **Any repeat under VoiceOver.** The status page cannot show it (§2.3).
- **NVDA's own log.** `022af`'s channel is not built. NVDA's phrases are guidepup's capture.
- **VoiceOver's sound.** The clips are silent. A caption is taken as speech; VoiceOver may cut a caption's speech short, as `?only=2` r2 suggests.
- **The panel between frames.** A caption shown for less than one frame (33 ms) would be missed. None was looked for.
- **Why guidepup loses a short phrase before a long one** (§2.4). Its code was read only for the skip rule.
- **The item's own two regions**, with the toaster's rewrite, and S8's route title.
- **A summary of buttons inside `019f`'s markup**, as a page.
- **axe on any page of this set.** A candidate a later change takes must show it.
- **WebKit's tree** for the `alert-names` forms. READ at WebKit `main` in *the Chromium memo*, not at the run's build.
- **The benchmark scorecard.** It is re-run when a specification lands, not for a memo (`AGENTS.md`).
