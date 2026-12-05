# 022av — The recording's five loose ends

- **Status:** landed 2026-12-05, after its change review (lands). Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes the speech suite's recording (`tests/sr/record.ts`, its fixture in `tests/sr/fixtures.ts`), the `matrix` workflow's run title and its bootstrap's, and their unit tests. No item changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022as` (the recording, its breaker, its pid files, its `record` input).
- **Found by:** [`022as`'s change review](../reviews/022as-voiceovers-tests-recorded-pr-2026-12-05.md), "Re-check", R1 to R5, all Low. The roadmap's `022av` row.

Terms. A _degraded attempt_ is one whose recording had no first frame, or whose stop needed SIGTERM or SIGKILL. The _breaker_ stops a shard's recording for the rest of its run. A _strike_ is one degraded attempt counted toward it.

## The defect

- **R1. A leftover pid is matched loosely** (`killLeftovers`). Any process whose command line holds the clip's path is killed. The re-check killed a `node` naming the clip (EXECUTED there).
- **R2. One slow start ends a shard's recording** (`finishAttempt`). The breaker trips on the first degraded attempt. VoiceOver and the browser start together on 3 cores, so the shard's first test can miss its first frame. Then the shard loses the clips the change exists for, on one hiccup.
- **R3. The 90 s slot is shared, and nothing pins its sum** (`ATTEMPT_MS`). Playwright gives a fixture's set-up and teardown one slot (READ there, `workerProcessEntry.js:136–144`). The comment says one each. A bound raised past the slot would fail the test, a verdict.
- **R4. A recording-off dispatch is titled `matrix`,** like a push run (`matrix.yml`'s `run-name`). Only its event tells them apart.
- **R5. A tripped breaker survives into the next run** in Playwright's UI and watch modes, which keep the output folder (`preserveOutputDir: true`, READ, `runner/index.js:7039`).

## The fix

1. **R1.** Once ffmpeg runs, the start reads its whole command line (`ps -ww -p <pid> -o command=`, bounded by `PS_MS`, 5 s) and writes it into the pid file. A later start kills that pid only when `ps` gives exactly that line. A pid file without one (an older shape) kills nothing. The line is read, not rebuilt from the arguments, because the process `ps` shows is the one spawned: a fake ffmpeg in a unit test is `/bin/sh <script> …`, the real one is the binary.
2. **R2.** A degraded attempt is a strike. The breaker trips at the second (`STRIKES`, 2), or once the shard's recording has cost `OVERHEAD_BUDGET_MS` (180 s) in all: each attempt's set-up (the leftover check, the first-frame wait) and teardown (the stop, the keep). The first strike prints `recording degraded: <attempt and why> (1 of 2; …)`, and its `recording.json` is kept as `degraded`. A trip prints `recording stops for this shard: 2 degraded attempts (…)` or `… its recording has cost N s, past its 180 s budget`, and is kept as `breaker`, as before.
   - **The headroom (INFERRED, from `022as`'s numbers).** A healthy attempt costs 2 to 3 s; a shard runs about 25, so about 1 minute. The worst a shard can spend is the budget and the attempt that crosses it at its worst (10 s and 30 s): 220 s, against 11.7 minutes of headroom (run 10's 28.3 of 40). A unit test holds that sum.
3. **R3.** The comment says the slot is shared. The slot holds `PS_MS` (5 s), the first frame (10 s), the stop (30 s) and `KEEP_MS` (10 s) for the keep: 55 s, under 90. A unit test holds the sum under `ATTEMPT_MS`. Normally one `ps` runs, for at most one leftover.
4. **R4.** `run-name` gains `inputs.record == 'off' && 'matrix (record off)'` before the plain `'matrix'`, in `matrix.yml` and its bootstrap. A mutation or probe run keeps its own title, which already sets it apart from a push run. `qualify.ts` refuses a dispatch on its event; the title is for people.
5. **R5.** The breaker and its strikes are shared through a file (`.sr-record/shard.json`) only in CI (`breakerShared`: `!!CI`). CI runs only the command line, whose output folder Playwright empties at each run's start. Locally the breaker is held by the worker, in module state, so it cannot outlive its run: each run's dispatcher starts its own workers and stops them at its end (READ, `runner/index.js`, `new Dispatcher` per phase, `dispatcher.stop()`). The price, locally: a worker started after a failure records again, at most two degraded attempts each. The pid files stay files everywhere, since they exist for a worker killed outright; with R1 a stale one kills only its own ffmpeg.

**What it cannot hide.** Nothing here changes a verdict. The recording still never fails a test: every path prints a line and goes on. The breaker now trips later, inside a bound the unit test holds against the shard's deadline.

## The check

- `tests/unit/sr-record.test.ts`, "022av":
  - R1: a live `/bin/sh` naming the clip in its command line, with a stale pid file, is left alone; the pid file holds the command line `ps` gives for the running fake, and goes at the stop. `022as`'s orphan test still kills the dead worker's ffmpeg.
  - R2: one no-frame attempt is a strike (its line, its note, `degraded`, no breaker); the second trips it, naming both; a fresh process then spawns nothing (the fake ran twice). A stop that needed SIGTERM: a strike, then a trip. A budget of 0.1 s trips on one healthy attempt, with no strike. The default budget and an attempt at its worst fit the headroom.
  - R3: the slot holds `PS_MS`, the first frame, the stop and `KEEP_MS`.
  - R5: a worker-held breaker trips and writes no file; a fresh process records again; `breakerShared` is true only under `CI`.
- `tests/unit/workflow.test.ts`: `run-name`'s text, and its value for a push, `record` off, auto, failed and all, a probe and a mutation, through a small evaluator of the expressions' operators. The same evaluator gives `SR_RECORD`'s value table from `022as`'s re-check.
- In Playwright, dry, WebKit, `SR_RECORD=failed`, with the binary moved aside: `status.sr.ts` and `tooltip.sr.ts`.

## Landing notes

Built in a lane-E worktree on `022at`, macOS, Bun 1.4.4, Playwright 1.64.1; the ffmpeg binary present and matching `022i`'s SHA-256.

**Failing first (EXECUTED).**

- `sr-record.test.ts` failed to load (`breakerShared` not exported). With the new names stubbed (zeros, and `breakerShared` always true) over the old code: 8 of its 9 new and changed tests failed: both R1 tests, the four R2 tests, both R5 tests. R3's fit held on zeros. By mutation, `ATTEMPT_MS` set to 55 s, it fails (`Expected: < 55000, Received: 55000`). R1's first stand-in, `sh -c "sleep 5"`, passed on the old code: the shell execs `sleep`, so its command line no longer named the clip. It is now `sh -c "sleep 5; true" probe <clip>`, which fails on the old code.
- `workflow.test.ts`: 2 failed, the title's text and its value (`matrix` where `matrix (record off)` was expected). The `SR_RECORD` table passed, as it pins what already held.

**After (EXECUTED).** `sr-record.test.ts` 47 of 47, the real-binary case included; `workflow.test.ts` 41 of 41.

- **The breaker in Playwright**, with ffmpeg moved aside (put back after; its SHA-256 still `022i`'s): 3 passed. The first attempt printed `recording degraded: … (1 of 2; …)` and kept its `recording.json` as `degraded`; the second, `recording stops for this shard: 2 degraded attempts (…)`, kept as `breaker`; the third spawned nothing. No `test-results/.sr-record/` was written: a local breaker is the worker's.
- The pattern recording over the whole WebKit suite is in `022az`'s landing notes, with the gate.

**What the next push run must show.** In each `voiceover` job's log and `video-voiceover-…` artifact:

- R2: count the `recording degraded` and `recording stops for this shard` lines per shard, and which attempt and reason each names. A shard with one `degraded` line and no `stops` line kept recording past its slow start, which `022as` would have ended. A `past its 180 s budget` line means a shard's healthy recording costs more than this spec assumed: set its attempts beside the step's time.
- R1: any `killed an ffmpeg an earlier attempt left running` line names a leftover that was ffmpeg, by its whole command line.
- R4: nothing on a push run (still `matrix`). The next `-f record=off` dispatch is titled `matrix (record off)`.
- R5 and R3 change nothing in CI.

**The scorecard:** no row moves (a harness change).

**The change review** ([`../reviews/022at-022av-022ay-022az-pr-2026-12-05.md`](../reviews/022at-022av-022ay-022az-pr-2026-12-05.md)): lands. Its Lows for this change go to `022ba`.
