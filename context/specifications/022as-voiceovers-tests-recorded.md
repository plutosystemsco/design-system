# 022as — VoiceOver's tests recorded, per attempt

- **Status:** built 2026-12-04, awaiting its change review by an agent that did not build it. Not merged, not pushed. Lane E (the speech harness and CI).
- **Date:** 2026-12-04
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It touches only the speech harness: a new `tests/sr/record.ts`, a fixture in `tests/sr/fixtures.ts`, window times in `tests/sr/sr.ts`, `matrix.yml`'s `voiceover` job, and their unit tests. No item, token or site file changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022i` (the ffmpeg binary, fetched and checked by hash), `022aa` (every wait bounded), `022ad`, `022ag` (`SR_PROBE`, the probe run), `022l` (the 40-minute deadline).
- **Found by:** [VoiceOver's tests recorded](../research/2026-12-04-voiceovers-tests-recorded.md), cited as *the memo*: §1, §2.2, §2.3 and §7. The roadmap's `022as` row.

Terms. A _clip_ is one screen recording of one test attempt. A _window_ is one named capture of phrases (`022q`): an `sr.before()`, `sr.after()` or `sr.steps()`. The _caption panel_ is VoiceOver's on-screen panel of what it is speaking. A _probe run_ is a `matrix` dispatch with `-f probe=<set>` (`022ag`).

## The defect

No VoiceOver test has ever been recorded. `@guidepup/setup` starts its `--macos-record` recording inside `setup()` and stops it in that function's `finally` (`macOS/setup.js:77–86`, `:112–114`). The tests run four steps later, in another process. Nothing under `tests/sr/` records the screen (the memo, §1, READ). So run 9's rows 7–10 and 23–24, and flakes 11–17, cannot be split between "guidepup's capture lost a phrase" and "VoiceOver did not say it" (the memo, §5).

## Not a new dependency

`ffmpeg-static` 5.3.0 is already pinned. `bun.lock` holds it with its integrity hash (line 497), as a dependency of `@guidepup/record` 0.3.0, an optional dependency of `@guidepup/setup` 0.29.2. `022i` fetches its darwin-arm64 binary in the `voiceover` job and checks its SHA-256 (`a90e3db6…`). guidepup's `--macos-record` already runs that binary on the runner. This change spawns the same file, by path. It imports neither `ffmpeg-static` nor `@guidepup/record`. `package.json` and `bun.lock` do not change. If a later guidepup drops the optional dependency, the file is missing: the recording prints a line and the test runs as before.

## The fix

1. **`tests/sr/record.ts`, start, wait, stop.** `SR_RECORD` is `off` (or unset), `failed` or `all`; any other value throws, so a typo fails the job. Recording runs only on macOS, under VoiceOver, or in a local dry run that sets `SR_RECORD`. NVDA, Orca and a dry run without the flag spawn nothing. It spawns `node_modules/ffmpeg-static/ffmpeg` with `@guidepup/record`'s arguments, changed as the memo's §2.2 says: 30 fps, not 60; a fragmented MP4 (`-movflags +frag_keyframe+empty_moov`), so a clip whose ffmpeg is killed still plays; the default audio input in CI only (a local run takes none, so it never records a room). Two more bounds: `-t 900`, so a clip left by a dead worker stops at 15 minutes, and `-stats_period 0.1`, so the first-frame line comes promptly.
   - **The first frame.** It waits for ffmpeg's first `frame=` line with a count above 0, bounded at 10 s (`022aa`). An ffmpeg that exits first ends the wait at once.
   - **The stop.** `q` on stdin, then SIGTERM, then SIGKILL: 20, 5 and 5 s, 30 s in all.
   - **A local stand-in for the screen.** `SR_RECORD_SOURCE=pattern`, local only (it throws in CI), records ffmpeg's own test pattern in place of the screen. It lets a builder see the fixture keep, delete and time clips on a Mac that refuses screen capture to a script.
   - **Never a verdict.** A missing binary, an ffmpeg that exits, a wait that runs out or a stop that needs a signal prints one `[sr:record]` line and is noted in `recording.json`. The test goes on as before.
2. **A test-scoped automatic fixture, `recording`,** in `fixtures.ts`. An automatic fixture is set up before the test's own fixtures and torn down after them (Playwright's fixture runner). So the clip starts before guidepup's `screenReader` starts VoiceOver, and stops after VoiceOver stops. The clip is `testInfo.outputPath("voiceover.mp4")`: Playwright names that folder per test and attempt (`…-webkit`, `…-webkit-retry1`). The clip is never attached to the report.
3. **The keep rule.** A clip is kept when its attempt did not pass (failed, timed out or interrupted; a ledgered test's expected failure counts, as its clip is its line's evidence), when it is a retry (`testInfo.retry > 0`), or under `SR_RECORD=all`. A first-try pass, or a skip, deletes its clip.
4. **`recording.json`, beside each kept clip.** Written to the attempt's folder and attached to the report. It holds the clip's name, why it was kept, the wall time of its first frame, the frame rate, the display size (read from ffmpeg's input stream line), the suite's viewport, the caption panel's state, every note, and each window's start and end in milliseconds from the first frame. `Sr` records each window's wall times (`Sr.times`) in `listen()` and `steps()` (and a walk's `back`), in a `finally`, so a window that throws is still timed. `phrases.json` does not change, so `report.ts` and `sr-logs/` do not change.
5. **The caption panel.** Under VoiceOver, once guidepup has started it, the `sr` fixture reads `enabled of caption window` through `osascript` (VoiceOver's own scripting dictionary). It sets it to `true` if it was `false`, and `recording.json` records what it found, or the error. Bounded at 5 s. Only while recording.
6. **`matrix.yml`, the `voiceover` job only.**
   - The test step sets `SR_RECORD` to `all` on a probe run and `failed` otherwise: `${{ inputs.probe && inputs.probe != 'none' && 'all' || 'failed' }}`.
   - Before the tests, one step prints the display (`system_profiler SPDisplaysDataType`).
   - The `sr-voiceover-…` upload excludes `test-results/**/voiceover.mp4`. `report` downloads `sr-*`, so without the exclusion it would pull every clip.
   - A new step, `if: always()`, uploads `test-results/**/voiceover.mp4` and `test-results/**/recording.json` as `video-voiceover-<browser>-<shard>`, kept 14 days, `if-no-files-found: ignore`. `report` downloads `blob-*` and `sr-*`, so neither pattern takes it.
   - `--macos-record` stays: it is the evidence for a failed set-up. The `nvda` job does not change.

**The display and the viewport.** The memo found the runner's display is 1024×768 (§1, EXECUTED on run 10's setup clip). The suite's viewport is 1440×900 (`playwright.sr.config.ts`). The viewport is the page's size, set by Playwright. The headed browser's window is larger than the screen, so macOS leaves part of it off screen (INFERRED). A clip therefore shows only the window's top-left: about 1024 pixels of the page's width and, under the browser's toolbar and the menu bar, roughly 650 of its height. The caption panel is VoiceOver's own, drawn on the screen, so it shows. VoiceOver's cursor outline on an element out of that region does not. Whether VoiceOver treats an off-screen element differently (its pointer, `022y`'s hot corner, the WebKit chart walk, row 25) is not known. This change does not move the viewport. It prints the display and writes both sizes into each `recording.json`, so a later lane-E change can decide: shrink the viewport to fit, or set the runner's resolution.

**Out of scope.** The memo's two diagnostics (§7 item 6: a System Events read of the panel's text, and VoiceOver's unified log on a probe run) are split off, for `022ak` or a follow-on. So is any audio loopback (§3.4), and any change to `022af` decision 3 (§4).

**The cost (INFERRED, the memo §2.3).** About 1 to 1.5 s for the first frame, about 0.2 s for the panel's read and under a second to stop: 2 to 3 s an attempt. A shard runs about 25 attempts, so about 1 to 1.5 minutes. Run 10's slowest VoiceOver test step was 28.3 minutes, against `022l`'s 40-minute deadline.

## The check

Each item seen failing first.

1. **Unit, `tests/unit/sr-record.test.ts` (new):**
   - `SR_RECORD`'s modes: unset and `off` record nothing; `failed` and `all` under VoiceOver on macOS; NVDA, Orca and Linux record nothing; a dry run records only with the flag; an unknown value throws. `SR_RECORD_SOURCE`: unset is the screen, `pattern` is refused in CI, another value throws.
   - ffmpeg's arguments: screen 0, 30 fps, the fragmented MP4, the 900 s cap, audio only when asked, the clip last.
   - The keep rule's table: a failed, timed-out or interrupted attempt is kept; a retry that passes is kept; `all` keeps a pass; a first-try pass on a push run and a skip are deleted.
   - The bounds, with a fake ffmpeg (a shell script): one that never prints a frame (a note when the wait ends, and the recording goes on); one that prints one (its time and the display size read); one that exits first (the wait ends at once, its last line noted); a missing binary; a stop by `q`; one that ignores `q` (SIGTERM); one that ignores both (SIGKILL), each inside its bound.
   - `recording.json`: window times made relative to the first frame; the reason kept; the notes.
   - `Sr.times` under a fake reader: `before`, `after`, `steps` and `back` each timed in order, and a window whose action throws still timed.
   - The caption panel: on, off then set, and an error, each recorded.
   - With the real binary, where `022i`'s step has fetched it: a clip of ffmpeg's test pattern, its first frame waited for, stopped by `q`, and readable.
2. **Unit, `tests/unit/workflow.test.ts`:** `SR_RECORD` on the `voiceover` test step, and none on NVDA's; the display step before the tests; the `*.mp4` exclusion; the video upload step, after the test step, `if: always()`, its name, paths and 14 days; `report`'s patterns not matching it; the `nvda` job with no video step.
3. **Local, a dry run with the flag:** `SR_RECORD=all SR_DRY=1 bun run test:sr --project=webkit` on one file, if this machine lets ffmpeg capture the screen; else with `SR_RECORD_SOURCE=pattern`, and with `SR_RECORD=failed`, a test made to fail and a retry, so the keep rule is seen in Playwright itself.

## Landing notes

Built in a lane-E worktree on `eb11f10` (`release/0.13.0`), macOS 26.5 on an M1 Pro, Bun 1.4.4, Playwright 1.64.1. The ffmpeg binary was fetched as `022i`'s step does (`cd node_modules/ffmpeg-static && bun install.js`) and checked against its SHA-256: OK; ffmpeg 6.0. No file under `src/`, `static/` or `tokens/` changed, and no item, block or site page. `package.json` and `bun.lock` did not change.

**Failing first (EXECUTED).** The checks were written before the code.

- With no `tests/sr/record.ts`, `sr-record.test.ts` could not load ("Cannot find module '../sr/record.ts'"). `workflow.test.ts` failed 4 of its 6 new tests: `SR_RECORD`, the display step, the exclusion and the video step. The other 2 pin facts that already held: `report`'s two patterns, and the `nvda` job's one upload.
- With a stub `record.ts` (every export empty, off or null): **25 failed, 2 passed, 1 skipped.** The 2 that passed pin what the stub already said: NVDA, Orca and Linux record nothing, and a first-try pass is deleted. The skip was the real-binary case (the stub names no binary).
- **A mutation (EXECUTED).** The first local pattern clips lasted 17–21 s for 1–2 s tests: ffmpeg's test pattern runs as fast as it encodes, not at the wall clock's pace. `-re` fixed it, and two checks now hold it. With `-re` taken out again, both fail: the argument check, and the real clip's length (39.9 s off, against a 0.75 s bound).

**After (EXECUTED).**

- `sr-record.test.ts`: 29 of 29, the real-binary case included. With `workflow`, `sr-harness`, `sr-static`, `sr-probe`, `matrix`, `gate` and `release-check`: 188 of 188.
- **macOS refused the screen to the script.** On this machine ffmpeg's device list holds two cameras and no "Capture screen" device. A capture fails with "Video device not found … Input/output error". The terminal has no Screen Recording permission, and no system setting was changed. So no screen clip was made here. That failure is itself the "never a verdict" path, run with the real binary: `SR_RECORD=all SR_DRY=1`, `webkit`, `status.sr.ts` passed. It printed one `[sr:record] ffmpeg exited (code 1) before its first frame: …` line, and kept a `recording.json` with `clip: null`, that note, and both windows' times.
- **The fixture in Playwright, on the test pattern** (`SR_RECORD_SOURCE=pattern`):
  - `SR_RECORD=all`, the whole dry suite in `webkit`: 87 of 87 pass in 1.6 min (1.3 min unrecorded). 87 clips and 87 `recording.json`s, 12 MB. Each clip's length matches its test's (for example 1.2 s and 0.97 s), each first frame was read, each display was 1024×768, and each stop was by `q`. All 188 windows fall inside their clips.
  - `SR_RECORD=failed`, `--retries=2`, a throwaway file (deleted): a first-try pass left no folder; a test failing three times kept three clips (`…-webkit`, `-retry1`, `-retry2`), each `kept: failed`; a flake kept its failed first attempt and its passing retry (`kept: retry`). A test that timed out at 3 s kept its clip (3.4 s, stopped by `q`), and no ffmpeg was left running.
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

**The scorecard.** The roadmap row marks 3 (h). The build alone adds no record a reader can see. The change review re-runs the scorecard and says whether (h) moves once the first run's clips exist.
