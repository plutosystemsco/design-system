# 022by — A probe for NVDA at pagination's end

- **Status:** built 2026-12-06; change review: land with fixes ([review](../reviews/022by-a-probe-for-nvda-at-paginations-end-pr-2026-12-06.md): 0 High, 2 Medium, 4 Low), all applied the same day (Landing notes, "The fix round"). Not merged, not pushed. Lane E. Its reading rule amended 2026-12-06 by [`022bz`](022bz-the-probe-runs-the-real-example-too.md), which adds case C.
- **Date:** 2026-12-06
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: no interface change, no token, no dependency). It adds a fourth probe set to `022ag`'s job: two bare-HTML pages in a dated evidence folder, four cases, one probe file, one more choice on `matrix.yml`'s `probe` input and its bootstrap's. It also moves NVDA's start options into `tests/sr/probe.ts`, unchanged in value, so a probe case can log deeper. No item, block, site page or speech test changes.
- **Depends on:** `022ag` (the probe job), `022af` (NVDA's log on a probe run, decision 3), `022aw` (a record prints even when the reader never starts).
- **Found by:** [NVDA with Chrome says Page 1 at pagination's end](../research/2026-12-06-nvda-pagination-p2.md), cited as _the memo_, §6 and §7. The design lead's ruling: probe first (roadmap §6 Q12).

Terms. _N-chr_ is NVDA with Chromium. A _pair_ is one reader with one browser. A _run_ is one repeat of one case under one pair. _P2_ is `tests/sr/pagination.sr.ts`'s "the end" test.

## The defect

Since run 47485634546, P2 fails under N-chr in 8 of 10 `nvda (chromium, 2)` jobs, 23 of 26 attempts (the memo §3). DOM focus is on Page 12. NVDA says "Page 12 of 12. list, with 6 items, 1, button, Page 1", word for word each time. The item removes the focused Next, then focuses Page 12 in the same task (`go()`, `pagination.svelte`). Whether Kuiper's order or NVDA with Chrome is at fault is not shown (§6). No run can say, because the suite cannot compare the item with another order on one runner, and NVDA's own log, uploaded only on a probe run, holds only a shard's last two tests (`022af`'s finding 2, `022bq`).

## The fix

1. **Two pages,** in [`../research/2026-12-06-a-probe-for-nvda-at-paginations-end/`](../research/2026-12-06-a-probe-for-nvda-at-paginations-end/). Bare HTML, no framework, no Kuiper code: the example `/example/pagination/buttons/` at 1440 wide, its structure not its source (its sr-only headings, the invoice table in its scroll container, the nav "Invoice pages", the ends and their placeholders, the keyed page list, the hidden summary, the polite status; page 5 of 12 at load). Each opens with a comment naming its question, its test and the memo, and sets `data-view-ready` on `<body>`. Each keeps `window.probeLog`: each focus, and Next's removal, with whether it was focused.
   - **A, `a-as-built`:** Svelte's order as the item runs it. The press sets the page. At the next microtask the DOM is updated (the table, then the pager; the status emptied). At the microtask after, as `await tick()` returns, the list's computed display is read, as the item reads it, and Page 12 is focused, since Next is gone and the list shows. One frame later the status says "Page 12 of 12".
   - **B, `b-focus-first`:** the memo's candidate. On Next to the last page (Previous to the first), with focus in the nav, the list's computed display is read, as in A, and the target page's button, always in the list, is focused in the press's handler. Then the page is set, and the update follows as in A. The focused node is never removed.
   - The two files differ only in their comment, their title and `go()`, between `// go: begin` and `// go: end`. A unit test holds it.
2. **Four cases,** in `tests/sr/probe.ts`'s `pagination-end` set: A and B with no query, then A and B with `?events`; **fifteen repeats.** The pages ignore the query. It sets NVDA's log depth (3).
3. **NVDA's log at the events depth.** The IO level `022af` set records speech only. A `?events` case, under NVDA, starts NVDA with `general.loggingLevel` "DEBUG" and four `[debugLog]` categories. They were chosen from NVDA's source, `nvaccess/nvda` tag `release-2026.3` (`7eb1738`), READ 2026-12-06:
   - The categories are `config/configSpec.py:336–355`. DEBUG is 10, below IO's 12 (`logHandler.py:228`), so "Speaking [...]" lines stay. The level comes from `nvda.ini`, since guidepup starts NVDA with `--config-path` only, and no `-l` forces it (`logHandler.py:692–712`).
   - **`MSAA`:** each winEvent as NVDA receives it, focus included, and the NVDA event made from it: "Processing focus winEvent", "Successfully created NVDA event gainFocus for …", or why it was dropped (`IAccessibleHandler/__init__.py:538–612, 702–705`). NVDA uses UIA in Chromium only "when necessary" by default (`configSpec.py:307`, `config/__init__.py:1556–1567`), so Chrome's web content reaches it through IAccessible2 (INFERRED: Chrome offers IA2, so UIA is not necessary). A focus event logs here, if it arrives. But a line names a winEvent by window, class, `objectID`, `childID` and process only, and the NVDA object by Python's default repr (`IAccessibleHandler/utils.py:46–69`), never by its name. So the log alone cannot say a focus event was Page 12's: "What to read from it" ties it through the page's own focus log, as an inference.
   - **`speechManager`:** what is queued, spoken and cancelled, as "SpeechManager- …" (`speech/manager.py:43–49`). NVDA cancels focus speech it judges expired by default (`featureFlag.cancelExpiredFocusSpeech`, `configSpec.py:371`; `eventHandler.py:295–310`). If Page 12's report is dropped that way, this shows it.
   - **`events`:** a focus event dropped below the lock screen (`eventHandler.py:181, 324, 381`), its only use.
   - **`timeSinceInput`:** "… sec since input" before speech (`inputCore.py:1073–1078`), to time the report after the Enter.
   - Not taken: `UIA` (Chrome's document is not UIA here), `speech` (a type check that logs nothing, `speech/types.py:29–31`), and the rest (braille, audio, add-ons, the remote client).
   - The no-query cases keep `022af`'s IO level, so a run can tell whether the deeper log changed the timing. That is the reason for four cases, not two.
   - `NVDA_LOG` and `nvdaStartOptions()` move into `probe.ts`. `fixtures.ts` builds the same options from them as before; the probe file sets the deeper ones by `test.use` in a describe of its own, under NVDA only.
4. **Each NVDA attempt keeps its own log.** NVDA renames `nvda.log` at each start, and guidepup starts one NVDA a test. So the probe file's `afterEach`, which asks for no fixture (`022aw`), copies `%TEMP%\nvda.log` to the attempt's own `nvda.log` (`test-results/<attempt>/`), when the body ran under NVDA, before NVDA is stopped. The record names it (`nvdaLog`). It is read and written, not copied, since NVDA holds the file open. A copy that fails prints a line and costs the log, never the record. This set only: `022bq` makes it every probe's.
5. **The probe file,** `tests/sr/probe-pagination-end.probe.ts`, shaped as `probe-022be.probe.ts`: routed pages, parallel mode, one worker, retries 0. Each case takes P2's steps: open at page 5; Page 12, then Page 11, each focused and pressed by Enter; Next focused, the log cleared; then Enter in the one window, `after`. P2's judgement, F1 of "Page 12" with "Page 12 of 12" taken out, is kept as `advisory`, never asserted. A dry run asserts the DOM facts: focus on Page 12, Page 12 current, Next gone, the status's words, and the Enter's order (A: "remove Next, focused", then "focus page 12"; B: the reverse).
6. **The workflow.** `matrix.yml`'s `probe` choice becomes `[none, "019f", "022ak", "022be", "pagination-end"]`, and the bootstrap's with it. Nothing else changes.

**Why fifteen repeats, under every pair.** Playwright clones a file per repeat, so the four cases interleave (A, B, A, B, …) and a shard takes a contiguous slice. 4 × 15 = 60 runs a pair; three NVDA shards take 20 each, which is **each case five times on each N-chr runner**, as the ruling asks. The memo finds the failure follows the runner (§3), so A and B are compared on one runner, three runners a dispatch. The other three pairs run as controls: P2 passes there, and a fix built from B must cost no pair its "Page 12".

**The deadlines hold (INFERRED, from the earlier sets' times).** NVDA: P2 takes 16.4 to 20.2 s an attempt in the push runs (the memo §2, §3); with the deeper log and the log copy, take 25 s. 20 × 25 s = **8.3 minutes**, inside the 40-minute test step. VoiceOver: 12 runs a shard. `022be`'s slowest was 56.1 s a run with every attempt recorded; P2 has one 6 s window, so 12 × 56.1 s = 11.2 minutes, plus one restart and one start retry (4.8 minutes) is **16 minutes**.

## The check

`tests/unit/sr-probe.test.ts` (four `022by` groups) and `workflow.test.ts`:

- **The workflow offers `pagination-end`,** in `matrix.yml` and the bootstrap alike; `probeSet("pagination-end")` resolves.
- **The set:** its folder and two pages (comment, ready mark), the four cases, fifteen repeats; the other sets unchanged; the two pages equal outside their header and `go()`, A's `render(` before its `.focus()`, B's after.
- **The routes:** both pages in both modes served whole; another set's page, a traversal and another path 404.
- **NVDA's log:** `NVDA_LOG`'s two depths; `nvdaStartOptions()`; the fixtures build from it; an `?events` case's `test.use` under NVDA only; `keepLog()` writes a log and keeps nothing without one; the `afterEach` asks for no fixture and keeps the log when the body ran under NVDA.
- **The config and listing:** only the probe file, retries 0, `repeatEach` 15, no server, one worker; 60 runs; each N-chr shard 20 runs, each case five times; each VoiceOver shard 12.
- **The dry run,** `SR_PROBE=pagination-end SR_DRY=1 bun run test:sr --project=<browser>`: 60 of 60, every DOM fact holding.

## Landing notes

Built in a lane-E worktree on `release/0.13.0` at `a426697`, macOS, Bun 1.4.4, Playwright 1.64.1. No file under `src/`, `static/` or `tokens/` changed. No screen reader ran on this machine.

**Failing first (EXECUTED).** The checks were written before anything else. With only them: **15 failed, 97 passed** across the two files. Among the 15: `workflow.test.ts`'s probe choices (`- "pagination-end"` missing), and `probeSet("pagination-end")`, which threw "SR_PROBE names no probe set: "pagination-end"; the sets are 019f, 022ak, 022be". The two `022by` tests that passed pin what already held: the other sets unchanged, and the 404s.

**A mutation of the pages (EXECUTED).** A's `go()` given B's early focus (one line): 15 of 15 `end a-as-built` dry runs failed on "the Enter's order: remove Next, focused, then focus page 12", each still printing its `[probe pagination-end]` line. Restored. So the order fact reads the page.

**`test.use` reaches the fixtures (EXECUTED).** A scratch file under `tests/sr/`, run dry through a scratch config, removed after: in a describe with `test.use({ screenReaderStartOptions: nvdaStartOptions(NVDA_LOG.events) })`, both the fixture and `sr.options.start` held the events depth; outside it, the default.

**After (EXECUTED).**

- `sr-probe.test.ts` and `workflow.test.ts`: 112 of 112.
- The probe dry, `SR_PROBE=pagination-end SR_DRY=1 bun run test:sr --project=<browser>`: 60 of 60 in each, `chromium` 26.6 s, `webkit` 41.1 s, `firefox` 59.7 s; 60 `[probe pagination-end]` lines each, no fact false. A's 30 runs logged "remove Next, focused", then "focus page 12"; B's 30 the reverse.
- `bun run check`: 2525 files, 0 errors, 0 warnings. `bun run lint`: clean.
- `bun test ./tests/unit`: 2935 pass, 0 fail, 89 files, 86.3 s. No timeout to re-run.
- `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped as usual.
- The normal dry speech suite, `SR_DRY=1 bun run test:sr --project=chromium`: 90 of 90 (1.4 min). No probe file loaded.
- Under Node 22.14.0, `npx playwright test --config playwright.sr.config.ts --list`: "Total: 270 tests in 32 files"; with `MUTATE=true`, the same; with `SR_PROBE=pagination-end`, "Total: 180 tests in 1 file" (60 a project).
- `bun scripts/bench/kuiper.ts`: governance reads 129 specifications and 145 reviews.

**What a run will add.** An `?events` attempt's log may be several megabytes (INFERRED: DEBUG with every winEvent). Ten such attempts a shard sit in `sr-nvda-chromium-<k>`'s `test-results/`, kept 14 days. The `report` job downloads them with the rest of `sr-*` (`pattern: sr-*`): it does not read them, but it pays for the download. The run's reading notes record the size of one `?events` `nvda.log` and of each `sr-nvda-chromium-<k>` artifact, so `022bq` starts from a measured size. The end-of-job `nvda-log-*` upload (`022af`) is unchanged and still holds the shard's last two sessions.

**The scorecard:** no row moves (a harness change).

**How the probe run is dispatched,** once this change is reviewed and on `release/0.13.0`, when no push run waits for the macOS runners. The design lead dispatches it (roadmap §6 Q9, Q12):

```
gh workflow run matrix.yml --ref release/0.13.0 -f probe=pagination-end
```

It is titled `matrix (probe pagination-end)`, in its own concurrency group, and runs `build`, the ten VoiceOver and six NVDA shards, `report` and `gate`.

**What to read from it.**

- `gh run view <id> --log | grep '\[probe pagination-end\]'`: one JSON line a run, 60 a pair. A record whose `status` is not `passed`, or whose `error` is not null, is lost, not a run: count it apart, with its error.
- **NVDA's logs:** `gh run download <id> -n sr-nvda-chromium-<k>`; each attempt's `test-results/<attempt>/nvda.log`, named by the record's `nvdaLog`. First, quote one "Speaking" line and one "Processing focus winEvent" line from an `?events` attempt: they show NVDA took the levels from the session's `nvda.ini` (`022bq`'s condition). If neither shows, the log channel failed, and the probe is supporting only.
- **Sizes:** record the size of one `?events` `nvda.log`, and of each `sr-nvda-chromium-<k>` artifact (`gh api repos/{owner}/{repo}/actions/runs/<id>/artifacts`).
- **The calibration:** A reproduces P2 in a run when its `after` window names "Page 1" and not "Page 12" (its advisory F1 not empty). A runner where A never fails at the IO depth says nothing about B, and is left out of the counts below.
- **The answer** (the memo §7; the review's finding 1). Counts are taken at the IO depth, the control, pooled over the N-chr runners where A failed at least once at that depth. Each runner gives A and B five runs each there.
  - **Kuiper's to fix** when B fails none of its runs there and A fails at least 5 of its at most 15 (one-sided Fisher exact, p ≤ 0.021). On a single runner, 5 against 5, A must fail at least 4 (p = 0.024). Then a small change to `go()`: focus the target before the page changes, when the pressed end control will vanish. P2 is its check, already seen failing. B must also read "Page 12" in every run of the other three pairs.
  - **Both fail** when B fails at least half as often as A there. Then read the `?events` logs (below).
  - **Inconclusive** otherwise: A fails fewer times than the threshold, or B fails at all but less than half as often as A. Dispatch again, and pool the second run's counts with the first.
  - The events-depth counts are given beside these, as supporting evidence only.
- **Reading the `?events` logs** (the review's finding 2).
  - **The focus event is tied to Page 12 by inference only.** The page's `probeLog` for the attempt holds exactly one focus after the Enter, "focus page 12". So a focus winEvent on Chrome's render window, after the Enter's "… sec since input" line, whose `childID` is not the document's, is taken as Page 12's. The document's `childID` comes from its own focus or load event at the open. This is INFERRED, and a reader line cites it as such.
  - **The direct evidence is speech.** A "Speaking" line naming "Page 12", or the speech manager's lines for its sequence (queued, then cancelled as expired or spoken). A "Speaking" line is logged before the speech manager may cancel it (`speech/speech.py:1197–1199`). So it shows the speech was made, not heard. What was heard is the guidepup capture.
  - A focus event taken as Page 12's, then "Speaking" with "Page 1", or Page 12's speech cancelled as expired ("SpeechManager- …"), makes a `022af` reader line possible. Its culprit is `nvda` or `chromium` by what the log shows. It also needs axe passing on the example in every engine, and a source reading.
- **The two depths:** if A fails at the IO level but not at the events depth (or the reverse), the deeper log changed the timing. Say so; read the speech from the IO cases and the events only as supporting. **A reader line cites the log of an `?events` A attempt whose `after` window holds the IO failure's phrase word for word** (the review's finding 6). If no events attempt does, the log channel did not reproduce the failure, and the probe is supporting only (`022af` decision 3).
- **Amended 2026-12-06 ([`022bz`](022bz-the-probe-runs-the-real-example-too.md), from [the run memo](../research/2026-12-06-022by-probe-run.md) §3 and §5; the design lead's rulings on `022bz`'s review, 2026-12-06):** this one rule replaces "The calibration" and the choice of runners in "The answer". Case C, P2's steps on the real `/example/pagination/buttons/`, is the reproduction check. At no query it starts NVDA exactly as P2 does in a push run (NVDA's default log level, INFO), so it differs from P2 in nothing; its `?events` runs are supporting only. **C fails on a runner** when at least one of its five no-query runs fails (its advisory F1 not empty). **C passes on a runner** when none does (0 of 5): that runner did not reproduce P2 and is left out. **The pool** is the N-chr runners where C failed at least once. On them, A and B are counted at the IO depth, and the thresholds of "The answer" apply as written. **A runner where C failed and A passed** (0 of 5 at the IO depth) shows the bare page is not faithful there. It stops the ruling on every runner until the bare page is made faithful: find what the real page has that A lacks. The pool's counts are then reported, not acted on. The events-log anchor for the Enter is Next's `EVENT_OBJECT_HIDE` (its `childID` from its focus just before), not "… sec since input", since NVDA logs no input line for Playwright's Enter.

**The fix round (2026-12-06),** from the change review, each with its fix text:

- **Medium 1, the reading rule had no threshold:** "The answer" now decides on the IO-level counts pooled over runners where A failed at least once: Kuiper's when B fails 0 and A at least 5 of at most 15; both fail when B fails at least half as often as A; otherwise inconclusive, dispatch again and pool.
- **Medium 2, the log cannot name Page 12:** "The fix" item 3, "Reading the `?events` logs" and `NVDA_LOG`'s comment in `probe.ts` say a focus event is tied to Page 12 only through the page's focus log (INFERRED), that speech lines are the direct evidence, and that a "Speaking" line shows speech made, not heard.
- **Low 3:** both pages' `go()` read `getComputedStyle(list).display` before the focus, and focus only when the list shows, as the item does.
- **Low 4:** both pages wrap the table in the item's scroll container, `div[data-slot="table-container"]`.
- **Low 5:** the landing notes say `report` downloads the kept logs with `sr-*`; the reading notes record the actual sizes.
- **Low 6:** "The two depths" names which `?events` attempt a reader line may cite.
- The two pages are still the same outside their header and `go()` (the unit test holds it).

**After the fix round (EXECUTED).** `sr-probe.test.ts` and `workflow.test.ts`: 112 of 112. The probe dry in Chromium: 60 of 60 (24.4 s), 60 `[probe pagination-end]` lines, no fact false; A's 30 runs still "remove Next, focused", then "focus page 12", B's 30 the reverse. `bun run check`: 2525 files, 0 errors, 0 warnings. `bun run lint`: clean. `bun test ./tests/unit`: 2935 pass, 0 fail, 89 files, 84.4 s; no timeout. `release-check --before-ci`: exit 0. Under Node 22.14.0: 270 tests in 32 files, the same with `MUTATE=true`, 180 in 1 file with `SR_PROBE=pagination-end`.
