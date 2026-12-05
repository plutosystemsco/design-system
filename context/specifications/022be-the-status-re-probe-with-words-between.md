# 022be — The status re-probe with words between

- **Status:** landed 2026-12-05, after its change review's re-check (lands). Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: no interface change, no new token or dependency). It adds a third probe set to `022ag`'s job, as `022ak` added the second: three bare-HTML pages in a dated evidence folder, their nine cases, one probe file, and one more choice on `matrix.yml`'s `probe` input. No item, block or site page changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022ak` (its status, two-regions and spinner pages, copied in structure and widened), `022ag` (the probe job), `022as` (a probe run records every VoiceOver attempt), `022aw` (a record prints even when the reader never starts).
- **Found by:** [the `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md), cited as _the memo_: §2.3 (an identical repeat leaves no trace), §3.1 (rows 18 and 20), §3.2 (row 21), §3.6 (rows 23 and 24) and §6 item 3, with its recommended ruling: build it before `022ac` chooses; `022ac` waits. The roadmap's `022be` row. The design lead decides screen-reader questions (roadmap §6 Q12).

Terms, as in `022ak`. A _pair_ is one reader with one browser: N-chr, N-ff, VO chr, VO wk. A _run_ is one repeat of one case under one pair.

## The defect

`022ak`'s status page asks whether a status told the same text again is spoken. Under VoiceOver that page cannot answer (the memo §2.3, EXECUTED there):

- guidepup polls VoiceOver's last phrase. In the `again` window that phrase is already "3 results". If VoiceOver says it again, the log holds "3 results". If it says nothing, guidepup logs the old "3 results" once its skip ends. The two log alike.
- The caption panel does not redraw unchanged words. In all 24 W0 to W3 `again` windows it held still.

So W0, the calibration, is unreadable, not failed, and no workaround (W1 to W3) is shown to read or to fail under VoiceOver. `022ac` cannot choose. Two neighbours were also left open: the toaster's rewrite of its polite message, which the memo's two-regions page did not have (§3.6), and the spinner's own path, a region inserted with its label (§3.2; the Chromium memo §2.8).

## The fix

1. **The pages,** in [`../research/2026-12-05-the-status-re-probe-with-words-between/`](../research/2026-12-05-the-status-re-probe-with-words-between/). Bare HTML, no framework, no Kuiper code. Each copies an item's structure, not its source. Each opens with a comment naming its question, its rows and its memos, and sets `data-view-ready` on `<body>` when its script has run. `022ak`'s folder is not changed: its run stands on those pages.

| Page | Question | Rows | Modes (each one case) |
|---|---|---|---|
| `status-words-between` | With other words said between the two writes, is a repeat spoken, and which workaround makes VO chr speak it? `022ak`'s `status-repeat` with a second button, Filter, for focus to visit | 18, 20 | `""` W0 Kuiper's `Status` (calibration), `?w1` `aria-relevant="additions text removals"`, `?w2` a trailing no-break space, `?w3` two regions alternating, `?different` "4 results" (control) |
| `two-regions-rewrite` | An alert and a status set in one task, and the toaster's rewrite: are both spoken? | 23, 24 | `""` `022ak`'s page, the calibration (alert then status, one task, no rewrite); `?rewrite` the toaster's order and rewrite: status then alert in one task, both emptied 1000 ms later, the status written again at the next frame with the same words, emptied 1000 ms after |
| `spinner-insert` | Is a spinner's label spoken when the spinner appears with it, as the item renders it? | 21; the item's path | `?different` `022ak`'s `?different`, the calibration (read in all four pairs, 3 of 3); `?insert` no spinner at load, then the labelled region built whole and inserted in one append |

2. **The cases,** in `tests/sr/probe.ts`'s new `022be` set: 5 + 2 + 2 = **9**, each run **5** times. `022ak`'s and `019f`'s sets are unchanged.
3. **The probe file,** `tests/sr/probe-022be.probe.ts`, shaped as `probe-022ak.probe.ts`: routed pages, parallel mode, one worker, every window recorded, rules computed only as `advisory` (F1, L1, L2), a test that fails only on the harness's own X0, and an `afterEach` that asks for no fixture and prints `[probe 022be] {...}` and `probe.json` for every run, with `error` when the reader never started. A dry run checks each page's DOM facts. Each case's windows:
   - status: `before`; `first` (Save); `between`, recorded and unjudged: focus to Filter, a bounded wait for it, 1.5 s, focus back to Save, a bounded wait for it; then `again` (Save once more). F1 of "Filter" and of "Save" in `between` is advisory: it shows the words were said. Save is focused before `again` (a fact).
   - two regions: `before`, then `after` (the press). With `?rewrite`, a bounded wait for the rewrite's end, then the page's log of writes, in order and by task, as a fact.
   - spinner: `?different`, the label emptied outside any window; `?insert`, no region in the page (a fact). Then `before`, and `after`, the label written or the spinner inserted. Facts: the region says "Loading builds"; with `?insert`, it was inserted with its label (the page's `MutationObserver`).
4. **The workflow.** `matrix.yml`'s `probe` choice becomes `[none, "019f", "022ak", "022be"]`, and the bootstrap's with it. Nothing else changes: the run name, concurrency group, `SR_PROBE`, `SR_RECORD=all` and `gate`'s probe mode take any set's name.

**Why five repeats, not three.** The memo's split cells are small: two regions under VoiceOver split 4 and 2 of 6. With 9 cases, three repeats would put 5 or 6 runs on a VoiceOver shard. Five give 5 runs a case and pair, at well under half the deadline (below).

**The deadlines hold, with recording on (the arithmetic).** 9 cases × 5 repeats = 45 runs a pair.

- **VoiceOver, five shards of 9 runs.** The memo's run (READ, its §1.1 and `runs.txt`), every attempt recorded: the slowest VoiceOver test step was VO chr shard 4, 17 runs in 15.9 minutes, **56.1 s a run**, setup, recording and the run's events included; its job took 17.3 minutes, so 1.4 minutes sit outside the step.
  - This set's status case has one more window than `022ak`'s, `between`: its action (two bounded focus waits and the 1.5 s rest on Filter, about 1.6 s) runs before its 6 s wait, so it adds about **7.6 s**: 2 + 6 + 7.6 + 6 = 21.6 s of windows, against 14 s. (Corrected after the change review, finding 6: the first build counted 6 s.) Its other cases' windows are `022ak`'s (8 s). Taking every run as the status case: 56.1 + 7.6 = **63.7 s a run**.
  - 9 runs × 63.7 s = **9.6 minutes**.
  - Events beyond the average: one `022ad` restart (about 80 s, 1.3 minutes) and one `022aw` start retry at its worst since `022ba` (the 12.1 s first start, the 5 s pause and the 190 s bound: 207 s, 3.5 minutes). 9.6 + 1.3 + 3.5 = **14.4 minutes** for the test step, inside its 40-minute global timeout (`--global-timeout=2400000`); 15.8 minutes of job time, inside the job's 45.
  - The slack, 25.6 minutes, holds about seven more worst-case retries. Every run at its 5-minute test timeout would not fit (45 minutes); no run of either earlier set came near it.
- **NVDA, three shards of 15 runs.** The memo's run: NVDA test steps 9.6 to 10.7 minutes for 28 runs, **22.9 s a run** at the slowest. With the status case's 7.6 s: 30.5 s × 15 = **7.6 minutes**. NVDA records nothing.
- **A later set** that needs more cases lowers `repeats` first, as `022ak` said.

## The check

`tests/unit/sr-probe.test.ts`, with `workflow.test.ts`:

- **The set resolves every page and mode.** The folder holds its three pages, each with its comment (question, rows, memo) and its ready mark. The cases are the nine above, each a page of the set in one of its modes, none twice; `repeats` is 5. `022ak`'s 28 cases and three repeats, and `019f`'s 27 cases, are unchanged.
- **The routes serve each file.** Every page in every mode is served whole; a `022ak` page under `/probe/022be/`, a traversal and another path give 404; `022ak`'s route does not serve `022be`'s pages.
- **The config.** With `SR_PROBE=022be`, in CI and locally: only `probe-022be.probe.ts`, retries 0, `repeatEach` 5, no server, one worker.
- **The listing and the shards.** 45 runs of `probe-022be.probe.ts` and nothing else; CI's shards cut them 9, 9, 9, 9, 9 (`webkit`, `/5`) and 15, 15, 15 (`firefox`, `/3`).
- **The workflow offers the new choice,** in `matrix.yml` and the bootstrap alike.
- **The file's `afterEach` asks for no fixture,** as `022aw` requires.
- **The dry run,** `SR_PROBE=022be SR_DRY=1 bun run test:sr --project=<browser>` in Chromium, WebKit and Firefox: 45 of 45, each page's DOM facts holding, 45 `[probe 022be]` lines.

## Landing notes

Built in a lane-E worktree on `022ba` (`release/0.13.0` at `b16e3a0`, then `022bc` and `022ba`), macOS, Bun 1.4.4, Node 22.14.0, Playwright 1.64.1. No file under `src/`, `static/` or `tokens/` changed. `022ak`'s folder and set are not changed.

**Failing first (EXECUTED).** The checks were written before the set: with `sr-probe.test.ts`'s `022be` blocks and `workflow.test.ts`'s new choice, and nothing else, **9 failed** of the 11 new tests: the folder and its pages, the nine cases and five repeats, `probeSet("022be")`, every page served in every mode, the probe file's `afterEach`, the config, the listing, the shards, and the workflow's choice. Two passed, pinning what already held: `022ak`'s and `019f`'s sets unchanged, and the 404s.

**Three mutations of the pages (EXECUTED),** each dry in Chromium, then restored:

| Page | Mutation | What failed |
|---|---|---|
| `two-regions-rewrite` | the status's rewrite removed | 5 of 5 `?rewrite` runs: "the status, then the alert, in one task; both emptied; the status written again, then emptied" |
| `spinner-insert` | the spinner inserted empty, then labelled | 5 of 5 `?insert` runs: "the spinner was inserted with its label" (the label itself still read right) |
| `status-words-between` | Filter disabled, so focus cannot rest there | 5 of 5 `?w1` runs: "Filter is focused within 10 s" |

Each failing run still printed its `[probe 022be]` line. So the dry facts read the pages, and a failure keeps its record. The spinner mutation also caught a fault in the first build of its page: the `MutationObserver` read the region's text when its callback ran, after the label was set, so an empty insertion passed. It now logs any change inside the host after the insertion too.

**After (EXECUTED).** `sr-probe.test.ts`, `workflow.test.ts` and `sr-static.test.ts`: 111 of 111. The dry run, `SR_PROBE=022be SR_DRY=1 bun run test:sr --project=<browser>`, on the final pages: 45 of 45 in each, `chromium` 2.0 min, `webkit` 2.3 min, `firefox` 2.4 min; 45 `[probe 022be]` lines each, and no fact false. Under Node, `SR_PROBE=022be bunx playwright test --config playwright.sr.config.ts --list`: 135 tests in one file (45 a project).

**The gate, on the three changes (`022bc`, `022ba`, `022be`), EXECUTED,** on the worktree's head before this commit plus this change. The machine was shared with other agents (load average 15 to 84).

- `bun run check`: 2462 files, 0 errors, 0 warnings.
- `bun run lint`: all files use Prettier's style.
- `bun test ./tests/unit`: 2353 pass, 4 fail, 78 files, 104.9 s. The four failures are `thumbnails.test.ts` timing out at 5 s ("018 review: the photographed page is in the hash", four tests); it is not touched here. Re-run alone with `--timeout 30000`: 10 of 10. So the suite holds: 2357 pass. `highlight-session.test.ts`'s streaming budget passed in the full run.
- `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped as usual.
- The normal dry speech suite, `E2E_PREBUILT=1 SR_DRY=1 bun run test:sr`: Chromium 87 of 87 (1.1 min), WebKit 87 of 87 (1.4 min). No probe file loaded.
- The probe set dry: as above, 45 of 45 in Chromium, WebKit and Firefox.
- Under Node, `bunx playwright test --config playwright.sr.config.ts --list`: "Total: 261 tests in 32 files"; with `MUTATE=true`, the same.
- The pattern recording, `SR_RECORD=all SR_RECORD_SOURCE=pattern SR_DRY=1`, WebKit, ffmpeg-static's binary present (SHA-256 `a90e3db6…`, `022i`'s): 87 of 87 (1.7 min). 87 `kept (all)` lines, 87 clips and 87 `recording.json`s, 12 MB; every first frame read, every stop by `q`, no note written. No `recording degraded`, `stops for this shard` or `killed an ffmpeg` line; `test-results/.sr-record/` held only an empty `pids/` and no `shard.json`; no ffmpeg left running.
- `bun scripts/bench/kuiper.ts`: governance reads 97 specifications (94 before these three) and 110 reviews.

**The change review** ([`../reviews/022ba-022bc-022be-pr-2026-12-05.md`](../reviews/022ba-022bc-022be-pr-2026-12-05.md)): `022be` does not land yet, 1 High, 1 Medium and 2 Lows for it. All four fixed the same day, on the branch rebased onto `release/0.13.0` (`022bc` and `022ba` already there):

- **High, W2's no-break space:** the first build wrote a plain space (0x20) after "3 results" in both the page and the probe, so W2 was a second W0 in Chromium's tree, and the dry fact compared the page with the same wrong text. Both now write U+00A0 as an escape (` `), so no editor can lose it, and the page's comment says so. A new check, "022be: the status page writes 022ak's texts", reads both status pages' `SECOND` texts as JavaScript reads them and requires `022be`'s to equal `022ak`'s, W2 ending in U+00A0, and both probes to expect it. **Seen failing first (EXECUTED):** on the old page and probe, 2 of 2 failed (`Expected: "3 results ", Received: "3 results "`).
- **Medium, the reading rule:** "What to read" now credits W1, W2 or W3 only in a pair where, in the same probe run, W0 missed the repeat and `?different` read its count; if W0 reads under VO chr, the page does not reproduce rows 18 and 20, and no candidate, and no `022af` evidence, comes from it.
- **Low, the arithmetic:** `between` adds about 7.6 s, not 6: 63.7 s a run, 9.6 minutes for 9 runs, **14.4 minutes** of the 40 with the two events; NVDA 7.6 minutes.
- **Low, the words between pinned:** a new check, "022be: the status body says other words between the writes", requires the status body to take `first`, then a `between` window that focuses Filter and waits for it, then Save and waits for it, then `again`, with the two advisory F1s. **Seen failing (EXECUTED):** with the `between` window deleted from the probe file, it failed, 45 pass and 1 fail; restored, 46 of 46.
- **After the fixes (EXECUTED):** `sr-probe.test.ts`, `workflow.test.ts` and `sr-static.test.ts`: 114 of 114. The dry run, `SR_PROBE=022be SR_DRY=1 bun run test:sr --project=<browser>`: 45 of 45 in Chromium (2.0 min), WebKit (2.1 min) and Firefox (2.2 min), 45 `[probe 022be]` lines each and no fact false; W2's fact now reads "3 results" and U+00A0. Under Node, the normal listing: "Total: 264 tests in 32 files" with and without `MUTATE=true` (264 on `release/0.13.0`'s head; this change adds no `.sr.ts` test); `SR_PROBE=022be` lists 135 in one file. `bun run check`: 2462 files, 0 errors; `bun run lint`: clean.

**How the probe run is dispatched,** once this change is reviewed and pushed to `release/0.13.0`, when no push run is waiting for the five macOS runners (`022ag`'s review). The design lead dispatches it (roadmap §6 Q12):

```
gh workflow run matrix.yml --ref release/0.13.0 -f probe=022be
```

It is titled `matrix (probe 022be)`, in its own concurrency group. It runs `build`, the ten VoiceOver and six NVDA shards, `report` and `gate`, and records every VoiceOver attempt (`SR_RECORD=all`).

**What to read from it.**

- `gh run view <id> --log | grep '\[probe 022be\]'`: one JSON line per run, 45 a pair, 180 in all. A record whose `status` is not `passed`, or whose `error` is not null, is not a run (`022ak`'s rule): drop it before counting, and count it apart as lost, with its error.
- Each shard's test step inside 40 minutes. VoiceOver's longest is expected near 14.4 minutes, NVDA's near 7.6.
- The clips, `video-voiceover-<browser>-<shard>`, with each attempt's `recording.json` for its windows' times. A phrase the clip shows and the log lacks is the capture's loss (the memo §2.4).
- **Status, first the precondition:** in `between`, each pair says "Filter" and then "Save" (`advisory.between` empty), and under VoiceOver the panel's last caption before `again` is Save's name or its hint, not "3 results". A run where it is not cannot read its `again` window, and is counted apart.
- **Status, the calibration, per pair:** `?different` reads "4 results" in `again`, and W0 misses "3 results" in `again`, as rows 18 and 20 do under VO chr. Under VoiceOver a miss now shows as Save's words, not as "3 results", in the log and the panel alike. A pair where both hold, in this probe run, is _calibrated_.
- **Status, the answer** (rewritten after the change review, finding 2):
  - A workaround (W1, W2 or W3) is a candidate for `022ac` only in a calibrated pair: one where, in this same probe run, W0 missed the repeat and `?different` read its count. W1 to W3 read in a pair where W0 also read prove nothing about them.
  - **If W0 reads the repeat under VO chr,** this page does not reproduce rows 18 and 20 (the words between, or the focus move, changed what Chromium posts or VoiceOver says). Record that. Take no candidate from the page, and do not count it toward `022af` decision 3's third test either way.
  - **If VO chr is calibrated,** a workaround read in `again` there in every run is `022ac`'s candidate, making rows 18 and 20 Kuiper's, if it also reads in `again` in every run of the other three pairs, so it costs no pair the repeat it already reads (NVDA read W0 in `022ak`'s run, so its pairs may not be calibrated, and need not be). If VO chr is calibrated and no workaround reads there, the third test of `022af` decision 3 is met for a `chromium` line, with this run as its evidence.
- **Two regions:** `""` should repeat the memo's split (VoiceOver: the error alone most runs; clips first). `?rewrite`: is "Success: Record A saved" heard, in each pair, after the error, and is it the first write or the rewrite (the clip's time, against `recording.json`'s `after` window: the rewrite lands about 1 s in)? If VoiceOver speaks the rewrite, the toaster's rewrite is what rows 23 and 24 lack in the item's tests, and the capture's loss is the rest.
- **Spinner:** `?different` reads "Loading builds" in every pair (the calibration, as in `022ak`). `?insert`: if a pair is silent, the item's own path (a spinner that appears with its label) is not spoken there, a finding for a lane-I specification of the spinner, not for this suite's test, which writes into a region already present (`022bc`).

**The scorecard:** no row moves (a harness change).

**Landed** 2026-12-05. The re-check's two Lows, applied by the design lead: R1, W2's character is written in the code as the escape `\u00a0` (a backslash, `u00a0`); a raw U+00A0 between backticks in these notes renders as a plain space. R2, **a pair is calibrated only when W0 missed the repeat in every one of its runs and `?different` read its count in every one of its runs; a split W0 is not calibrated**, and no candidate or `022af` evidence comes from that pair.
