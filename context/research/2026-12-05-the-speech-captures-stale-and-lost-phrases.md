# The speech capture's stale and lost phrases

- **Status:** complete.
- **Date:** 2026-12-05
- **Author:** a researcher
- **Question:** The `022ak` probe run found VoiceOver's log holding 102 stale-phrase windows and losing "Error summary, group" in 19 of 21 windows whose clips show it said. (1) Exactly how does the capture lose and keep phrases, from guidepup's pinned source and `tests/sr/`, tied to clips? (2) Which of run 9's rows 7 to 17, and which of the latest push runs' failures, are the capture's, and not the reader's or Kuiper's? (3) How could the capture be fixed, ranked by cost, risk and what each fix would prove? (4) What lane-E change comes next, with its ID, kind and checks?
- **Stands on:** [the `022ak` probe run](2026-12-05-the-022ak-probe-run.md), cited as *the probe memo* (§2, §10's evidence folder); [VoiceOver's tests recorded](2026-12-04-voiceovers-tests-recorded.md), cited as *the recording memo* (§3, §4); [the ninth matrix run](2026-12-04-the-ninth-matrix-run.md), cited as *run 9's memo* (§3.2, §4.6, §4.10); [`022as`](../specifications/022as-voiceovers-tests-recorded.md) (the clips, `recording.json`); [`022q`](../specifications/022q-the-speech-suites-own-faults.md) decision 7 (two captures under VoiceOver); [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) decision 3; roadmap row `022bb` and §6 Q12.
- **What it shapes:** `022af` decision 3, amended in this commit (§5); a new lane-E change, `022bf` (§6); the triage of run 9's rows 3, 7–17, 18, 23 and 24; `019f`'s count of the group phrase; `022ac`.
- **Evidence beside it:** [`2026-12-05-the-speech-captures-stale-and-lost-phrases/`](2026-12-05-the-speech-captures-stale-and-lost-phrases/):
  - `failing.txt`: every failed and flaky test of the two push runs, per job.
  - `verdicts.txt`: one line per kept VoiceOver attempt: each fault's text, read against the clip.
  - `captions.txt`: the judged windows in full: every caption, its time and its text, beside the log.
  - `ahead.txt`: when guidepup must have read each phrase, against when the panel showed it (§2.1).
  - `group-phrase.txt`: the group phrase in the summary tests, captioned and logged (§3.3).
  - `reads.txt`: the cost of one `osascript` process a read, against one long-lived process.
  - `frames-*.png`: labelled sheets of the caption panel, cut from the clips.
  - The scripts that made them: `attempts.py`, `timeline.py`, `ocr.m`, `judge.py`, `ahead.py`, `group.py`, `sheet.py`, `sheets.sh`, `summ.py`, `all.sh`, `rate.js`, `rate.py`.

## How to read this memo

- **READ:** `@guidepup/guidepup` 0.40.0, as `bun.lock` pins it, installed here with `bun install --frozen-lockfile`; a file of this repository at `b16e3a0`; a run's jobs, logs and artifacts, fetched on 2026-12-05 with `gh run view --log-failed` and `gh run download`, into a scratch folder outside the repository; or a named memo.
- **EXECUTED:** made here by the scripts beside this memo, from those files, on an M1 Pro (10 cores) with macOS 26.5.2. Frames were cut with the `ffmpeg` that `ffmpeg-static` 5.3.0 installs (SHA-256 `a90e3db6…`, as `matrix.yml:236` pins it). Captions were read with macOS Vision's text recognition, through `ocr.m`, compiled here with the system's `clang`.
- **INFERRED:** our reasoning.
- **No screen reader ran here.** Every phrase is READ from a run's `phrases.json`. Every caption is READ from `022as`'s clips, by OCR, and checked by eye on the sheets. The clips are silent (*the probe memo*, "How to read this memo").

**The runs.**

- **Push run 47485634546**, on `802bb14`, 2026-12-05 05:47–08:06 UTC. The latest push run of `release/0.13.0` that finished every job. `022as` calls it the comparison run. Here: *the full run*.
- **Push run 47527873694**, on `ab13ff4`, 2026-12-05 13:58–15:07 UTC. The latest completed push run. It was cancelled by the next push, after VO chr shard 1 and VO wk shards 1, 3, 4 and 5 finished. Here: *the last run*.
- **In the evidence files** the full run is `r15` and the last run `r16`; `chr` and `web` are VO chr and VO wk; `r0` to `r2` are an attempt and its retries.
- **READ, `git diff d6af0d4 802bb14`:** the speech tests and the items rows 7 to 17 judge are unchanged since run 9. `listen()` and `capture()` in `tests/sr/sr.ts` are unchanged too. So these runs repeat run 9's tests, and their clips stand in for run 9's, whose artifacts expired (*run 9's memo*, "What was read").
- **READ, `022as`'s landing notes:** the same commit run with recording off failed within two tests of the recorded run in every pair. So the recording does not cause what follows.

**Terms.**

- A _pair_, a _window_ and the _log_ are as in *the probe memo*. The _panel_ is VoiceOver's caption panel. A _caption_ is one text the panel shows and holds for at least 3 frames (100 ms).
- The _slot_ is VoiceOver's AppleScript property `content of last phrase`, "the last phrase VoiceOver output" (READ, `VoiceOver.sdef:33`). guidepup reads nothing else.
- A _capture fault_ is a fault in guidepup's reading or our harness's joining. By `022af` decision 3 it is Kuiper's, in lane E.
- **CAPTURE**: a fault's text is in a caption inside the window, and not in the log. **UNSAID**: no caption in the window holds it. **BOTH**: the caption and the log both hold it, so the fault is no loss (a double, for example).

## The answer

| Question | Answer | Strength |
|---|---|---|
| The main cause of loss | **The slot runs ahead of the speech.** It holds the newest phrase VoiceOver has queued, while the panel still shows the one being spoken. When two phrases are queued together, the first is in the slot for milliseconds, though it is spoken for seconds | INFERRED from EXECUTED caption times and the READ loop; 21 of 21 bounded windows (§2.1) |
| Three more ways to lose | The word-count sleep after a logged phrase; polling only after the action; one `osascript` process a read, 0.1–0.2 s each on the runner | READ; costs EXECUTED or INFERRED (§2.1) |
| How phrases go stale | The "previous phrase" is the last log *entry*, a whole capture joined, so it rarely equals the slot: an unchanged slot is logged at the first poll. Where it does equal, the skip ends after 13 polls and the old phrase is logged anyway | READ; 12 windows in the push runs, clip-checked (§2.2) |
| Run 9's rows 7–17 | **Capture: rows 9, 10, 11, 12, 15** (every failing attempt, both runs). **Not capture: rows 7, 8, 14:** VoiceOver never captioned the name. Row 13: no clip, likely capture by its shape. Rows 16, 17: passed, no clip | EXECUTED, clip-checked (§3.1) |
| The latest push runs | 39 failing attempts are CAPTURE: P2, P3, the composer, VO wk's S8 and S2, and S10 where VoiceOver said both toasts. The summary doubles (row 2), the skip links, S3, page-states, the spinner, VO chr's S2 and S8 are not | EXECUTED (§3.2) |
| Rows 3 and 18, newly settled | Row 3's "title twice" is VoiceOver's every time: the group phrase is captioned in 18 of 18 summary windows and logged in 5. Row 18: VO chr never captions the repeated "3 results" (3 of 3), a phrase that differs from the caption before it | EXECUTED (§3.3) |
| The fix, ranked | **1. Captions read from the clips** (OCR), judging presence. 2. The panel's text through the accessibility API, if VoiceOver exposes it: a one-line diagnostic first. 3. A long-running poller: cheap, but it cannot fix the main cause. 4. Changing the windows: no | INFERRED, from EXECUTED costs (§4) |
| `022af` | Amended in this commit, as the design lead ruled: the caption clip is VoiceOver's second channel, for a phrase that differs from the caption before it (§5) | — |
| Next | **`022bf` VoiceOver's captions read from its clips**, a specification in lane E, in two landings (§6) | INFERRED |

## 1. How the capture works

### 1.1 guidepup's loop

**READ** (`lib/macOS/VoiceOver/VoiceOverClient.js`, `constants.js`, `lastSpokenPhrase.js`, `runAppleScript.js`):

- **After the action, not during.** `#processQueue` awaits the action (`:131`). Only then do the polls start (`:137–140`).
- **The first read waits 50 ms** (`:179`).
- **The "previous phrase"** is the last entry of the log, or the one kept by `clearSpokenPhraseLog()` (`:180`, `:82–88`). An entry is a whole capture's phrases, joined by ". " (`:235`).
- **Each read is a new process.** `execFile("/usr/bin/osascript")` runs `return content of last phrase` inside `with transaction` (`runAppleScript.js`, `lastSpokenPhrase.js`), up to three tries.
- **The rules of each read** (`:196–220`):
  - an empty read waits 50 ms;
  - a read equal to the previous phrase, while `pollCount < 12.5` (so polls 0 to 12), waits 50 ms and logs nothing;
  - a read equal to the last phrase logged in this capture counts as stable, and waits 50 ms;
  - **anything else is logged as new**, and the next read waits `words / 7.5` seconds plus 50 ms.
- **The end:** 25 stable reads in a row, or 100 reads (`constants.js`).

### 1.2 Our harness

**READ** (`tests/sr/sr.ts:690–760`, `tests/sr/rules.ts:131–149`):

- Under VoiceOver a window is two captures (`022q` decision 7): the action's, then the wait's. The wait capture first waits out the rest of the 6 s window, then polls.
- Each window starts with `clearSpokenPhraseLog()`, so its first previous phrase is the last entry of the window before.
- `joinCaptures` drops the wait capture's first phrase when it repeats the end of the action capture's last entry.

### 1.3 NVDA is not polled

- **READ** (`lib/windows/NVDA/NVDAClient.js:92–117`, `:234–258`): guidepup holds a socket to NVDA's add-on and logs each `speak` event as it comes.
- **INFERRED:** nothing below applies to NVDA. The NVDA failures of the push runs (rows 1, 5 and 6, and N-chr's P2) are outside this memo.

## 2. The mechanisms

### 2.1 Loss

**L1. The slot runs ahead of the speech.**

- **What:** VoiceOver puts each phrase in the slot when it queues it, not when it speaks it. Two phrases queued in one moment, a focus move's name and a live region's text for example, leave only the second in the slot. The panel shows the first while VoiceOver speaks it, then the second.
- **EXECUTED, the bound** (`ahead.py`, `ahead.txt`). guidepup ends a capture only after 25 reads that see nothing new, and each read costs at least 50 ms plus one `osascript` launch. So the action capture's last phrase was logged no later than:
  - *the time the wait capture's first phrase was captioned*, minus 25 reads, minus the sleep after that last phrase.
  - If the last phrase's own caption comes later than that, guidepup read it from the slot before the panel showed it.
- **EXECUTED, the result:** in all 21 bounded windows of the composer's Stop test and P2, both pairs and both runs, guidepup logged "Stopped" or "Page 12 of 12" **0.78 to 1.15 s before the panel showed it**. The bound assumes a read of 105 ms: 50 ms plus the fastest bare `osascript` launch measured here (55 ms; `reads.txt` measures 61–183 ms today). At 75 ms a read, faster than any launch measured, all 21 still hold (`ahead.txt`).
- **The composer, worked** (the full run, VO chr r0, `frames-composer.png`):
  - Enter on Stop. The item sets its status to "Stopped" and focuses the text area in one task (`composer.svelte:103–108`, READ).
  - The panel shows "Send message, button" at 0.33 s, then "Message Enter to send. Shift Enter for a new line., text entry area" at 0.43 s, held **5 s**. Then "Stopped" at 5.47 s, and the hint at 7.13 s.
  - The log: "Stopped" in the action capture, the hint in the wait capture. Nothing else.
  - By the bound, "Stopped" was logged by 4.32 s, over a second before it was captioned. The text area's name was never in the slot when guidepup read it.
- **The other readings fail, INFERRED:**
  - *The slot follows the speech:* then the name held the slot for about 5 s, and guidepup, reading every 0.1–0.2 s and not asleep (it had logged nothing yet), would have logged it.
  - *Reads blocked while VoiceOver speaks:* then the reads resume when the name's speech ends, about 2 s in, and find the name.
  - Only a slot that already held "Stopped" fits the log.
- **The probe run's losses have the same shape** (READ, *the probe memo* §2.4): on page I the focus phrase "Error summary, group" and the alert are queued in one task, and the log kept the group phrase in 2 of 21 windows the panel showed it.
- **INFERRED, what follows for the fixes:** no poller of the slot, however fast, can catch a phrase replaced in the same moment. Only a record of what is spoken can.

**L2. The sleep after a logged phrase.**

- **READ** (`:213–217`): after logging a phrase, guidepup does not read for `words / 7.5` seconds. A 14-word hint means 1.9 s blind. *The recording memo* §3.1 found VoiceOver speaking faster than that, at a 90% rate.
- **INFERRED:** any phrase queued and replaced inside the sleep is lost. A stale phrase logged at the first read (§2.2) starts such a sleep.
- **EXECUTED, not separable here:** in S10 (VO chr r0) the error was captioned for 2.1 s and lost. L1 (the toaster writes the polite text again 1000 ms after the error, READ in *the probe memo* §3.6) and L2 both fit.

**L3. Polling only after the action, and a gap.**

- **READ:** nothing is read while the action runs. Our wait capture first waits out the window, then reads (§1.2). Between the action capture's end and the 6 s mark nothing is read.
- **INFERRED:** a phrase queued and replaced in that gap is lost. In P2 the action capture ended before the hint was captioned (5.2–6.7 s), so the gap to 6 s was short or none. No loss in these runs is shown to be this one.

**L4. One process a read.**

- **EXECUTED** (`reads.txt`, Finder, this machine): one `osascript` process a read took 148–418 ms (medians 207 and 295 ms) for a read with one Apple event, and 61–183 ms for the launch alone. One long-lived JXA process took 17.0–17.4 ms a read.
- **INFERRED from EXECUTED times:** on the runner a read takes about 0.10–0.17 s. In the full run's six P2 windows, the window's end, minus the later of the hint's caption and the 6 s mark, minus the hint's sleep, over 25 reads, gives 0.096–0.165 s a read.
- **INFERRED:** this widens L1 and L2: a phrase held for under about 0.2 s can fall between two reads.

### 2.2 Staleness

**S1. The previous phrase is a whole entry.**

- **READ** (§1.1): the skip compares one read, a single phrase, with the last entry, often several phrases joined. They differ, so an unchanged slot is logged at the first read as new.
- **EXECUTED** (`frames-stale.png`, `captions.txt`): S3 under VO wk, 6 of 6 windows in both runs. The window before ends "s. 3 results. des. You are currently on a text field. To enter text in this field, type." The after window logs "You are currently on a text field. …". The panel never changes in the window. The same in S4's second window under VO chr, 3 of 3.

**S2. The skip ends after 13 reads.**

- **READ:** when the slot does equal the previous entry, it is skipped only while `pollCount < 12.5`. At read 13 it is logged as new, since nothing is logged yet in this capture to be stable against.
- **EXECUTED:** the spinner under VO chr, 3 of 3. The before window logs "You are currently on a main, inside of web content.", one phrase; so does the after window; the panel never changes.
- **READ, *the probe memo* §2.2:** the 102 stale windows of the probe run are S1 and S2.

**S3. An identical repeat is silence.**

- **READ, *the probe memo* §2.3:** a repeat of the slot's own text logs as the slot unchanged. The panel does not redraw unchanged words either. So neither record can hear it.

**What staleness costs, INFERRED:** a stale phrase can satisfy a rule that VoiceOver did not meet (a "spoken" check passing on old words), and it starts L2's sleep. In these runs no stale phrase made a test pass. Each stale window above failed on its own fault.

## 3. Which faults are the capture's

### 3.1 Run 9's rows 7 to 17

| Row | Test | Pair | The clips | Verdict |
|---|---|---|---|---|
| 7 | app-shell, the skip link | VO chr, VO wk | "main", then "You are currently on a heading level 1." No "Projects", 12 of 12 attempts (`frames-skip-links.png`) | **Not capture.** VoiceOver never said the heading's name |
| 8 | marketing-bar, the skip link | VO chr, VO wk | The same, no "Marketing bar", 6 of 6 | **Not capture** |
| 9 | pagination P2 | VO chr | "Page 12, current page, button, list 6 items" held about 3 s, then "Page 12 of 12"; the log has only the second, 3 of 3 (`frames-p2.png`) | **Capture** (L1) |
| 10 | composer, Stop | VO wk | The text area's name held 5 s; logged in 0 of 6 | **Capture** (L1) |
| 11 | pagination P2 | VO wk | As row 9, 6 of 6 | **Capture** (L1) |
| 12 | pagination P3 | VO wk | "Previous page, button" held about 1.5 s, then the status. Lost in 5 of 5 failing attempts; the passing retry logged it (`frames-p3.png`) | **Capture** (L1) |
| 13 | pagination P3 | VO chr | Passed first time in the full run; no clip kept | Likely capture, by row 12's shape; not shown |
| 14 | search-field S3, Clear | VO wk | The panel never changes, 6 of 6. The log's one phrase is stale (S1). VoiceOver's item text was the field in both windows | **Not capture loss.** VoiceOver said nothing. INFERRED: its cursor never left the field, since Clear was focused by script outside a window |
| 15 | composer, Stop | VO chr | As row 10, 6 of 6 | **Capture** (L1) |
| 16 | settings, the link to Name | VO chr | Passed in both runs; no clip | No evidence |
| 17 | toast S6, Escape | VO wk | Passed in both runs; no clip | No evidence |

**INFERRED, so:** rows 9, 10, 11, 12 and 15 are Kuiper's, in lane E. Row 13 likely joins them. Rows 7 and 8 are open again between VoiceOver and Kuiper's skip-link design: VoiceOver says the landmark, not the heading. Row 14 is the test's, by its shape.

### 3.2 The latest push runs

Every VoiceOver failure of the full run, with the last run where it repeats (`verdicts.txt`):

| Test | VO chr | VO wk | Verdict |
|---|---|---|---|
| P2; P3; composer | CAPTURE 3/3; passed; CAPTURE 3/3 (+3/3) | CAPTURE 3/3 (+3/3); CAPTURE 2/2 (+3/3); CAPTURE 3/3 (+3/3) | Capture |
| toast S8 | UNSAID 3/3: "Route, web content", then the hint; the toast never captioned | CAPTURE 3/3 (+3/3): "Route", then the toast; the log has only the toast | VO wk capture; VO chr not |
| toast S10 | CAPTURE 2, UNSAID 1 | CAPTURE 1, UNSAID 2 (+2 and 1) | Both causes, as *the probe memo* §3.6 found: when VoiceOver said both, the log lost one (5 of 9); otherwise VoiceOver dropped one (4 of 9) |
| search-field S2 | UNSAID 3/3 (§3.3) | passed (+CAPTURE 2/2: "3 results" held 0.13–0.17 s, `frames-short.png`) | VO wk capture; VO chr not |
| the four summary tests (row 2) | BOTH in 13 of 15 attempts: the panel shows each message twice. UNSAID in 2: the panel shows the title alone, so VoiceOver dropped the messages (row 4) | — | Not capture |
| skip links; S3 | UNSAID | UNSAID | Not capture (§3.1) |
| page-states (row 22) | UNSAID: "Projects, web content", then the hint | UNSAID | Not capture: the test's page load (`022aj`, `022au`) |
| spinner (row 21) | UNSAID, log stale (S2) | — | Not capture: the same label written back (`022bc`) |
| toast S4 (row 20) | The panel still; log stale (S1) | — | Unreadable: an identical repeat (S3) |
| chart (row 25) | — | not read | Not read here |
| tag T3; alert-dialog | "VoiceOver cannot be started" (`osascript ETIMEDOUT`), then passed | the same | Not capture: the start (`022aw`'s kind) |

**EXECUTED, in all:** 39 failing attempts are CAPTURE, 20 in the full run and 19 in the last. Of the tests that fail in every attempt, P2 (both pairs), P3 (VO wk), the composer (both pairs) and S8 (VO wk) fail only through the capture.

### 3.3 What the clips settle beyond rows 7 to 17

- **Row 3, the title twice: VoiceOver's, every time.** EXECUTED (`group-phrase.txt`): in the full run's 18 VO chr summary windows, "There is a problem, and 1 more item, group" is captioned in 18 and logged in 5. L3 sees "There is a problem" twice only when the log keeps it. So the row's flake is the capture's; the double is VoiceOver's on today's markup. `019f`'s named root removes the group phrase (*the probe memo* §3.7).
- **Row 18, the repeated count: the clip can hear it.** EXECUTED: in S2's second window under VO chr the panel shows "i", then "desi", and never "3 results" (3 of 3). The caption before the window was the text field's hint, not "3 results". So this repeat differs from the caption before it, and the clip shows VoiceOver did not say it. That is the case `022af`'s amended channel counts (§5). Under VO wk the panel showed it (last run, 2 of 2) and the capture lost it.
- **Row 24's split, per attempt,** as §3.2 shows.
- **`019f`'s count of the group phrase** must come from the clips, as *the probe memo* §3.7 said. These runs agree: 5 of 18 logged.

## 4. The fix options, ranked

| Rank | Option | Fixes | Cost | Risk | What it proves |
|---|---|---|---|---|---|
| **1** | **Captions read from the clips** (OCR of the panel band, per window) | L1–L4 and S1–S2, for any phrase captioned 100 ms or more. Not S3 | Small. EXECUTED here: `timeline.py` and `ocr.m` read 104 attempts, 748 captions, at about 0.05 s a caption on this machine. Own code; `ffmpeg-static` is already pinned; Vision and `clang` come with macOS | Misreads, in the full run: 11 of 63 captions holding "problem" were read "problern"; one-letter echoes read blank (10). The panel's three lines cut long hints (3 captions). A caption shorter than its speech may be cut speech: the clips are silent | What VoiceOver output, from VoiceOver's own panel, outside guidepup. A capture fault becomes a mechanical finding. It is the `022af` channel (§5) |
| 2 | **The panel's text through the accessibility API** (System Events, or an `AXObserver` on its value) | All of option 1's, live and as text, with no OCR, if VoiceOver exposes the panel | Unknown until one System Events read runs on a runner. Then a small observer helper of our own: a specification | **Unknown** whether VoiceOver exposes its own panel (*the recording memo* §3.2). May truncate as the panel does | The same as option 1, as text, at every change |
| 3 | **A long-running poller** (one JXA process reading the slot every ~20 ms) | L2, L3, L4; S1 and S2, if it logs changes only | Small: own script. EXECUTED: 17 ms a read against 61–418 ms | **Cannot fix L1**, the main cause: the slot already holds the later phrase. Its Apple events compete with guidepup's and VoiceOver's own work | A finer sample of the same slot. Still through VoiceOver's last phrase, so no second channel |
| 4 | **Changing the windows** (polling before the action; shorter windows; judging VoiceOver's item text) | L3 only; S1 only by comparing single phrases | Small | Item text is where the cursor is, not what was said (`022q` decision 8). Splitting a focus move from its status changes the item's behaviour, which users meet as built | Nothing new |

**Why this order, INFERRED:**

- Option 1 works today on every kept clip. It is shown here on two push runs.
- Option 2 could replace it, cheaper to run and exact, but nobody knows if it can attach. Its diagnostic costs one read, so it rides with option 1.
- Option 3 is cheap. But the losses that fail tests in these runs are L1's, and L1 is in the slot itself.
- Option 4 hides the fault rather than reading what was said.

## 5. The caption clip as `022af`'s second channel

**The ruling** (the design lead, 2026-12-05, roadmap row `022bb` and §6 Q12): the caption clip counts as VoiceOver's second channel in `022af` decision 3, for phrases that differ from the previous caption.

**What a clip must show to count**, as amended into `022af` decision 3 in this commit:

- **The clip and its times.** `022as`'s `voiceover.mp4` of the probe attempt, and its `recording.json`. A caption counts only inside the window's `startMs` to `endMs`, timed from the clip's first frame.
- **A presence:** the phrase is visible in the panel inside the window, and differs from the caption showing as the window opened.
- **An absence** (a reader line's usual claim, "VoiceOver did not say X"): every caption the panel shows inside the window is read, and none holds X. X differs from the caption showing as the window opened. Otherwise a repeat of X could not show, and the clip proves nothing.
- **Kept frames.** One frame for each caption the claim rests on, cut from the clip at its time, kept in the line's memo folder. The memo quotes each caption's words and times. `channel` names the frames.
- **Agreed by a second reader**, who reads the frames (decision 4).

**Its limits, EXECUTED or READ here, stated in the amendment:**

- A phrase equal to the caption before it leaves no trace (*the probe memo* §2.3).
- A caption held under 100 ms is not read by this method. None was seen in these runs.
- The panel shows three lines and cuts the rest (3 captions here).
- The clips are silent. A short caption may be speech cut short: S2's "3 results" under VO wk held 0.13–0.17 s. It still shows VoiceOver *output* the phrase, which is what an absence claim denies.
- The clip shows what VoiceOver output, not what the browser sent it. It does not choose between VoiceOver and its browser. The line still names its culprit by decision 2.

**The first case it fits, INFERRED:** row 18 under VO chr (§3.3). It is the design lead's to weigh with `022be`'s re-probe, not this memo's.

## 6. Recommended: `022bf` VoiceOver's captions read from its clips

- **ID:** checked on 2026-12-05 at `b16e3a0`: no specification, roadmap row, test, script or branch uses `022bf`. `022ba`, `022bc` and `022be` are being built; `022bd` is research.
- **Kind:** a specification, lane E. It changes what the suite judges under VoiceOver (`022q` decision 7 reads only the log), adds a helper of our own, and adds a record. Not a small change.
- **Depends on:** `022as` and `022av` (the clips). Its second landing depends on `022af` (the holding of a fault until the fixture decides).

**The decisions it would make, as this memo recommends them:**

1. **Captions per window.** After the recording stops, for each window of a kept attempt: the panel band read at 30 fps, a caption kept when it holds for 3 frames and differs from the last, read by Vision through a small Objective-C helper compiled on the runner. Written to `captions.json` beside `recording.json`: each caption's time, text and frame file. The first caption is the one showing as the window opened, marked so.
2. **Two landings, as `019f` has.**
   - *First:* the record only. `captions.json`, the kept frames, and a line in the run's summary for each fault whose text a caption shows and the log lacks, marked "capture". No verdict changes.
   - *Second, after `022af`:* a presence fault (F1, L1, O1, B1's order, C1) under VoiceOver is held, as `022af` holds a reader fault, until the fixture has read the captions. If a caption that differs from the window's opening caption holds the text (and, for B1, in order), the fault resolves as `capture`, recorded with its frame. Otherwise the test fails as today. Count rules (L2, L3, L4, U1) never read captions.
3. **Matching.** Captions pass `normalise()`, then match a word at a time with one edit allowed in a word of five letters or more, so "problern" reads "problem". An unread caption keeps the fault; it never passes one.
4. **The diagnostic** for option 2: once per shard, one System Events read of the panel's text, its result or error in that shard's first `recording.json`.
5. **The rest unchanged:** the log, `phrases.json`, NVDA, and every rule.

**Its checks, each seen failing first:**

1. **The caption reader** (unit): on a synthetic band sequence, a 3-frame hold is a caption, a fade is not, and the opening caption is marked. On fixture crops from this memo's sheets, OCR returns the texts.
2. **The replay** (unit): fixture `phrases.json` and `captions.json` from the full run. P2 VO chr r0, the composer VO wk r0, P3 VO wk r0 and S8 VO wk r0 resolve as `capture`. The skip link VO chr r0, S3 VO wk r0, S8 VO chr r0 and the spinner VO chr r0 still fault. *Fails today:* all eight fault.
3. **The opening caption** (unit): a caption equal to the window's opening caption never resolves a fault (the spinner, S3).
4. **Count rules** (unit): L2, L3, L4 and U1 read only the log.
5. **The first push run after the second landing** (CI): P2 in both pairs, P3 VO wk, the composer in both pairs and S8 VO wk pass, each with `capture` records and frames. Rows 7, 8, 14, S8 VO chr, page-states and the spinner fail as before.
6. **The cost** (CI): every VoiceOver shard stays inside `022l`'s 40 minutes; the reading time per window is recorded.
7. **The diagnostic** (CI): each shard's first `recording.json` holds the System Events result.
8. **The gates:** unit, check, lint, and a dry speech run.

**What it would prove, INFERRED:** that the suite judges what VoiceOver said, not what its last-phrase slot held. It also makes `022af`'s VoiceOver channel mechanical: the frames a line needs are already cut.

## 7. What this memo did not see

- **VoiceOver's own timing of the slot.** §2.1's mechanism is inferred from the bound. A long-running poller on a recorded probe page, timing each change against the caption, would show it directly.
- **Whether the panel is exposed to the accessibility API.** One System Events read on a runner decides it (§6, decision 4).
- **The chart walk** (row 25), and every NVDA failure.
- **Row 13, 16 and 17's clips.** They passed first time, so no clip was kept.
- **The cancelled shards** of the last run: VO chr 2 to 5, VO wk 2.
- **Any audio.** A caption is taken as output, not as heard speech.
- **The benchmark scorecard.** It is re-run when a specification lands (`AGENTS.md`).
