# VoiceOver's tests recorded

- **Status:** complete. Nothing here has run under VoiceOver in a test. §7 designs the change that makes it run.
- **Date:** 2026-12-04
- **Author:** a researcher
- **Question:** Why does `--macos-record` record only guidepup's setup? What is the best way to record each VoiceOver test, with the caption panel on screen and its audio if possible, kept per test and attempt, inside the runners' limits and `022l`'s deadlines? Is there a fuller record of VoiceOver's speech than polling its last phrase, and what does it cost? Could such a record be the "second channel" `022af` decision 3 says VoiceOver lacks?
- **Stands on:** [the ninth matrix run](2026-12-04-the-ninth-matrix-run.md), cited as *run 9's memo*, its "The finding to act on first", §3.2 and §4.6 to §4.10; the specifications [`022`](../specifications/022-the-test-matrix.md), [`022i`](../specifications/022i-the-matrix-workflows-two-missing-steps.md), [`022l`](../specifications/022l-the-screen-reader-jobs-in-shards.md), [`022q`](../specifications/022q-the-speech-suites-own-faults.md) (decisions 7 and 8), [`022y`](../specifications/022y-the-voiceover-job-turns-the-hot-corners-off.md), [`022aa`](../specifications/022aa-no-screen-reader-wait-without-a-bound.md), [`022ad`](../specifications/022ad-voiceover-not-running-fails-fast.md), [`022ag`](../specifications/022ag-the-screen-reader-probe-job.md) and [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) (decision 3); the `022ah` to `022aq` rows of [`roadmap.md`](../roadmap.md) §2.
- **What it blocks:** the triage of run 9's rows 7–10 and 23–24 and flakes 11–17, and in part rows 18, 20 and 21; `022ak`'s probe set, which should run recorded; any amendment to `022af` decision 3 for VoiceOver.

## How to read this memo

- **READ:** a file of this repository at `52b6f41` (`release/0.13.0`); a package under `node_modules/` as `bun.lock` pins it (`@guidepup/guidepup` 0.40.0, `@guidepup/playwright` 0.21.0, `@guidepup/setup` 0.29.2, `@guidepup/record` 0.3.0, `ffmpeg-static` 5.3.0), installed in this worktree with `bun install --frozen-lockfile --ignore-scripts`; a GitHub job list read with `gh`; or a named web page, read on 2026-12-04.
- **EXECUTED:** run in this session, on 2026-12-04, on a MacBook Pro (M1 Pro, 10 cores) with macOS 26.5.2 (Darwin 25.5). Every command ran in this session's scratchpad, outside the repository. Two runs used CI's own artifacts:
  - run 10's (`47464279351`) artifact `sr-voiceover-webkit-3`, fetched with `gh run download`;
  - `ffmpeg-static`'s pinned darwin-arm64 binary, fetched by its own `install.js` as `022i` does, and checked against `022i`'s SHA-256 (`a90e3db6…`: OK). It read that artifact's recording.
- **INFERRED:** our reasoning.
- **No VoiceOver ran here.** Every claim about VoiceOver's speech in a test is READ from a run's log, or INFERRED. §7 is how it becomes EXECUTED.

Terms. A _window_ is one named capture of phrases (`022q`). A _pair_ is one reader with one browser: VO chr, VO wk, N-chr, N-ff. _Last phrase_ is VoiceOver's AppleScript property `content of last phrase`: the one string guidepup reads. The _caption panel_ is VoiceOver's on-screen panel that shows "what VoiceOver is currently speaking" (READ, [Apple's VoiceOver guide, "Use the VoiceOver braille panel and caption panel"](https://support.apple.com/en-gb/guide/voiceover/unac078/10/mac/27)). A _clip_ is one screen recording of one test attempt. A _channel_ is `022af` decision 3's term: "a record of the same moment that does not pass through guidepup's capture".

## 1. Why the recording stops after setup

**READ: the recording is scoped to guidepup's `setup()` function.**

- `matrix.yml:225` runs `bun run sr:setup --macos-record` as its own step. The tests run four steps later, at `:260`, in another process.
- `@guidepup/setup/lib/commands/setup/index.js:40` defines the flag: "Screen record the setup on macOS."
- `@guidepup/setup/lib/commands/setup/macOS/setup.js:77–86` starts `macOSRecord("./recordings/macos-guidepup-setup-<os>-<version>-<time>.mov")` inside `setup()`.
- The same file's `:112–114` stops it: `finally { await stopRecording?.(); }`. Every path out of `setup()`, its early `return`s at `:97–106` included, passes through that `finally`.
- So the recording ends when `setup()` returns, and the step exits. No later step starts one.

**READ: our own code never asked for more.**

- `022` listed the artifact as "`recordings/`: the macOS set-up recording, when one was made" (`022-the-test-matrix.md:306`). The spec said what it was.
- The runs 5, 7 and 8 memos sent the owner to "listen" to it. That was the misreading, as run 9's memo found.
- Nothing under `tests/sr/` or in `playwright.sr.config.ts` records the screen. The config sets no Playwright `video`. Playwright's video would not help anyway: it is the page's own screencast, so it holds neither VoiceOver's caption panel nor its speech (INFERRED from what a page screencast is).

**EXECUTED: what the setup recording does show.** I read `recordings/macos-guidepup-setup-darwin-25.6.0-1796437476362.mov` from run 10's `sr-voiceover-webkit-3`:

- **The file.** 1,608,439 bytes, 13.35 s. One video stream: `mpeg4`, 1024×768, 60 fps, 956 kb/s. One audio stream: AAC, 48 kHz, stereo, 13.23 s long.
- **The screen is real.** Frames at 0.1, 0.5, 1 and 2 s show the desktop, the Dock and a dark panel at the bottom of the screen reading "Welcome to macOS. VoiceOver is on." At 3 s the panel is gone. From 5 s to the end, Control Center is open, from the Do Not Disturb step.
- **The screen-capture permission therefore works.** guidepup's setup grants `kTCCServiceScreenCapture` to the runner's shells and agents (`updateTccDb.js:69`, `:83`). ffmpeg was able to capture windows, not just the wallpaper.
- **VoiceOver ran during setup.** `ensureLocalPreferencesExist.js` starts VoiceOver with `VoiceOverStarter`, waits a second, then stops it. The welcome panel is that start.
- **INFERRED, the panel is VoiceOver's caption panel,** shown under the runner's own VoiceOver preferences. guidepup mounts its own preferences only at `start()`, so the setup's VoiceOver ran on the runner's own.
- **INFERRED, ffmpeg's first frame comes late.** The greeting is already on screen at 0.1 s. Yet `setup.js:81` spawns ffmpeg before `:92` starts VoiceOver. So ffmpeg's first frame came at least about a second after its spawn. A per-test recording must wait for its first frame before the test acts (§2).
- **The audio is silent.** Every sample of the audio stream is zero (`astats`: peak −inf dB; `volumedetect`: −91.0 dB, the floor). Yet VoiceOver was speaking its greeting in the first two seconds. **INFERRED:** `@guidepup/record` takes audio from the *default input* (`"Capture screen 0:default"`, `macos/record.js:40`). On this runner that input does not hear VoiceOver's output. Audio needs a loopback (§3.4).
- **New: the display is 1024×768.** The suite's viewport is 1440×900 (`playwright.sr.config.ts:32`). So every test's browser window is larger than the screen, and a clip shows only part of the page. No memo has recorded the size before. It may bear on `022y`'s hot corner and the WebKit chart walk (row 25). That is not pursued here.

## 2. The best way to record each test

### 2.1 What the options are

| Option | What it records | Per test and attempt | Cost | Verdict |
|---|---|---|---|---|
| A. Keep `--macos-record` | Setup only (§1) | No | None | Keep it: it is the evidence for a failed setup (run 9's row 31) |
| B. Playwright `video` | The page's own pixels | Yes | Small | **No**: no caption panel, no speech |
| C. One ffmpeg recording per shard, cut per test afterwards | The screen | By cutting | One spawn; a 15–30 min file per shard | Workable, but a cancelled job or a killed ffmpeg can leave one unreadable file for the whole shard; the cut needs every attempt's wall-clock times |
| D. One ffmpeg recording per test attempt, in a test fixture | The screen, the caption panel and the VoiceOver cursor's outline | Yes, natively, in the attempt's own `test-results/` folder | About 2–3 s an attempt (INFERRED, §2.3) | **Recommended** |
| E. `/usr/sbin/screencapture -v` per test | The screen, H.264, through macOS's own encoder | Yes | No package at all; already in guidepup's TCC grants (`updateTccDb.js:69`) | The fallback. How a running `-v` capture is stopped cleanly from a script is unknown, and it has never run on this runner |

**READ, `screencapture`'s options** (EXECUTED: printed by `screencapture` with a bad flag, on macOS 26.5.2): `-v` records video, `-V<seconds>` limits it, `-g` takes audio "using default input", `-G<id>` takes audio from a named source. `-g` has the same default-input limit as ffmpeg's (§1).

### 2.2 Option D, in detail

- **The binary.** The `voiceover` job already fetches `node_modules/ffmpeg-static/ffmpeg` and checks its hash (`matrix.yml:221–224`, `022i`). The harness spawns that path directly. It does not import `@guidepup/record`, which `package.json` does not name: it is only an optional dependency of `@guidepup/setup`. **INFERRED:** that adds no package, so no dependency, to the change. `bun.lock` already pins the file, and the job checks it by hash.
- **The arguments.** These are `@guidepup/record`'s, which EXECUTED as working on this runner (§1), with three changes:
  - 30 fps, not 60;
  - a fragmented MP4 (`-movflags +frag_keyframe+empty_moov`), so a clip whose ffmpeg is killed still plays (INFERRED from what the flags do);
  - the default-input audio kept, so the check in §7 can measure it, though §1 found it silent.
- **Why 30 fps.** A phrase VoiceOver speaks lasts at least a few hundred milliseconds (INFERRED). A frame every 33 ms shows any phrase the panel holds for longer than one frame. A name the panel shows for less than 33 ms was cut before a syllable could be heard. At 60 fps the software `mpeg4` encode costs twice the CPU on a runner with 3 M1 cores and 7 GB (READ, [GitHub's runner table](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), the `macos-26` row). That CPU is shared with VoiceOver, the browser and guidepup's `osascript` polls. The check in §7 measures what the recording costs.
- **Start.** The fixture starts the recording before the reader fixture starts VoiceOver, and stops it after VoiceOver stops. So each clip holds VoiceOver's start, the whole test and its teardown. The fixture waits for ffmpeg's first progress line (`frame=`) on stderr before the test goes on. That wait is bounded at 10 s (`022aa`). If no frame comes, the fixture notes it and the test goes on. A recording is evidence and never fails a test.
- **Stop.** `q` on stdin, then SIGTERM, then SIGKILL, as `@guidepup/record`'s `common/record.js:69–111` does, bounded at 30 s.
- **Where the clip goes.** `testInfo.outputPath("voiceover.mp4")`. Playwright names that folder per test and attempt (`…-webkit`, `…-webkit-retry1`). That gives "per test and attempt" with no naming of our own. The clip is not attached to the report. Attaching would copy it into the blob, the merged report and `matrix-report`, three times over.
- **Which clips are kept.** A clip is kept if:
  - its attempt failed;
  - or it is a retry (`testInfo.retry > 0`), so a flaky test's failing and passing attempts sit side by side, as P3's did in run 10;
  - or `SR_RECORD=all`, the setting for probe runs.
  - A first-try pass deletes its clip.
- **Times.** Each kept clip has a `recording.json` attached beside `phrases.json`. It holds:
  - the clip's file name and the wall time of its first frame;
  - the display size;
  - whether the caption panel is enabled;
  - each window's start and end, in milliseconds from the first frame.
  - So a reader of the clip seeks straight to a window. `phrases.json` does not change, so `report.ts` and `sr-logs/` do not change.
- **The caption panel.** **READ, VoiceOver's own scripting dictionary** (`/System/Library/CoreServices/VoiceOver.app/Contents/Resources/VoiceOver.sdef`, on macOS 26.5.2, lines 25 and 85–90): `caption window` has one property, `enabled`, which can be read and written. **READ, guidepup's VoiceOver preferences** (the `guidepup-voiceover-preferences-macos-26.dmg` the suite mounts on Darwin 25, SHA-256 `c46e353d…` as `manifest.json` pins, attached read-only here): `SCRDisplayTextEnabled` is `true` and `SCRDisplayTextFontSize` is `22`. **INFERRED:** that key is VoiceOver Utility's "Show caption panel". So the panel is probably on in every test already. The fixture reads `enabled of caption window` once, after VoiceOver starts, and sets it to `true` if it is not. It records the value it found in `recording.json`.
- **Upload.** A new step, `if: always()`, uploads `test-results/**/voiceover.mp4` as `video-voiceover-<browser>-<shard>` and keeps it 14 days. The existing `sr-voiceover-…` upload excludes `*.mp4`. The `report` job downloads `sr-*` (`matrix.yml:345–348`), so without the exclusion it would pull every clip. NVDA's job does not change.

### 2.3 What it costs

- **Time.** About 1–1.5 s waiting for the first frame (INFERRED from §1), plus well under a second to finalise. Call it 2–3 s an attempt. **READ, run 10's job list:** the VoiceOver test steps took 15.8 to 28.3 minutes, against `022l`'s 40-minute deadline. A shard runs 16–19 tests plus retries, so about 25 attempts. That is roughly 1–1.5 minutes added. The slowest shard stays near 30 minutes (INFERRED).
- **Size.** The setup clip runs at 7.2 MB a minute at 60 fps. A mostly still screen at 30 fps should come to less (INFERRED). In run 10, the VoiceOver pairs had 21 failing tests (63 attempts) and 4 flaky ones (8 attempts). One of them, the WebKit chart walk, is a single attempt of 5–8 minutes. That makes roughly 50–70 minutes of kept clips: 0.25–0.5 GB a push run, over ten artifacts (INFERRED).
- **Storage.** The repository is public (READ, `gh repo view`). **READ, [GitHub's Actions billing page](https://docs.github.com/en/billing/concepts/product-billing/github-actions):** it measures storage "for private repositories" and names no charge for public ones. It does not say outright that public storage is free. That is open, and the check in §7 records the size.
- **Disk.** 14 GB on the runner (READ, the runner table). First-try passes delete their clips, so a shard holds well under 1 GB (INFERRED).
- **Observer effect.** ffmpeg's encode competes for 3 cores. It may change the timing that rows 11–17 flake on. The check compares the counts with runs 10 and 11.

## 3. Is there a fuller phrase capture than polling the last phrase?

### 3.1 How guidepup polls today

**READ, `@guidepup/guidepup` 0.40.0, `lib/macOS/VoiceOver/VoiceOverClient.js`, with `constants.js`, `lastSpokenPhrase.js` and `runAppleScript.js`:**

1. **It polls only after the action.** `capture(action)` runs the action to its end (`:131`), then polls the item text and the spoken phrases together (`:137–140`).
2. **The first read waits.** It comes 50 ms after the action ends (`:179`).
3. **Every read is a new process.** Each poll starts a fresh `/usr/bin/osascript` (`runAppleScript.js:16`) running `return content of last phrase` inside `with transaction` (`lastSpokenPhrase.js:10`), with up to three tries.
   - **EXECUTED:** a bare `osascript -e 'return 1'` took 0.08–0.28 s (median 0.09 s, ten runs) on this 10-core machine, sending no event to VoiceOver.
   - **INFERRED:** on a 3-core runner, with the item-text poll's own `osascript` running at the same moment, reads are at least 150 ms apart, not 50.
4. **After a new phrase, it sleeps.** It sleeps that phrase's word count ÷ 7.5 words a second, plus 50 ms (`:213–217`). A 14-word hint means about 1.9 s with no read. Any phrase VoiceOver outputs and replaces inside that sleep is never logged.
5. **A repeat is not logged.** A phrase equal to the one just logged counts as "stable" and is not logged again (`:207–210`). Within one capture, an identical repeat is invisible. `022q` decision 7 already notes this.
6. **The start skips the previous phrase, sometimes.** For the first 13 polls, a phrase equal to the previous capture's last *log entry* is skipped as stale (`:180`, `:201–205`). That entry is the whole joined string of the previous capture, so the test usually fails to match. A stale single phrase from before the action can then be logged as new, followed by its full sleep. **INFERRED:** a second way to lose the first new phrase.
7. **When it stops.** After 25 stable polls, or 100 polls in all (`constants.js`).
8. **Our harness leaves a gap after that.** `Sr.capture()` under VoiceOver (`tests/sr/sr.ts:452–455`) runs two captures: the action's, then the wait's. The wait capture runs `waitForTimeout` for the rest of the window, *then* polls (guidepup's point 1). Between the end of the action capture's polling and the end of the six-second window, nothing reads VoiceOver. **INFERRED:** a phrase output and replaced in that gap is lost too. Two toasts in quick succession (rows 23, 24) fit this.

**READ, the speech settings guidepup runs VoiceOver with** (the mounted preferences, above):

- speech rate 90%;
- voice `com.apple.speech.synthesis.voice.daniel.premium`, which may not be installed on the runner (not checked);
- the hint after `SCRContextualHelpDelayInSeconds` = 1 s;
- live regions observed;
- verbosity high.
- **INFERRED:** at a 90% rate VoiceOver speaks much faster than guidepup's 7.5 words a second assumes. So the sleep in point 4 overshoots the speech it waits for.

**INFERRED, the shape of the loss in rows 7–10.** On P3 the focus move and the status update happen in one task. VoiceOver outputs the name, then "Page 12 of 12" almost at once. Whether "last phrase" changes when the second phrase is queued or only when it is spoken is not known. If it changes on queueing, the name is last phrase for a few milliseconds. It is gone before the first read, 50 ms plus an `osascript` launch after the click. Yet VoiceOver may still speak it whole. That fits run 10's VO wk P3: the name missing in attempt 1 and logged first in attempt 2, on one tree.

### 3.2 What VoiceOver offers

| Route | What it gives | Fuller than last phrase? | Cost | Known? |
|---|---|---|---|---|
| AppleScript `last phrase` (guidepup's) | One string: the latest output | — | An `osascript` launch a read | READ |
| AppleScript history | **None.** The dictionary's `last phrase` has `content`, `save` and `copy to pasteboard` only. `save` writes the last phrase and a crash log to the desktop (guidepup's `saveLastSpokenPhrase.js`). No list of phrases exists | No | — | READ, `VoiceOver.sdef:33`, `:116–131`, `:215–221` |
| A **phrase tap**: one long-lived `osascript -l JavaScript` process that reads `last phrase` in a tight loop and prints each change with a millisecond time | The same string, read every few tens of milliseconds, with no launch per read and no word-count sleep | Yes, much finer; still a sample, so a phrase replaced between two reads is lost | Our own script, no dependency. Its events compete with guidepup's for VoiceOver's script handler, so it may slow VoiceOver | INFERRED; its rate is unmeasured |
| **The caption panel, on video** (§2) | Every phrase the panel shows for at least a frame, with its time, as pixels | Yes, as complete as the panel is | §2.3; reading it takes a person, or OCR | READ that it exists; EXECUTED that it records and is legible at 1024×768 (§1) |
| The caption panel's text through the macOS accessibility API (System Events `value of static text … of process "VoiceOver"`, or an `AXObserver` on its value) | Every change to the panel's text. An observer is event-driven, so nothing is sampled | Yes, the fullest text record possible | A one-line diagnostic first. An observer needs a small compiled Swift helper (own code), so a specification | **Unknown** whether VoiceOver exposes its own panel to the accessibility API |
| OCR of the clip's caption region (macOS Vision, through a Swift script) | A timed text log from the video | Yes, as complete as the video | Own code, run after the test, only on kept clips; a specification | INFERRED |
| VoiceOver's unified log (`log stream --predicate 'process == "VoiceOver"'`) | Whatever VoiceOver logs | Unknown. Text is likely `<private>` on a machine without a logging profile | One background step on a probe run | **Unknown** |
| Audio | What was actually voiced, including a cut | The only record of a cut | The default input is silent (§1, EXECUTED). It needs a loopback: a virtual audio driver such as BlackHole (an outside, unpinned input, against constitution §4.5 unless pinned by hash as `022i` pins ffmpeg), or a ScreenCaptureKit or Core Audio tap helper of our own. Then a person, or speech-to-text, to read it | INFERRED; a specification |

### 3.3 The answer

- **No fuller record exists in VoiceOver's own interface.** Its scripting dictionary holds only the last phrase (READ). Apple's guide describes the caption panel as "what VoiceOver is currently speaking" and names no history (READ).
- **Two cheap routes are fuller than guidepup's poll:** the caption panel on video, and a phrase tap. Both are presence records: what they show, VoiceOver output. Neither proves an absence on its own (§4).
- **The fullest text record would be an accessibility observer on the caption panel.** It is unknown whether one can attach. A single System Events read in the first recorded run answers that (§7, item 6).

### 3.4 Audio

- The clip's audio is the runner's default input, and §1 found it silent while VoiceOver spoke. **INFERRED:** no change of ours to ffmpeg's arguments will capture VoiceOver.
- Audio is worth a specification only if the clips show a phrase replaced within a few hundred milliseconds of appearing. Then "was it voiced, or cut?" matters: run 9's memo §4.6 notes a user would hear a cut name. Until the clips show that case, the caption is enough.

## 4. Could the record be VoiceOver's second channel?

**What `022af` decision 3 asks (READ).** A probe "is strong only with a `channel`: a record of the same moment that does not pass through guidepup's capture. The one channel is NVDA's own log." And: "VoiceOver has no second channel. It publishes no source, writes no speech log a job can collect…" `strong()` treats a VoiceOver probe as never strong, with or without a channel (`022af`, Design, "Strong evidence").

**How a caption clip measures against that, point by point:**

- **"The same moment":** yes. A clip and `recording.json`'s window times cover the window exactly.
- **"Does not pass through guidepup's capture":** yes. The pixels come from VoiceOver's own panel through ffmpeg. guidepup's polling never touches them.
- **Produced by the reader itself:** yes. VoiceOver draws its panel. That is the VoiceOver counterpart of NVDA's Speech Viewer, as NVDA's log is NVDA's own record.
- **Complete for a *presence* claim:** yes. A legible frame showing "Previous page button" inside the window proves VoiceOver output it.
- **Complete for an *absence* claim: not shown.** A reader line asserts that VoiceOver did *not* output something. Four gaps stand between a clip and that claim:
  - It is a sample, at 30 fps.
  - It is not known whether the panel shows a phrase that is queued and then replaced, or only one that is spoken. If it shows only spoken phrases, the clip misses nothing a user hears. If it shows queued ones and then replaces them, a clip could miss a phrase that is still voiced. Only audio settles that.
  - The panel may truncate a long phrase.
  - Pixels must be read by a person or by OCR. A log is text.
  - NVDA's log has none of these gaps.
- **Naming the culprit: no.** A clip shows what VoiceOver output, not what the browser sent it. NVDA's log at its speech level carries NVDA's events too, which helps tell NVDA from the browser. A clip cannot tell VoiceOver from Chromium or WebKit.

**The answer: not yet, and not by this memo.** A caption clip can become a second channel for VoiceOver, for one claim only: "this pair did not output X on this conforming probe page". It needs three things first:

1. **Calibration on a real run.** On every passing window of a recorded probe run, every phrase `phrases.json` logged also appears in the clip. If the clip misses a phrase guidepup caught, the clip is not complete enough to prove an absence.
2. **A reading anyone can repeat.** Frames read by OCR, or by two agents, one of them not the line's author (`022af` decision 4).
3. **An amendment to `022af`.** Decision 3's text, its `strong()` function and its criterion 1 (which refuses "a VoiceOver `probe`, with a `channel`") all say otherwise. The owner answered `022af`'s questions (roadmap §6 Q10), so the amendment is the design lead's to draft and the owner's to rule on. Even amended, a line would still need the culprit named, Chromium or WebKit from public source, which `022ap` pursues, or VoiceOver from a confirmed public tracker issue. The clip removes the harness as an explanation. It does not choose between VoiceOver and its browser.

**What needs no amendment, and is the immediate use.** Decision 3 also says "The harness is never the culprit." So a *presence* finding settles rows today. If the clip shows a phrase that `phrases.json` lacks, guidepup's capture lost it. The row is a harness fault, Kuiper's to fix in lane E. That direction needs no change to `022af`.

## 5. What the record would decide, row by row

From run 9's memo §3.2. "Shown" means visible in the caption panel inside the window, by `recording.json`'s times.

| Rows | Today | If the name or toast is shown and `phrases.json` lacks it | If it is never shown in any attempt's clip |
|---|---|---|---|
| 7–10 (focus names, 3/3) | open, leaning suite | **suite**: guidepup's capture lost it; lane E fixes the capture (§6); never a reader line | VoiceOver did not output it: open, leaning reader; `022ap`'s route, or an amended `022af` |
| 11–17 (the same kind, flaky) | flake | suite, as above; the flake is the capture's race | as above, and the flake is VoiceOver's |
| 23–24 (two toasts) | open | suite | at most reader, supported |
| 18 (S2's repeated count), 20 (S4's repeat), 21 (the spinner) | reader: supported, not yet strong | a capture loss, which reopens the row as suite; point 6 of §3.1 bears on S4's identical text | unchanged; the clip is the evidence for the row's memo, and a VoiceOver line still needs the culprit named |
| 22 (page-states) | suite | — | — (`022aj` rewrites the test) |

Run 10's attempts for P3 and S3 under VO wk passed and failed on one tree (run 9's memo §4.6). A flaky test's failing and passing clips side by side are the sharpest comparison §2.2's keep rule gives.

## 6. If the clips show a capture loss

This is what follows, not what is recommended now.

- **The fix is a capture that does not sleep.** In order of cost:
  1. the phrase tap of §3.2, run during each window, its changes merged with guidepup's log;
  2. starting guidepup's polling before the action ends, through its own `capture` wrapper;
  3. the accessibility observer, if the diagnostic in §7 shows the panel is readable.
- **Each changes what the suite judges,** so each is a lane-E specification, not a small change. It would first run on `022ak`'s probe pages, recorded, so its clips calibrate it.
- **Patching guidepup in place is not on that list.** Kuiper owns its harness, not guidepup's source. An upstream report on the word-count sleep and the stale-entry comparison (§3.1, points 4 and 6) would be the design lead's to draft.

## 7. Recommended: a small change, `022ar` VoiceOver's tests recorded

Checked on 2026-12-04 at `52b6f41`: no file, roadmap row or branch uses `022ar`. The design lead may instead make it `022ah`'s build.

- **Lane:** E (the speech harness and CI).
- **Kind:** small change. It changes no item's interface, adds no token, and adds no package. It spawns the binary `022i` already fetches and checks by hash. It touches only the harness: `tests/sr/` (a new `record.ts`, a fixture in `fixtures.ts`, window times in `sr.ts`), `matrix.yml` and its unit test.
- **Depends on:** `022ag` (landed), `022ad`, `022aa`. It should land before `022ak`, so `022ak`'s probe run is recorded.
- **If the reviewer reads the binary as a new dependency,** it becomes a specification. This memo's view: `bun.lock` already pins it, the `voiceover` job already fetches it and checks its hash, and guidepup already runs it on this runner.

**The defect.** No VoiceOver test has ever been recorded. `--macos-record` stops when `setup()` returns (`@guidepup/setup/…/macOS/setup.js:112–114`). Run 9's rows 7–10 and 23–24, and flakes 11–17, cannot be split between "guidepup's capture lost a phrase" and "VoiceOver did not output it" (§3.1, §5).

**The fix.**

1. **`tests/sr/record.ts`: start, wait, stop.**
   - When the reader is VoiceOver and `SR_RECORD` is `failed` or `all`, it spawns `node_modules/ffmpeg-static/ffmpeg` with §2.2's arguments (avfoundation screen 0 and the default input; 30 fps; `mpeg4`; fragmented MP4).
   - The clip goes to `testInfo.outputPath("voiceover.mp4")`.
   - It waits for the first `frame=` line, bounded at 10 s. Stopping is `q`, SIGTERM, SIGKILL, bounded at 30 s.
   - Neither bound fails a test. A failure is noted in `recording.json`.
   - With `SR_RECORD` unset or `off`, or under NVDA, it spawns nothing.
2. **A test-scoped automatic fixture in `fixtures.ts`.** The recording starts before the reader fixture and stops after it. The fixture keeps the clip when the attempt failed, when `testInfo.retry > 0`, or under `SR_RECORD=all`. Otherwise it deletes the clip.
3. **`Sr.listen()` and `Sr.steps()` note each window's start and end.** These are wall times, and the fixture writes them, relative to the first frame, into `recording.json`. The file also holds the clip's name, the first frame's time, the display size and the caption panel's state. `phrases.json` does not change.
4. **The caption panel.** Once VoiceOver is up, the fixture reads `enabled of caption window` (VoiceOver's own dictionary, §2.2). It sets it to `true` if it is `false`, and records what it found.
5. **`matrix.yml`:**
   - the `voiceover` test step sets `SR_RECORD: failed` on a push and `all` on a probe run;
   - a new step, `if: always()`, uploads `test-results/**/voiceover.mp4` as `video-voiceover-<browser>-<shard>`, kept 14 days;
   - the `sr-voiceover-…` upload excludes `*.mp4`;
   - one step prints the display's resolution (`system_profiler SPDisplaysDataType`);
   - `--macos-record` stays;
   - the `nvda` job does not change.
6. **Two diagnostics, judged by nothing,** so §3's unknowns get answered on the same run.
   - Once per shard, the fixture tries one System Events read of the caption panel's text and records the result, or its error, in that shard's first `recording.json`.
   - On a probe run only, a background `log stream --style ndjson --predicate 'process == "VoiceOver"'` writes to a file that the video step uploads.
   - The reviewer may split these off if they think it best.

**The check.** Each item is seen failing first where it can be.

1. **Unit** (`tests/unit/sr-record.test.ts`; `workflow.test.ts`):
   - the ffmpeg arguments: 30 fps, screen 0, fragmented MP4, and the output path under the attempt's output folder;
   - the keep rule's table: failed is kept; a first-try pass is deleted; a passing retry is kept; `all` keeps; `off` and NVDA spawn nothing;
   - the bounds, with a fake ffmpeg that never prints a frame (a note after 10 s, and the test goes on) and one that ignores `q` (SIGTERM, then SIGKILL, within 30 s);
   - the workflow's `SR_RECORD` on both modes, the video upload step, the `*.mp4` exclusion, and the `nvda` job unchanged.
   - *Fails today:* no module, no step.
2. **Local, EXECUTED by the builder** on a Mac where the terminal may record the screen: `SR_RECORD=all SR_DRY=1 bun run test:sr --project=webkit` on one test. It must leave a playable clip whose length is the test's, ±3 s. `recording.json`'s window times must fall inside it.
3. **CI, the first push run after it lands.** That run's memo records:
   - **a. The deadline.** Every VoiceOver shard ends inside 40 minutes. Each shard's test-step time is set beside runs 10 and 11. Expected: no more than 2 minutes added.
   - **b. The keep rule.** A clip exists for every failed or retried attempt the shard's `list` lines name, and none for a first-try pass.
   - **c. The panel.** In one clip per pair, the caption panel is visible and legible during a window, read from a frame grab. `recording.json` says `captionPanel: true`.
   - **d. Audio.** For one clip per pair, the audio's peak level is reported (`ffmpeg -af astats`). −inf dB confirms §1: no audio without a loopback.
   - **e. The observer effect.** Per-pair failed and flaky counts, set beside runs 10 and 11.
   - **f. Calibration.** For three passing-on-retry windows, every phrase in `phrases.json` is found in the clip.
   - **g. The diagnostics.** The System Events read's result, and whether the unified log holds phrase text.

**What it decides,** in the triage memo of that run:

- **Rows 7–10, flakes 11–17, rows 23–24:** suite or open (§5). That ends the open "suite or reader" class of run 9's memo §3.3, ten tests by pairs, one way or the other.
- **Rows 18, 20 and 21:** whether a capture loss explains them. If it does, the row is reopened as suite.
- **The follow-on:** whether to spend on a better capture (§6), and which route, from diagnostic 6.
- **Whether a VoiceOver channel is worth an amendment to `022af`** (§4), from check f.
- **Whether audio is worth a specification** (§3.4).
- It also gives the owner the first clip in which a test's speech can be seen.

## 8. What is not known, and what answers it

| Unknown | Answered by |
|---|---|
| Whether the caption panel is on under guidepup's preferences in a test | §7 check c |
| Whether "last phrase" and the panel change when a phrase is queued or when it is spoken | Clips of a focus move with a status in one task, against one without (add both pages to `022ak`'s set) |
| What ffmpeg's encode costs VoiceOver's timing | §7 checks a and e |
| Whether VoiceOver's caption panel can be read through the accessibility API | §7, item 6 |
| Whether VoiceOver's unified log holds phrase text | §7, item 6, on a probe run |
| Whether a public repository's artifact storage is billed | GitHub's billing page, re-read; the sizes from §7 |
| How `screencapture -v` is stopped cleanly from a script | Only needed if option D fails on the runner |
| Whether the Daniel premium voice is installed on the runner | `ls /System/Library/Speech/Voices`, or the clip's caption; not needed to decide the rows |
