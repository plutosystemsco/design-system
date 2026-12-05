# 022bf — VoiceOver's captions read from its clips

- **Status:** draft, for spec review. Not built.
- **Date:** 2026-12-05
- **Author:** the design lead
- **Kind:** specification, lane E, in three landings: 0 (one diagnostic), 1 (the record) and 2 (the judge). It changes what the speech suite judges under VoiceOver (`022q` decision 7 reads only guidepup's log), adds a helper of our own, a record per attempt, and marks in the `report` summary. A specification, not a small change: it changes a rule of judging, and it touches the harness, the rules, one speech test, the report and the workflow. No item, token or site file changes. No package is added (decision 4).
- **Depends on:**
  - [`022as`](./022as-voiceovers-tests-recorded.md) (landed): the clip per attempt, `recording.json`, the `recording` fixture, its keep rule.
  - [`022av`](./022av-the-recordings-five-loose-ends.md) and [`022ba`](./022ba-the-batchs-six-loose-ends.md) (landed): the shard's budget and strikes, the slot's sum, the shared shard state.
  - [`022ag`](./022ag-the-screen-reader-probe-job.md): the probe run, for landing 0's one dispatch.
  - [`022af`](./022af-a-readers-own-fault-is-ledgered.md), as amended 2026-12-05 (decision 3: the caption clip is VoiceOver's second channel; what a clip must show). **Not built.** Landings 0 and 1 do not wait for it. Landing 2 builds after it lands: it extends `022af`'s holding of a fault (`call`, `text`, `heldBy`, the teardown failure).
  - Lane E free, one build at a time (roadmap §2, "Lanes").
- **Research it stands on:**
  - [The speech capture's stale and lost phrases](../research/2026-12-05-the-speech-captures-stale-and-lost-phrases.md), cited as *the memo*: §2 (how the capture loses and keeps phrases), §3 (which faults are the capture's), §4 (the fix options), §5 (the clip as a channel) and §6 (this change, recommended). Its evidence folder holds `timeline.py`, `ocr.m`, `judge.py`, `captions.txt` and `verdicts.txt`, cited by name.
  - [VoiceOver's tests recorded](../research/2026-12-04-voiceovers-tests-recorded.md), cited as *the recording memo*: §3.2 (what VoiceOver offers, the accessibility route unknown).
  - [The `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md), §2.3 (an identical repeat leaves no trace), and its `panel.py` (the band and its thresholds).
  - `022as`'s landing notes: the comparison run (recording changes no verdict; the longest VoiceOver shard took 30 minutes recording, 33 without).
  - `@guidepup/setup` 0.29.2, as `bun.lock` pins it (READ, `lib/commands/setup/macOS/updateTccDb.js:56–90`): the runner's set-up grants `/usr/bin/osascript` Accessibility, and Apple Events to System Events.
  - Roadmap rows `022bb` and `022bf`, and §6 Q9 and Q12: screen-reader choices are the design lead's, and agents may dispatch any probe run.

## Intent

VoiceOver's log loses phrases it said. guidepup reads one slot, VoiceOver's "last phrase". The slot holds the newest phrase VoiceOver has queued, not the one it speaks. So a focus move's name, queued with a status in the same moment, is gone before guidepup reads it (*the memo* §2.1, L1, 21 of 21 bounded windows). No faster poll of the slot can fix that.

The tests fail on it. In the last two push runs, 39 failing attempts were the capture's, not VoiceOver's or Kuiper's (*the memo* §3.2). P2, P3, the composer's Stop and toast S8 fail every attempt only through it.

VoiceOver's caption panel shows what VoiceOver outputs, as it outputs it. `022as` records the panel in every kept attempt. The design lead ruled that the clip counts as VoiceOver's second channel (`022af` decision 3, amended). This change reads the panel mechanically.

It goes in three steps:

- **Landing 0** tries the cheaper channel once: the panel's text read through System Events on a runner. Its answer decides whether OCR is built at all.
- **Landing 1** reads the captions of each kept clip by OCR, at `recording.json`'s window times. It writes a `captions.json` and the frames per attempt. The run summary marks each fault the captions show was the capture's. No verdict changes.
- **Landing 2**, after `022af`, lets a presence fault wait for the captions. It resolves as a capture fault only when a caption inside its window holds the text, and the caption showing as the window opened does not. Anything less, and the test fails as today.

**Terms.**

- The _panel_ is VoiceOver's caption panel. The _band_ is the strip of each frame that holds its text.
- A _caption_ is one text the band holds still for at least 3 frames (100 ms), different from the caption before it.
- The _opening caption_ of a window is the caption showing as the window opened (decision 8).
- A _presence fault_ is a fault of a rule that asks for a text to be spoken: L1, F1, O1, and B1's order. A _count rule_ asks how often, or that a text is not spoken: L2, L3, L4, U1.
- A _capture fault_ is a fault in guidepup's reading or our joining of phrases. By `022af` decision 3 it is Kuiper's, in lane E, never a reader's.
- To _resolve_ a fault is to find, in the captions, that VoiceOver output its text in its window, so the log's lack of it is the capture's.
- A _kept attempt_ is one whose clip `022as`'s keep rule keeps.

## Decisions

### 1. Landing 0: the cheaper channel, tried once

*The memo* ranks a second route beside OCR (§4, option 2): read the panel's text through the macOS accessibility API. If VoiceOver exposes it, the text comes exact, at every change, with no OCR. Nobody knows if it does (*the recording memo* §3.2). One read on a runner decides it. It is cheap, so it goes first.

**Why a landing, not a script run by hand.** No agent can run code on a runner but through the `matrix` workflow, from the release branch (roadmap §6 Q9, Q12). Pushing any other branch is the owner's. So the read must be on `release/0.13.0` before the dispatch. It is small: one function, one call, one field, and their unit tests. It is reviewed as a built change, like any landing (constitution §5).

**What it reads.** `panelText()`, in `tests/sr/record.ts`, runs one AppleScript through `osascript`, bounded at 5 s. It asks System Events for every window of the process "VoiceOver": each window's name, and the `value` and `description` of every element of its `entire contents`. It returns the text, cut at 4,000 characters, or the error. It never throws.

**When.** Only on a probe run (`SR_PROBE` set, not `none`), under VoiceOver, not dry, with the attempt recorded. In the `sr` fixture, after the test body, while VoiceOver still runs and the panel still shows the last caption. On the shard's first three recorded attempts only, counted in the shard state `022av` shares. The result goes into that attempt's `recording.json` as `panelText: { atMs, text }` or `{ atMs, error }`. `atMs` is from the clip's first frame, so the frame of that moment can be set beside it.

*Why the permission is not the question:* guidepup's set-up grants `osascript` Accessibility and Apple Events to System Events on the runner (READ, `updateTccDb.js:56–90`). Its own key presses use them. So a refusal would be about the runner, not the panel.

**The one dispatch.** After landing 0 is reviewed and pushed to `release/0.13.0`, the design lead runs:

```
gh workflow run matrix.yml --ref release/0.13.0 -f probe=022be
```

`022be` is the newest set on the branch, and the design lead's to dispatch anyway (roadmap row `022be`). Any set will do: the read rides on whichever probe run comes first after the landing, so it costs no run of its own if one is due. `record` stays `auto`, so every attempt is recorded. Then `gh run download <id> -p 'video-voiceover-*'`, and each shard's `recording.json`s are read. For each read that gave text, the frame at its `atMs` is cut with `ffmpeg-static`'s binary and read by eye.

**How the answer is judged.**

- **Exposed:** in each pair, at least two reads give text, and every read that gives text holds the words of the caption its frame shows, by decision 7's match.
- **Not exposed:** no read gives any text from the panel. Every read errors, times out, finds no VoiceOver window, or gives only empty values.
- **Unanswered:** anything else. Some reads give text and some none; the text disagrees with the frame; a refusal by permission.

**How the specification branches.**

- **Exposed.** Landing 1 is not built as written. The design lead amends this specification first, dated, for a re-review. Decisions 3, 5 and 9 (the engine, the reading, the cost) are replaced by a poller of the panel's value: a long-lived process of our own, reading during each window. It writes the same `captions.json`. Frames are still cut from the clip at each caption's time, for `022af`'s evidence. Decisions 6 to 8 and 10 to 13 stand.
- **Not exposed, or unanswered.** Landing 1 is built as written. It removes `panelText()` and its call. An unanswered result is treated as not exposed here: OCR works on every kept clip today (*the memo* §4), and this change does not wait on a second question.
- **Either way,** the design lead writes the reads, the frames and the verdict in a short memo (EXECUTED), and the answer and the branch taken in this specification's Landing notes.

### 2. Where the captions are read: on the macOS runner, at each kept attempt's end

The captions are read in the `recording` fixture's teardown, after the clip stops, for each kept attempt. That is on the macOS runner, inside the shard's test step.

- **Why not the `report` job.** It runs on `ubuntu-24.04` (`matrix.yml:374`). macOS's text recognition is not there. OCR there needs another engine, which is a new dependency (decision 3). It would also need the clips, which `022as` keeps out of what `report` downloads, on purpose. And it comes too late: `report` can annotate a test, never change its result.
- **Why not a step after the shard.** Landing 2 needs the verdict inside the attempt. Playwright decides an attempt's status, its retry and the ledger fixture's match there. A later step can only annotate. Building the reader twice, once after the shard and once in the attempt, is waste. A step after the test step also sits outside the 40-minute deadline but inside the job's 45-minute limit, with nothing to stop it first. A cancelled job writes no artifact (`022l` decision 3).
- **Why the teardown is safe.** The `recording` fixture is torn down after guidepup's `screenReader` fixture stops VoiceOver (`022as`, fix 2). So the reading never runs beside VoiceOver, and cannot slow it. Its cost is time only (decision 9).

### 3. The engine: macOS Vision, through a helper of our own

The text is read by Vision's text recognition (`VNRecognizeTextRequest`), through a small Objective-C helper of our own, `tests/sr/ocr.m`, compiled on the runner with the system's `clang`. It is the engine *the memo* used, with the same settings: the accurate level, `en-US`, language correction off.

- **Revision pinned.** The helper asks for `VNRecognizeTextRequestRevision3` (macOS 13 and later) by name, not the default. A macOS update that adds a newer model then does not change our readings silently. The builder confirms on the fixture crops that revision 3 reads them as *the memo* found (criterion 1.3). `captions.json` records the revision and the macOS version.
- **Language correction off.** Correction moves a word toward a dictionary word. That could make a misread into a match. With it off, errors stay at the letter level, which decision 7 bounds.
- **Compiled once per shard,** on first use, into the shard's folder (`test-results/.sr-record/ocr`), bounded at 60 s, counted in the budget (decision 9). One helper process reads all of an attempt's frames, so it launches once an attempt.
- **Why not Tesseract.** It is not on the runner. Through Homebrew or apt it is an unpinned input (constitution §4.5). As `tesseract.js` it is a package whose language data is fetched at run time, unpinned unless we vendor it. Either way it is a new dependency with an error profile nobody here has measured. Vision's is measured: 748 captions in 104 attempts (*the memo* §4, option 1).

### 4. No new dependency (constitution §4.6)

No package is added. `package.json` and `bun.lock` do not change. The change uses three things the runner already has, as the harness already uses `osascript` and VoiceOver:

- **Vision**, macOS's framework. It moves with the runner image's macOS, as VoiceOver does. `captions.json` records its revision and the macOS version, as `022af` decision 9 records VoiceOver's.
- **`clang`**, from the image's Xcode command-line tools. It compiles our own source; nothing is downloaded.
- **`ffmpeg-static` 5.3.0's binary**, already pinned by `bun.lock` and checked by SHA-256 in the `voiceover` job (`022i`, `022as`).

They are named here as §4.6 asks. If a reviewer counts Vision or `clang` as a dependency, this is already a full specification, which §4.6 asks for.

### 5. Captions per window

For each window in `recording.json`, `tests/sr/captions.ts` reads the band and finds its captions. It does what *the memo*'s `timeline.py` did, in TypeScript, with no Python and no image library.

- **The band.** One `ffmpeg` process a window: from 500 ms before the window's `startMs` (the _lead-in_) to its `endMs`, cropped to the band, at 30 fps, in grey, as raw bytes on stdout. The band is the memo's (y 600 to 690 of the 1024×768 clip), with its left edge moved past the panel's close button. The builder measures that edge once on the fixture frames and fixes it as a constant. *Why:* the button reads as a stray "X" before the text ("Xmain", "XThere is a problem", *the memo*'s `captions.txt`).
- **The display.** The band is set for 1024×768. A clip whose `recording.json` gives another display is not read, and says so.
- **A caption.** The band holds still for 3 frames (100 ms): no two adjacent frames differ. And it differs from the last caption kept. Two frames differ when more than 150 pixels differ by more than 40 grey levels. These are `panel.py`'s thresholds (*the `022ak` probe run*). A fade, which changes every frame, is never a caption. A redraw of the same words settles back to the same pixels, so it is not a new one.
- **Ink.** A band has ink when more than 150 of its pixels differ from its median by more than 40 levels. A caption read as no text while its band has ink is _unread_. It holds no text, and decision 8 treats it as unknown.
- **The frames.** Each caption's first held frame is written as a grey PNG, `captions/<window>-<atMs>.png`, and the opening caption's as `captions/<window>-opening.png`, in the attempt's folder. A small PNG writer of our own (`node:zlib`'s deflate, a CRC table) writes them, so no process is spawned a frame.
- **The reading.** One helper process reads every frame of the attempt. For each, it prints the recognised lines, top to bottom. They are joined with a space, or with nothing after a line ending in "-", since the panel wraps "Control-Option-" onto a new line.
- **`captions.json`,** beside `recording.json`, written and attached to the test result:

```json
{
  "engine": { "name": "Vision", "revision": 3, "level": "accurate",
              "languages": ["en-US"], "correction": false,
              "macos": "26.x", "helper": "<sha-256 of ocr.m>" },
  "band": { "x": 0, "y": 600, "width": 0, "height": 90, "display": "1024x768" },
  "fps": 30, "holdFrames": 3, "pixelDelta": 40, "pixelCount": 150, "leadInMs": 500,
  "readMs": 2310,
  "windows": [
    { "name": "after", "startMs": 12345, "endMs": 19012,
      "opening": { "atMs": -310, "text": "…", "ink": true, "frame": "captions/after-opening.png" },
      "captions": [
        { "atMs": 330, "holdMs": 100, "text": "…", "ink": true, "frame": "captions/after-00330.png" }
      ] }
  ],
  "notRead": null
}
```

`atMs` is from the window's start; `holdMs` is how long the caption stayed, to the next caption or the window's end. `band.x` and `band.width` are the builder's measured constants. `opening` is `null` when the lead-in held no caption. `notRead` is `null`, or why the attempt, or the rest of it, was not read.

### 6. Which window a fault judged

A caption can resolve a fault only in the window the rule judged. Today a fault does not say which. So:

- **`Sr` tags each window it returns.** `listen()` keeps a map from the returned array to the window's name.
- **The presence rules carry what they judged.** L1, F1, O1 and B1 attach the array they were given to the fault, as a property that does not go into JSON. B1's faults also carry `then`, the text that must come after.
- **`judge()` writes the window.** For each fault, it looks the array up. If `Sr` made it, the fault gains `window`. It also gains `text` (the spoken form or forms the rule looked for), the field `022af` decision 6 defines. If `022af` has landed, `text` is already there for these four rules; if not, landing 1 adds it for them, as `022af` names it, and `022af`'s build extends it to the rest.
- **A derived window is not a window.** A test that maps or filters a window gives its rule a new array. Its faults have no `window`, so no caption can resolve them. That fails safe.
- **One test derives on purpose.** P2 takes the status's "Page 12 of 12" out of each phrase, so that "Page 12" is not found inside it (`pagination.sr.ts`, the review's finding 6). It changes to `sr.without(after, "Page 12 of 12")`. That returns exactly the array its expression gave, `normalise(p).replaceAll(normalise(text), " ")` for each phrase, tagged with the same window and `without: ["Page 12 of 12"]`. The same text is taken out of each caption before matching (decision 7). P2's judgement of the log does not change (criterion 1.5).

### 7. Matching, and OCR's errors

A caption _holds_ a text by this rule, and only this rule. Landing 1's marks and landing 2's resolution call the same function, `holds()` in `tests/sr/captions-match.ts`, so they cannot drift. The file imports only `rules.ts`, so the report can read it alone.

1. **Normalise.** The caption's text, and each spoken form of the text, pass `normalise()`, the rules' own (`rules.ts`). A lone leading token "x", "×", "*" or "•" is dropped from the caption: the button, or a fade's glyph, read anyway.
2. **Take out `without`.** Each `without` text is removed from the caption wherever a run of its words matches **loosely**: every word within one edit, digits included. *Why loosely:* a status misread as "Page 12 of I2" must still be taken out, or "Page 12" would be found in what is left. Taking out more can only make a resolution harder.
3. **Words.** Both sides split on spaces. Each word loses leading and trailing `.`, `;`, `:`, `!`, `?`, brackets.
4. **Two words match** when they are equal, or when both have **5 or more characters and no digit**, and, after "rn" becomes "m" in each, they are **one edit apart** (one letter inserted, removed or changed).
5. **A caption holds a form** when the form's words match a run of the caption's words, in order, with nothing between. It holds a text when it holds any of its forms.

*Why this rule.* *The memo*'s misreads are letter-level. "problem" read "problern" in 11 of 63 captions; "Control" read "Contral"; "entry" read "tentry". The fold takes "rn" back to "m"; one edit takes the rest. A plain one-edit rule would miss "problern", which is two edits from "problem". Short words and numbers must be exact, since one letter there is a different word: "Record A" is not "Record B", "Page 11" is not "Page 12".

*Why not looser.* A looser match could find a text VoiceOver did not say. The rules' own match is a substring of a normalised phrase. This one is a whole-word run, so at the edges it is stricter. Inside long words it allows one edit. Criterion 1.4 checks that, among the texts the suite judges, the one edit makes no text hold another that it did not already hold.

**An unread or misread caption never passes a fault.** It holds nothing, or holds the wrong words, and the fault stands. OCR's errors can cost a resolution, never create one, except by a misread that lands within one edit of another long word, which the guard bounds.

### 8. "Differs from the window's first caption"

`022af` decision 3 asks that the phrase differ from the caption showing as the window opened. *Why:* the panel does not redraw unchanged words. A still panel holding the text from before the window proves nothing about the window (*the `022ak` probe run* §2.3).

- **The opening caption** is the last caption whose hold began in the lead-in, the 500 ms before `startMs`. If the lead-in held none (the panel was changing throughout), there is no opening caption.
- **A caption resolves a text** when all of these hold:
  1. its hold begins at or after `startMs`, and at or before `endMs`;
  2. it holds the text (decision 7);
  3. the opening caption exists, is not unread, and does **not** hold the text.
- **So:** no opening caption, or an unread one, resolves nothing in that window. A text the opening caption holds is never resolved in that window, even if a later caption holds it too. *Why so strict:* a re-detected caption after a flicker of the close button is a new caption of the same words (`captions.txt`: "x Stopped", then "X Stopped"). Only a text the panel did not already show is evidence of new output.
- **For B1** (`first` before `then`): a caption that resolves `first`, by the three conditions, begins before the first caption that holds `then`; or one caption holds `first` before `then` in its own words.
- **The clock.** Window times may sit up to 0.1 s late in the clip (`022as`'s note on `firstFrameAt`). A caption just after the action may then fall in the lead-in. It becomes the opening caption and resolves nothing. That fails safe.

### 9. Cost against the 40-minute deadline

Each `voiceover` job's test step has a 40-minute deadline (`--global-timeout=2400000`) inside the job's 45 minutes (`022l` decision 3).

**What it costs.** EXECUTED by *the memo*: 104 attempts, 748 captions, about 0.05 s of OCR a caption, on an M1 Pro. About 7 captions an attempt. INFERRED for the runner, a virtual machine with fewer cores: 2 to 4 times slower, so 0.1 to 0.2 s a caption. Each window's band is one `ffmpeg` decode of a few seconds of clip, cropped and grey. INFERRED: 1 to 5 s a kept attempt in all. A push run keeps about 9 to 12 attempts a shard (VO chr's 15 failing tests, three attempts each, over five shards); a probe run about 16, every one. So under 1 minute a shard on a push run, and 1 to 1.5 on a probe run. Landing 1 measures it (criterion 1.11).

**Bounds.**

- **An attempt:** `CAPTIONS_MS`, 20 s, for its decodes and its reading. Past it, the rest of the attempt is not read, and `notRead` says so.
- **A shard:** `CAPTIONS_BUDGET_MS`, 120 s of reading in all, kept in the shard state `022av` shares (`captionsMs`). Past it, no later attempt is read, and one `[sr:captions]` line says so. The helper's compile counts.
- **The fixture's slot.** The `recording` fixture's set-up and teardown share `ATTEMPT_MS`, 90 s. Today's sum is 60 s (`022ba`). With `CAPTIONS_MS` it is 80 s. A unit test holds it under 90.
- **Held faults first.** In landing 2, an attempt reads its held windows first, then the rest. Past either bound, a held fault is not resolved, and the test fails as it would today.

**The headroom.** The longest recorded VoiceOver shard took 30 minutes, its recording included; unrecorded, 33 (`022as`'s comparison run). The captions add at most the budget and one attempt's bound: 140 s. On the worst figure, the unrecorded 33 minutes, plus the recording's worst (240 s, `022ba`) and the captions' worst (140 s), a shard needs 39.3 minutes. That fits 40, narrowly. On today's recorded figure it needs 32.3. Landing 2 then shortens shards: P2, P3, the composer and S8 stop failing three times through the capture, which costs about two retries, a minute each, per such test (*the memo* §3.2).

If landing 1's runs show a typical kept attempt above 10 s, or any shard above 37 minutes, the design lead revisits the bounds before landing 2 is built, in Landing notes.

### 10. Landing 1: the record and the summary's marks; no verdict changes

**What it adds.**

- Decisions 5 to 8: `captions.json` and frames for each kept attempt; `window`, `text`, `then` and `without` on the four presence rules' faults; `sr.without` in P2.
- **The run summary's marks.** `report.ts` keeps every attempt's result, not only the last. For each failed VoiceOver attempt with a `captions.json`, each presence fault that decision 8 would resolve is marked **capture**. The summary gains a section after "Ledgered":

```
### VoiceOver's capture faults (n)

A presence fault whose text a caption shows inside its window, unlike the caption showing as it opened, and the log lacks (022bf). The verdict stands.

- capture: [voiceover-webkit] pagination.sr.ts › P2 the end: … , attempt 1: F1 "Page 12", captioned at 2.31 s ("Page 12, current page, button, list 6 items"), frame captions/after-02310.png
```

  And a line under it for each failed VoiceOver attempt whose captions were not read, with `notRead`'s reason: "captions not read: …". So a short list is never mistaken for a clean one.
- **`sr-logs/`** entries gain the last attempt's `captions.json`, or `null`.
- **The `[sr:captions]` line** in the job log, per read attempt: windows, captions, seconds, and the shard's total against its budget.
- **The workflow.** The `video-voiceover-…` upload gains `test-results/**/captions.json` and `test-results/**/captions/*.png`. The `sr-voiceover-…` upload excludes `test-results/**/captions/**`, as it excludes the clips. `captions.json` still reaches `report` through the blob, as an attachment.

**Why no verdict changes.** The reading runs in `finishAttempt`, which never throws (`022as`). Every failure in it (no clip, another display, no `clang`, the helper failing, a bound, the budget) writes `notRead` and a line, and the test goes on. The marks are computed in `report`, after the verdict. The one test whose code changes, P2, judges the same array.

**Why land it before landing 2.** It shows, on the runner, what the captions read, how long they take, and what landing 2 would resolve, before anything is resolved. It is landing 2's dry run.

### 11. Landing 2: a presence fault is held until the captions are read

After `022af` lands. `022af` holds a fault a reader line names, to the test's end (decisions 6 and 7). Landing 2 adds a second reason to hold, with its own field.

**What is held.** In `judge()`, under VoiceOver, not dry, with this attempt being recorded, after `022af`'s split:

- A fault not held by a reader line is _holdable_ when its rule is L1, F1, O1 or B1, it is not an X0, and it has a `window` and a `text` (and, for B1, `then`).
- **If every fault of the call that is not held by a reader line is holdable,** they are marked `pending: "captions"`, attached, and the test goes on.
- **If any is not,** nothing more is held, and `judge()` throws at once, as today.

*Why all or nothing:* a call that fails on another fault fails the test anyway. Holding its presence faults would only delay the failure and spend reading time.

**What is never held.** Every X0, follow-on X0s included (L2's and L3's "L1 does not hold"). The count rules: L2, L3, L4, U1. O2, O3, O3s, T1, T2, C1 and C2. Every DOM fact (`sr.focused()`, `sr.fact()`). And everything under NVDA, or with no recording (`SR_RECORD=off`, the breaker tripped, a dry run).

- *Why not the count rules:* the panel does not redraw unchanged words, so a caption cannot count a repeat (*the `022ak` probe run* §2.3). A text said twice can show once. So captions can neither prove a double nor its absence.
- *Why not L2's and L3's follow-on X0s:* resolving L1 would make them judgeable, but only from the same log that lost the text. The test still fails on them. P1 and the other status tests are therefore not resolved by this change. A later change may judge them from the captions.
- *Why not C1:* its window is a 25-step walk, and *the memo* did not read the chart's clips (§7).

**Where it is decided.** In the `recording` fixture's teardown, after the clip stops:

- The `sr` fixture hands its pending faults to the attempt (`recording.pending`) first in its teardown, before `022af`'s held-fault failure can throw.
- The keep rule gains `held`: an attempt with a pending fault keeps its clip, even if it passed, so its evidence exists.
- The captions are read (held windows first) and each pending fault is checked by decision 8.
- **Every pending fault resolves:** each is marked `resolved: { by: "captions", caption: { atMs, text, frame }, opening: { text, frame } }`. `faults.json` is attached again. The test passes, unless something else failed it.
- **Any pending fault does not:** it is marked `unresolved: "<why>"` (the text not captioned, no opening caption, the opening holds it, the window not read and why). `faults.json` is attached again. The fixture fails the test with the judge's own message, "rule faults (phrases: …)", and "not shown by VoiceOver's captions (022bf): <why>".
- **The order.** `recording` gains `ledger` as a dependency. Playwright sets a fixture up after its dependencies and tears it down before them. So the ledger fixture's match runs after the captions have decided, on the last `faults.json`. Its set-up does nothing `recording` depends on. `recording` is still set up before guidepup's `screenReader` and torn down after it.
- **Never a recording fault.** `finishAttempt` still never throws. It returns what it found. The fixture throws only for an unresolved pending fault: the judge's verdict, deferred. A recording that failed is a reason the fault stands, never a reason it passes.

**Who reads `resolved`.** A resolved fault is a record, not a fault. One function, `standing(faults)` in `rules.ts`, drops it. `tests/ledger.ts` (`faultsOf` and the matcher), `report.ts` (`srLogs`'s rule list, the mutation comparison) and `derive.ts`'s `verdict()` read faults through it. The summary's section of decision 10 lists resolved faults too, marked **resolved: capture**, with their frames.

**Why no Kuiper fault can pass.**

1. **Only presence is resolved,** and only by positive evidence: a caption inside the fault's own window, holding its text, that the panel was not already showing. Absence, counts, order beyond B1, DOM facts and X0s are never touched.
2. **A resolved fault means the item met the rule.** F1 asks that the focus target's name be spoken whole. A caption shows VoiceOver output it, in the window. The log's loss is the harness's. The fault was never the item's.
3. **Every failure to read keeps the fault.** No recording, no clip, a derived window, another display, a missing helper, an unread opening caption, a bound or the budget: each leaves the test failing as today.
4. **A misread cannot invent a text** beyond decision 7's one edit in long words, which the guard checks across the suite's texts.
5. **A mutation still fails.** A patch that breaks what VoiceOver says is not captioned, so its fault stands. A patch VoiceOver still speaks through is, rightly, not caught by speech.
6. **The replay** (*the memo* §6, check 2). In the full run, four of today's faults resolve: P2 VO chr r0, the composer VO wk r0, P3 VO wk r0, S8 VO wk r0. Four stay: the skip link VO chr r0 ("Projects" never captioned), S3 VO wk r0 (the panel never changes), S8 VO chr r0 (an X0, the toast never captioned), the spinner VO chr r0 ("Loading runs" never captioned; the opening caption holds the stale phrase). Criterion 2.2 holds it.

*How this meets `022af` decision 3:* "the harness is never the culprit; a harness fault is Kuiper's to fix in lane E". Landing 2 is that fix, for presence. The count rules' capture faults stay faults, and are fixed or lined later.

### 12. What is kept as evidence, and for how long

- **Per kept attempt:** `captions.json` and one grey PNG per caption, beside the clip and `recording.json`, in the `video-voiceover-<browser>-<shard>` artifact, kept **14 days**, as `022as` keeps the clips. `captions.json` is also attached to the test result, so it is in the blob and `matrix-report`, also 14 days (`022` decision 14).
- **Per resolved fault:** its record in `faults.json` names its caption's text, time and frame, and the opening caption's.
- **Longer than 14 days:** only in a memo. A reader line's author copies the frames its `channel` names into the line's memo folder, as `022af` decision 3 asks. Landing 1 makes that cut mechanical: the frames already exist. A run memo copies what it cites.
- *Why 14 days:* it is how long every other run record lives. A resolution decides one attempt's verdict; it is not a standing claim, as a reader line is.

### 13. What does not change

- guidepup's log, `phrases.json`, and every rule's judgement of the log.
- NVDA, and the NVDA jobs.
- The recording: its arguments, keep rule (but landing 2's `held`), breaker, strikes and budget.
- `gate`, `qualify.ts`, the release check. A resolved test is a passed test.
- The fault ledger. No line is added or removed. No speech test has a line today.

### 14. Not taken

- **A long-running poller of the slot** (*the memo* §4, option 3). It cannot fix L1: the slot already holds the later phrase.
- **Changing the windows** (option 4). It hides the fault, and splitting a focus move from its status changes the item.
- **Fuzzy matching by a ratio** (say, 85% similar). A ratio lets short words drift ("Page 11" and "Page 12" are 86% alike). Per-word edits with exact short words and digits do not.
- **Language correction on, or custom words.** Decision 3.
- **Reading every attempt, kept or not.** A first-try pass has nothing to explain, and its clip is deleted.
- **Holding faults on NVDA.** NVDA's log is not polled (*the memo* §1.3).

## Design

### Landing 0

- `tests/sr/record.ts`: `panelText(run = osascript)`, the script of decision 1, bounded at 5 s; `recordingJson` takes `panelText`.
- `tests/sr/fixtures.ts`: in the `sr` fixture, after `use(sr)`, on a probe run under VoiceOver with a recording, on the shard's first three recorded attempts, `recording.panelText = await panelText()`, with `atMs` from the first frame.
- The shard state (`022av`) gains `panelReads`.

### Landing 1

- `tests/sr/ocr.m` (new): reads PNG paths from its arguments; for each prints `<path>\t<text>`, lines joined as decision 5 says; on its first line prints the revision and macOS version. Revision 3, accurate, `en-US`, correction off.
- `tests/sr/captions.ts` (new): `bandFrames(clip, window)`, `findCaptions(frames)` (pure: holds, differs, ink, opening), `writePng(frame, path)`, `ocrHelper()` (compile once, bounded), `readCaptions(attempt, windows, bounds)`, `captionsJson(…)`. Constants: the band, `HOLD_FRAMES` 3, `PIXEL_DELTA` 40, `PIXEL_COUNT` 150, `LEAD_IN_MS` 500, `CAPTIONS_MS` 20 s, `CAPTIONS_BUDGET_MS` 120 s, `COMPILE_MS` 60 s.
- `tests/sr/captions-match.ts` (new, imports only `rules.ts`): `cleanCaption()`, `holds(caption, text, without)`, `resolves(window, fault)`, decisions 7 and 8.
- `tests/sr/rules.ts`: L1, F1, O1 and B1 attach the judged array (not enumerable); B1 sets `then`; `text` on the four if `022af` has not landed; `Fault` gains `window?`, `without?`, `then?`.
- `tests/sr/sr.ts`: the window map in `listen()`; `without(window, ...texts)`; `judge()` writes `window` and `without`.
- `tests/sr/pagination.sr.ts`: P2 uses `sr.without`.
- `tests/sr/record.ts`: `finishAttempt` reads captions for a kept attempt and writes `captions.json` and the frames; the shard state gains `captionsMs`; `panelText()` and its call are removed (decision 1's branch).
- `scripts/ci/report.ts`: `Record_` gains `results`; `captureMarks(rs)` (pure); the summary's section; `srLogs`'s `captions`.
- `.github/workflows/matrix.yml` and its bootstrap: the two upload changes.

### Landing 2

- `tests/sr/rules.ts`: `Fault` gains `pending?: "captions"`, `resolved?`, `unresolved?`; `standing(faults)`.
- `tests/sr/sr.ts`: `judge()` holds per decision 11; `Sr`'s options gain `captions: boolean`, true when the attempt is recorded under VoiceOver.
- `tests/sr/fixtures.ts`: `recording` depends on `ledger`; `sr` hands `pending` over; the fixture resolves and throws.
- `tests/sr/record.ts`: the keep rule's `held`; `finishAttempt` returns what it read; held windows first.
- `tests/ledger.ts`, `scripts/ci/report.ts`, `tests/sr/mutations/derive.ts`: read faults through `standing()`; the summary lists resolved faults.

## Scope

**In:** the files under Design; their unit tests (`sr-record.test.ts`, `sr-harness.test.ts`, `sr-rules.test.ts`, `workflow.test.ts`, `mutations.test.ts`, `fault-ledger.test.ts` where it reads faults, a new `sr-captions.test.ts`, and `report.test.ts`, new, or `022af`'s if it has landed); fixture crops and fixture `captions.json`s under `tests/fixtures/sr/captions/`; landing 0's one probe dispatch and its memo; the roadmap row.

**Out:**

- **The count rules' capture faults** (L2, L3, L4, U1), follow-on X0s, C1 and the chart walk. Decision 11.
- **Absence claims.** A caption record can support "VoiceOver did not say X" for a reader line. Making that claim is `022af`'s line author's, from the frames, agreed by a reviewer.
- **NVDA.**
- **The viewport and the display** (`022as`'s open question). The band is fixed for 1024×768, and another display is not read.
- **Audio.** The clips stay silent (*the recording memo* §3.4).
- **Any reader line, or any change to a speech test's rules,** but P2's `sr.without`.
- **A panel poller,** unless landing 0 answers "exposed" (decision 1).

## Acceptance criteria

Each check is written first and seen failing. The landing notes say how each failed.

### Landing 0

- **0.1 (unit, `sr-record.test.ts`).** `panelText()` with a fake runner: text returned and cut at 4,000 characters; an error recorded; a runner that never answers ends at 5 s. The call happens only on a probe run, under VoiceOver, not dry, with a recording, on a shard's first three recorded attempts, across a worker restart. `recording.json` carries `panelText` with `atMs`, and has no `panelText` on a push run. *Fails first:* the export is missing.
- **0.2 (CI, the dispatch).** One probe run after landing 0 is pushed. Every VoiceOver shard that ran a test has at least one `recording.json` with `panelText`. The memo records each read beside its frame, the verdict (exposed, not exposed, unanswered) and the branch. The Landing notes repeat them.

### Landing 1

- **1.1 (unit, `sr-captions.test.ts`, the band).** On synthetic grey frames: a 3-frame hold is a caption, a 2-frame hold is not; a fade that changes every frame is none; the same words redrawn after a fade are not a new caption; a change of 150 pixels or fewer is not a change; the opening caption is the last held in the lead-in; a lead-in with no hold gives no opening; ink is found on a band with text and not on a blank one. *Fails first:* the module is missing.
- **1.2 (unit, the PNG writer).** A written frame decodes back, with `ffmpeg-static`'s binary where it is fetched, to the same bytes. Skipped where the binary is absent, as `022as`'s real-binary case is.
- **1.3 (unit, the helper, macOS only).** `ocr.m` compiles with `clang`, reports revision 3, and on at least 12 fixture band crops returns text that holds the expected words by decision 7: the composer's text-area name, P2's "Page 12, current page, button, list 6 items", P3's "Previous page, button", S8's "Route" and its toast, "Stopped", three "There is a problem, and 1 more item, group" crops, one of them read "problern" by *the memo*, and a hint cut at three lines. A blank crop returns no text. No crop's text starts with the button's glyph. The crops are cut from push run 47485634546's clips, whose artifacts expire 14 days after 2026-12-05; if they have, from the latest push run's clips of the same tests. Skipped on Linux. *Fails first:* no helper.
- **1.4 (unit, matching).** Matches: "problern" for "problem", "Contral" for "Control", "tentry" for "entry"; "Control-Option-" and "Command-Slash" joined across a line. A lone leading "x", "×", "*" or "•" token is dropped; a word that starts with "x" is kept. No match: "Page 11" for "Page 12", "Record B" for "Record A", a four-letter word one letter off, two edits in a long word. `without` removes "Page 12 of I2" and leaves "Page 12, current page". **The guard:** over every string literal the suite's `.sr.ts` files pass to L1, F1, O1 and B1 (read as `sr-static.test.ts` reads its keys), the one-edit rule adds no holding: no text holds another under decision 7 that it does not also hold with every word exact. *Fails first:* the module is missing.
- **1.5 (unit, `sr-harness.test.ts`, the window).** Under a fake VoiceOver reader, each L1, F1, O1 and B1 fault in `faults.json` names its `window` and `text`, and B1's its `then`. A fault on a mapped array has no `window`. `sr.without(after, "Page 12 of 12")` equals P2's old expression on fixture phrases, element for element, and carries `without`. No other field of any fault changes; NVDA and a dry run are unchanged. *Fails first:* no `window`.
- **1.6 (unit, `sr-record.test.ts`, the attempt).** A kept attempt writes `captions.json` and its frames and attaches the JSON; a deleted attempt reads nothing. Each failure (no clip, another display, no `clang`, the helper failing, `CAPTIONS_MS`, the budget) writes `notRead`, prints one line and throws nothing. The budget holds across a worker restart in CI's shared state. The slot's sum, with `CAPTIONS_MS`, is under `ATTEMPT_MS`. *Fails first:* no `captions.json`.
- **1.7 (unit, `report.test.ts`, the marks).** From fixture results built from *the memo*'s `captions.txt` and `verdicts.txt`: P2 VO chr r0 is marked capture, with its caption and frame; the skip link VO chr r0 (unsaid) and an error-summary L3 attempt (both) are not; an attempt with `notRead` is listed as "captions not read". The per-configuration table is the same with and without captions. *Fails first:* no section.
- **1.8 (unit, the replay as marks).** The eight cases of decision 11, item 6, as fixture `captions.json`, `phrases.json` and `faults.json` from `captions.txt`: exactly the four are marked capture, the four are not. *Fails first:* nothing is marked.
- **1.9 (unit, `workflow.test.ts`).** The `video-voiceover-…` upload holds `captions.json` and `captions/*.png`; `sr-voiceover-…` excludes `captions/`; `report`'s patterns are unchanged; the bootstrap matches.
- **1.10 (local gates).** `bun test ./tests/unit`, `bun run check`, `bun run lint`, `release-check --before-ci`. The dry speech suite in both browsers with `SR_RECORD` unset: 87 of 87, no `captions.json`. With `SR_RECORD=all SR_RECORD_SOURCE=pattern`, WebKit: 87 of 87 pass, each attempt has a `captions.json` or a `notRead`, and no verdict differs from the run without.
- **1.11 (CI, the first push run after landing 1).** Every kept VoiceOver attempt has a `captions.json` or a `notRead` reason. Every shard ends inside 40 minutes. The summary lists capture marks. The Landing notes record, per shard: kept attempts read, captions, reading time, the budget's use; the median OCR time a caption on the runner; and the failed and flaky counts per pair beside the previous push run's, inside `022as`'s band of two. A reviewer who wrote neither this nor the build reads 20 frames against their `text` and records how many agree.
- **1.12 (CI, the first probe run after landing 1).** Of the phrases the log holds in passing probe windows, and which the opening caption does not hold, the share a caption in the window holds by decision 7. Recorded in Landing notes as the reader's recall. It bounds how often landing 2 can resolve, not whether it can resolve falsely.

### Landing 2

- **2.1 (unit, `sr-harness.test.ts`, holding).** Under a fake VoiceOver reader with a recording: a call of presence faults alone is held, not thrown, and marked `pending`; a call with any X0, count-rule fault, O2, O3, T1, T2, C1, C2 or DOM fact beside them throws at once and holds nothing; with no recording, under NVDA, and dry, every call throws as today; a reader line's held fault (`022af`) and a pending one sit in one call as each decides. *Fails first:* the call throws.
- **2.2 (unit, the replay).** The eight cases of decision 11, item 6: P2 VO chr r0, the composer VO wk r0, P3 VO wk r0 and S8 VO wk r0 resolve, each with its caption and frame; the skip link VO chr r0, S3 VO wk r0, S8 VO chr r0 and the spinner VO chr r0 stay, each with its reason. *Fails first:* all eight fault.
- **2.3 (unit, the opening caption).** A text the opening caption holds is never resolved, though a later caption holds it (the flicker case, and the spinner's and S3's shapes); no opening caption, or an unread one, resolves nothing; a caption beginning before `startMs` or after `endMs` resolves nothing; B1 resolves only in order.
- **2.4 (unit, never held).** L2, L3, L4, U1, and L2's and L3's follow-on X0s, read only the log, even beside a holdable L1 in the same call.
- **2.5 (unit, fail-safe).** A pending fault stands, and the test fails with the judge's message and the reason, when: the clip is missing; the breaker tripped during the attempt; the display is not 1024×768; the helper is missing; `CAPTIONS_MS` or the budget runs out; the window is derived. *Fails first:* no teardown verdict.
- **2.6 (local, Playwright, the order).** A throwaway test file and a throwaway ledger line (both deleted), with `SR_RECORD_SOURCE=pattern` and a fake reader: an unresolved pending fault fails the test at the recording's teardown, and the ledger fixture, torn down after, sees that failure and the last `faults.json`; a resolved one passes, and its clip is kept as `held`. Proven by mutation: with `recording`'s dependency on `ledger` removed, the ledger fixture sees the earlier `faults.json`.
- **2.7 (unit, the readers of faults).** `standing()` drops resolved faults. The ledger's matcher, `srLogs`'s rule list and `verdict()` read through it: a resolved F1 beside a standing L3 counts as L3 alone. The summary lists resolved faults as "resolved: capture".
- **2.8 (local gates).** As 1.10, and `mutations.test.ts` with each set's `expected.json` unchanged.
- **2.9 (CI, the first push run after landing 2).** In the six cells P2 VO chr, P2 VO wk, the composer VO chr, the composer VO wk, P3 VO wk and S8 VO wk, no attempt fails on a fault its captions show; each resolution is in `faults.json` with its frame. The nine cells *the memo* found unsaid still fail, none resolved: the app-shell and marketing-bar skip links in both pairs, S3 VO wk, S8 VO chr, the spinner VO chr, and page-states in both pairs. Every shard ends inside 40 minutes, each shard's time set beside landing 1's first run.
- **2.10 (review of that run).** A reviewer who wrote neither this nor the build reads every resolution's frames in that run, against `022af` decision 3's "what a clip must show", and records each as agreed or not. One not agreed is a finding that holds the landing.

### Both

- **3.1.** The benchmark scorecard is re-run after each landing, and the change review cites its movement (roadmap row: 3, (h)).

## Open questions

None for the owner. Screen-reader choices are the design lead's (roadmap §6 Q12). Landing 0's probe dispatch is an agent's to run (§6 Q9, Q12).

## Landing notes
