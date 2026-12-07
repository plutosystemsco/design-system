# Review of 022by — A probe for NVDA at pagination's end (the built change)

Reviews the small change [`specifications/022by-a-probe-for-nvda-at-paginations-end.md`](../specifications/022by-a-probe-for-nvda-at-paginations-end.md) and its diff. Also read: [the P2 memo](../research/2026-12-06-nvda-pagination-p2.md), `pagination.svelte`, `pagination-pages.ts`, `status.svelte`, `table.svelte`, the example `examples/pagination/buttons.svelte` and its route, `tests/sr/pagination.sr.ts` (P2), `tests/sr/fixtures.ts`, guidepup's NVDA `start()` and `setConfig()` (`@guidepup/guidepup` 0.40.0), Svelte 5.57.3's `tick()`, and NVDA's source at tag `release-2026.3`. This reviewer wrote neither the specification nor the change (constitution §5).

- **Date:** 2026-12-06
- **Status:** in review; land with fixes: two Mediums, both in the specification's reading rules. No code needs to change.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** branch `worktree-agent-a737cbe25d5ee4104`, `d9fe9f8` on `a426697`: twelve files, +1147 −16.
- **Re-ran:** macOS, Bun 1.4.4, Playwright 1.64.1, Node 22.14.0, in the builder's worktree. No screen reader ran; the probe ran dry only (`SR_DRY=1`). `git status` was clean before this file.
  - `bun run check`: 2525 files, **0 errors, 0 warnings**, exit 0.
  - `bun run lint`: clean, exit 0.
  - `bun test ./tests/unit`: **2935 pass, 0 fail**, 2937 tests across 89 files, 83.8 s, exit 0. No timeout, so nothing to re-run.
  - `bun test tests/unit/workflow.test.ts tests/unit/sr-probe.test.ts`: **112 pass, 0 fail**. The `022by` groups alone (`-t 022by`): 16 pass.
  - `bun scripts/site/release-check.ts --before-ci`: **exit 0**. Its four CI-only checks were skipped by name.
  - `SR_DRY=1 SR_PROBE=pagination-end bun run test:sr --project=chromium`: **60 passed** (23.4 s), exit 0. There were 60 `[probe pagination-end]` lines, 15 a case. Every DOM fact held in all 60. Every `status` was `passed` and every `error` null. A's 30 records gave the order "remove Next, focused, then focus page 12"; B's 30 gave "focus page 12, then remove Next". `nvdaLog` was null in each, as it should be dry.
  - Node, `npx playwright test --config playwright.sr.config.ts --list`: **270 tests in 32 files** with no `SR_PROBE`; 270 with `SR_PROBE=none`; 270 with `MUTATE=true`; **180 in 1 file** with `SR_PROBE=pagination-end`. With `SR_READER=nvda` and `--project=chromium --shard=2/3`: 20 runs, each case 5 times, interleaved (A, B, A?events, B?events, …).
  - The start options, diffed: `fixtures.ts`'s old expression and `nvdaStartOptions(PROBE ? NVDA_LOG.io : null)` were evaluated for `SR_PROBE` unset, empty, `019f` and `pagination-end`. Their `JSON.stringify` outputs are **identical in all four**, key order included: `{"capture":true,"settings":{"virtualBuffers":{"passThroughAudioIndication":false}}}`, plus `"general":{"loggingLevel":"IO"}` on a probe run.
  - NVDA's source: `configSpec.py`, `logHandler.py`, `IAccessibleHandler/__init__.py`, `IAccessibleHandler/internalWinEventHandler.py`, `IAccessibleHandler/utils.py`, `speech/manager.py`, `speech/speech.py`, `speech/types.py`, `eventHandler.py`, `inputCore.py`, `config/__init__.py`, `NVDAObjects/__init__.py`, `NVDAObjects/IAccessible/__init__.py`, `baseObject.py` and `garbageHandler.py`. All were fetched from `raw.githubusercontent.com/nvaccess/nvda/release-2026.3/` into the session scratchpad and read there.
  - Not re-run: the checks failing first. A scratch worktree at `a426697` was refused by this session's permissions. The builder's 15 failing and 97 passing tests are taken as READ.

## Acceptance criteria against evidence

1. **The workflow offers `pagination-end`, in `matrix.yml` and the bootstrap alike, and `probeSet("pagination-end")` resolves.** Met (EXECUTED, `workflow.test.ts` and `sr-probe.test.ts`; READ, the diff). The `on:` blocks of the two files differ only in the push and pull-request triggers and the concurrency block, as before.
2. **A push run (`probe: none`) is unchanged.** Met (READ). On a push, `inputs.probe` is empty. Every condition that reads it (`matrix.yml` lines 25, 67, 79, 103, 143, 183, 309, 314, 382, 396, 402, 465) reads it as it did before. The only change is one more choice in the `options` list. `SR_PROBE` is empty, so `probeSet()` returns null, `PROBE` is false, and the fixtures build the same options as before (Re-ran, the diff of the options). The no-probe listing is unchanged at 270.
3. **The set: its folder, two pages with their comments and ready marks, four cases, fifteen repeats; the other sets unchanged.** Met (EXECUTED, the unit tests; READ, the files).
4. **The two pages differ only in their header and `go()`.** Met (EXECUTED: the unit test strips the `<title>`, the first comment and the `go:` block, and compares the rest; READ: `diff` of the two files shows exactly those three hunks).
5. **Page A reproduces the item's order.** Met, with two Lows (READ, compared line by line; findings 3 and 4).
   - **The microtask order.** Svelte 5.57.3 runs without async mode: `vite.config.ts` sets no `compilerOptions.experimental.async`, and `tick()` is `await Promise.resolve(); flushSync();` (`runtime.js:507–523`). The press sets `page`. Svelte's flush updates the DOM a microtask later. Two more microtasks later, the `await tick()` in `go()` returns and focus moves. Page A renders at microtask 1 and focuses at microtask 2. Both stay inside the press's task. Chrome builds its accessibility events only at its next lifecycle update, not between microtasks. So one microtask more or less changes nothing NVDA can see. INFERRED from Chrome's deferred event processing.
   - **The DOM writes.** In Svelte's flush the table comes first (the example's rows, a keyed each, all five rows new). Then come the pager's parts in template order: Previous kept with its `data-pagination-to` updated; the keyed list, where on 11→12 the slots are the same, so no node moves and only `aria-current` and the class change; the summary's text; Next's `if` block, which removes the focused button and adds the inert placeholder; and the status's `$effect`, which empties `said`. A's `render()` makes the same writes in the same order. A's `slots()` matches `paginationPages(page, 12, 1)` (near the start at `current <= 4`, near the end at `current >= 9`). Its keyed list moves no node on 5→12 or 12→11.
   - **The status.** The item sets `said = ""` in the flush, then sets the text in a `requestAnimationFrame` (`pagination.svelte`), and `Status` writes the text it is given (`status.svelte`; no repeat on 11→12). A empties the region in `render()` and fills it in a frame. The region is the same in both: `role="status"`, `aria-live="polite"`, `aria-atomic="true"`, inside the nav.
   - **The steps.** The probe takes P2's steps: open at page 5, then Page 12, Page 11, and Next, each pressed by Enter with focus on it. It adds one `page.evaluate` between focusing Next and the judged Enter, to clear `probeLog`. That is a protocol round trip before the window opens, not inside it.
   - So if B passes where A fails on the same runner, that means "the order Kuiper controls". B moves focus to Page 12 in the handler, before the page changes, and is otherwise A. That is the memo's candidate fix.
6. **The routes serve both pages in both modes, and 404 anything else.** Met (EXECUTED, the unit tests).
7. **`NVDA_LOG` has two depths; `nvdaStartOptions()` keeps 022q's setting; the fixtures build from it; an `?events` case's `test.use` applies under NVDA only.** Met (EXECUTED, the unit tests and the options diff; READ, the probe file). guidepup's `setConfig()` deep-merges the settings into the session's `nvda.ini` without mutating them (`deepMerge.js`), so sharing `NVDA_LOG`'s objects between tests is safe. `buildIni()` writes `[debugLog]` as a section of its own, with `True` for `true`. The builder's scratch test, which shows `test.use` reaching both the fixture and `sr.options.start`, was READ, not re-run.
8. **The log categories can show a focus event, and speech for "Page 1".** Partly met (READ, NVDA 2026.3; finding 2).
   - The level and the categories are right. `loggingLevel` is read from `nvda.ini` unless forced (`logHandler.py:682–712`). Nothing forces it: guidepup spawns NVDA with `--config-path` only (`start.js`). DEBUG is 10 and IO is 12 (`logHandler.py:221–231`), so "Speaking" lines stay.
   - `[debugLog]` lists `MSAA`, `speechManager`, `events` and `timeSinceInput` (`configSpec.py:336–355`). `MSAA` gates "Hook received winEvent" (`internalWinEventHandler.py:80–83`), "Processing focus winEvent" (`IAccessibleHandler/__init__.py:702–705`), "Successfully created NVDA event …" (`:610–614`), and the drop reasons in `processFocusNVDAEvent` (`:775–781`).
   - The speech is visible. "Speaking %r" is logged at IO in `speak()` before the speech manager can cancel it (`speech.py:1197–1199`). `timeSinceInput` adds "… sec since input" just before it (`inputCore.py:1067–1078`). `speechManager` logs "SpeechManager- …", and the expired-focus cancel is on by default (`manager.py:34–36`).
   - The builder's choices of what not to take hold. `speech` only gates a type check (`types.py:29–31, 68`). `allowInChromium` defaults to "when necessary" (`configSpec.py:306–307`, `config/__init__.py:1555–1567`).
   - What the categories cannot do is name the object a focus event is for (finding 2).
9. **Each NVDA attempt keeps its own log.** Met (READ; EXECUTED dry, `nvdaLog: null`).
   - NVDA renames `nvda.log` to `nvda-old.log` at each start (`logHandler.py:640–652`). guidepup's `screenReader` fixture is test-scoped (`screenReaderTest.js`), and Playwright runs `afterEach` before it tears test-scoped fixtures down. So the copy is taken while this attempt's NVDA is still running and its log is still this attempt's.
   - NVDA's `FileHandler` flushes each record. `versions.ts` already reads the same file during a run (022af decision 9).
   - Playwright's default `preserveOutput` is `always`, and the config does not set it. So passing attempts keep their `test-results/<attempt>/nvda.log`. The `nvda` job uploads `test-results/` on `always()`.
10. **The config and listing: only the probe file, retries 0, `repeatEach` 15, no server, one worker; 60 runs; each N-chr shard 20 runs, each case five times; each VoiceOver shard 12.** Met (EXECUTED: unit tests, Bun and Node listings).
11. **The dry run: 60 of 60, every DOM fact holding.** Met (EXECUTED, Chromium; see Re-ran). Firefox and WebKit were not re-run: the brief asked for Chromium.
12. **The deeper log could change the timing.** Addressed by the design (READ). With `MSAA` on, NVDA formats every winEvent it receives, the dropped location changes too. Each format makes `getClassName`, `getWindowThreadProcessID` and an app-module lookup (`internalWinEventHandler.py:80–83`, `utils.py:46–69`). So the events depth slows NVDA's event handling. It is not only "more lines", and it can move the fault either way. The IO cases run the same steps, interleaved on the same runner. They are the right control, and the specification already says to read speech from them when the two depths disagree.
13. **Artifact size.** Acceptable (INFERRED). A DEBUG log with every winEvent over about 20 s of Chrome may run from a few to some tens of megabytes. Ten such logs a shard sit in `sr-nvda-chromium-<k>` for 14 days, where text zips well. The landing notes leave out one point, which is finding 5.
14. **Constitution §4 and §6.** Met (READ; below).

## Findings, most severe first

1. **Medium: the reading rule has no threshold, so one failure of A can decide the question** (`022by…md`, "What to read from it", "The answer, per N-chr runner where A fails").
   The rule calls it Kuiper's to fix when "B reads 'Page 12' in each of its runs" on a runner "where A fails". It takes one failure of A to count. Each case runs five times a runner at each depth.
   Failure: on a fast runner, A fails 1 of 5 and B passes 5 of 5. The rule reads "Kuiper's to fix". Yet if B had A's failure rate, a 1-to-0 split would arise by chance half the time (one-sided Fisher exact test, p = 0.50). At 3 of 5 against 0 of 5 it is p = 0.083. The rule also says nothing when B fails fewer times than A but not never, such as A 5 of 5 and B 1 of 5. That is neither "B reads in each run" nor clearly "both fail".
   Fix: in "What to read from it", replace the per-runner rule with counts at the IO depth (the control). Pool the runners where A failed at least once at that depth.
   - **Kuiper's to fix** when B fails none of its runs there and A fails at least 5 of at most 15. That is one-sided Fisher p ≤ 0.021. On a single runner (5 against 5), A must fail at least 4 (p = 0.024).
   - **Both fail** when B fails at least half as often as A there. Then read the `?events` logs as the rule says now.
   - **Inconclusive** otherwise: A fails fewer than the threshold, or B fails at all but less than half as often as A. Dispatch again, and pool the second run's counts with the first.
   - Keep the rule that B must read in every run of the other three pairs.
   - Give the events-depth counts beside these, as supporting evidence.
2. **Medium: the events log cannot name Page 12 as the object of a focus event** (`022by…md`, "The fix" item 3, `MSAA`: "Page 12's focus event logs here, if it arrives"; "What to read from it": "Page 12's gainFocus arriving"; `probe.ts`'s `NVDA_LOG` comment).
   Every `MSAA` line names a winEvent by window, class, `objectID`, `childID` and process only (`IAccessibleHandler/utils.py:46–69`). The NVDA object appears through Python's default repr (`<NVDAObjects.… object at 0x…>`), since no class in the chain defines `__repr__` (READ: `NVDAObjects/__init__.py`, `NVDAObjects/IAccessible/__init__.py`, `baseObject.py`, `garbageHandler.py`). Only speech lines carry words.
   Failure: in a failing A attempt where NVDA drops the focus event before it makes any speech (the memo's likeliest story, §6), the log shows "Processing focus winEvent: window … (Chrome_RenderWidgetHostHWND), objectID OBJID_CLIENT, childID -1234 …", then "Speaking [… '1', 'button', 'Page 1' …]". Nothing in it says the event was Page 12's. A reader line resting on "Page 12's gainFocus arrived" would present an inference as READ.
   A second trap: "Speaking [...]" is logged in `speak()` before the speech manager may cancel the sequence as expired (`speech.py:1197–1199`). So a "Speaking" line naming "Page 12" shows the speech was made, not that it was heard. The guidepup capture is what was heard.
   Fix: say, in "What to read from it" and in `NVDA_LOG`'s comment, how the event is tied to Page 12, and label that INFERRED.
   - The page's `probeLog` for the attempt holds exactly one focus after the Enter, "focus page 12". So a focus winEvent on Chrome's render window, after the Enter's "sec since input" line, whose `childID` is not the document's, is taken as Page 12's. The document's `childID` comes from its own focus or load event at the start.
   - Direct evidence of Page 12 is speech: a "Speaking" line naming "Page 12" (made), or the speech manager's lines for its sequence (queued, then cancelled or spoken).
   - Say that a "Speaking" line alone does not show the words were heard.
   - A reader line then cites the inference as INFERRED, beside `022af`'s other conditions (axe in every engine, a source reading).
3. **Low: A leaves out the item's style read before the focus** (`a-as-built.html`, `go()`; `pagination.svelte`, `go()`: `getComputedStyle(list).display`).
   Failure: none expected. `focus()` already forces a style update, so the read adds no new lifecycle step. But "the item as built" should not leave out a forced recalc between the removal and the focus.
   Fix: in both pages' `go()`, before the focus, read `getComputedStyle(list).display !== "none"` and focus only when it is true, as the item does. B's early focus does the same, since a Kuiper fix built from B would also choose its target by it. The unit test still holds the pages equal outside `go()`.
4. **Low: A leaves out the table's scroll container** (`a-as-built.html` and `b-focus-first.html`; `table.svelte`: `div[data-slot="table-container"]`, `relative w-full overflow-x-auto`).
   Failure: none expected. The container has no role or name without `label`, and the table does not overflow at 1440. But the pages claim the example's structure, and the container sits in Chrome's tree between the table and the nav.
   Fix: wrap each page's `<table>` in `<div data-slot="table-container" style="position: relative; width: 100%; overflow-x: auto">`, in both pages alike.
5. **Low: the `report` job downloads every kept log** (`022by…md`, landing notes, "What a run will add": "`report` never reads them"; `matrix.yml`, `report`: `pattern: sr-*`).
   `report` downloads every `sr-*` artifact, `test-results/` included. So each NVDA shard's ten `?events` logs are downloaded there too. The job does not read them, but it pays for the download. The size is INFERRED only.
   Fix: in the landing notes, say that `report` downloads them with the rest of `sr-*`. In the run's reading notes, record the size of one `?events` `nvda.log` and of each `sr-nvda-chromium-<k>` artifact. Then `022bq`, which makes the copy every probe's, starts from a measured size.
6. **Low: a reader line needs an events attempt that fails as the IO cases do** (`022by…md`, "The two depths").
   The specification says that when the depths disagree, the speech is read from the IO cases and the events log only as support. It does not say which `?events` attempt's log may stand for the IO failure.
   Failure: A fails at the IO depth with "1, button, Page 1", and at the events depth with some other phrase, or passes. A log from an attempt that heard something else is then cited as the IO failure's evidence.
   Fix: add to "The two depths" that a reader line cites the log of an `?events` A attempt whose `after` window holds the IO failure's phrase word for word. If no events attempt does, the log channel did not reproduce the failure, and the probe is supporting only (`022af` decision 3).

## Constitution checks

- §4.1 source, not a package: unaffected. No file under `src/`, `static/` or `tokens/` changed. The probe pages are research evidence, served only by `page.route`.
- §4.3 tokens are the one source: unaffected. The pages are bare research HTML, not items. They name no colour but `currentColor`.
- §4.4 accessible and proven: this is the harness by which `022af` decision 3 may show a reader's fault with evidence. It judges nothing, and no speech test or item changes.
- §4.5 and §4.6 pins and dependencies: none added. The workflow's actions are unchanged.
- §5 small change: it fits the track as `022be` did. The check was seen failing first (READ: the builder's 15 failing tests).
- §6: not pushed, no tag. The dispatch stays the design lead's (roadmap §6 Q9, Q12).
- The scorecard: no row moves. A harness change, as the specification says.

## Verdict

Does not land yet: findings 1 and 2. Both are fixes to the specification's reading rules, which the review's text closes without any change to code. With them applied, the change lands and the probe can be dispatched. The four Lows may be fixed in the same pass.

## Disposition

_(For the author.)_

The author, 2026-12-06: all six applied with the review's fix text (the specification's Landing notes, "The fix round").

1. **Medium 1, fixed:** "The answer" decides on the IO-level counts pooled over the runners where A failed at least once. It is Kuiper's when B fails 0 and A fails at least 5 of at most 15, or at least 4 of 5 on one runner. It is "both fail" when B fails at least half as often as A. Otherwise it is inconclusive: dispatch again and pool. B must still read in every run of the other three pairs. The events-depth counts are supporting only.
2. **Medium 2, fixed:** item 3, the new "Reading the `?events` logs", and `NVDA_LOG`'s comment in `probe.ts` say the log names no object by name. A focus event is tied to Page 12 only through the page's `probeLog` (exactly one focus after the Enter, "focus page 12"), and that is INFERRED. Speech lines are the direct evidence, and a "Speaking" line shows speech made, not heard.
3. **Low 3, fixed:** both pages' `go()` read `getComputedStyle(list).display` before the focus.
4. **Low 4, fixed:** both pages wrap the table in `div[data-slot="table-container"]`. The pages stay equal outside their header and `go()`, and the unit test is green.
5. **Low 5, fixed:** the landing notes now say `report` downloads the kept logs with `sr-*`. The reading notes record the sizes of one `?events` log and of each `sr-nvda-chromium-<k>`.
6. **Low 6, fixed:** "The two depths" requires a reader line to cite an `?events` A attempt whose `after` window holds the IO failure's phrase word for word. Without one, the probe is supporting only.

Re-run after the fixes: 112 of 112 in the two test files; the probe dry in Chromium 60 of 60; check 0 errors; lint clean; unit 2935 pass, 0 fail; `release-check --before-ci` exit 0; the Node listing 270, 270 and 180.
