# Review of 022as — VoiceOver's tests recorded, per attempt

- **Date:** 2026-12-05
- **Status:** dispositioned; lands. The first review found 2 Medium and 5 Low, and asked for both Mediums to be fixed before merging. The builder's answer (`c7b2274`, `ba6b912`, `e94e71e`) closes all seven, by the Re-check below. That re-check finds five new Lows (R1 to R5), none of which stands in the way.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** `18ad647` on `eb11f10` (`release/0.13.0`), branch `worktree-agent-a077dff0702a3e47b`, with [its specification](../specifications/022as-voiceovers-tests-recorded.md) and [the memo it stands on](../research/2026-12-04-voiceovers-tests-recorded.md). I also read `022`, `022i`, `022l`, `022q` (decisions 7 to 9), `022aa`, `022ad`, `022ag` and `022ai`, and the `voiceover`, `report` and `gate` jobs in `matrix.yml`. For the sources, I read `@guidepup/playwright` 0.21.0's `screenReaderTest`, Playwright 1.64.1's fixture runner and test loop (`lib/worker/workerProcessEntry.js`), and VoiceOver's own `VoiceOver.sdef` on macOS 26.5.2.
- **Re-ran:** in the worktree, macOS 26.5.2 on Apple silicon, Bun 1.4.4, Playwright 1.64.1. The ffmpeg binary was present, and its SHA-256 is `022i`'s (`a90e3db6…`).
  - `bun run check` → 2445 files, 0 errors, 0 warnings, exit 0.
  - `bun run lint` → clean, exit 0.
  - `bun test ./tests/unit` → 2085 pass, 0 fail, 73 files, 47.5 s, exit 0. No file hit the 5 s test timeout, so none was re-run at 30 s. `sr-record.test.ts` with `workflow.test.ts` alone: 67 pass, the real-binary case included.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0, with its four named CI-only skips.
  - `SR_DRY=1 bun run test:sr --project=chromium`, `SR_RECORD` unset → 87 passed, 1.2 min, exit 0. `--project=webkit` → 87 passed, 1.5 min, exit 0. No `[sr:record]` line in either log. No clip and no `recording.json` under `test-results/`.
  - **The pattern, a few tests.** `SR_DRY=1 SR_RECORD=all SR_RECORD_SOURCE=pattern`, `webkit`, `status.sr.ts` and `tooltip.sr.ts` → 3 passed, 3 clips kept (`all`), each stopped by `q`. Each clip lasts 0.93 to 1.17 s, and each window sits inside it.
  - **The pattern, the whole dry suite.** The same, all files → 87 passed, 1.8 min (1.5 unrecorded), exit 0. 87 clips and 87 `recording.json`s, 12 MB. Every stop was by `q`, every first frame was read, no note was written, and every window ends inside its clip. No ffmpeg was left running.
  - **The keep rule in Playwright** (a throwaway `tests/sr/zz-review-keep.sr.ts`, deleted after; `SR_RECORD=failed`, the pattern, `--retries=1`):

    | Test | Attempts | Clips kept |
    |---|---|---|
    | first-try pass | 1 | none (the folder is left, empty) |
    | always fails | 2 | both, `failed` |
    | `test.fail()`, and it fails (as a ledgered test does) | 1 | `failed` |
    | `test.fail()`, and it passes ("Expected to fail, but passed") | 2 | only the retry, `retry`; the first attempt's clip was deleted (finding 3) |
    | `test.skip()` | 1 | none |
    | times out at 3 s | 2 | both, `failed`, each stopped by `q` |

  - **The refusals.** `CI=1 SR_READER=voiceover SR_RECORD=all SR_RECORD_SOURCE=pattern … --list` → "SR_RECORD_SOURCE is local only; CI records the screen", exit 1. `SR_RECORD=failure` → "SR_RECORD must be one of off, failed, all, not "failure"". Under NVDA, the pattern variable is ignored and the listing loads.
  - **A killed clip.** The pinned binary, the pattern, `-movflags +frag_keyframe+empty_moov`, killed by SIGKILL after 3 s → the file decodes (exit 0), 2.80 s long. Only its last, partial fragment is damaged. So the memo's INFERRED claim holds.
  - **An orphan.** `startRecording()` on the pattern from a Node parent, then the parent killed by SIGKILL → ffmpeg ran on and its clip kept growing (786 kB to 1.3 MB in 5 s) until I killed it (finding 4).
  - **Failing first, reproduced** (each file put back by `git checkout` after):
    - `workflow.test.ts` against `eb11f10`'s `matrix.yml` → 4 fail (`SR_RECORD`, the display step, the exclusion, the video step), 34 pass. That is the landing notes' four of six.
    - `sr-record.test.ts` against a stub `record.ts` (every export empty, off or null) and `eb11f10`'s `sr.ts` → 26 fail, 2 pass, 1 skip. The landing notes say 25, 2 and 1 over 28 tests. The file now holds 29; the extra one, "names no clip when ffmpeg wrote none", fails on the stub too. With today's `sr.ts`, the stub gives 24 fail, 4 pass, 1 skip: the two `Sr.times` tests pass, as they test `sr.ts`.
  - **The scorecard.** `bun scripts/bench/kuiper.ts --rev eb11f10` against the working tree: only `specifications` moves, 85 → 86 (`reviews` goes 101 → 102 with this file). No row moves. Row 3's criterion (h) cannot move on this build: no VoiceOver clip exists yet.

## Acceptance criteria against evidence

The specification's check, item by item.

1. **Unit, `sr-record.test.ts`:**
   - `SR_RECORD`'s modes, `SR_RECORD_SOURCE` and the typo's throw — met: EXECUTED, the unit tests and the two refusals above.
   - ffmpeg's arguments: screen 0, 30 fps, the fragmented MP4, 900 s, audio only when asked, the clip last — met: EXECUTED.
   - The keep rule's table — met as written: EXECUTED, in the unit test and in Playwright. The table keys on `status` alone, so an unexpected pass on a first try is deleted (finding 3).
   - The bounds, with fake ffmpegs: no frame, a frame, exits first, missing, `q`, SIGTERM, SIGKILL — met: EXECUTED. The "stuck" branch (SIGKILL does not close it) has no test; it is a return, not a wait.
   - `recording.json`'s times, reason and notes — met: EXECUTED.
   - `Sr.times`: `before`, `after`, `steps` and `back`, and a throwing window — met: EXECUTED. The `finally` blocks in `listen()` and `steps()` change no control flow (READ).
   - The caption panel: on, off then set, an error — met: EXECUTED, with a fake `run`. The real dictionary has `caption window`, and `enabled` is read-write, "the visibility of the caption window" (READ, `VoiceOver.sdef:25`, `:85–87`, macOS 26.5.2).
   - The real binary on the test pattern — met: EXECUTED here (the binary is present).
2. **Unit, `workflow.test.ts`:** `SR_RECORD` on the `voiceover` step only; the display step; the `*.mp4` exclusion; the video step, after the tests, `if: always()`, 14 days; `report`'s patterns; `nvda` unchanged — met: EXECUTED, and seen failing first (4 of 6).
3. **Local, a dry run with the flag** — met, on the pattern: EXECUTED (87 of 87, and the keep-rule table above). A screen clip was not made here either. Nothing local can show the runner's capture, so CI checks a to f carry it.

**The review's specific questions.**

- **A recording never changes a verdict, test by test** — met, with two gaps (findings 4 and 5) and one in aggregate (finding 1). READ, `record.ts` and the fixture:
  - ffmpeg missing → one note; `started: false`; the test goes on (unit, EXECUTED).
  - No capture device → ffmpeg exits first; one note; the wait ends at once (unit; the builder's refused-screen run, READ).
  - No first frame → one note at 10 s; the recording goes on (unit).
  - ffmpeg hangs at stop → `q` 20 s, SIGTERM 5 s, SIGKILL 5 s, then "stuck"; it returns in every case (unit).
  - Disk full → ffmpeg exits (noted at stop as `exited`); `writeFileSync` and `attach` throw inside the keep's `try` and print one line. But `info.outputPath()` runs before the `try` and makes a folder (finding 5).
  - The caption panel's AppleScript fails → `captionPanel()` catches everything, and each `osascript` is bounded at 5 s.
  - The keep's own throws are caught; the `use()` call is outside any `try`, as it must be.
- **The order cannot move VoiceOver's start or stop** — met. READ, Playwright 1.64.1: automatic fixtures are collected first (`resolveParametersForFunction`), and teardown visits a fixture's users before the fixture (`_collectFixturesInTeardownOrder`). `recording` has no dependencies, and `sr` now uses it. So `recording` is set up before `page` and `screenReader`, and torn down after both. VoiceOver starts later by the first-frame wait (about 1 to 1.5 s, at most 10 s). Nothing is spoken before it starts, and no page exists yet. VoiceOver's stop is not moved. What can change speech is ffmpeg's CPU and the caption read: see the caption section and finding 2.
- **The keep rule** — met for failed, timed out, interrupted, a ledgered expected failure, a retry, `all` on a probe run, and a first-try pass deleted (EXECUTED). Not met for an unexpected pass on a first try (finding 3).
- **NVDA, Orca and local dry runs are unchanged unless asked** — met: EXECUTED, the dry runs above; unit, NVDA, Orca and Linux give `off`. `SR_RECORD_SOURCE=pattern` cannot run in CI: the fixture module throws at load, so the job fails with that sentence (EXECUTED).
- **The stop, and no ffmpeg outliving its test** — the stop is met. The second half is not met in two paths (finding 4). Both are bounded by `-t 900`, and by the runner's orphan clean-up at the job's end.
- **The shard deadline** — met for the expected cost, not for the worst case (finding 1).
- **The workflow** — met; see below.
- **The dependency** — not a new dependency; see below.
- **The display** — recorded, not changed, as the specification says; see below.

## Findings, most severe first

1. **Medium. The 40-minute deadline is not guarded against a recording that degrades on every attempt** (`tests/sr/record.ts:46–48`, `tests/sr/fixtures.ts:162–215`; the specification's "The cost").
   The specification costs only the expected path: 2 to 3 s an attempt, about 1 to 1.5 minutes a shard. Each bound is right on its own (`022aa`). But they add up per attempt: 10 s for the first frame, under 10 s for the caption read and set, and 30 s for the stop. That is 50 s at most.
   Failure: ffmpeg is granted the screen but gets no frames, so it never reaches its keyboard check and ignores `q`. That is the case `@guidepup/record`'s staged stop exists for (INFERRED). Each attempt then costs 10 + 20 + 5 = 35 s. Over about 25 attempts that is about 14.6 minutes. Runs 10 and 11's slowest shard took 28.3 minutes, so it would take about 43. `--global-timeout=2400000` then stops the shard, and its unreached tests fail. A recording would have changed the verdict, which the specification says it never does.
   Fix: add a breaker for the whole shard. After the first attempt whose first frame did not come, or whose stop needed a signal, record nothing more in that shard. Print one `[sr:record]` line, and write a note in that attempt's `recording.json`. The breaker must survive a worker restart, because Playwright replaces the worker after every failure. So keep it in a marker file (in `os.tmpdir()`, or beside `test-results/`), not in module state. Optionally, when no frame ever came, go straight to SIGTERM: there is nothing to finalise. Add a fake-ffmpeg unit test (no frame, `q` ignored, twice) that shows the second attempt spawns nothing, and add the worst case to the cost paragraph.

2. **Medium. Nothing can measure the observer effect on one tree** (`.github/workflows/matrix.yml:281–283`; landing notes, checks c and e).
   Once this lands, every VoiceOver attempt on every run is recorded. `failed` mode still records every attempt; it only deletes the clips of passes. Nothing can turn recording off on a dispatch. Check e sets per-pair failed and flaky counts "beside runs 10 and 11". Those ran on other trees, and the run-9 batch (`022aj`, `022al`, `022ao`) lands in between. Speech flakes are noisy run to run.
   Failure: the first recorded run shows one more VO wk flake than run 11. No one can say whether ffmpeg's encode on 3 cores, the caption read, or another change caused it. "Never a verdict" then rests on inference.
   Fix: add a `record` dispatch input (`off`, `failed`, `all`). The default is `failed`, and a probe run gives `all`. Then one commit can be run both ways. Or answer in writing: the first push run after landing is followed by a same-commit dispatch with recording off, and the run's memo compares the two. Either way, the landing notes should name the comparison.

3. **Low. A first-try unexpected pass deletes its clip** (`tests/sr/record.ts:155–166`).
   `keepReason` keys on `status`. A ledgered test that passes has `status: "passed"` and `expectedStatus: "failed"`. Playwright counts that as a failure ("Expected to fail, but passed") and retries it.
   Failure: EXECUTED, the table above. The first attempt's clip is deleted, and only the retries are kept, as `retry`. That first attempt is the one that says the ledger line may be stale.
   Fix: keep when `info.status !== info.expectedStatus` (pass `expectedStatus` into `keepReason`), with reason `failed` or `unexpected`. Add a row to the keep rule's unit table.

4. **Low. ffmpeg can outlive its test** (`tests/sr/record.ts:237–239`; `tests/sr/fixtures.ts:184`).
   ffmpeg does not stop when its stdin reaches end of file, and it ignores SIGPIPE. So nothing stops it when its parent dies.
   - (a) A worker killed outright. EXECUTED: the parent was killed by SIGKILL, and ffmpeg ran on.
   - (b) A skipped teardown. READ, Playwright 1.64.1's `teardown()`: if an earlier teardown uses up the after-hooks slot, later fixtures' teardowns are skipped, and the instances are dropped anyway. guidepup's `screenReader` teardown calls VoiceOver's `stop()` with no bound, and `022ad` records that `stop()` can hang. Then `recording` is never stopped.

   Failure: an orphan encodes the screen for up to 15 minutes (`-t 900`), on 3 cores, while the shard's next tests run. Its attempt gets no `recording.json`.
   Fix: write each ffmpeg's pid to a file in a folder the whole shard shares. At each start, kill any pid left there and add a note. Keep `-t 900` as the backstop. The specification's "a clip left by a dead worker stops at 15 minutes" should also name path (b).

5. **Low. One call in the fixture can still fail a test, and the fixture's catches have no test** (`tests/sr/fixtures.ts:165`).
   `info.outputPath(CLIP)` is outside the `try`. In Playwright 1.64.1 it calls `mkdirSync` (READ, `workerProcessEntry.js:1206–1209`).
   Failure: a full disk or a refused folder throws in the fixture's setup, and the test fails before VoiceOver starts. Today only the builder's local runs show the fixture's other catches.
   Fix: move the two `outputPath` calls inside the `try`, and fall back to `use(null)`. Factor the fixture's body into `record.ts` (start, then keep), so a unit test can drive it with a throwing `outputPath` and a throwing `attach`.

6. **Low. The landing notes need corrections** (`context/specifications/022as-voiceovers-tests-recorded.md`).
   - "A first-try pass left no folder." An empty folder is left, because `outputPath` makes it (EXECUTED). Harmless: the upload skips empty folders.
   - "Each display was 1024×768" on the pattern run. That is the pattern's own constant size (`record.ts:55`). It proves the parser, not the runner.
   - The stub's "25 failed, 2 passed, 1 skipped" counts 28 tests. The file holds 29, and the same stub now gives 26, 2 and 1 (EXECUTED).
   - "Not a new dependency" says that if a later guidepup drops the optional dependency, "the recording prints a line and the test runs as before". In CI, `022i`'s `cd node_modules/ffmpeg-static && bun install.js` step fails the job first. Locally, the sentence holds.

   Fix: amend those four sentences.

7. **Low. The cost paragraph leaves out the mutation run** (the specification's "The cost"; `tests/sr/fixtures.ts:107–131`).
   On a `mutate` dispatch, every mutated test's expected failure is a ledger line. So every one of those attempts keeps its clip, because a ledgered failure is kept. The size of a mutation run's `video-voiceover-…` artifacts is not estimated.
   Fix: add one sentence. If the size matters, use `failed` only on push runs and `off` on a mutate dispatch.

## The workflow

READ, `matrix.yml:259–305`, `:355–394`; EXECUTED, `workflow.test.ts`.

- **The upload step.** It is new, runs `if: always()`, and comes after the test step. It is named `video-voiceover-<browser>-<shard>`, which is unique per job. It uploads `test-results/**/voiceover.mp4` and `test-results/**/recording.json`, kept 14 days (the same as `sr-*`), with `if-no-files-found: ignore`. A shard with no failure uploads nothing.
- **The exclusion.** `!test-results/**/voiceover.mp4` follows its include in `sr-voiceover-…`, as upload-artifact's exclusions require. `recording.json` stays in both artifacts. It is small, and it is also attached to the report.
- **`report` never downloads a clip.** It downloads `blob-*` and `sr-*` only. `matrix-report` carries `sr/*/recordings/`, which holds only the set-up recording. No script under `scripts/` reads artifact names (EXECUTED, grep). `recording.json` reaches the blob, and so the merged report, as an attachment. `report.ts` reads only `phrases.json` and `faults.json` by name, so it is unaffected.
- **Size.** About 0.25 to 0.5 GB of clips per push run, by the memo's estimate (INFERRED). A probe run keeps 81 attempts a pair. The repository is public. The run's memo records the real size, as check a's companion.
- **Injection.** None. `SR_RECORD`'s expression can only yield the literals `all` or `failed`, and it goes into `env:`, not into a script. `inputs.probe` is a choice input. The display step takes no input. The artifact name uses matrix values only.
- **The display step.** `system_profiler SPDisplaysDataType || true`, before the tests. It cannot fail the job.

## The caption panel, and VoiceOver's speech

- **What it does.** Once per attempt, while recording, the `sr` fixture runs one `osascript` that reads `enabled of caption window`. It runs a second only if that read gives `false`. Each is bounded at 5 s. It runs after guidepup's `start()` and before the test's first window, so it never overlaps a capture (READ, `fixtures.ts:252–258`).
- **The read.** It is one Apple event, the same kind guidepup sends on every poll. It does not make VoiceOver speak (INFERRED from the dictionary: a property read).
- **The set.** It makes the panel visible. The memo READ guidepup's mounted preferences as `SCRDisplayTextEnabled = true`, so the set is expected never to run. Showing the panel is a drawing change, not a speech change (INFERRED). I cannot rule out a small timing effect on 3 cores, or that the set persists into later attempts' preferences.
- **How the next run shows it.**
  - Every kept `recording.json` has a `captionPanel`. If every one says `{ enabled: true, set: false }`, no state was changed. Only one read-only Apple event was added before the first window.
  - Any `set: true`, or any `error`, is counted per pair. Those attempts' phrases and outcomes are compared with the rest.
  - The clip itself shows any system alert a capture might raise. One example would be macOS's prompt for an app that captures the screen through a legacy interface. VoiceOver would speak such an alert, and the alert would appear in `phrases.json`. Run 10's 13 s set-up clip shows none (the memo §1, EXECUTED there). The same binary, under the same agent, ran that capture.
  - A clean answer on ffmpeg's encode itself needs finding 2's same-tree comparison.

## The dependency

Plainly: **this is not a new dependency.**

- **§4.6 does not apply.** It governs a component, which names its libraries in its registry item. This code is the test harness. No app installs it.
- **§4.5 is met.** `ffmpeg-static` 5.3.0 is in `bun.lock` with its integrity hash (`bun.lock:497`), through `@guidepup/record` 0.3.0 (`:155`), an optional dependency of `@guidepup/setup` 0.29.2 (`:157`, a direct dependency in `package.json:52`). Its binary is fetched only in the `voiceover` job, by its own `install.js`, and checked against `022i`'s SHA-256 before anything runs it. guidepup's `--macos-record` already runs that same file on the same runner.
- **What is new.** The harness now relies directly on a package it gets only by way of another package. That is a closer coupling, but not a new input. It adds nothing to fetch, nothing to pin and no code from prior art. It is guarded too: if a guidepup bump drops the package, `022i`'s steps fail the job.
- So the small-change kind stands, and no full specification is needed.

## The display

The specification records the runner's 1024×768 display against the suite's 1440×900 viewport, and it changes neither. That is right for a small change. Moving the viewport changes what every test lays out. It is a lane-E decision of its own.

`recording.json` writes both sizes on every kept attempt, and the new step prints the display. So the next run gives the decision its evidence.

The `display` field is read from ffmpeg's input line, so it is in captured pixels. On a Retina display it would be twice the points. `system_profiler` prints both, so a reader can tell them apart.

## Constitution checks

- §4.1 source, not a package: unaffected. Only the harness and CI change, and nothing an app installs.
- §4.3 tokens are the one source: unaffected. No style, token or item changes.
- §4.4 accessible and proven: the change adds evidence and judges nothing. `phrases.json`, `faults.json`, `report.ts` and the ledger are unchanged (READ). Findings 1 and 2 bear on keeping "never a verdict" true in aggregate.
- §4.5 every input pinned: met; see the dependency.
- §4.6 dependencies named and pinned: not engaged; see the dependency.
- §5 a small change: met. The diff changes no interface, token or dependency, and touches only the harness and its job. Its checks were seen failing first (reproduced above). The visual review does not apply: no pixel of the site moves.
- §6: the builder committed on its own branch and pushed nothing. No code is copied from prior art. `record.ts` takes `@guidepup/record`'s ideas: its macOS arguments, and its stop by `q`, then signals. But its code is its own (READ, set beside `@guidepup/record/lib/common/record.js:69–111`; the loops, names and error handling differ).

## Verdict

Lands with fixes: the build does what its specification says, every check passes and was seen failing first, and no dependency is added. But a degenerate capture can add up past the 40-minute deadline (finding 1), and the observer effect has no same-tree baseline (finding 2). Fix both, or answer finding 2 in writing, before it merges. The Lows may follow.


## Disposition

The builder answered every finding in the specification's "Review response (2026-12-05)", in commit `c7b2274`. It merged `release/0.13.0` at `bd96698` (`ba6b912`, clean), then recorded the response (`e94e71e`). Each finding is closed; see the Re-check for the evidence.

1. The deadline: **fixed.** There is now a breaker for the whole shard, and an ffmpeg with no frame gets 1 s for `q`.
2. The observer effect: **fixed, and answered in writing.** There is a `record` dispatch input, and a plan to run the same commit with recording off. Starting that full dispatch is the owner's call.
3. The unexpected pass: **fixed.**
4. The orphan: **fixed**, by another route than the one I proposed. The route is sound, with R1.
5. The fixture's throws: **fixed**, and unit tested.
6. The landing notes: **corrected.**
7. The mutation run's size: **estimated.**

## Re-check (2026-12-05)

- **Reviewed:** `18ad647..e94e71e`, the 022as files only. The `028` files arrive by the merge and are not part of this change. I read `tests/sr/record.ts`, `tests/sr/fixtures.ts`, `matrix.yml`, `scripts/ci/bootstrap-matrix.yml`, the two unit files, and the specification's response. I also read Playwright 1.64.1's fixture slots (`workerProcessEntry.js:132–144`, `:206`, `:380–383`) and its "clear output" task (`runner/index.js:6586–6606`, and `:7039`).
- **Re-ran, on `e94e71e`** (macOS 26.5.2, Bun 1.4.4, Playwright 1.64.1; the machine was shared, at load average 15 to 18):
  - `bun run check` → 2454 files, 0 errors, 0 warnings, exit 0.
  - `bun run lint` → clean, exit 0.
  - `bun test ./tests/unit` → 2224 pass, 4 fail, 76 files, 135 s.
    - All four failures are in `thumbnails.test.ts`, which `022as` does not touch. Each failed only on the 5 s timeout.
    - Re-run alone with `--timeout 30000` → 10 pass, 0 fail.
    - So the suite holds: 2228 pass. `sr-record.test.ts` with `workflow.test.ts` → 79 pass, the real-binary case included.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0, with its four named CI-only skips.
  - `SR_DRY=1 bun run test:sr`, `SR_RECORD` unset:
    - `chromium` → 87 passed, 1.4 min.
    - `webkit` → 87 passed, 1.4 min.
    - Neither log has an `[sr:record]` line, and nothing was written under `test-results/`: no clip, no `recording.json`, no `.sr-record`.
  - **The pattern, the whole WebKit suite** (`SR_RECORD=all SR_RECORD_SOURCE=pattern`) → 87 passed, 1.8 min, exit 0.
    - 87 clips, 13 MB. Every first frame was read, every stop was by `q`, there were no notes, and every window ends inside its clip.
    - The breaker did not trip. `.sr-record/pids/` was empty at the end, and no ffmpeg was left running.
  - **The keep rule again**, with a throwaway file (deleted after; `failed`, `--retries=1`):
    - A `test.fail()` test that passes now keeps both attempts, as `unexpected`.
    - An expected failure is kept as `failed`.
    - A first-try pass and a skip keep nothing.
  - **The breaker in Playwright.** With the binary moved aside (and put back after; its SHA-256 still `a90e3db6…`), I ran `status.sr.ts` and `tooltip.sr.ts` with `failed`:
    - 3 passed.
    - The log has one "ffmpeg not found" line and one "recording stops for this shard" line.
    - The first attempt kept a `recording.json` as `breaker`. The other two attempts spawned nothing.
  - **No leak between runs.** I wrote a stale `test-results/.sr-record/breaker` by hand, then ran `status.sr.ts` → it recorded (`kept (all)`). The file was gone, because Playwright's "clear output" step removes the whole output folder, dot-folders included, at each run's start.
  - **The pid check.** I wrote a pid file naming a live process that is not ffmpeg, a `node` whose command line holds the clip's path, then called `startAttempt` → it killed that process (R1).
  - **`ps`'s width.** `ps -p <pid> -o command=` through a pipe returned a 338-character command line whole, with and without `COLUMNS=80`. So the match does not miss a leftover because the line was cut short.
  - **`SR_RECORD`'s expression**, evaluated with the same operators:

    | Event or inputs | `SR_RECORD` |
    |---|---|
    | push or pull request (no inputs) | `failed` |
    | `probe=none`, `record=auto` | `failed` |
    | `probe=none`, `record=off` | `off` |
    | `probe=none`, `record=failed` | `failed` |
    | `probe=none`, `record=all` | `all` |
    | `probe=019f`, `record=auto` | `all` |
    | `probe=019f`, `record=off` | `off` |
    | `probe=019f`, `record=failed` | `failed` |
    | `probe=019f`, `record=all` | `all` |

    Each row is right. A mutate dispatch with `auto` gives `failed`. `record` is a choice input and goes only into `env:`, so there is no injection. `workflow.test.ts` pins the expression's text, not its value. The table above is the value's evidence.
  - **The scorecard.** No row moves. The only count to move since the first review is `specifications`, which comes from the merge, not from this fix.

### Each finding

1. **Closed.**
   - The breaker is a file. Unit tested: it holds when a new process starts, as after a worker restart. EXECUTED in Playwright above.
   - The worst case is one attempt a shard: about 31 s with no frame, about 40 s with a frame and a deaf `q`. That is against 11.7 minutes of headroom.
   - While the breaker is tripped, `recording` is null, so the caption read does not run either.
   - **Can it leak?**
     - Not between shards: each `voiceover` job runs on its own runner.
     - Not between runs: Playwright clears the folder at each run's start (EXECUTED, above).
     - Not between browsers in one local run: they share one output folder, so one breaker covers both. That is harmless.
     - It can leak in one place: UI and watch mode keep the output folder (`preserveOutputDir: true`, `runner/index.js:7039`). That is R5.
   - **What it costs.** A single slow start now ends recording for the whole shard (R2).
2. **Closed.**
   - The input works for every combination (the table above). The bootstrap holds the same input.
   - The plan names the comparison, and what to do if one pair of runs is too noisy to read.
   - Starting the full dispatch is the owner's call (roadmap §6 Q9). That answer stands.
   - The two runs are hard to tell apart in the run list (R4).
3. **Closed:** EXECUTED, above.
4. **Closed. The builder's alternative is sound.**
   - **The fixture's own slot.** READ, Playwright 1.64.1: a fixture's `timeout` gives it its own slot (`workerProcessEntry.js:136`). Its teardown is checked against that slot (`:206`, `:381`). So an earlier teardown that used up the test's time can no longer make Playwright skip this one. The builder's mutation shows it (EXECUTED by the builder; READ here).
   - **Why not a process group.** A process group would not help when the parent is killed outright. Spawning ffmpeg detached would also stop a Ctrl-C from reaching it. I agree with that reasoning.
   - **The pid files.** They cover the case I found: a worker killed outright. `-t 900` is still the backstop for the shard's last attempt.
   - One error in wording: the setup slot and the teardown slot are one object, so they share the 90 s, not "apart" (R3). The sum still fits.
   - The pid check is a little too loose (R1).
5. **Closed.** `startAttempt` and `finishAttempt` are each wrapped whole, `outputPath` included. They are unit tested with a throwing `outputPath` and a throwing `attach`.
6. **Closed.** All four sentences are corrected in place, each marked as corrected after the review.
7. **Closed.** The mutation run's size is estimated: about 0.2 to 0.3 GB for `main` (INFERRED). `record=off` is the way out if that is too much.

### New findings

- **R1. Low. A leftover pid is matched loosely** (`tests/sr/record.ts`, `killLeftovers`).
  - The check is `command.includes(out)`. So any process whose command line holds the clip's path is killed.
  - Failure: EXECUTED. A `node` process naming the clip, listed in a stale pid file, was killed by `startAttempt`. In a real run, this needs a dead ffmpeg's pid to be reused by a process that names that same clip, such as an `ffprobe` of it. That is very unlikely, but "never kills another process" does not strictly hold.
  - Fix: write ffmpeg's whole argument list (`FFMPEG` and `args`) into the pid file. Kill only when `ps`'s command line equals it.
- **R2. Low. The breaker trips on the first slow start** (`finishAttempt`).
  - One "no frame within 10 s" ends recording for the whole shard. It can come from the shard's first test, as VoiceOver and the browser start together on 3 cores. Then a shard loses the evidence the change exists for, on one hiccup.
  - The headroom (about 11.7 minutes) easily allows two or three worst-case attempts.
  - Fix: trip on the second such attempt, or on a time budget for the shard (say, 3 minutes of recording overhead).
  - The next run shows whether this matters: count the "recording stops for this shard" lines, and which attempt and reason tripped each.
  - A note, not a separate finding: a caption read that errors on every attempt does not trip the breaker. It costs at most 5 to 10 s an attempt, which fits inside the headroom.
- **R3. Low. The 90 s slot is shared, and nothing pins its sum** (`tests/sr/record.ts`, `ATTEMPT_MS`).
  - READ, `workerProcessEntry.js:136–144`: the teardown description copies the setup's, and the slot is the same object. So set-up and teardown share 90 s, not 90 s each as the comment says.
  - The worst use is about 10 s + 40 s + the keep, which fits. But if a later change raised a bound past the slot, the fixture's own timeout would fail the test, which is a verdict.
  - Fix: correct the comment. Add a unit assertion that `FIRST_FRAME_MS` + the sum of `STOP_MS` + a margin is less than `ATTEMPT_MS`.
- **R4. Low. The recording-off run looks like a push run** (`matrix.yml`, `run-name`).
  - A `record=off` dispatch is titled `matrix`, the same as a push run. Only its event tells them apart.
  - Fix: add `|| inputs.record == 'off' && 'matrix (record off)'` to `run-name`, before the plain `'matrix'`. `qualify.ts` already refuses the dispatch on its event, so the title is only for people.
- **R5. Low. The breaker can last across runs in UI or watch mode** (Playwright's `preserveOutputDir`).
  - Playwright's UI and watch modes keep `test-results/` between runs. So a breaker tripped in one local UI run silently stops recording in the next.
  - CI never runs those modes, so this is local only.
  - Fix: write the run's start time into the breaker file, and ignore a breaker older than the current run (Playwright's `config` gives no run id, so the main process's start time can serve). Or say in the specification that UI mode is unsupported with `SR_RECORD`.

### Re-check verdict

Lands. All seven findings are closed. Nothing new is above Low, and no new finding can change a verdict on CI. R1 to R5 can wait for a later lane-E small change. R2 is best decided from the first recorded run's breaker lines.
