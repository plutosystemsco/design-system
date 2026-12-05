# 022as — VoiceOver's tests recorded, per attempt

- **Status:** landed 2026-12-05, after its change review and re-check (lands). Lane E.
- **Date:** 2026-12-04
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It touches only the speech harness: a new `tests/sr/record.ts`, a fixture in `tests/sr/fixtures.ts`, window times in `tests/sr/sr.ts`, `matrix.yml`'s `voiceover` job, and their unit tests. No item, token or site file changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022i` (the ffmpeg binary, fetched and checked by hash), `022aa` (every wait bounded), `022ad`, `022ag` (`SR_PROBE`, the probe run), `022l` (the 40-minute deadline).
- **Found by:** [VoiceOver's tests recorded](../research/2026-12-04-voiceovers-tests-recorded.md), cited as *the memo*: §1, §2.2, §2.3 and §7. The roadmap's `022as` row.

Terms. A _clip_ is one screen recording of one test attempt. A _window_ is one named capture of phrases (`022q`): an `sr.before()`, `sr.after()` or `sr.steps()`. The _caption panel_ is VoiceOver's on-screen panel of what it is speaking. A _probe run_ is a `matrix` dispatch with `-f probe=<set>` (`022ag`).

## The defect

No VoiceOver test has ever been recorded. `@guidepup/setup` starts its `--macos-record` recording inside `setup()` and stops it in that function's `finally` (`macOS/setup.js:77–86`, `:112–114`). The tests run four steps later, in another process. Nothing under `tests/sr/` records the screen (the memo, §1, READ). So run 9's rows 7–10 and 23–24, and flakes 11–17, cannot be split between "guidepup's capture lost a phrase" and "VoiceOver did not say it" (the memo, §5).

## Not a new dependency

`ffmpeg-static` 5.3.0 is already pinned. `bun.lock` holds it with its integrity hash (line 497), as a dependency of `@guidepup/record` 0.3.0, an optional dependency of `@guidepup/setup` 0.29.2. `022i` fetches its darwin-arm64 binary in the `voiceover` job and checks its SHA-256 (`a90e3db6…`). guidepup's `--macos-record` already runs that binary on the runner. This change spawns the same file, by path. It imports neither `ffmpeg-static` nor `@guidepup/record`. `package.json` and `bun.lock` do not change. If a later guidepup drops the optional dependency, `022i`'s `cd node_modules/ffmpeg-static && bun install.js` step fails the `voiceover` job before any test runs. Locally, the file is simply missing: the recording prints a line and the test runs as before.

## The fix

1. **`tests/sr/record.ts`, start, wait, stop.** `SR_RECORD` is `off` (or unset), `failed` or `all`; any other value throws, so a typo fails the job. Recording runs only on macOS, under VoiceOver, or in a local dry run that sets `SR_RECORD`. NVDA, Orca and a dry run without the flag spawn nothing. It spawns `node_modules/ffmpeg-static/ffmpeg` with `@guidepup/record`'s arguments, changed as the memo's §2.2 says: 30 fps, not 60; a fragmented MP4 (`-movflags +frag_keyframe+empty_moov`), so a clip whose ffmpeg is killed still plays; the default audio input in CI only (a local run takes none, so it never records a room). Two more bounds: `-t 900`, so a clip left running stops at 15 minutes (a worker killed outright, or a teardown Playwright skipped), and `-stats_period 0.1`, so the first-frame line comes promptly.
   - **The first frame.** It waits for ffmpeg's first `frame=` line with a count above 0, bounded at 10 s (`022aa`). An ffmpeg that exits first ends the wait at once.
   - **The stop.** `q` on stdin, then SIGTERM, then SIGKILL: 20, 5 and 5 s, 30 s in all. An ffmpeg that never framed gets 1 s for `q`, not 20: it has nothing to finalise.
   - **The shard's breaker** (the review's finding 1). After the first attempt with no first frame, or whose stop needed a signal, the shard records nothing more. One `[sr:record]` line says so, and that attempt's `recording.json` is kept with the reason (`kept: breaker` if nothing else keeps it). The breaker is a file under the project's output folder (`test-results/.sr-record/breaker`), not module state: Playwright replaces the worker after every failure. Playwright empties that folder at each run's start, so the breaker lasts one run.
   - **No ffmpeg outlives the shard's next attempt** (the review's finding 4). Each running ffmpeg's pid and clip are written to `test-results/.sr-record/pids/`. Each attempt's start kills any ffmpeg left there whose command line still names its clip, and notes it. A pid now running something else is left alone. `-t 900` stays the backstop for the shard's last attempt.
   - **A local stand-in for the screen.** `SR_RECORD_SOURCE=pattern`, local only (it throws in CI), records ffmpeg's own test pattern in place of the screen. It lets a builder see the fixture keep, delete and time clips on a Mac that refuses screen capture to a script.
   - **Never a verdict.** A missing binary, an ffmpeg that exits, a wait that runs out or a stop that needs a signal prints one `[sr:record]` line and is noted in `recording.json`. The test goes on as before.
2. **A test-scoped automatic fixture, `recording`,** in `fixtures.ts`. An automatic fixture is set up before the test's own fixtures and torn down after them (Playwright's fixture runner). So the clip starts before guidepup's `screenReader` starts VoiceOver, and stops after VoiceOver stops. It has its own time slot (`timeout: 90_000`), apart from the test's, so a teardown before it that uses up the test's time (guidepup's unbounded `stop()`, `022ad`) cannot skip the clip's stop (the review's finding 4). Its body is `startAttempt()` and `finishAttempt()` in `record.ts`, which never throw, so a unit test drives it (the review's finding 5). The clip is `testInfo.outputPath("voiceover.mp4")`: Playwright names that folder per test and attempt (`…-webkit`, `…-webkit-retry1`). The clip is never attached to the report.
3. **The keep rule.** A clip is kept when its attempt did not pass (failed, timed out or interrupted; a ledgered test's expected failure counts, as its clip is its line's evidence), when its outcome was not the expected one (`unexpected`: a ledgered test that passes, the review's finding 3), when it is a retry (`testInfo.retry > 0`), or under `SR_RECORD=all`. A first-try pass, or a skip, deletes its clip.
4. **`recording.json`, beside each kept clip.** Written to the attempt's folder and attached to the report. It holds the clip's name, why it was kept, the wall time of its first frame, the frame rate, the display size (read from ffmpeg's input stream line), the suite's viewport, the caption panel's state, every note, and each window's start and end in milliseconds from the first frame. `Sr` records each window's wall times (`Sr.times`) in `listen()` and `steps()` (and a walk's `back`), in a `finally`, so a window that throws is still timed. `phrases.json` does not change, so `report.ts` and `sr-logs/` do not change.
5. **The caption panel.** Under VoiceOver, once guidepup has started it, the `sr` fixture reads `enabled of caption window` through `osascript` (VoiceOver's own scripting dictionary). It sets it to `true` if it was `false`, and `recording.json` records what it found, or the error. Bounded at 5 s. Only while recording.
6. **`matrix.yml`, the `voiceover` job only.**
   - A dispatch input, `record` (the review's finding 2): `auto`, the default, or `off`, `failed`, `all`. The test step sets `SR_RECORD` from it; `auto` (and a push, which has no inputs) is `all` on a probe run and `failed` otherwise: `${{ (!inputs.record || inputs.record == 'auto') && (inputs.probe && inputs.probe != 'none' && 'all' || 'failed') || inputs.record }}`. The bootstrap for `main` takes the same input (`022` test 3).
   - Before the tests, one step prints the display (`system_profiler SPDisplaysDataType`).
   - The `sr-voiceover-…` upload excludes `test-results/**/voiceover.mp4`. `report` downloads `sr-*`, so without the exclusion it would pull every clip.
   - A new step, `if: always()`, uploads `test-results/**/voiceover.mp4` and `test-results/**/recording.json` as `video-voiceover-<browser>-<shard>`, kept 14 days, `if-no-files-found: ignore`. `report` downloads `blob-*` and `sr-*`, so neither pattern takes it.
   - `--macos-record` stays: it is the evidence for a failed set-up. The `nvda` job does not change.

**The display and the viewport.** The memo found the runner's display is 1024×768 (§1, EXECUTED on run 10's setup clip). The suite's viewport is 1440×900 (`playwright.sr.config.ts`). The viewport is the page's size, set by Playwright. The headed browser's window is larger than the screen, so macOS leaves part of it off screen (INFERRED). A clip therefore shows only the window's top-left: about 1024 pixels of the page's width and, under the browser's toolbar and the menu bar, roughly 650 of its height. The caption panel is VoiceOver's own, drawn on the screen, so it shows. VoiceOver's cursor outline on an element out of that region does not. Whether VoiceOver treats an off-screen element differently (its pointer, `022y`'s hot corner, the WebKit chart walk, row 25) is not known. This change does not move the viewport. It prints the display and writes both sizes into each `recording.json`, so a later lane-E change can decide: shrink the viewport to fit, or set the runner's resolution.

**Out of scope.** The memo's two diagnostics (§7 item 6: a System Events read of the panel's text, and VoiceOver's unified log on a probe run) are split off, for `022ak` or a follow-on. So is any audio loopback (§3.4), and any change to `022af` decision 3 (§4).

**The cost (INFERRED, the memo §2.3).** About 1 to 1.5 s for the first frame, about 0.2 s for the panel's read and under a second to stop: 2 to 3 s an attempt. A shard runs about 25 attempts, so about 1 to 1.5 minutes. Run 10's slowest VoiceOver test step was 28.3 minutes, against `022l`'s 40-minute deadline. **The worst case** (the review's finding 1): a capture that degrades costs one attempt, not every attempt. With no first frame: 10 s waiting, then `q` 1 s, SIGTERM 5 s, SIGKILL 5 s, and the panel's two reads at 5 s each: about 31 s. With a frame but a stop that ignores `q`: 20 + 5 + 5 s and the reads: about 40 s. Then the breaker trips, and the shard's later attempts spawn nothing.

## The check

Each item seen failing first.

1. **Unit, `tests/unit/sr-record.test.ts` (new):**
   - `SR_RECORD`'s modes: unset and `off` record nothing; `failed` and `all` under VoiceOver on macOS; NVDA, Orca and Linux record nothing; a dry run records only with the flag; an unknown value throws. `SR_RECORD_SOURCE`: unset is the screen, `pattern` is refused in CI, another value throws.
   - ffmpeg's arguments: screen 0, 30 fps, the fragmented MP4, the 900 s cap, audio only when asked, the clip last.
   - The keep rule's table: a failed, timed-out or interrupted attempt is kept; a ledgered expected failure is kept; a ledgered test's unexpected pass is kept; a retry that passes is kept; `all` keeps a pass; a first-try pass on a push run and a skip are deleted.
   - The bounds, with a fake ffmpeg (a shell script): one that never prints a frame (a note when the wait ends, and the recording goes on); one that prints one (its time and the display size read); one that exits first (the wait ends at once, its last line noted); a missing binary; a stop by `q`; one that ignores `q` (SIGTERM); one that ignores both (SIGKILL), each inside its bound.
   - `recording.json`: window times made relative to the first frame; the reason kept; the notes.
   - `Sr.times` under a fake reader: `before`, `after`, `steps` and `back` each timed in order, and a window whose action throws still timed.
   - The caption panel: on, off then set, and an error, each recorded.
   - With the real binary, where `022i`'s step has fetched it: a clip of ffmpeg's test pattern, its first frame waited for, stopped by `q`, and readable.
   - The fixture's body (`startAttempt`, `finishAttempt`) with a fake `TestInfo`: `off` touches nothing; an `outputPath` that throws, and an `attach` that throws, each print one line and throw nothing; a pass deletes its clip and a failure keeps it with `recording.json`; the breaker trips on no first frame and holds in a new process (a worker restart), whose attempt spawns nothing; a stop that needed a signal trips it too; an ffmpeg left by a worker killed outright is killed at the next start; a pid file naming another process kills nothing.
2. **Unit, `tests/unit/workflow.test.ts`:** the `record` input and its four options; `SR_RECORD` on the `voiceover` test step, from it, and none on NVDA's; the display step before the tests; the `*.mp4` exclusion; the video upload step, after the test step, `if: always()`, its name, paths and 14 days; `report`'s patterns not matching it; the `nvda` job with no video step.
3. **Local, a dry run with the flag:** `SR_RECORD=all SR_DRY=1 bun run test:sr --project=webkit` on one file, if this machine lets ffmpeg capture the screen; else with `SR_RECORD_SOURCE=pattern`, and with `SR_RECORD=failed`, a test made to fail and a retry, so the keep rule is seen in Playwright itself.

## Landing notes

Built in a lane-E worktree on `eb11f10` (`release/0.13.0`), macOS 26.5 on an M1 Pro, Bun 1.4.4, Playwright 1.64.1. The ffmpeg binary was fetched as `022i`'s step does (`cd node_modules/ffmpeg-static && bun install.js`) and checked against its SHA-256: OK; ffmpeg 6.0. No file under `src/`, `static/` or `tokens/` changed, and no item, block or site page. `package.json` and `bun.lock` did not change.

**Failing first (EXECUTED).** The checks were written before the code.

- With no `tests/sr/record.ts`, `sr-record.test.ts` could not load ("Cannot find module '../sr/record.ts'"). `workflow.test.ts` failed 4 of its 6 new tests: `SR_RECORD`, the display step, the exclusion and the video step. The other 2 pin facts that already held: `report`'s two patterns, and the `nvda` job's one upload.
- With a stub `record.ts` (every export empty, off or null): **25 failed, 2 passed, 1 skipped, of 28 tests.** The 2 that passed pin what the stub already said: NVDA, Orca and Linux record nothing, and a first-try pass is deleted. The skip was the real-binary case (the stub names no binary). _Corrected after the review (finding 6):_ the file then gained a 29th test ("names no clip when ffmpeg wrote none"), which fails on the stub too, so the same stub over the built file gives 26 failed, 2 passed, 1 skipped.
- **A mutation (EXECUTED).** The first local pattern clips lasted 17–21 s for 1–2 s tests: ffmpeg's test pattern runs as fast as it encodes, not at the wall clock's pace. `-re` fixed it, and two checks now hold it. With `-re` taken out again, both fail: the argument check, and the real clip's length (39.9 s off, against a 0.75 s bound).

**After (EXECUTED).**

- `sr-record.test.ts`: 29 of 29, the real-binary case included. With `workflow`, `sr-harness`, `sr-static`, `sr-probe`, `matrix`, `gate` and `release-check`: 188 of 188.
- **macOS refused the screen to the script.** On this machine ffmpeg's device list holds two cameras and no "Capture screen" device. A capture fails with "Video device not found … Input/output error". The terminal has no Screen Recording permission, and no system setting was changed. So no screen clip was made here. That failure is itself the "never a verdict" path, run with the real binary: `SR_RECORD=all SR_DRY=1`, `webkit`, `status.sr.ts` passed. It printed one `[sr:record] ffmpeg exited (code 1) before its first frame: …` line, and kept a `recording.json` with `clip: null`, that note, and both windows' times.
- **The fixture in Playwright, on the test pattern** (`SR_RECORD_SOURCE=pattern`):
  - `SR_RECORD=all`, the whole dry suite in `webkit`: 87 of 87 pass in 1.6 min (1.3 min unrecorded). 87 clips and 87 `recording.json`s, 12 MB. Each clip's length matches its test's (for example 1.2 s and 0.97 s), each first frame was read, and each stop was by `q`. Each `display` read 1024×768; _corrected after the review (finding 6):_ that is the pattern's own fixed size, so it proves the parser, not the runner's display. All 188 windows fall inside their clips.
  - `SR_RECORD=failed`, `--retries=2`, a throwaway file (deleted): a first-try pass left no clip (_corrected after the review, finding 6:_ it leaves an empty folder, which `outputPath` makes; the upload skips empty folders); a test failing three times kept three clips (`…-webkit`, `-retry1`, `-retry2`), each `kept: failed`; a flake kept its failed first attempt and its passing retry (`kept: retry`). A test that timed out at 3 s kept its clip (3.4 s, stopped by `q`), and no ffmpeg was left running.
- **The dry speech suite, with `SR_RECORD` unset** (behaviour unchanged): `chromium` 87 of 87 (1.1 min), `webkit` 87 of 87 (1.3 min). No `[sr:record]` line, no clip, no `recording.json`.

**The gate, on the final tree.** `bun run check`: 2445 files, 0 errors, 0 warnings. `bun run lint`: clean. `bun test ./tests/unit`: 2085 pass, 0 fail, 0 skip, 73 files (46.1 s; no file needed `--timeout 30000`; the real-binary case runs here because the binary was fetched, and skips in `checks`, which installs with `--ignore-scripts`). `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped as usual. The dry speech suite, `SR_RECORD` unset: `chromium` 87 of 87 (1.0 min), `webkit` 87 of 87 (1.4 min), no `recording.json` made.

**What the next push run must show.** No VoiceOver ran here. The run's memo records, from each `voiceover` job:

- **a. The deadline.** Every shard's test step ends inside 40 minutes. Each shard's time is set beside runs 10 and 11; expected, no more than 2 minutes added.
- **b. The keep rule.** A `video-voiceover-<browser>-<shard>` artifact holds a `voiceover.mp4` and a `recording.json` for every failed or retried attempt the shard's `list` lines name, and none for a first-try pass. The `sr-voiceover-…` artifact holds no `.mp4`, and `report` takes as long as before.
- **c. The panel.** In one clip per pair, the caption panel is visible and legible inside a window, read from a frame grab at `recording.json`'s times. Its `captionPanel` says what was found (`enabled: true`, `set: false` is the memo's guess).
- **d. The display.** The new step prints the runner's resolution, and `recording.json`'s `display` agrees (1024×768 expected). Each clip's first frame came inside 10 s; any `no frame within 10 s` line is counted.
- **e. The observer effect.** Per-pair failed and flaky counts, set beside runs 10 and 11.
- **f. Audio.** For one clip per pair, the audio's peak (`ffmpeg -af astats`). −inf dB confirms the memo's §1: no audio without a loopback.

**What the next probe run must show** (`-f probe=019f`, or `022ak`'s set once it lands): `SR_RECORD=all`, so a clip and a `recording.json` for every attempt, passes included, 81 a pair. Every shard inside 40 minutes. These clips are the calibration the memo's §4 asks for: every phrase `phrases.json` logged in a passing window should be seen in the clip.

**Notes for the review.**

- **The fixture's order** rests on Playwright's fixture runner: automatic fixtures are set up first, and teardown runs in reverse (READ, `node_modules/playwright/lib/worker/workerProcessEntry.js`, `resolveParametersForFunction` and `teardownScope`). The pattern run shows it: each clip covers its test's whole time.
- **The time origin.** `firstFrameAt` is when ffmpeg's stats line reported frame 1, read every 0.1 s (`-stats_period 0.1`). So window times may sit up to about 0.1 s late in the clip.
- **A clip that is kept with no file** (ffmpeg missing or refused) keeps its `recording.json`, with `clip: null` and the reason. The `video-…` step uploads it, so a refused capture on the runner shows in the artifact, not only in the log.
- **The fixture's own throws are caught.** A throw in starting (a folder it cannot make, say) or in keeping (a write, the attachment) prints one `[sr:record]` line and the test goes on. Added after the runs above; the gate below and a short re-run (`status.sr.ts`, with the pattern and with the refused screen) were run after it.
- **Split off,** as the spec says: the memo's two diagnostics (§7 item 6), audio, and the viewport.

**The scorecard.** The roadmap row marks 3 (h). The build alone adds no record a reader can see. The change review re-ran it: only the specification and review counts move, and no row (its "Re-ran"). Whether (h) moves waits for the first run's clips.

### Review response (2026-12-05)

The [change review](../reviews/022as-voiceovers-tests-recorded-pr-2026-12-05.md) found 0 High, 2 Medium and 5 Low. Every finding is fixed, in commit `c7b2274`, in the same worktree. Then `release/0.13.0` (`bd96698`, `028` and context) was merged in (`ba6b912`); no file overlapped.

**Failing first (EXECUTED), before each fix.**

- `sr-record.test.ts`'s new tests, against the built `record.ts` with stubs for the new names: **10 failed, 30 passed, of 40.** They failed on: the unexpected pass (finding 3); the keep table's new argument; `q`'s 1 s with no frame (finding 1); `outputPath` and `attach` throwing (finding 5); a pass deleted and a failure kept; the breaker on no first frame and across a new process, and on a signalled stop (finding 1); the orphan killed and a reused pid spared (finding 4). The one new test that passed was "off touches nothing", which the stub's `null` already met.
- `workflow.test.ts`, before the `record` input: **3 failed, 36 passed.** The triggers' inputs, the input's options, and `SR_RECORD`'s expression.
- **Finding 4's time slot, by mutation (EXECUTED).** A throwaway file (deleted) whose test fixture's teardown hangs 8 s, run with `--timeout=3000`, then a second test. With the fixture's `timeout: ATTEMPT_MS` taken out, Playwright skipped the recording's teardown: no `recording.json` for that attempt, and its ffmpeg ran on. The next test's start killed it: `[sr:record] killed an ffmpeg an earlier attempt left running (pid 20858)`. With the slot put back, the hung attempt's clip was stopped by `q` and kept (`failed`), and no ffmpeg was left.
- **The breaker on the refused screen (EXECUTED).** `SR_RECORD=all SR_DRY=1`, `webkit`, `dialog.sr.ts` and `status.sr.ts`: 4 passed. One `ffmpeg exited … before its first frame` line, one `recording stops for this shard: attempt 1 of opening speaks the dialog's title had no first frame: …` line, and one `recording.json`. The other three tests spawned nothing.

**Finding 1 (Medium), the shard deadline: fixed.** A breaker for the whole shard, a file under `test-results/.sr-record/`. After the first attempt with no first frame, or whose stop needed SIGTERM or SIGKILL, nothing more in that shard records. One `[sr:record]` line says so, and that attempt's `recording.json` carries the same note (kept as `breaker` if no other rule keeps it). It holds across a worker restart: a unit test trips it, then starts an attempt in a fresh `bun` process, which returns null and spawns nothing (the fake ffmpeg ran once). With no frame, `q` gets 1 s, not 20. The worst case is now one attempt of about 31 to 40 s per shard ("The cost", above).

**Finding 2 (Medium), the observer effect: fixed, with a plan.** A `record` dispatch input: `auto` (the default: `all` on a probe run, `failed` otherwise), `off`, `failed` or `all`. It reaches the `voiceover` step as `SR_RECORD`; the bootstrap has the same input. **The comparison:** after `022as` lands, its push run records (`failed`). Then one full dispatch of the same commit runs with recording off:

```
gh workflow run matrix.yml --ref release/0.13.0 -f record=off
```

That run's memo sets the two runs side by side: per pair, the failed and flaky counts and the tests named; per shard, the test step's time. A full (non-probe) dispatch is **the owner's to start**: roadmap §6 Q9 lets agents dispatch probe runs and re-run failed jobs only. The dispatch shares the push run's concurrency group (`matrix-<sha>-full`), so it waits for that run to end. It never qualifies for the release check: its event is not `push`. One pair of runs is noisy; if the counts differ by more than a test or two in a pair, the memo says so and asks for a second pair before reading it as recording's effect.

**Finding 3 (Low), an unexpected pass: fixed.** `keepReason` takes `expectedStatus`. An attempt whose status is not the expected one, and not a skip, is kept as `unexpected`: a ledgered test passing on its first try keeps its clip.

**Finding 4 (Low), ffmpeg outliving its test: fixed.** Two parts, with `-t 900` kept as the backstop.

- The fixture has its own time slot (`timeout: 90_000`, `ATTEMPT_MS`). Playwright then checks its teardown against that slot, not the test's (READ, `workerProcessEntry.js`, `teardown` and `isTimeExhaustedFor`). So a guidepup `stop()` that hangs and uses up the test's time can no longer skip the clip's stop. This bounds the clip's teardown, not guidepup's own `stop()`, which is `022ad`'s area and unchanged.
- Each running ffmpeg's pid and clip go in a file under `test-results/.sr-record/pids/`. Each attempt's start kills any ffmpeg left there whose command line still names its clip (`ps -p <pid> -o command=`), and notes it. A pid reused by another process is left alone (unit tested). A worker killed outright is unit tested too: its ffmpeg outlives it, and the next start kills it.
- **Why not a process group.** ffmpeg starts no children, so killing its group adds nothing to killing its pid. Spawning it detached in its own group would also take it out of the worker's group, so a Ctrl-C (or any signal sent to the group) would no longer reach it, and it would run on. The pid files cover the case the review found, a parent killed outright, which no group setting does. The one case left is the shard's last attempt, whose leftover nothing follows: `-t 900`, and the runner's end of job, stop it.

**Finding 5 (Low), the fixture's own throws: fixed.** The fixture's body is now `startAttempt()` and `finishAttempt()` in `record.ts`, each wrapped whole, `outputPath` included. A unit test drives them with a fake `TestInfo`: an `outputPath` that throws gives one line and no recording; an `attach` that throws gives one line and no throw.

**Finding 6 (Low), four sentences: corrected** in place above, each marked "corrected after the review": the stub's counts (28 then 29 tests), the pattern's display, the empty folder a first-try pass leaves, and, in "Not a new dependency", what happens in CI if a later guidepup drops `ffmpeg-static` (`022i`'s step fails the job first).

**Finding 7 (Low), a mutation run's size: estimated (INFERRED).** A `mutate` dispatch keeps every mutated test's expected failure, as it is a ledgered failure. The `main` set expects 42 VoiceOver failures over its two pairs, and `double-read` 10 (READ, each `expected.json`). At about a minute an attempt, and 4 to 7 MB a minute at 30 fps (below the memo's 7.2 MB a minute for the 60 fps set-up clip), that is about 0.2 to 0.3 GB of clips for `main` and 0.04 to 0.07 GB for `double-read`, on top of the run's ordinary failures and retries. If that is too much, the owner dispatches it with `-f record=off` as well.

**After the fixes and the merge (EXECUTED), on `ba6b912`.** The site rebuilt once, for `028`'s changes.

- `sr-record.test.ts`: 40 of 40, the real-binary case included; `workflow.test.ts`: 39 of 39.
- `bun run check`: 2454 files, 0 errors, 0 warnings. `bun run lint`: clean.
- `bun test ./tests/unit`: 2228 pass, 0 fail, 0 skip, 76 files, 50.4 s. No file hit the 5 s test timeout, so none was re-run at 30 s.
- `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped as usual.
- The dry speech suite, `SR_RECORD` unset: `chromium` 87 of 87 (1.0 min), `webkit` 87 of 87 (1.3 min). No `recording.json` made.
- The pattern, `SR_RECORD=all SR_RECORD_SOURCE=pattern SR_DRY=1`, `webkit`: 87 of 87 (1.7 min). 87 clips and 87 `recording.json`s, 12 MB. Each first frame read, each stop by `q`, no note written, and all 188 windows inside their clips. The breaker did not trip, no pid file was left in `test-results/.sr-record/pids/`, and no ffmpeg was left running.

**Landed** 2026-12-05. The re-check ([review](../reviews/022as-voiceovers-tests-recorded-pr-2026-12-05.md), "Re-check") closed all seven findings and raised five Lows, queued as `022av`. The comparison run with recording off is the owner's to start (roadmap §6 Q9), once this commit's push run has finished.

**The comparison run (2026-12-05, the design lead's dispatch under roadmap §6 Q12).** Push run 47485634546 (`record` auto, so `failed`) and dispatch 47519835807 (`record=off`), both on `802bb14`. Failed and flaky tests per pair, on then off: VoiceOver with Chrome 15, 1 and 16, 3; VoiceOver with WebKit 9, 2 and 10, 1; NVDA with Chrome 2, 0 and 1, 0; NVDA with Firefox 6, 0 and 6, 1. Every pair differs by at most two, inside the plan's band, so recording has no measurable effect on what the readers say, and no second pair of runs is needed. The longest VoiceOver shard took 30 min recording and 33 min without, both inside the 40-minute deadline.

