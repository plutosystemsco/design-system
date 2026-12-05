# 022aw — "VoiceOver cannot be started" retries once

- **Status:** landed 2026-12-05, after its change review. Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes how the suite starts VoiceOver, and how the `019f` probe file prints its record. No item changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022ad` (the bound, the restart and its `[sr]` line), `022ag` (the probe record, its fix 6), `022ao` (the retry's shape and its review).
- **Found by:** [the first `019f` probe run](../research/2026-12-05-the-019f-probe-run.md), cited as *the memo*: §1.2, §6.2, §8 item 3. The roadmap's `022aw` row.

Terms. _VO wk_ is VoiceOver with WebKit, _VO chr_ VoiceOver with Chromium. An _attempt_ is one run of a test, its retries counted apart. The _record_ is a probe test's `[probe 019f] {...}` line and its `probe.json`.

## The defect

**What happened (READ, the memo §1.2 and §6.2; the job logs).** Two sightings. The probe run's `voiceover (webkit, 1)` lost K1 B plain, repeat 0, in 12.1 s. Run 12's `voiceover (chromium, 4)` lost the first attempt of the sidebar's sheet at 360 px; its retry passed. Both logs print the same chain, from guidepup's `screenReader` fixture (`screenReaderTest.js:55`):

```
Error: VoiceOver cannot be started
  [cause]: Error: VoiceOver cannot be started      (requestStart, start.js)
  [cause]: SystemError: spawnSync /usr/bin/osascript ETIMEDOUT
```

Run 9's memo has it as row 29, flaky in every push run. A probe run has no retries (`022ag` fix 2), so one such start fails the job.

**What guidepup does (READ, `@guidepup/guidepup` 0.40.0, `lib/macOS/VoiceOver/`).** `start.js`'s `requestStart()` asks VoiceOver to start through `osascript`, by `execFileSync` with a 5 s timeout, and wraps a failure as `VoiceOver cannot be started`. `VoiceOver.js`'s `start()` tries twice (`#START_ATTEMPTS`), back to back, then wraps the last error once more. Its `finally` runs its teardown handler: VoiceOver is quit and its preferences unmounted. So 12.1 s is two timed-out `osascript` calls. A later `start()` is allowed (`#started` and `#starting` are false), and it quits any VoiceOver first.

**A gap in `022ag` (READ, the memo §1.2).** No record was printed for the lost case. The probe file's `afterEach` asked for the `sr` fixture, which needs `screenReader`, whose start had failed. And the case was stored by the test body, which never ran.

## The fix

All in `tests/sr/`. guidepup is not changed. Nothing in `src/` or `static/` changes.

1. **Matched whole** (`sr.ts`, `startTimedOut`). Every link of the error's chain but the last is exactly `VoiceOver cannot be started`; the last is exactly `spawnSync /usr/bin/osascript ETIMEDOUT`, with no cause of its own. One wrap or two match; any other wording, cause or link between does not.
2. **One retry, under VoiceOver only** (`startWithRetry`). A matched first error waits `START_PAUSE_MS` (5 s), then calls guidepup's `start()` once more with the same options, bounded by `START_RETRY_MS` (60 s). Nothing is stopped first: guidepup's failed start already quit VoiceOver. The pause is INFERRED: guidepup's own two tries, back to back, both timed out, and each test's next attempt, seconds later in a new worker, started.
3. **The first error is kept.** A retry that starts VoiceOver gives the note `start: guidepup's start() threw "<chain>" after N s; retried once, and VoiceOver started (first N s, pause 5 s, retry N s)`. It is printed as an `[sr]` line, and `sr` records it as the window `start: retry` in `phrases.json`.
4. **A second failure fails.** If the retry throws anything, or does not end within its bound, the test fails with `<first>, and again on its one retry: <threw "<chain>" | did not end within 60 s> (times)`, its cause the second error, also printed as an `[sr]` line. That error does not match (1), so nothing retries it. There is no third start.
5. **Any other error is thrown on**, unchanged, at once: under VoiceOver any other start error, and under NVDA, Orca or a dry run every error.
6. **Where it runs** (`fixtures.ts`). An automatic fixture, `startRetry`, set up before guidepup's `screenReader` fixture, sets `startWithRetry` on guidepup's `screenReader` object for one call (`onceWrapped`). The first call restores the object, so `022ad`'s restart reaches guidepup's own `start()`. The fixture's teardown restores it if no call came.
7. **The record is never lost** (`probe-019f.probe.ts`, `probe.ts`). The hook asks for no fixture. It finds its case by its test's title, and the windows through the `Sr` the body stored. `probeRecord()` builds the record as before, plus `error`: Playwright's reported chain, `Error: … ← … ← SystemError: …`, or null. With no body run, the windows, advisory faults, DOM facts and faults are empty.

**Bounded.** The worst case before the first window: guidepup's own start (about 12 s seen), 5 s, and 60 s. That is inside the suite's 5-minute test timeout.

**What it cannot hide.** The start runs before any page is opened or any speech is heard. The retried error is guidepup's own `osascript` call timing out, which holds no Kuiper code. A second failure still fails the test, and the first error is printed and kept either way.

## The check

- `tests/unit/sr-harness.test.ts`, "022aw", with a scripted start: the match holds the chain seen and its single wrap, and not ten near misses (no cause, another cause, a trailing space, a prefix, another path, another link between, a cause alone); a start that ends runs once, silent; fail then start: two calls, the pause kept, the note and one `[sr]` line; fail twice: both named, the second as the cause, no third call, and the thrown error does not match; a retry that hangs fails within its bound; a retry that throws another error fails naming it; any other first error, and the matched error under NVDA, Orca or dry, is thrown on, one call; the bounds fit 5 minutes; `onceWrapped` wraps one call and restores the object; `@guidepup/playwright` resolves the same `@guidepup/guidepup` as the suite, so the fixture's wrapper is on the object guidepup's fixture calls.
- `tests/unit/sr-probe.test.ts`, "022aw": a record with no run names the case, status and chain; a record with a run is as before, with `error: null`; the chain's forms; the probe file's `afterEach` asks for no fixture.
- A throwaway probe (not committed): the dry `screenReader` fixture made to throw the chain, and the dry probe K1 B run in Chromium.

## Landing notes

Run in this worktree on `bff96b5`, macOS, Bun 1.4.4, Playwright 1.64.1.

**Failing first (EXECUTED).** With the tests written and the code unchanged, both files failed to load (`Export named 'CANNOT_START' not found`). With stubs exported (no match, a start called once, no wrap, the old record): 10 of the 16 new tests failed. The six that passed pin what must not change: the near misses, a start that ends, other errors, other readers, the bounds, one guidepup. The throwaway probe on the old probe file failed with the chain, and printed no `[probe 019f]` line: the probe run's lost case, reproduced.

**After (EXECUTED).** The throwaway probe printed `[probe 019f] {…"status":"failed","windows":{},…,"error":"Error: VoiceOver cannot be started ← Error: VoiceOver cannot be started ← Error: spawnSync /usr/bin/osascript ETIMEDOUT"}`; the throwaway was removed. The same case, dry, without it: passed, its record with its windows.

- `sr-harness.test.ts`, `sr-probe.test.ts` and `sr-static.test.ts`: 83 of 83.
- The dry probe set, `SR_DRY=1 SR_PROBE=019f --repeat-each=1`: 27 of 27 in Chromium and in WebKit, 27 records each.

**The gate (EXECUTED).** `bun run check`: 2454 files, 0 errors. `bun run lint`: clean. `bun test ./tests/unit`: 2243 pass, 1 fail, `highlight-session.test.ts`'s streaming budget (11.6 ms against 5 ms, in 5.2 s, on a machine shared with other agents); that file re-run alone with `--timeout 30000`: 10 of 10. `bun scripts/site/release-check.ts --before-ci`: exit 0. The dry speech run, `SR_DRY=1 bun run test:sr` on a prebuilt site: Chromium 87 of 87 (1.3 min), WebKit 87 of 87 (1.4 min).

**Not run here.** No reader runs on this machine. The fixture's wrapper is reached only when guidepup starts VoiceOver.

**What the next push run must show.** In the `voiceover` logs:

- no attempt failing on guidepup's bare `Error: VoiceOver cannot be started` with an `osascript ETIMEDOUT` cause;
- if `osascript` times out: `[sr] <test>: start: guidepup's start() threw "VoiceOver cannot be started ← VoiceOver cannot be started ← SystemError: spawnSync /usr/bin/osascript ETIMEDOUT" after N s; retried once, and VoiceOver started (…)`, the test going on in the same attempt, and `start: retry` in its `phrases.json`;
- or the same first clause, then `, and again on its one retry: …`. Then the pause did not help, and the next memo should weigh a longer one, or the runner;
- NVDA: unchanged.

On the next probe dispatch, a test whose reader never starts prints its record with `status: "failed"` and `error`. Every record now carries `error`, null on a pass.

**The scorecard:** no row moves (a harness change).

**The change review** ([`../reviews/022aw-022ax-pr-2026-12-05.md`](../reviews/022aw-022ax-pr-2026-12-05.md)): land with fixes. Its Medium is closed here: a probe record with `status: "failed"` and a non-null `error` is a run that never happened, and the next probe memo's scripts (as `2026-12-05-the-019f-probe-run/verdicts.py` does not yet) must drop such records before counting verdicts; they are counted apart, as lost. Its Lows go to `022ay`.
