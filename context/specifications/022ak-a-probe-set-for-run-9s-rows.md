# 022ak — A probe set for run 9's rows

- **Status:** landed 2026-12-05. Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: no interface change, no new token or dependency). It adds a second probe set to `022ag`'s job: bare-HTML pages in a dated evidence folder, their cases, one probe file, and one more choice on `matrix.yml`'s `probe` input. No item, block or site page changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022ag` (the probe job), `022as` (a probe run records every VoiceOver attempt), `022aw` (a record prints even when the reader never starts).
- **Found by:** the roadmap's `022ak` row, from three memos and one specification:
  - [the ninth matrix run](../research/2026-12-04-the-ninth-matrix-run.md), cited as *run 9's memo*: §4.4–§4.10 and §8 item 4;
  - [Chromium's part in VoiceOver with Chrome](../research/2026-12-04-chromiums-part-in-voiceover-with-chrome.md), cited as *the Chromium memo*: §2.7, §2.8, §3.5 and §5;
  - [the first `019f` probe run](../research/2026-12-05-the-019f-probe-run.md), cited as *the probe memo*: §4.1 and §8 item 4;
  - [`019f`](019f-an-error-summary-every-reader-reads-once.md) decision 4 and its review's finding 3 (the `announce={false}` focus case).

Terms, as in `022ag`. A _pair_ is one reader with one browser: N-chr, N-ff, VO chr, VO wk. A _run_ is one repeat of one case under one pair. _Row N_ is run 9's memo §3.2's row.

## The defect

Run 9's rows 2, 5, 6, 18, 20, 21, 23 and 24 each wait on a question only a reader can answer on bare HTML: does some conforming markup read right in every pair (`022af` decision 3's third test)? `022ag`'s job has one set, `019f`'s, which asks none of them. So `022ac`, `022am`, `022an`, `019f`'s follow-ups and every `022af` line for these rows wait on a set that does not exist.

## The fix

1. **The pages,** in [`../research/2026-12-05-a-probe-set-for-run-9s-rows/`](../research/2026-12-05-a-probe-set-for-run-9s-rows/). Bare HTML, no framework, no Kuiper code. Each copies an item's structure, not its source. Each opens with a comment naming its question, its rows and its memo. Each sets `data-view-ready` on `<body>` when its script has run.

| Page | Question | Row, memo | Modes (each one case) |
|---|---|---|---|
| `pagination-end-words` | Which end-word markup does NVDA with Chrome read whole when focus lands on the button? | 5; run 9's memo §4.4 | `?a` Kuiper's (`Previous<span sr-only> page</span>`), `?b` the space outside the span, `?j` the visible word `aria-hidden` and "Previous page" in the hidden span |
| `tooltip-described` | Is a trigger's description read with its focus under NVDA with Firefox if it is set before focus, or in the focus event's own task? | 6; §4.5 | `?before`, `?atfocus`, `?later` (set one microtask after the focus handler, in the same task: Kuiper's timing, the calibration) |
| `status-repeat` | Does a status told the same text again read again, and which workaround makes VO chr read it? | 18, 20; §4.7; the Chromium memo §2.7, §5.1 | `""` W0 Kuiper's `Status` (calibration), `?w1` `aria-relevant="additions text removals"`, `?w2` a trailing no-break space on the repeat, `?w3` two regions, alternating, `?different` a different count (control) |
| `spinner-label` | Is the spinner's label read when it is written back the same, and when it changes? | 21; §4.8; the Chromium memo §2.8, §5.2 | `""` the same label (calibration), `?different` "Loading builds" |
| `two-regions` | Are an alert and a status, both set in one task, both read? | 23, 24; §4.10 | `""` the toaster's two announcers, S10's error and success |
| `alert-names` | Is a message read twice because of its name's two attributes (H4), its text child (H1) or because it is a link (H5)? | 2; the Chromium memo §3.5, §5.3; the probe memo §8 item 4 | `?only=1` … `?only=5` each form alone, `""` all five, `?summary` all five inside a root focused on insertion (the error summary's shape) |
| `i-described-named-root` | Page I, C with G: is the markup `019f` builds read once, with its fixed ids, on the insertion and the second submit? | 1–3; the probe memo §4.1, §8 item 4 | insertion `""` and `?message`; the second submit `""` |
| `summary-at-load` | A summary in the page at load (`announce={false}`), focused by the app: what does each pair say, and does a root described by its title (only while there is no alert) say the title? | `019f` decision 4, its review's finding 3 | `?a` today's root, `?cg` `019f`'s root, `?cg&describe-root`, `?cg&describe-root&message` |

2. **The cases,** in `tests/sr/probe.ts`'s new `022ak` set: 3 + 3 + 5 + 2 + 1 + 7 + 3 + 4 = **28**. `ProbeSet` gains `repeats`, and the speech config's `repeatEach` takes it (both sets: 3). A case's check and mode become strings, so each set names its own. `019f`'s set is unchanged.
3. **The probe file,** `tests/sr/probe-022ak.probe.ts`, shaped as `probe-019f.probe.ts`: routed pages, parallel mode, one worker, every window recorded, rules computed only as `advisory` (F1, T1, L1, L2, L3), a test that fails only on the harness's own X0, and an `afterEach` that asks for no fixture and prints `[probe 022ak] {...}` and `probe.json` for every run, with `error` when the reader never started (`022aw`). A dry run checks each page's DOM facts. Each case's windows:
   - pagination, tooltip, at load: `away` (focus leaves, as tooltip T1), then `focus` on the target, by script.
   - status: `before`, `first` (Save: the region emptied, then written 750 ms later, as the search field writes its count), `again` (Save once more).
   - spinner: the label emptied outside any window (as `spinner.sr.ts`), `before`, then `after`, the label written.
   - two regions, alert names, insertion: `before`, then `after`, the button pressed. The second submit: `first`, then `second`.
4. **The workflow.** `matrix.yml`'s `probe` choice becomes `[none, "019f", "022ak"]`, and the bootstrap's with it. Nothing else changes: the job's run name, concurrency group, `SR_PROBE`, `SR_RECORD=all` and `gate`'s probe mode already take any set's name.

**The deadlines hold (the arithmetic).** 28 cases × 3 repeats = 84 runs a pair.

- **VoiceOver, five shards:** 17, 17, 17, 17 and 16 runs. `019f`'s probe run put 16 or 17 runs on each VoiceOver shard, and its longest job took 31.5 minutes (VO chr; VO wk 28.5), setup included (the probe memo §1.1). Recording adds 2 to 3 s an attempt (`022as`, "The cost"): 17 × 3 s ≈ 0.9 minutes, and one degraded capture at most 40 s before the breaker trips. 31.5 + 0.9 + 0.7 ≈ 33.1 minutes, under the step's 40, by job time; the step alone is shorter. A `022ad` restart (about 80 s) or a `022aw` retry (at most 77 s) still fits: 34.4 minutes.
- **No run is heavier than `019f`'s.** Its K1 ran a 2 s and a 6 s window and an 8-step walk; its K3 four 6 s windows. Here the longest case is 14 s of windows (status), with no walk.
- **NVDA, three shards:** 28, 28 and 28 runs. `019f`'s took 27 runs in 13.4 to 15.2 minutes: 28 runs ≈ 15.8 minutes. NVDA records nothing.
- **So repeats stay 3.** A 29th case would put 18 runs on a VoiceOver shard (about 35 minutes): still inside, but past what any run has shown. A later set that needs more cases lowers `repeats` first.

## The check

`tests/unit/sr-probe.test.ts`, with `workflow.test.ts`:

- **The set resolves every page and mode.** The folder holds its eight pages, each with its comment (question, rows, memo). The cases are the 28 above, each naming a page of the set and one of that page's modes, none twice; `repeats` is 3.
- **The routes serve each file.** Every page in every mode is served whole; another name, a `019f` page, a traversal and another path give 404; `serveProbe()` routes only `/probe/022ak/`.
- **A normal push run selects no probe.** With `SR_PROBE` unset, empty or `none` the config is the suite's, as before (already held); the normal listing holds no probe file (already held). With `022ak`: only `probe-022ak.probe.ts`, retries 0, `repeatEach` 3, no server; its listing holds the 84 runs, and the shards cut them 17, 17, 17, 17, 16 (`webkit`, `/5`) and 28, 28, 28 (`firefox`, `/3`).
- **The workflow offers the new choice,** in `matrix.yml` and the bootstrap alike.
- **The file's `afterEach` asks for no fixture,** as `022aw` requires of `019f`'s.
- **The dry run,** `SR_PROBE=022ak SR_DRY=1 bun run test:sr --project=<browser>` in Chromium, WebKit and Firefox: 84 of 84, each page's DOM facts holding, 84 `[probe 022ak]` lines.

## Landing notes

Built in a lane-E worktree on `2407cb6` (`release/0.13.0`), macOS, Bun 1.4.4, Playwright 1.64.1. No file under `src/`, `static/` or `tokens/` changed. The Chromium memo's own `alert-names.html` is not changed; this set's copy widens it (memos are not edited after the fact).

**Failing first (EXECUTED).** The checks were written before the code. With `sr-probe.test.ts`'s `022ak` blocks and `workflow.test.ts`'s new choice, and nothing else: **10 failed, 62 passed** across the two files. These failed: the folder and its pages, the 28 cases, `019f`'s `repeats`, `probeSet("022ak")`, every page served in every mode, the probe file's `afterEach`, the `022ak` config, its listing, its shards, and the workflow's choice. Two new tests passed, pinning what already held: a name outside a set is 404, and `serveProbe()` routes only its own prefix. A normal run's config and listing held before, as `022ag`'s tests show.

**A mutation of a page (EXECUTED).** With `status-repeat.html`'s `?w3` writing the first region twice, the dry case fails on two facts ("the second region says "3 results"", "the first region is empty"), and its `[probe 022ak]` line still prints, `status: "failed"`. So the dry facts read the pages, and a failure keeps its record. The page was restored.

**After (EXECUTED).**

- `sr-probe.test.ts`, `workflow.test.ts`, `gate.test.ts` and `release-check.test.ts`: 107 of 107.
- **The dry run,** `SR_PROBE=022ak SR_DRY=1 bun run test:sr --project=<browser>`: 84 of 84 in each, `chromium` 1.1 min, `webkit` 1.4 min, `firefox` 1.4 min. 84 `[probe 022ak]` lines each, and no fact false: each page's ready mark; the variant's button, focused; the description absent before focus except in `?before`, set during the focus handlers in `?before` and `?atfocus` and absent there in `?later`, set at the first microtask after them in all three, then naming the tip; each write landing in the right region, the other emptied in `?w3`, `aria-relevant` in `?w1`, the no-break space in `?w2`; the spinner's label; both announcers' texts; the alert's message count, and focus on the root (`?summary`) or on Show; page I's root a named group, its alert described by the fixed ids, each id once, the old node gone on the second submit; at load, no live role, no description on the content node, the root as each mode says.
- **The listings,** as CI's shards cut them: VoiceOver (`webkit`, `/5`) 17, 17, 17, 17, 16; NVDA (`firefox`, `/3`) 28, 28, 28. Under Node (`npx playwright test --config playwright.sr.config.ts --list`): the normal listing is unchanged, 261 tests in 32 files (87 a project), and `SR_PROBE=022ak` lists 84 in one file.

**The gate (EXECUTED).**

- `bun run check`: 2455 files, 0 errors, 0 warnings.
- `bun run lint`: clean.
- `bun test ./tests/unit`: 2256 pass, 1 fail, of 2257 in 76 files. The failure is `thumbnails.test.ts`'s "font-geist's data.server.ts stales font-geist alone", which timed out at 5.2 s; that file re-run alone with `--timeout 30000`: 10 of 10.
- `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped, as on every landing.
- The normal dry speech suite, `E2E_PREBUILT=1 SR_DRY=1 bun run test:sr` on a fresh build: `chromium` 87 of 87 (1.1 min), `webkit` 87 of 87 (1.5 min), no probe file loaded. Unchanged.

**Builder's rulings, within the fix.**

- **A calibration for the tooltip, `?later`, at Kuiper's timing.** Run 9's memo asks for (a) and (b) only. Without a page that reproduces "Deploy, button" under N-ff, a pass of (a) could be the page's, not the timing's. It costs one case of the 28. _Corrected after the change review (finding 1):_ the build set it in a later task (`setTimeout 0`). bits-ui 2.20.2 opens the tooltip in the trigger's focus handler, and the description reaches the DOM at Svelte's next flush, one microtask later, in the same task (the review saw it on `/example/tooltip/states/` in all three engines). `?later` now uses `queueMicrotask`, and a dry fact pins it.
- **No walk, no second mode for the two regions.** S10's two channels are the shape both rows share; S8's route title is an assertive region too. A walk would add minutes to every VoiceOver shard and answers none of these questions.
- **Page I keeps the item's fixed ids**, not the `019f` pages' per-attempt ids, since `019f` decision 2 builds the fixed ones and its fallback waits on this hearing.
- **The summary at load is focused by script once the page has settled,** not during load, so its focus phrase is not lost in the reader's reading of a new page (run 9's row 22).
- **`PROBES` keeps each set's own types,** and `SETS` reads it by a name, so `probe-019f.probe.ts` did not change.

**Not run here.** No screen reader runs on this machine. The dry run proves the pages, the routes, the locators and the records; nothing about speech.

**How the probe run is dispatched,** once this change is reviewed and pushed to `release/0.13.0`, when no push run is waiting for the five macOS runners (`022ag`'s review):

```
gh workflow run matrix.yml --ref release/0.13.0 -f probe=022ak
```

It is titled `matrix (probe 022ak)`, in its own concurrency group. It runs `build`, the ten VoiceOver and six NVDA shards, `report` and `gate`, and records every VoiceOver attempt (`SR_RECORD=all`).

**What to read from it.**

- `gh run view <id> --log | grep '\[probe 022ak\]'`: one JSON line per run, 84 a pair, 336 in all. A record whose `status` is not `passed`, or whose `error` is not null, is not a run (`022aw`'s review, finding 1): drop it before counting, and count it apart as lost, with its error. A timed-out or interrupted run counts here too, and a never-run record's empty `advisory` must not read as clean.
- Each shard's test step inside 40 minutes. VoiceOver's longest is expected near 33 minutes.
- The clips, `video-voiceover-<browser>-<shard>`: a phrase a clip shows and the log lacks is the capture's loss (`022as`). Rows 23 and 24 turn on this.
- **By page:**
  - **Pagination:** `?a` under N-chr must say "Previouspage" (the calibration). If `?j` says "Previous page" in all four pairs, `022am` may be built.
  - **Tooltip:** `?later` is Kuiper's timing, and under N-ff it must say "Deploy, button" without the tip (the calibration). `?atfocus` differs from it only inside one task, so the two should agree. `?before` decides `022an`: if it speaks the tip in all four pairs, `022an` may be built. If `?later` speaks the tip, the page does not reproduce row 6, and the row's cause is not the timing (the portal, or the tip's mount): record it so.
  - **Status:** W0 under VO chr must miss the `again` window (the calibration) and `?different` must read. Any of W1, W2 or W3 read in the `again` window in all four pairs is `022ac`'s fix, in `Status`, making rows 18 and 20 Kuiper's. If none, the third test of `022af` decision 3 is met for a `chromium` line.
  - **Spinner:** the same label under VO chr must be silent (the calibration). If "Loading builds" is read there, row 21 is row 18's case; if not, it has a second cause.
  - **Two regions:** both messages, in order, in each pair's window and clip.
  - **Alert names:** under VO chr, forms 1, 2 and 4 twice and forms 3 and 5 once is H4 (the Chromium memo §3.5), and the Chromium memo's draft B may go to the owner. `?summary` says whether the shape changes it. VO wk read `019f`'s labelled links twice, so forms 2 and 4 may double there too; form 1 must read once. `?summary` is today's error-summary shape (`019e`'s: a nameless root, no description), not what `019f` builds. Page I is `019f`'s markup, for links named by their text only. A button summary inside `019f`'s markup (the Chromium memo §3.7's question) is not heard here.
  - **Page I:** the title, the message and each link once under N-chr, N-ff and VO wk, on the insertion and the second submit; under VO chr no group phrase. If the second submit fails under NVDA where the insertion passes, `019f`'s fallback ids apply.
  - **At load:** what each pair says as focus lands on `?a`, `?cg` and `?cg&describe-root`. If the described root says the title in every pair, and adds no second reading, it is a later lane-I change (`019f`'s Landing notes).

**The change review** ([`../reviews/022ak-a-probe-set-for-run-9s-rows-pr-2026-12-05.md`](../reviews/022ak-a-probe-set-for-run-9s-rows-pr-2026-12-05.md)): does not land yet, 1 High, 0 Medium, 2 Low. All three fixed the same day, in this worktree:

- **High, the tooltip's calibration:** `?later` now adds the tip with `queueMicrotask(open)` from the focus handler, Kuiper's timing; the page's comment, the table, the ruling above and "What to read" say so. A dry fact, a listener added after the page's own, reads the description during the focus handlers and at the first microtask after them. **Seen failing first (EXECUTED):** on the old page, `?later` failed "the description is set at the first microtask after the focus handlers" (Chromium, dry); `?before` and `?atfocus` passed. With the page fixed, all three pass.
- **Low, the lost-run rule:** any record not `passed`, or with an `error`, is dropped and counted apart ("What to read").
- **Low, `?summary`'s shape:** "What to read" says it is today's markup, and page I is `019f`'s.
- **After the fixes (EXECUTED):** `sr-probe.test.ts` and `workflow.test.ts` 72 of 72; the dry run, 84 of 84 in each browser, `chromium` 1.3 min, `webkit` 1.4 min, `firefox` 1.4 min, 84 `[probe 022ak]` lines each and no fact false; `bun run check` 2455 files, 0 errors; `bun run lint` clean.

**The scorecard:** no row moves (a harness change).

**Roadmap:** the `022ak` row's status is the design lead's to update at landing. Ledger files are untouched.

**Landed** 2026-12-05 by the design lead: the review's condition ("fix it and the change lands") is met by c8d720e, whose new dry fact was seen failing on the old `?later` page. The probe run is dispatched by the design lead (roadmap §6 Q12).
