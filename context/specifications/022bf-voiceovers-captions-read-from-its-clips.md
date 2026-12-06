# 022bf — VoiceOver's captions read from its clips

- **Status:** *Amended 2026-12-06 (`022bn`):* landing 1 landed 2026-12-05, and criteria 1.11 and 1.12 were met in CI (Landing notes). Decision 1 is answered **not exposed**, so landing 2 is built on OCR. Decision 8 was amended 2026-12-06 (`022bn`), re-reviewed in [`../reviews/022bn-an-f1-caption-must-begin-with-its-text-spec-review-2026-12-06.md`](../reviews/022bn-an-f1-caption-must-begin-with-its-text-spec-review-2026-12-06.md) (ready with changes, every finding answered; Landing notes, "Amendment `022bn`"). `022af` landed 2026-12-06, so landing 2 is ready to build. *Landing 2 built 2026-12-06* (Landing notes, "Landing 2, built 2026-12-06"), awaiting its change review. The first spec review ([`../reviews/022bf-voiceovers-captions-read-from-its-clips-spec-2026-12-05.md`](../reviews/022bf-voiceovers-captions-read-from-its-clips-spec-2026-12-05.md), approve with changes) raised 1 High, 5 Medium and 7 Low findings, each answered under "Review response" with the design lead's rulings (2026-12-05, roadmap §6 Q12).
- **Date:** 2026-12-05
- **Author:** the design lead
- **Kind:** specification, lane E, in two landings: 1 (the record) and 2 (the judge). It changes what the speech suite judges under VoiceOver: landing 2 amends `022q` decision 7, which judges VoiceOver from guidepup's log alone. It adds a helper of our own, a record per attempt, marks in the `report` summary and one workflow step. A specification, not a small change: it changes a rule of judging, and it touches the harness, the rules, one speech test, the report and the workflow. No item, token or site file changes. No package is added (decision 4).
- **Depends on:**
  - [`022as`](./022as-voiceovers-tests-recorded.md) (landed): the clip per attempt, `recording.json`, the `recording` fixture, its keep rule.
  - [`022av`](./022av-the-recordings-five-loose-ends.md) and [`022ba`](./022ba-the-batchs-six-loose-ends.md) (landed): the shard's budget and strikes, the slot's sum, the shared shard state.
  - [`022ag`](./022ag-the-screen-reader-probe-job.md) (landed): the probe run, for criterion 1.12.
  - [`022af`](./022af-a-readers-own-fault-is-ledgered.md), as amended 2026-12-05 (decision 3: the caption clip is VoiceOver's second channel; what a clip must show). **Not built.** *Landed 2026-12-06 (noted at `022bn`).* Landing 1 does not wait for it. **Landing 2 builds after it lands**, and needs three things from it: its holding of a fault (`call`, `text`, `heldBy`, the teardown failure); and its change of `tests/ledger.ts`'s `faultsOf` and `report.ts`'s `attachment()` to read the **last** `faults.json`, not the first (`022af` decision 6). Without the last, the ledger would read a pending copy whatever the fixture order (decision 11).
  - Lane E free, one build at a time (roadmap §2, "Lanes").
- **Research it stands on:**
  - [The speech capture's stale and lost phrases](../research/2026-12-05-the-speech-captures-stale-and-lost-phrases.md), cited as *the memo*: §2 (how the capture loses and keeps phrases), §3 (which faults are the capture's), §4 (the fix options), §5 (the clip as a channel) and §6 (this change, recommended). Its evidence folder holds `timeline.py`, `ocr.m`, `judge.py`, `captions.txt` and `verdicts.txt`, cited by name.
  - [VoiceOver's tests recorded](../research/2026-12-04-voiceovers-tests-recorded.md), cited as *the recording memo*: §3.2 (what VoiceOver offers, the accessibility route unknown).
  - [The `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md), §2.3 (an identical repeat leaves no trace), and its `panel.py` (the band and its thresholds).
  - `022as`'s landing notes: the comparison run (recording changes no verdict; the longest VoiceOver shard took 30 minutes recording, 33 without).
  - `@guidepup/setup` 0.29.2, as `bun.lock` pins it (READ, `lib/commands/setup/macOS/updateTccDb.js:56–90`): the runner's set-up grants `/usr/bin/osascript` Accessibility, and Apple Events to System Events.
  - The spec review, cited as *the review*, with its EXECUTED count of one-edit word pairs among the suite's string literals.
  - Roadmap rows `022bb` and `022bf`, and §6 Q9 and Q12: screen-reader choices are the design lead's, and agents may dispatch any probe run.
- **Evidence beside it:** [`022bf-voiceovers-captions-read-from-its-clips/`](./022bf-voiceovers-captions-read-from-its-clips/), made 2026-12-05 before the source clips expire (2026-12-19). EXECUTED on an M1 Pro, macOS 26.5.2:
  - `crops/`: 17 band crops cut from push run 47485634546's clips, criterion 1.3's fixtures.
  - `captions.tsv`: every caption of both push runs' kept clips (47485634546 and 47527873694), 810 captions in 113 attempts, with their times and OCR text. Criterion 1.4's guard runs over it.
  - `readings.txt`: what each crop reads, the pixel differences and ink between crops, Vision's revisions on this machine, the toolchain, and the cost.
  - The scripts that made them: `cut.py`, `allcaps.py`, `diff.py`, `rev.m`. OCR was the memo's `ocr.m`.

## Intent

VoiceOver's log loses phrases it said. guidepup reads one slot, VoiceOver's "last phrase". The slot holds the newest phrase VoiceOver has queued, not the one it speaks. So a focus move's name, queued with a status in the same moment, is gone before guidepup reads it (*the memo* §2.1, L1, 21 of 21 bounded windows). No faster poll of the slot can fix that.

The tests fail on it. In the last two push runs, 39 failing attempts were the capture's, not VoiceOver's or Kuiper's (*the memo* §3.2). P2, P3, the composer's Stop and toast S8 fail every attempt only through it.

VoiceOver's caption panel shows what VoiceOver outputs, as it outputs it. `022as` records the panel in every kept attempt. The design lead ruled that the clip counts as VoiceOver's second channel (`022af` decision 3, amended). This change reads the panel mechanically.

It goes in two landings:

- **Landing 1** reads the captions of each kept clip by OCR, at `recording.json`'s window times. It writes a `captions.json` and the frames per attempt. The run summary marks each fault the captions show was the capture's. No verdict changes. On a probe run it also asks the cheaper channel once: the panel's text, read through System Events. Landing 1's first probe run answers whether that channel exists, and this specification branches on the answer before landing 2 (decision 1).
- **Landing 2**, after `022af`, lets a presence fault wait for the captions. It resolves as a capture fault only on positive evidence of new output in its window, with every way the panel could show old speech ruled out (decision 8). Anything less, and the test fails as today.

**Terms.**

- The _panel_ is VoiceOver's caption panel. The _band_ is the strip of each frame that holds its text.
- A _caption_ is one text the band holds still for at least 3 frames (100 ms), different from the caption before it.
- Two bands _differ_ when more than 150 of their pixels differ by more than 40 grey levels (`panel.py`'s test).
- The _opening caption_ of a window is the caption showing as the window opened (decision 8).
- An _earlier caption_ of a window is any caption of the attempt whose hold began before the window's `startMs`: the captions of earlier windows, their lead-ins, and this window's lead-in.
- The window's _focus names_ are the accessible names of the element focused at the window's start and of its named ancestors (decision 6).
- A _presence fault_ is a fault of a rule that asks for a text to be spoken: L1, F1, O1, and B1's order. A _count rule_ asks how often, or that a text is not spoken: L2, L3, L4, U1.
- A _capture fault_ is a fault in guidepup's reading or our joining of phrases. By `022af` decision 3 it is Kuiper's, in lane E, never a reader's.
- To _resolve_ a fault is to find, in the captions, that VoiceOver output its text as new speech in its window, so the log's lack of it is the capture's.
- A _kept attempt_ is one whose clip `022as`'s keep rule keeps.

## Decisions

### 1. The cheaper channel, asked on landing 1's first probe run

*The memo* ranks a second route beside OCR (§4, option 2): read the panel's text through the macOS accessibility API. If VoiceOver exposes it, the text comes exact, at every change, with no OCR. Nobody knows if it does (*the recording memo* §3.2).

**Why it rides on landing 1, not a landing of its own.** No agent can run code on a runner but through the `matrix` workflow, from the release branch (roadmap §6 Q9, Q12). So the read must land before it can run. A landing of its own would cost a build, a review, a push run and a probe dispatch, for one answer. Landing 1 already needs a probe run (criterion 1.12). That run answers the question at no extra cost. And even "exposed" would keep most of landing 1: decisions 6 to 8 and 10 to 13 stand whatever the engine.

**What it reads.** `panelText()`, in `tests/sr/record.ts`, runs one AppleScript through `osascript`, bounded at 5 s. It asks System Events for every window of the process "VoiceOver": each window's name, and the `value` and `description` of every element of its `entire contents`. It returns the text, cut at 4,000 characters, or the error. It never throws.

**When.** Only on a probe run (`SR_PROBE` set, not `none`), under VoiceOver, not dry, with the attempt recorded. In the `sr` fixture, after the test body, while VoiceOver still runs and the panel still shows the last caption. On the shard's first three recorded attempts only, counted in the shard state `022av` shares. The result goes into that attempt's `recording.json` as `panelText: { atMs, text }` or `{ atMs, error }`. `atMs` is from the clip's first frame.

*Why the permission is not the question:* guidepup's set-up grants `osascript` Accessibility and Apple Events to System Events on the runner (READ, `updateTccDb.js:56–90`). Its own key presses use them. So a refusal would be about the runner, not the panel.

**The dispatch.** Criterion 1.12's probe run, after landing 1 is reviewed and pushed:

```
gh workflow run matrix.yml --ref release/0.13.0 -f probe=022be
```

`022be` is the newest set on the branch. Any set will do. `record` stays `auto`, so every attempt is recorded. Then `gh run download <id> -p 'video-voiceover-*'`. For each read that gave text, the frame at its `atMs` is cut and read with landing 1's own reader, and the two are compared with `holds()` (decision 7). A disagreement is read by eye.

**How the answer is judged.**

- **Exposed:** in each pair, at least two reads give text, and every read that gives text holds the words of the caption its frame shows.
- **Not exposed:** no read gives any text from the panel. Every read errors, times out, finds no VoiceOver window, or gives only empty values.
- **Unanswered:** anything else. Some reads give text and some none; the text disagrees with the frame; a refusal by permission.

**How the specification branches, before landing 2 is built.**

- **Exposed.** The design lead amends this specification, dated, for a re-review, before landing 2 is built. The amendment says whether landing 2 resolves from the panel's text or from OCR. A reader of the panel's text runs beside VoiceOver, unlike OCR (decision 2), and its Apple events compete with guidepup's (*the memo* §4, option 3). So it is taken only after a comparison run shows it changes no verdict, as `022as`'s comparison did for the recording. Decisions 6 to 8 and 10 to 13 stand either way; frames are still cut from the clip, for `022af`'s evidence.
- **Not exposed, or unanswered.** Landing 2 is built as written, on OCR, and removes `panelText()` and its call. An unanswered result is treated as not exposed: OCR works on every kept clip today, and landing 2 does not wait on a second question.
- **Either way,** the reads, the frames and the verdict go in landing 1's Landing notes, and in the probe run's memo if one is written.

### 2. Where the captions are read: on the macOS runner, at each kept attempt's end

The captions are read in the `recording` fixture's teardown, after the clip stops, for each kept attempt. That is on the macOS runner, inside the shard's test step.

- **Why not the `report` job.** It runs on `ubuntu-24.04` (`matrix.yml:374`). macOS's text recognition is not there. OCR there needs another engine, an unmeasured new input (decision 3). It would also need the clips, which `022as` keeps out of what `report` downloads, on purpose. And it comes too late: `report` can annotate a test, never change its result.
- **Why not a step after the shard.** Landing 2 needs the verdict inside the attempt. Playwright decides an attempt's status, its retry and the ledger fixture's match there. A later step can only annotate. A step after the test step also sits outside the 40-minute deadline but inside the job's 45-minute limit. A cancelled job writes no artifact (`022l` decision 3).
- **Why the teardown is safe.** The `recording` fixture is torn down after guidepup's `screenReader` fixture stops VoiceOver (`022as`, fix 2). So the reading never runs beside VoiceOver, and cannot slow it. Its cost is time only (decision 9).

### 3. The engine: macOS Vision, through a helper of our own, built before the tests

The text is read by Vision's text recognition (`VNRecognizeTextRequest`), through a small Objective-C helper of our own, `tests/sr/ocr.m`. It is the engine *the memo* used, with the same settings: the accurate level, `en-US`, language correction off.

- **Built in a workflow step, before the test step.** `bun tests/sr/ocr-build.ts` compiles `ocr.m` with the system's `clang` into `node_modules/.cache/sr-ocr/ocr`, and writes `ocr.json` beside it (decision 5's engine record). The step has `timeout-minutes: 2` and `continue-on-error: true`. A failed build leaves no binary, and every attempt's `captions.json` then says `notRead: "no helper"`; it changes no verdict. The fixture never compiles: it only finds the binary. So no compile sits in the fixture's slot (decision 9). Locally, a builder runs the same command once.
- **Revision 3, or nothing.** The helper asks for `VNRecognizeTextRequestRevision3` by name. If revision 3 is not among `supportedRevisions`, it exits non-zero, naming the missing revision. It never falls back to another model. After each request it reports the revision the request ran with. EXECUTED here: on macOS 26.5.2, revisions 1 to 3 exist, and 3 is the default and current one (`readings.txt`). So *the memo*'s readings were revision 3.
- **Language correction off.** Correction moves a word toward a dictionary word. That could make a misread into a match. With it off, errors stay at the letter level, which decision 7 bounds.
- **One process an attempt.** The helper reads all of an attempt's frames in one launch.
- **Why not Tesseract.** It is not on the runner. Through Homebrew or apt it is unpinned (constitution §4.5). As `tesseract.js` it is a package whose language data is fetched at run time. Either way it is an input with an error profile nobody here has measured. Vision's is measured: 810 captions in 113 attempts, 0.057 s a caption (`readings.txt`).

### 4. No new dependency; the inputs are recorded

No package is added. `package.json` and `bun.lock` do not change. Constitution §4.6 is not engaged: it is about a registry item's libraries and services, and nothing here ships to an app (*the review*). The change uses three inputs the runner already has, as the harness already uses `osascript` and VoiceOver:

- **Vision**, macOS's framework, which moves with the runner image's macOS, as VoiceOver does.
- **`clang` and the macOS SDK**, from the image's Xcode command-line tools. They compile our own source; nothing is downloaded.
- **`ffmpeg-static` 5.3.0's binary**, already pinned by `bun.lock` and checked by SHA-256 in the `voiceover` job (`022i`, `022as`).

§4.5 cannot pin the first two through `bun.lock`. So the bar is a record, not a pin: `ocr.json` and every `captions.json` record the runner image (`ImageOS`, `ImageVersion`), the macOS version, `clang --version`, the SDK version (`xcrun --show-sdk-version`), the SHA-256 of `ocr.m` and of the compiled binary, and the Vision revision each request ran with. A reading can then be traced to its toolchain.

### 5. Captions per window

For each window in `recording.json`, `tests/sr/captions.ts` reads the band and finds its captions. It does what *the memo*'s `timeline.py` did, in TypeScript, with no Python and no image library.

- **The band.** One `ffmpeg` process a window: from 500 ms before the window's `startMs` (the _lead-in_) to its `endMs`, cropped to the band, at 30 fps, in grey, as raw bytes on stdout. The band is the memo's (y 600 to 690 of the 1024×768 clip), with its left edge moved past the panel's close button. The builder measures that edge once on `crops/` and fixes it as a constant. *Why:* the button reads as a stray "X" before the text ("Xactions available", `readings.txt`).
- **The display.** The band is set for 1024×768. A clip whose `recording.json` gives another display is not read, and says so.
- **A caption.** The band holds still for 3 frames (100 ms): no two adjacent frames differ. And it differs from the last caption kept. A fade, which changes every frame, is never a caption. A redraw of the same words settles back to the same pixels, so it is not a new one.
- **Ink.** A band has ink when more than 150 of its pixels differ from its median by more than 40 levels. EXECUTED: an empty panel has 0; "Route", the shortest caption cut, has 576 (`readings.txt`). A caption read as no text while its band has ink is _unread_. It holds no text, and decision 8 treats it as unknown.
- **Same pixels.** For each caption, the reader records `sameAs`: the earlier caption of the attempt whose band its band does not differ from, if any. So `report` can apply decision 8's pixel conditions without the frames.
- **The frames.** Each caption's first held frame is written as a grey PNG, `captions/<window>-<atMs>.png`, and the opening caption's as `captions/<window>-opening.png`, in the attempt's folder. A small PNG writer of our own (`node:zlib`'s deflate, a CRC table) writes them, so no process is spawned a frame.
- **The reading.** One helper process reads every frame of the attempt. For each, it prints the recognised lines, top to bottom. They are joined with a space, or with nothing after a line ending in "-", since the panel wraps "Control-Option-" onto a new line.
- **`captions.json`,** beside `recording.json`, written and attached to the test result:

```json
{
  "engine": { "name": "Vision", "revision": 3, "level": "accurate",
              "languages": ["en-US"], "correction": false,
              "image": "macos-26 <ImageVersion>", "macos": "26.x",
              "clang": "Apple clang version …", "sdk": "26.x",
              "source": "<sha-256 of ocr.m>", "binary": "<sha-256 of the helper>" },
  "band": { "x": 0, "y": 600, "width": 0, "height": 90, "display": "1024x768" },
  "fps": 30, "holdFrames": 3, "pixelDelta": 40, "pixelCount": 150, "leadInMs": 500,
  "readMs": 2310,
  "windows": [
    { "name": "after", "startMs": 12345, "endMs": 19012,
      "focusNames": ["Next page", "Invoice pages"],
      "opening": { "atMs": -310, "text": "…", "ink": true, "sameAs": null, "frame": "captions/after-opening.png" },
      "captions": [
        { "atMs": 330, "holdMs": 100, "text": "…", "ink": true, "sameAs": null, "frame": "captions/after-00330.png" }
      ] }
  ],
  "notRead": null
}
```

`atMs` is from the window's start; `holdMs` is how long the caption stayed, to the next caption or the window's end. `band.x` and `band.width` are the builder's measured constants. `opening` is `null` when the lead-in held no caption. `focusNames` is `null` when it could not be read (decision 6). `sameAs` names an earlier caption by window and `atMs`. `notRead` is `null`, or why the attempt, or the rest of it, was not read.

### 6. Which window a fault judged, and what was focused as it opened

A caption can resolve a fault only in the window the rule judged. Today a fault does not say which. So:

- **`Sr` tags each window it returns.** `listen()` keeps a map from the returned array to the window's name.
- **The presence rules carry what they judged.** L1, F1, O1 and B1 attach the array they were given to the fault, as a property that does not go into JSON. B1's faults also carry `then`, the text that must come after.
- **Every presence fault says its text, X0s too.** The four rules set `text` (the spoken form or forms they looked for, the field `022af` decision 6 defines) on every fault they return, their X0s included. In a dry run every window is empty, so every judged text then appears in `faults.json` on an X0. That is how criterion 1.4's guard collects them: constants and run-time values (S8's `page.title()`) alike. If `022af` has landed, `text` is already there for these rules' faults; if not, landing 1 adds it, as `022af` names it, and `022af`'s build extends it to the rest.
- **`judge()` writes the window.** For each fault, it looks the array up. If `Sr` made it, the fault gains `window`.
- **A derived window is not a window.** A test that maps or filters a window gives its rule a new array. Its faults have no `window`, so no caption can resolve them. That fails safe.
- **One test derives on purpose.** P2 takes the status's "Page 12 of 12" out of each phrase, so that "Page 12" is not found inside it (`pagination.sr.ts`, the review's finding 6). It changes to `sr.without(after, "Page 12 of 12")`. That returns exactly the array its expression gave, `normalise(p).replaceAll(normalise(text), " ")` for each phrase, tagged with the same window and `without: ["Page 12 of 12"]`. The same text is taken out of each caption before matching (decision 7). P2's judgement of the log does not change (criterion 1.5).
- **The focus names.** Under VoiceOver with a recording, not dry, `listen()` reads the window's focus names from the page before the window starts (before `clearSpokenPhraseLog()`, so the window's times do not move). It is a DOM read like `readOverlay()`'s `focused` (`sr.ts:1057`): for the focused element, its `aria-label`, its `aria-labelledby` text, its `<label>`, else its text; then every ancestor with an `aria-label` or `aria-labelledby`, by the same rule. It is bounded at `WHERE_MS` (2 s). The names go into `recording.json`'s window entry, and from there into `captions.json`. A read that fails or times out is `null`.

### 7. Matching, and OCR's errors

A caption _holds_ a text by this rule, and only this rule. Landing 1's marks and landing 2's resolution call the same function, `holds()` in `tests/sr/captions-match.ts`, so they cannot drift. The file imports only `rules.ts`, so the report can read it alone.

1. **Normalise.** The caption's text, and each spoken form of the text, pass `normalise()`, the rules' own (`rules.ts`). A lone leading token "x", "×", "*" or "•" is dropped from the caption: the button, or a fade's glyph, read anyway. A word that starts with "x" is kept.
2. **Take out `without`.** Each `without` text is removed from the caption wherever a run of its words matches **loosely**: every word within one edit, at any place, digits included. *Why loosely:* a status misread as "Page 12 of I2" must still be taken out, or "Page 12" would be found in what is left. Taking out more can only make a resolution harder.
3. **Words.** Both sides split on spaces. Each word loses leading and trailing `.`, `;`, `:`, `!`, `?`, brackets.
4. **Two words match** when they are equal, or when all of these hold:
   - both have **5 or more characters and no digit**;
   - after "rn" becomes "m" in each, **their last letters are the same**;
   - and, without their last letters, they are **one edit apart** (one letter inserted, removed or changed).
5. **A caption holds a form** when the form's words match a run of the caption's words, in order, with nothing between. It holds a text when it holds any of its forms.

*Why this rule.* The misreads seen are letter-level and never at a word's end. "problem" read "problern" in 12 of 66 captions (`readings.txt`; 11 of 63 in *the memo*). "Control" read "Contral"; "entry" read "tentry" and "centry". The fold takes "rn" back to "m"; one edit before the last letter takes the rest. A plain one-edit rule would miss "problern", which is two edits from "problem".

*Why the last letter is exact.* English marks a different word at its end: plurals and tenses. *The review* found 12 one-edit pairs of different words among the suite's literals: `message`/`messages`, `project`/`projects`, `delete`/`deleted`, `create`/`created`, `result`/`results`, `button`/`buttons`, `closed`/`closes`, `deploy`/`deploys`, `moved`/`moves`, `record`/`records`, `remove`/`removes`, and `whole`/`whose`. The last-letter rule parts eleven of them. `whole`/`whose` remains; neither is a judged text today, and criterion 1.4's guard would catch it if one became so. Short words and numbers are exact, since one letter there is a different word: "Record A" is not "Record B", "Page 11" is not "Page 12".

*The guard* (criterion 1.4). The judged texts are collected from a dry run (decision 6). Among them, the tolerance makes no text hold another that it does not hold with every word exact. Over `captions.tsv`'s 810 captions, every holding of a judged text that only the tolerance makes is listed, read by eye once as a misread of that very text, and pinned as a fixture; none of them holds a different judged text exactly.

**OCR's errors can cost a resolution; they cannot make one from a still panel.** An unread or misread caption holds nothing, or the wrong words, and the fault stands. A caption whose pixels equal the opening's, or an earlier caption's, resolves nothing, whatever its text reads (decision 8, condition 4). So two readings of identical pixels can never disagree into a resolution. What remains is a misread of new pixels that lands within one non-final edit of a judged long word, which the guard bounds.

### 8. When a caption resolves a fault

`022af` decision 3 asks that the phrase differ from the caption showing as the window opened. *The review* found that this alone is not enough. The panel shows speech when VoiceOver speaks it, which can be a second or more after VoiceOver queued it (*the memo* §2.1). So a phrase queued just before the window can be captioned inside it. P3's and P2's windows show such captions, after Enter on Next: "Next page, button, Run pages, navigation" at 0.17 s in P3 VO wk r0, and "Next page, button, Invoice pages, navigation" at 0.67 s in P2 VO chr r2 (*the memo*'s `captions.txt:534`, `:206`). A text such a phrase holds must never resolve.

- **The opening caption** is the last caption whose hold began in the lead-in, the 500 ms before `startMs`. If the lead-in held none (the panel was changing throughout), there is no opening caption.
- **A caption C resolves a text X in window W** when all of these hold:
  1. **In the window.** C's hold begins at or after W's `startMs`, and at or before its `endMs`.
  2. **It holds X** (decision 7), after `without`. *Amended 2026-12-06 (`022bn`):* **for F1, X begins C.** C's words are taken as decision 7 makes them: normalised, a lone leading glyph dropped, each `without` text taken out. A leading run of lead words is set aside. Then the words of one of X's forms must match C's first words, in order, by decision 7's step 4. A caption that holds X only further in does not resolve an F1 fault. C is the first caption of W that meets every condition, this one included. A caption that holds X further in is passed over, not taken and failed. The begin rule is F1's and condition 2's alone. Conditions 3, 5 and 6 still ask whether a caption, a log phrase or a focus name holds X anywhere. O1, L1 and B1 keep condition 2 as it was: a dialog's title follows its focused control ("Cancel, button, Delete pluto-sandbox? …, web alert dialog"), and a summary's messages sit inside its caption.

     *Why:* VoiceOver speaks a focused element's name first in its output, after any lead words. A name further in belongs to something else: the control focus left, renamed in the window ("Send message, button", the composer, `022bf` landing 1 in CI), or a container around it.

     **The lead words.** *Amended 2026-12-06 (`022bn`).* `LEADS` in `captions-match.ts` lists words VoiceOver may say before a focused name, as it enters a landmark or names a role first. Each entry cites a caption that shows it: `main` (the `022ak` probe run §3.8, "main Error summary There is a problem group"; T3's "main, list Filters 1 item"), `list` (T3), `link` ("link, Skip to content, banner"). A leading run of them, each matched whole and exactly, is set aside before the begin rule. An entry is added only with such a caption. A unit check fails if an entry's words begin any text in `judged.json`.

     *Why it is safe:* a lead word is a role, not a name. So setting it aside cannot let another element's name begin a caption.
  3. **The opening caption is known and does not hold X.** It exists, it is not unread, and it does not hold X.
  4. **New pixels.** C's band differs from the opening caption's band, and from every earlier caption's band (`sameAs` is null).
  5. **Not said before.** No earlier caption of the attempt holds X, and no phrase of an earlier window in the attempt's log holds X, by the same `holds()`.
  6. **Not what was focused.** W's focus names were read, and none of them holds X.
  7. **For F1 and O1, the DOM agrees.** The attempt recorded at least one DOM fact (`sr.focused()`, `sr.fact()`), and every DOM fact it recorded holds.
- **For B1** (`first` before `then`), all of these:
  1. a caption in W resolves `then` by conditions 1 to 6;
  2. a caption resolving `first` by conditions 1 to 6 begins before the first caption that resolves `then`, or one caption resolves both, with `first`'s words before `then`'s;
  3. no caption from the opening caption up to `first`'s caption holds `then`, the opening included.
- **So:** no opening caption, an unread one, or unread focus names resolve nothing in that window. A text the panel or the log already showed in the attempt is never resolved, even if the window captions it again. A text in the name of what was focused, or of a container around it, is never resolved. *Why so strict:* each of these is speech VoiceOver may have queued before the window. Only a text none of them explains is evidence of new output.
- **What this rules out, by the review's shapes.** S9 (`toast.sr.ts:192–209`): the dialog's own "Delete project" button is focused as the window opens, so "Delete project", B1's `first`, is a focus name and never resolves (condition 6). T3 (`tag.sr.ts:52–63`): the remove buttons sit in the list named "Filters", an ancestor's name, so F1's "Filters" never resolves; and if focus went nowhere, the DOM fact fails (condition 7). The composer: if Stop left focus on the button, "Send message, button" would hold "Message"; the DOM fact `sr.focused(textbox)` fails, so it does not resolve. *Amended 2026-12-06 (`022bn`):* and if focus did reach the field, "Send message, button" still does not resolve F1 "Message": it holds the text only further in (condition 2). Landing 1 marked it so on push run 47582789563 (VO chr a1, VO wk a2), the finding that made this amendment.
- **What remains.** Speech queued before the window that no focus name, no earlier caption and no earlier log phrase explains: for example, a live region written by script just before the window, whose text the window then judges. The log's own stale phrases have the same reach (*the memo* §2.2). No test today has that shape; criterion 2.3 holds the ones that do.

  *Added 2026-12-06 (`022bn`):* speech from an element renamed or inserted in the window. Focus names are read at the window's start, so a control renamed in the window, or a control inside a newly opened overlay, is not among them. If its name holds an L1, O1 or B1 text, its caption can resolve that fault. F1 is closed by the begin rule. For the other three, the begin rule is wrong (condition 2). No test today has the shape. Over the 810 captions of `captions.tsv`, a judged text sits inside another output in its own test's window only in the composer (F1, closed) and T3 (condition 6). Criterion 2.10's reader, who reads every resolution's frames, is the check on each run's resolutions.

  *Added 2026-12-06 (`022bn`), a known cost:* an F1 text that is the target's description, not its name, never begins a caption, so it never resolves. Today that is `error-summary.sr.ts`'s F1 on the title (`:152`), judged beside F1 "Error summary" in the same call. So that call can never resolve from the captions. That fails safe.
- **The four replay cases keep their resolutions.** By *the review*'s reading and the crops: P2 VO chr r0 (focus on Next page in "Invoice pages"; opening "You are currently on a main…"; "Page 12, current page…" at 0.67 s); the composer VO wk r0 (focus on "Stop response", in unnamed groups; opening "Estimate pi"; "Message Enter to send…" at 0.43 s); P3 VO wk r0 (focus on Next page in "Run pages"; "Previous page, button" at 0.30 s); S8 VO wk r0 ("Route" at 0.60 s, then "Success: Project created." at 1.03 s, neither said before). Each test has one window, so conditions 4 and 5 compare with the lead-in only. Criterion 2.2 confirms it, the composer's ancestors included. *Amended 2026-12-06 (`022bn`):* the begin rule changes none of the four. P2's, P3's and the composer's captions begin with their F1 texts ("Page 12, current page…", "Previous page, button", "Message Enter to send…"), and S8's is B1, which keeps condition 2 as it was.
- **The clock.** Window times may sit up to 0.1 s late in the clip (`022as`'s note on `firstFrameAt`). A caption just after the action may then fall in the lead-in. It becomes the opening caption or an earlier caption, and resolves nothing. That fails safe.

### 9. Cost against the 40-minute deadline

Each `voiceover` job's test step has a 40-minute deadline (`--global-timeout=2400000`) inside the job's 45 minutes (`022l` decision 3). The job's 45 minutes also hold the set-up, which may take 30 s, or 3.5 minutes and a retry (`matrix.yml:238–245`).

**What it costs.** EXECUTED here (`readings.txt`), on an M1 Pro: band decoding for both push runs, 113 attempts, took 62 s, about 0.5 s an attempt; OCR of their 810 captions took 46.5 s, 0.057 s a caption; about 7 captions an attempt. INFERRED for the runner, a virtual machine with fewer cores: 2 to 4 times slower, so 1.5 to 4 s a kept attempt. A push run keeps about 9 to 12 attempts a shard (VO chr's 15 failing tests, three attempts each, over five shards); a probe run about 16, every one. So under 1 minute a shard on a push run, and about 1 on a probe run. Landing 1 measures it (criterion 1.11).

**Bounds.**

- **An attempt:** `CAPTIONS_MS`, 20 s, for its decodes and its reading. Past it, the rest of the attempt is not read, and `notRead` says so.
- **A shard:** `CAPTIONS_BUDGET_MS`, 120 s of reading in all, kept in the shard state `022av` shares (`captionsMs`). Past it, no later attempt is read. **The last `CAPTIONS_MS` of it is kept for held windows:** an attempt reads its unheld windows only while more than 20 s of the budget is left. So marks for failed attempts cannot use up what a held fault needs.
- **The deadline.** The shard state records the test step's start, at its first attempt. Once the step has run **34 minutes**, no attempt is read; `notRead` says "the shard's deadline", and the summary lists it (decision 10). In landing 2 a held fault past it stands, and the test fails as today.
- **Reading time is counted once.** It goes into `captionsMs` only, never into the recording's `overheadMs` (`022av`'s 180 s budget). `finishAttempt` times the keep before the reading starts, so the recording's breaker trips no sooner than today.
- **Held faults first.** In landing 2, an attempt reads its held windows first, then the rest. Past any bound, a held fault is not resolved, and the test fails as it would today.

**The fixture's slot.** The `recording` fixture's set-up and teardown share `ATTEMPT_MS`, 90 s. Today's sum is 60 s: two `ps` reads (10 s), the first frame (10 s), the stop (30 s) and the keep (10 s) (`022ba`). The reading adds `CAPTIONS_MS`, 20 s: **80 s**. The helper's compile is not in it: it runs in its own workflow step before the tests (decision 3). The focus names' read (2 s a window) is in the test body, not the slot. A unit test holds the sum under 90.

**The headroom.** Captions add at most the budget, 120 s, in a shard, and none after the step's 34th minute. The longest recorded VoiceOver shard took 30 minutes, its recording included; the same commit unrecorded took 33 (`022as`'s comparison run), so two runs differ by 3 minutes. On today's recorded figure, 30 + 2 = 32 minutes. And past 34 minutes nothing is read, so the captions never cost the last 6 minutes: that is left for the run-to-run spread and the set-up. Landing 2 then shortens shards: P2, P3, the composer and S8 stop failing three times through the capture, which costs about two retries, a minute each, per such test (*the memo* §3.2).

If landing 1's runs show a typical kept attempt above 10 s, or any shard's test step above 37 minutes, the design lead revisits the bounds before landing 2 is built, in Landing notes.

### 10. Landing 1: the record and the summary's marks; no verdict changes

**What it adds.**

- Decisions 5 to 8: `captions.json` and frames for each kept attempt; `window`, `text`, `then` and `without` on the four presence rules' faults, and `text` on their X0s; the focus names; `sr.without` in P2.
- Decision 3: `ocr.m`, `ocr-build.ts` and its workflow step.
- Decision 1: `panelText()`, on probe runs only.
- **The run summary's marks.** `report.ts` keeps every attempt's result, not only the last. `captureMarks()` reads each attempt's **last** `faults.json` attachment itself, by name, whatever `attachment()` does before `022af` lands. For each failed VoiceOver attempt with a `captions.json`, each presence fault that decision 8 would resolve is marked **capture**. Decision 8's conditions need the attempt's earlier log phrases (its `phrases.json`) and DOM facts; `faults.json` gains `dom`, the facts the attempt recorded, so `report` can read them. The summary gains a section after "Ledgered":

```
### VoiceOver's capture faults (n)

A presence fault whose text a caption shows as new speech in its window (022bf decision 8), and the log lacks. The verdict stands.

- capture: [voiceover-webkit] pagination.sr.ts › P2 the end: … , attempt 1: F1 "Page 12", captioned at 2.31 s ("Page 12, current page, button, list 6 items"), frame captions/after-02310.png
- captions not read: [voiceover-chromium] composer.sr.ts › Stop from the button …, attempt 3: the shard's deadline
```

  A "captions not read" line goes under it for each failed VoiceOver attempt whose captions were not read, with `notRead`'s reason ("no helper", "Vision revision 3 missing", "the shard's deadline", the budget, the bound, another display). So a short list is never mistaken for a clean one.

  *Amended 2026-12-06 (`022bn`, its review's Low 5):* the marks move with decision 8. `captureMarks()` calls `resolves()`, so when landing 2 builds condition 2's begin rule, the summary's marks change with it. On push run 47582789563's captions, the composer's VO chr a1 mark goes, and VO wk a2's moves from 0.33 s to 0.50 s ("Message Enter to send…"): 19 marks, not 20. Criteria 1.7 and 1.8 keep their counts; their fixtures hold no renamed-button case. Landing 2's build adds a row to the mutation table under "The change review's fixes", once seen: the begin rule removed, and criterion 2.3's renamed-button case fails.
- **`sr-logs/`** entries gain the last attempt's `captions.json`, or `null`.
- **The `[sr:captions]` line** in the job log, per read attempt: windows, captions, seconds, and the shard's total against its budget and the step's minutes.
- **The workflow.** A step before the test step builds the helper (decision 3). The `video-voiceover-…` upload gains `test-results/**/captions.json` and `test-results/**/captions/*.png`. The `sr-voiceover-…` upload excludes `test-results/**/captions/**`, as it excludes the clips. `captions.json` still reaches `report` through the blob, as an attachment.

**Why no verdict changes.** The reading runs in `finishAttempt`, which never throws (`022as`), inside a slot sum of 80 s of 90. Every failure in it (no clip, another display, no helper, revision 3 missing, a bound, the budget, the deadline) writes `notRead` and a line, and the test goes on. The build step cannot fail the job. The focus names' read is bounded and never throws. The marks are computed in `report`, after the verdict. The one test whose code changes, P2, judges the same array.

**Why land it before landing 2.** It shows, on the runner, what the captions read, how long they take, and what landing 2 would resolve, before anything is resolved. It is landing 2's dry run. Its first probe run answers decision 1.

### 11. Landing 2: a presence fault is held until the captions are read

After `022af` lands. `022af` holds a fault a reader line names, to the test's end (decisions 6 and 7). Landing 2 adds a second reason to hold, with its own field. It amends `022q` decision 7: under VoiceOver, presence is judged from the log or, failing it, from the captions. Landing 2's Landing notes say so, and the roadmap row points to it.

**What is held.** In `judge()`, under VoiceOver, not dry, with this attempt being recorded, after `022af`'s split:

- A fault not held by a reader line is _holdable_ when its rule is L1, F1, O1 or B1, it is not an X0, and it has a `window` and a `text` (and, for B1, `then`).
- **If every fault of the call that is not held by a reader line is holdable,** they are marked `pending: "captions"`, attached, and the test goes on.
- **If any is not,** nothing more is held, and `judge()` throws at once, as today.

*Why all or nothing:* a call that fails on another fault fails the test anyway. Holding its presence faults would only delay the failure and spend reading time.

**What is never held.** Every X0, follow-on X0s included (L2's and L3's "L1 does not hold"). The count rules: L2, L3, L4, U1. O2, O3, O3s, T1, T2, C1 and C2. And everything under NVDA, or with no recording (`SR_RECORD=off`, the breaker tripped, a dry run). DOM facts are not faults in a real run: `judge()` checks them only when dry (`sr.ts:1038–1040`). Landing 2 uses them instead as decision 8's condition 7.

- *Why not the count rules:* the panel does not redraw unchanged words, so a caption cannot count a repeat (*the `022ak` probe run* §2.3). A text said twice can show once. So captions can neither prove a double nor its absence.
- *Why not L2's and L3's follow-on X0s:* resolving L1 would make them judgeable, but only from the same log that lost the text. The test still fails on them. P1 and the other status tests are therefore not resolved by this change. A later change may judge them from the captions.

  *Added 2026-12-06 (`022bn`'s review, High 1):* this includes `022bj`'s five reader-lined tests. A message lost there faults its L1 and L3's follow-on X0 in one call. The X0 is never holdable, so the call throws, and the attempt is `ledger-mismatch`, red by `022br`, whether the capture or VoiceOver lost it. Landing 2 does not lower that rate.

  *The design lead's ruling (2026-12-06, roadmap §6 Q12), the review's option (a):* landing 2 is built as written. `022bj`'s red rate, about one push run in four, stays until a later change judges L3's follow-on X0s from the captions; no row holds that change yet. Until then, re-running the failed job is the remedy for a run made red by a lost message. Option (b) was not taken: dropping an L3 follow-on X0 whose L1 resolves, in a call whose every other fault a reader line holds. That message's L3, the line's own claim, would then go unjudged, and this decision rules counts out of the captions.
- *Why not C1:* its window is a 25-step walk, and *the memo* did not read the chart's clips (§7).

**Where it is decided.** In the `recording` fixture's teardown, after the clip stops:

- The `sr` fixture hands its pending faults and its DOM facts to the attempt (`recording.pending`, `recording.dom`) first in its teardown, before `022af`'s held-fault failure can throw.
- The keep rule gains `held`: an attempt with a pending fault keeps its clip, even if it passed, so its evidence exists.
- The captions are read (held windows first) and each pending fault is checked by decision 8.
- **Every pending fault resolves:** each is marked `resolved: { by: "captions", caption: { atMs, text, frame }, opening: { text, frame } }`. `faults.json` is attached again. The test passes, unless something else failed it.
- **Any pending fault does not:** it is marked `unresolved: "<why>"`, naming the first condition of decision 8 that failed, or why the window was not read. `faults.json` is attached again. The fixture fails the test with the judge's own message, "rule faults (phrases: …)", and "not shown by VoiceOver's captions (022bf): <why>".
- **The order.** `recording` gains `ledger` as a dependency. Playwright sets a fixture up after its dependencies and tears it down before them. So the ledger fixture's match runs after the captions have decided, on the last `faults.json`, which `022af` makes `faultsOf` read. Its set-up does nothing `recording` depends on. `recording` is still set up before guidepup's `screenReader` and torn down after it.
- **Never a recording fault.** `finishAttempt` still never throws. It returns what it found. The fixture throws only for an unresolved pending fault: the judge's verdict, deferred. A recording that failed is a reason the fault stands, never a reason it passes.
- *Added 2026-12-06 (`022bn`'s review, Low 7):* **with a reader line.** A resolved fault leaves `standing()`. So the ledger's matcher reads only the line's held faults, the test's one error is `022af`'s held-at-end failure, and the attempt is clean: no `ledger-mismatch`. An unresolved pending fault fails the test with the judge's message, which the matcher counts a mismatch. `022br` then makes the test red, whatever a retry does.

**Who reads `resolved`.** A resolved fault is a record, not a fault. One function, `standing(faults)` in `rules.ts`, drops it. `tests/ledger.ts` (`faultsOf` and the matcher), `report.ts` (`srLogs`'s rule list, the mutation comparison) and `derive.ts`'s `verdict()` read faults through it. The summary's section of decision 10 lists resolved faults too, marked **resolved: capture**, with their frames.

**Why no Kuiper fault can pass.**

1. **Only presence is resolved,** and only by positive evidence of new output: a caption inside the fault's own window, holding its text, on new pixels, that no earlier caption, earlier log phrase or focus name explains (decision 8). Absence, counts, order beyond B1, and X0s are never touched.
2. **A resolved fault means the item met the rule.** F1 asks that the focus target's name be spoken whole. The DOM fact shows focus reached it; the caption shows VoiceOver output its name, in the window. *Amended 2026-12-06 (`022bn`):* the caption shows VoiceOver output its name as the first words of an output, after any lead words (decision 8, condition 2). The log's loss is the harness's. The fault was never the item's.
3. **Every failure to read keeps the fault.** No recording, no clip, a derived window, another display, no helper, revision 3 missing, unread focus names, an unread opening caption, a bound, the budget, the deadline: each leaves the test failing as today.
4. **A misread cannot invent a text from old pixels,** and beyond that only within decision 7's one non-final edit in long words, which the guard checks.
5. **A mutation still fails.** A patch that breaks what VoiceOver says is not captioned, so its fault stands. A patch that breaks focus fails its DOM fact.
6. **The replay** (*the memo* §6, check 2). In the full run, four of today's faults resolve: P2 VO chr r0, the composer VO wk r0, P3 VO wk r0, S8 VO wk r0. Four stay: the skip link VO chr r0 ("Projects" never captioned), S3 VO wk r0 (the panel never changes), S8 VO chr r0 (an X0, the toast never captioned), the spinner VO chr r0 ("Loading runs" never captioned). Criterion 2.2 holds it.

*How this meets `022af` decision 3:* "the harness is never the culprit; a harness fault is Kuiper's to fix in lane E". Landing 2 is that fix, for presence. The count rules' capture faults stay faults, and are fixed or lined later.

### 12. What is kept as evidence, and for how long

- **Per kept attempt:** `captions.json` and one grey PNG per caption, beside the clip and `recording.json`, in the `video-voiceover-<browser>-<shard>` artifact, kept **14 days**, as `022as` keeps the clips. `captions.json` is also attached to the test result, so it is in the blob and `matrix-report`, also 14 days (`022` decision 14).
- **Per resolved fault:** its record in `faults.json` names its caption's text, time and frame, and the opening caption's.
- **Longer than 14 days:** only in the repository. A reader line's author copies the frames its `channel` names into the line's memo folder, as `022af` decision 3 asks. Landing 1 makes that cut mechanical. A run memo copies the frames of every resolution it cites. Criterion 2.10's reader reads within 14 days of the run, and the run memo copies the frames that reader read.
- **This specification's own fixtures** are already in its evidence folder: the crops and `captions.tsv` were cut on 2026-12-05 from clips that expire on 2026-12-19. The builder copies `crops/` into `tests/fixtures/sr/captions/`.
- *Why 14 days:* it is how long every other run record lives. A resolution decides one attempt's verdict; it is not a standing claim, as a reader line is.

### 13. What does not change

- guidepup's log, `phrases.json`, and every rule's judgement of the log.
- NVDA, and the NVDA jobs.
- The recording: its arguments, keep rule (but landing 2's `held`), breaker, strikes and budget.
- `gate`, `qualify.ts`, the release check. A resolved test is a passed test.
- The fault ledger. No line is added or removed. No speech test has a line today.

### 14. Not taken

- **A landing of its own for the System Events read.** Decision 1.
- **A long-running poller of the slot** (*the memo* §4, option 3). It cannot fix L1: the slot already holds the later phrase.
- **Changing the windows** (option 4). It hides the fault, and splitting a focus move from its status changes the item.
- **Fuzzy matching by a ratio** (say, 85% similar). A ratio lets short words drift ("Page 11" and "Page 12" are 86% alike). Per-word edits with exact short words, digits and last letters do not.
- **Language correction on, or custom words.** Decision 3.
- **Compiling the helper in the fixture.** It would sit in the slot (decision 9).
- **Reading every attempt, kept or not.** A first-try pass has nothing to explain, and its clip is deleted.
- **Holding faults on NVDA.** NVDA's log is not polled (*the memo* §1.3).

## Design

### Landing 1

- `tests/sr/ocr.m` (new): reads PNG paths from its arguments; for each prints `<path>\t<revision>\t<text>`, lines joined as decision 5 says. Revision 3 by name, or exit non-zero naming it; accurate, `en-US`, correction off. `--check` prints the supported revisions and exits.
- `tests/sr/ocr-build.ts` (new): compiles `ocr.m` into `node_modules/.cache/sr-ocr/ocr`, bounded, runs `--check`, and writes `ocr.json` (decision 4's record).
- `tests/sr/captions.ts` (new): `bandFrames(clip, window)`, `findCaptions(frames)` (pure: holds, differs, ink, opening, `sameAs`), `writePng(frame, path)`, `findHelper()`, `readCaptions(attempt, windows, bounds)`, `captionsJson(…)`. Constants: the band, `HOLD_FRAMES` 3, `PIXEL_DELTA` 40, `PIXEL_COUNT` 150, `LEAD_IN_MS` 500, `CAPTIONS_MS` 20 s, `CAPTIONS_BUDGET_MS` 120 s, `CAPTIONS_DEADLINE_MS` 34 minutes.
- `tests/sr/captions-match.ts` (new, imports only `rules.ts`): `cleanCaption()`, `wordsMatch()`, `holds(caption, text, without)`, `resolves(window, fault, attempt)`, decisions 7 and 8.
- `tests/sr/rules.ts`: L1, F1, O1 and B1 attach the judged array (not enumerable), set `text` on every fault they return, X0s included, and B1 sets `then`; `Fault` gains `window?`, `without?`, `then?`.
- `tests/sr/sr.ts`: the window map in `listen()`; the focus names before each window under VoiceOver with a recording; `without(window, ...texts)`; `judge()` writes `window`, `without` and `dom`.
- `tests/sr/pagination.sr.ts`: P2 uses `sr.without`.
- `tests/sr/record.ts`: `finishAttempt` keeps, then reads captions for a kept attempt and writes `captions.json` and the frames; the window entries carry `focusNames`; the shard state gains `captionsMs` and the step's start; `panelText()` on probe runs.
- `tests/sr/fixtures.ts`: `panelText()`'s call; the focus names' switch passed to `Sr`.
- `scripts/ci/report.ts`: `Record_` gains `results`; `captureMarks(rs)` (pure, reading each attempt's last `faults.json`); the summary's section; `srLogs`'s `captions`.
- `.github/workflows/matrix.yml` and its bootstrap: the build step; the two upload changes.

### Landing 2

- `tests/sr/rules.ts`: `Fault` gains `pending?: "captions"`, `resolved?`, `unresolved?`; `standing(faults)`.
- `tests/sr/captions-match.ts`: *Amended 2026-12-06 (`022bn`):* `LEADS`; `resolves()` applies condition 2's begin rule to F1 alone, after `without` and the lead words, and tries every caption of the window in turn (decision 8). Its unit cases are criterion 2.3's.
- `tests/sr/sr.ts`: `judge()` holds per decision 11; `Sr`'s options gain `captions: boolean`, true when the attempt is recorded under VoiceOver.
- `tests/sr/fixtures.ts`: `recording` depends on `ledger`; `sr` hands `pending` and `dom` over; the fixture resolves and throws.
- `tests/sr/record.ts`: the keep rule's `held`; `finishAttempt` returns what it read; held windows first; the budget's reserve.
- `tests/ledger.ts`, `scripts/ci/report.ts`, `tests/sr/mutations/derive.ts`: read faults through `standing()`; the summary lists resolved faults. They rely on `022af`'s last-attachment readers.
- `panelText()` and its call: removed, unless decision 1's amendment keeps them.

## Scope

**In:** the files under Design; their unit tests (`sr-record.test.ts`, `sr-harness.test.ts`, `sr-rules.test.ts`, `workflow.test.ts`, `mutations.test.ts`, `fault-ledger.test.ts` where it reads faults, a new `sr-captions.test.ts`, and `report.test.ts`, new, or `022af`'s if it has landed); fixture crops and fixture `captions.json`s under `tests/fixtures/sr/captions/`, from this specification's evidence folder; landing 1's probe dispatch; the roadmap row.

**Out:**

- **The count rules' capture faults** (L2, L3, L4, U1), follow-on X0s, C1 and the chart walk. Decision 11.
- **Absence claims.** A caption record can support "VoiceOver did not say X" for a reader line. Making that claim is `022af`'s line author's, from the frames, agreed by a reviewer.
- **NVDA.**
- **The viewport and the display** (`022as`'s open question). The band is fixed for 1024×768, and another display is not read.
- **Audio.** The clips stay silent (*the recording memo* §3.4).
- **Any reader line, or any change to a speech test's rules,** but P2's `sr.without`.
- **A reader of the panel's text,** unless decision 1's amendment takes one.

## Acceptance criteria

Each check is written first and seen failing. The landing notes say how each failed.

### Landing 1

- **1.1 (unit, `sr-captions.test.ts`, the band).** On synthetic grey frames: a 3-frame hold is a caption, a 2-frame hold is not; a fade that changes every frame is none; the same words redrawn after a fade are not a new caption; a change of 150 pixels or fewer is not a change; the opening caption is the last held in the lead-in; a lead-in with no hold gives no opening; ink is found on a band with text and not on a blank one; `sameAs` names an earlier caption of identical pixels in another window, and is null for a new band. *Fails first:* the module is missing.
- **1.2 (unit, the PNG writer).** A written frame decodes back, with `ffmpeg-static`'s binary where it is fetched, to the same bytes. Skipped where the binary is absent, as `022as`'s real-binary case is.
- **1.3 (unit, the helper, macOS only).** `ocr-build.ts` compiles `ocr.m` and writes `ocr.json` with every field of decision 4. The helper reports revision 3, and with revision 3 made unavailable (a test switch) it exits non-zero naming it. On the 17 crops in `tests/fixtures/sr/captions/`, copied from this specification's `crops/`, it returns text that holds the words `readings.txt` records for each, by decision 7, and none for `composer-wk-r0-clip-start`. With the band's measured left edge, no crop's text starts with the button's glyph. Skipped on Linux. *Fails first:* no helper.
- **1.4 (unit, matching).** Matches: "problern" for "problem", "Contral" for "Control", "tentry" and "centry" for "entry"; "Control-Option-" and "Command-Slash" joined across a line. A lone leading "x", "×", "*" or "•" token is dropped; a word that starts with "x" is kept. No match: "Page 11" for "Page 12", "Record B" for "Record A", a four-letter word one letter off, two edits in a long word, and each different-word pair *the review* found but `whole`/`whose`: "messages" for "message", "projects" for "project", "deleted" for "delete", "created" for "create", "results" for "result", "buttons" for "button", "closes" for "closed", "Loading project" for "Loading projects", "Filter" for "Filters". `without` removes "Page 12 of I2" and leaves "Page 12, current page". **The guard:** the judged texts are read from a dry run's `faults.json`s (decision 6), constants and run-time values included. Among them, the tolerance makes no text hold another that it does not hold with every word exact. Over this specification's `captions.tsv` (810 captions), every holding of a judged text made only by the tolerance is listed in a fixture, each read by eye once as a misread of that very text; a holding not in the fixture fails the test; and no listed caption holds a different judged text exactly. *Fails first:* the module is missing.
- **1.5 (unit, `sr-harness.test.ts`, the window).** Under a fake VoiceOver reader, each L1, F1, O1 and B1 fault in `faults.json` names its `window` and `text`, and B1's its `then`; their X0s carry `text`. A fault on a mapped array has no `window`. `sr.without(after, "Page 12 of 12")` equals P2's old expression on fixture phrases, element for element, and carries `without`. `faults.json` carries the attempt's DOM facts. The focus names: read from a fake page for the focused element and its named ancestors only, before the window's start, bounded at 2 s, `null` on a timeout; not read under NVDA, dry, or with no recording. No other field of any fault changes. *Fails first:* no `window`.
- **1.6 (unit, `sr-record.test.ts`, the attempt).** A kept attempt writes `captions.json` and its frames and attaches the JSON; a deleted attempt reads nothing. Each failure (no clip, another display, no helper, revision 3 missing, `CAPTIONS_MS`, the budget, the step past 34 minutes) writes `notRead` with its reason, prints one line and throws nothing. The budget and the step's start hold across a worker restart in CI's shared state. The last 20 s of the budget are refused to unheld windows. Reading time adds to `captionsMs` and not to `overheadMs`; a 0.6 s keep still adds to `overheadMs`. The slot's sum (two `ps` reads, the first frame, the stop, the keep and `CAPTIONS_MS`) is 80 s, under `ATTEMPT_MS`, with no compile in it. *Fails first:* no `captions.json`.
- **1.7 (unit, `report.test.ts`, the marks).** From fixture results built from *the memo*'s `captions.txt` and `verdicts.txt`: P2 VO chr r0 is marked capture, with its caption and frame; the skip link VO chr r0 (unsaid) and an error-summary L3 attempt (both) are not; an attempt with `notRead` is listed as "captions not read" with its reason. `captureMarks` reads an attempt's last `faults.json` when the first is "[]". The per-configuration table is the same with and without captions. *Fails first:* no section.
- **1.8 (unit, the replay as marks).** The eight cases of decision 11, item 6, as fixture `captions.json` (with their focus names), `phrases.json` and `faults.json` from `captions.txt` and `crops/`: exactly the four are marked capture, the four are not. *Fails first:* nothing is marked.
- **1.9 (unit, `workflow.test.ts`).** The build step comes before the test step, with `timeout-minutes: 2` and `continue-on-error: true`; the `video-voiceover-…` upload holds `captions.json` and `captions/*.png`; `sr-voiceover-…` excludes `captions/`; `report`'s patterns are unchanged; the bootstrap matches.
- **1.10 (local gates).** `bun test ./tests/unit`, `bun run check`, `bun run lint`, `release-check --before-ci`. The dry speech suite in both browsers with `SR_RECORD` unset: 87 of 87, no `captions.json`. With `SR_RECORD=all SR_RECORD_SOURCE=pattern`, WebKit: 87 of 87 pass, each attempt has a `captions.json` or a `notRead`, and no verdict differs from the run without.
- **1.11 (CI, the first push run after landing 1).** Every kept VoiceOver attempt has a `captions.json` or a `notRead` reason. Every shard's test step ends inside 40 minutes. The summary lists capture marks and "captions not read" lines. The Landing notes record, per shard: kept attempts read, captions, reading time, the budget's use, the step's minutes; the median OCR time a caption on the runner; `ocr.json`'s record; and the failed and flaky counts per pair beside the previous push run's, inside `022as`'s band of two. A reviewer who wrote neither this nor the build reads 20 frames against their `text` and records how many agree.
- **1.12 (CI, the first probe run after landing 1).** It answers decision 1: every VoiceOver shard that ran a test has at least one `recording.json` with `panelText`; each read is set beside its frame; the verdict (exposed, not exposed, unanswered) and the branch go in Landing notes. It also records the reader's recall: of the phrases the log holds in passing probe windows, and which the opening caption does not hold, the share a caption in the window holds by decision 7. Recall bounds how often landing 2 can resolve, not whether it can resolve falsely.
- **1.13 (unit, `sr-record.test.ts`, `panelText`).** With a fake runner: text returned and cut at 4,000 characters; an error recorded; a runner that never answers ends at 5 s. The call happens only on a probe run, under VoiceOver, not dry, with a recording, on a shard's first three recorded attempts, across a worker restart. `recording.json` carries `panelText` with `atMs`, and has none on a push run. *Fails first:* the export is missing.

### Landing 2

- **2.1 (unit, `sr-harness.test.ts`, holding).** Under a fake VoiceOver reader with a recording: a call of presence faults alone is held, not thrown, and marked `pending`; a call with any X0, count-rule fault, O2, O3, T1, T2, C1 or C2 beside them throws at once and holds nothing; with no recording, under NVDA, and dry, every call throws as today; a reader line's held fault (`022af`) and a pending one sit in one call as each decides. *Fails first:* the call throws.
- **2.2 (unit, the replay).** The eight cases of decision 11, item 6, under all of decision 8's conditions: P2 VO chr r0, the composer VO wk r0, P3 VO wk r0 and S8 VO wk r0 resolve, each with its caption and frame; the skip link VO chr r0, S3 VO wk r0, S8 VO chr r0 and the spinner VO chr r0 stay, each with its reason. The composer's focus names are read from the built page (the composer's groups are unnamed, `field.svelte:88`, `input-group.svelte:20`), not assumed. *Fails first:* all eight fault.
- **2.3 (unit, what never resolves).** Each of these keeps its fault:
  - a text the opening caption holds, though a later caption holds it too (the flicker case, and the spinner's and S3's shapes);
  - no opening caption, or an unread one; focus names `null`;
  - a caption beginning before `startMs` or after `endMs`;
  - **the misread opening:** an opening crop whose fixture text is misread so as not to hold X, and a later caption of the same pixels read well;
  - **the carry-over:** a text an earlier window's caption or log phrase holds, captioned again in the window;
  - **S9's shape:** B1 with `first` "Delete project", the name of the button focused as the window opens, captioned at 0.3 s before the toast;
  - **T3's shape:** F1 "Filters", the name of the list around the focused remove button, captioned in the window; and the same with the DOM fact failed;
  - F1 or O1 with no DOM fact recorded, or with one that fails (the composer's "Send message, button" with focus left on the button);
  - **B1's `then` only in the opening caption,** with `first` captioned in the window; and B1 with no caption of `then` in the window; and `then` captioned before `first`.
  *Fails first:* each resolves without decision 8's conditions.

  *Amended 2026-12-06 (`022bn`):* criterion 2.3 gains these cases for condition 2's begin rule, each failing first:
  - **the composer's renamed button:** F1 "Message", the window's only holding caption "Send message, button", every other condition met (VO chr a1's shape): it does not resolve, and the reason names the begin rule;
  - **the same, then the field:** "Send message, button" at 0.33 s, then "Message Enter to send. Shift Enter for a new line., text entry area" at 0.50 s (VO wk a2's shape): it resolves at 0.50 s;
  - **a status that begins with the text:** P2's F1 "Page 12", `without` "Page 12 of 12", the window's only new caption "Page 12 of 12": it does not resolve;
  - **a lead word:** F1 "Error summary", the caption "main Error summary There is a problem group": it resolves;
  - **the block keeps reaching in:** F1 "Message", the opening caption "Send message, button": it does not resolve, on condition 3;
  - **O1 is not touched:** O1 "Delete pluto-sandbox?", the caption "Cancel, button, Delete pluto-sandbox? Its 412 runs …, web alert dialog": it resolves.

  And the lead words' guard: an entry of `LEADS` whose words begin a text in `judged.json` fails the unit check (seen failing with a throwaway entry). Criterion 2.2's four cases are unchanged; the composer VO wk r0's caption begins "Message Enter to send…".
- **2.4 (unit, never held).** L2, L3, L4, U1, and L2's and L3's follow-on X0s, read only the log, even beside a holdable L1 in the same call.
- **2.5 (unit, fail-safe).** A pending fault stands, and the test fails with the judge's message and the reason, when: the clip is missing; the breaker tripped during the attempt; the display is not 1024×768; the helper is missing; revision 3 is missing; `CAPTIONS_MS`, the budget or the 34-minute deadline runs out; the window is derived. *Fails first:* no teardown verdict.
- **2.6 (local, Playwright, the order).** A throwaway test file and a throwaway ledger line (both deleted), with `SR_RECORD_SOURCE=pattern` and a fake reader: an unresolved pending fault fails the test at the recording's teardown, and the ledger fixture, torn down after, sees that failure and the last `faults.json`; a resolved one passes, and its clip is kept as `held`. Proven by mutation: with `recording`'s dependency on `ledger` removed, the ledger fixture sees the pending `faults.json`. Run on `022af`'s last-attachment `faultsOf`, without which the mutation proves nothing. *Amended 2026-12-06 (`022bn`'s review, Low 7):* it runs with `--retries=2`, as CI does, and feeds its report through `report.ts`, as `022br`'s check does. Attempt 1's pending fault stays unresolved, and attempt 2 resolves it: `unexpected`, exit 1. Every attempt resolves: `expected`, exit 0.
- **2.7 (unit, the readers of faults).** `standing()` drops resolved faults. The ledger's matcher, `srLogs`'s rule list and `verdict()` read through it: a resolved F1 beside a standing L3 counts as L3 alone. The summary lists resolved faults as "resolved: capture".
- **2.8 (local gates).** As 1.10, and `mutations.test.ts` with each set's `expected.json` unchanged.
- **2.9 (CI, the first push run after landing 2).** In the six cells P2 VO chr, P2 VO wk, the composer VO chr, the composer VO wk, P3 VO wk and S8 VO wk, no attempt fails on a fault its captions show; each resolution is in `faults.json` with its frame. The nine cells *the memo* found unsaid still fail, none resolved: the app-shell and marketing-bar skip links in both pairs, S3 VO wk, S8 VO chr, the spinner VO chr, and page-states in both pairs. Every shard's test step ends inside 40 minutes, each set beside landing 1's first run.
- **2.10 (review of that run).** Within 14 days of the run, a reviewer who wrote neither this nor the build reads every resolution's frames in that run, against `022af` decision 3's "what a clip must show" and decision 8 here, and records each as agreed or not. The run's memo copies those frames. One not agreed is a finding that holds the landing.

### Both

- **3.1.** The benchmark scorecard is re-run after each landing, and the change review cites its movement (roadmap row: 3, (h)).

## Open questions

None for the owner. Screen-reader choices are the design lead's (roadmap §6 Q12). The probe dispatch is an agent's to run (§6 Q9, Q12).

## Review response

The spec review, 2026-12-05, approved with changes: 1 High, 5 Medium, 7 Low. The design lead's rulings (2026-12-05, roadmap §6 Q12) settle each; no owner question arises. Every finding is applied above.

1. **High, speech queued before the action resolving a fault.** Applied as the reviewer proposed. Decision 8 gains conditions 5 to 7: a text held by any earlier caption or earlier log phrase of the attempt, or by the window's focus names (the focused element and its named ancestors, read at the window's start, decision 6), never resolves; F1 and O1 also need at least one recorded DOM fact, every one holding. Decision 8 states what remains. Criterion 2.3 gains the carry-over, S9's and T3's shapes, and the DOM-fact cases; criterion 2.2 confirms the four replay cases still resolve, the composer's ancestors read, not assumed.
2. **Medium, a misread opening caption making a resolution.** Ruled: "differs" is decided by pixels as well as text. Decision 8, condition 4: a caption whose band does not differ from the opening caption's, or from any earlier caption's, resolves nothing (`sameAs`, decision 5). Decision 7's and decision 11's claims are corrected. Criterion 2.3 gains the misread-opening case. EXECUTED (`readings.txt`): the misread "problern" crop and the well-read "problem" crop are different frames (1,127 pixels apart), so the pixel test does not hide real new speech.
3. **Medium, B1's `then` unconstrained.** Ruled: `then` must be captioned in the window, after `first`. Decision 8's B1 rule takes the reviewer's three parts. Criterion 2.3 gains `then` only in the opening, `then` not captioned, and `then` before `first`.
4. **Medium, the guard checking the wrong set.** Ruled: the one edit may not touch a word's last letter (decision 7, step 4), which parts eleven of the twelve pairs the reviewer found; `whole`/`whose` remains, and neither is judged. The guard collects judged texts from a dry run, since the four rules now put `text` on their X0s (decision 6), and runs the matcher over the 810 captions of both push runs, the memo's 748 among them, cut into this specification's evidence folder before the clips expire. Criterion 1.4 gains the neighbour pairs as "no match".
5. **Medium, the compile outside the slot's sum.** Ruled: the helper is compiled in a workflow step before the test step, `continue-on-error`, bounded at 2 minutes (decision 3). The slot's sum is 80 s with no compile in it (decision 9; criterion 1.6). Criterion 1.9 holds the step.
6. **Medium, the deadline margin.** Ruled: no captions are read once the test step has run 34 minutes; `notRead` says "the shard's deadline", and the summary's "captions not read" line lists it (decisions 9 and 10; criteria 1.6, 1.7 and 2.5). Decision 9's arithmetic is redone on that bound.
7. **Low, landing 0.** Ruled: folded into landing 1. `panelText()` is built in landing 1 for probe runs only; criterion 1.12's probe run answers whether the panel's text is exposed; the specification branches on that answer before landing 2, and an "exposed" reader is taken only after a comparison run (decision 1). The answer is judged with landing 1's own `holds()`.
8. **Low, DOM facts are not faults in a real run.** Applied. Decision 11's wording is corrected, and the recorded facts are decision 8's condition 7. Criterion 2.1 drops the impossible case.
9. **Low, reading time counted twice.** Applied. Reading time counts in `captionsMs` only, and the keep is timed before the reading (decision 9; criterion 1.6).
10. **Low, landing 2 rests on `022af`'s last-attachment readers.** Applied. The header's Depends and landing 2's Design name it; criterion 2.6 runs on it. Landing 1's `captureMarks` reads each attempt's last `faults.json` itself (decision 10; criterion 1.7).
11. **Low, the engine's record.** Applied. `ocr.json` and every `captions.json` record the runner image, the macOS version, `clang`'s and the SDK's versions, and the source's and binary's SHA-256 (decision 4). The helper exits non-zero if revision 3 is missing, never falls back, and reports the revision each request ran with (decision 3; criteria 1.3 and 2.5). Decision 4 also takes the reviewer's reading of §4.6: not engaged; the bar is a record.
12. **Low, two dates.** Applied. Criterion 1.3's crops, and the 810 captions for the guard, were cut on 2026-12-05 from push runs 47485634546 and 47527873694 into this specification's evidence folder, before the clips expire on 2026-12-19. Criterion 2.10's reader reads within 14 days, and the run memo copies the frames (decision 12).
13. **Low, the rule this changes, and the budget's order.** Applied. The Kind line and decision 11 say landing 2 amends `022q` decision 7; landing 2's Landing notes and the roadmap row will point to it. The last `CAPTIONS_MS` of the budget is kept for held windows (decision 9).

## Landing notes

### Landing 1, built 2026-12-05

Built by a lane-E builder in its own worktree on `1a061c6` (`release/0.13.0`), on an M1 Pro, macOS 26.5.2, Bun 1.4.4, Playwright 1.64.1, Node 22.14.0. `ffmpeg-static`'s binary was fetched as `022i`'s step does and checked against its SHA-256: OK. No file under `src/`, `static/` or `tokens/` changed; no item, token or site page. `package.json` and `bun.lock` did not change. Landing 2 is not built.

**What was built.**

- `tests/sr/ocr.m` and `tests/sr/ocr-build.ts` (decision 3): the helper, built with the system's `clang` into `node_modules/.cache/sr-ocr/ocr`, and `ocr.json` beside it with the image, macOS, `clang`, the SDK, both SHA-256s and Vision's revisions. It asks for `VNRecognizeTextRequestRevision3` by name and exits 3 naming it when it is missing; `SR_OCR_WITHOUT_REVISION=3` is the test switch.
- `tests/sr/captions.ts` (decision 5): the band, `findCaptions`, the PNG writer, the ffmpeg decode, the helper's reader and `readCaptions`, with decision 9's constants.
- `tests/sr/captions-match.ts` (decisions 7 and 8): `joinLines`, `cleanCaption`, `wordsMatch`, `holds`, `heldRuns` and `resolves`. It imports only `rules.ts`.
- `tests/sr/rules.ts`, `sr.ts`, `pagination.sr.ts` (decision 6): `text` (and B1's `then`) on every L1, F1, O1 and B1 fault, X0s included; the judged array kept on each fault, not enumerable; the window map; `sr.without()`; the focus names; `judge()` writes `window`, `without` and `dom`. P2 uses `sr.without(after, "Page 12 of 12")`.
- `tests/sr/record.ts` and `fixtures.ts` (decisions 1, 9, 10): the shard state's `captionsMs`, `stepStart` and `panelReads`; the captions read after the keep is counted; `captionsLimit`; `panelText()` and `readPanel()`.
- `scripts/ci/report.ts` (decision 10): `Record_.results`, `captureMarks`, the summary's section, `srLogs`' `captions`.
- `.github/workflows/matrix.yml` (decisions 3 and 10): the build step before the test step (`timeout-minutes: 2`, `continue-on-error: true`); the two upload changes. The bootstrap needed no change: its inputs still match.
- `scripts/ci/judged-texts.ts`, and fixtures under `tests/fixtures/sr/captions/`: the 17 crops with `crops.json`, `judged.json` (65 texts from a dry run), `tolerance.json` and `replay.json`.

**The builder's rulings, for the reviewer.** Each is a choice the specification left open, or a reading of its words.

1. **The band's left edge is x 135** (decision 5). Measured on the 17 crops: the close button's glyph inks crop columns 7 to 21, a stray pixel 24 to 26, and text starts at column 28 or 29. So the band is x 135 to 690 (width 555), y 600 to 690.
2. **The lines are joined in one place.** The helper prints a frame's lines separated by U+001F, and `captions-match.ts`'s `joinLines` joins them by decision 5's rule. The Design line put the join in `ocr.m`; one TypeScript function serves the reader and the guard, so the rule cannot drift.
3. **`dom` rides on the faults.** `faults.json` is a list, and every reader reads it as one (`tests/ledger.ts`, `report.ts`, `022af`'s coming readers). A list cannot carry a `dom` field. So each fault that names its window carries `dom`: the attempt's DOM facts at its `judge()` call. Every test judges once, at its end, but the dropdown's X0 (`022af`'s review), so that is the attempt's facts.
4. **`captions.json` keeps the lead-in's earlier captions** as `leadIn` in each window, before the opening caption, with frames `<window>-lead-<ms>.png`. Decision 8's condition 5 counts "this window's lead-in", and the memo's clips show up to three captions there.
5. **An unread earlier caption blocks a resolution.** Decision 5 says decision 8 treats an unread caption as unknown. So condition 5 fails when an earlier caption is unread (ink, no text) or was never read, as condition 3 does for the opening. `without` applies to condition 2 alone; the opening, earlier captions, earlier log phrases and focus names are matched whole. Both choices can only cost a resolution.
6. **Two more `notRead` reasons:** "no first frame", since a clip with no first frame has no zero for its times; and "no captions.json: not recorded", in the summary, for a failed VoiceOver attempt with no record (recording off, or the breaker tripped).
7. **A Vision without revision 3 keeps its helper.** `ocr-build.ts` exits 1 and the step fails (the job does not), but the binary stays, so each attempt says "Vision revision 3 missing", not "no helper". A failed compile leaves no binary, old or new.
8. **The guard's last clause** (criterion 1.4) is read as: the words the tolerance matched are not, exactly, another judged text. A long caption can hold other judged texts elsewhere, exactly: the sign-in summary's title caption holds its messages.
9. **The step's start** is the shard's first attempt's, as decision 9 says. Playwright's own start before it is a few seconds (INFERRED), inside the 6 minutes left.
10. **`panelText`'s `atMs`** is the read's start, from the clip's first frame.
11. **The suite has 88 tests a browser**, not 87: 264 listed in three projects.
12. **Two counts in `tests/fixtures/pluto-allowed.json`** rise by one each: `judged.json` holds the judged texts "Pluto Systems" and "Delete pluto-sandbox?".

**Failing first (EXECUTED).** The checks were written before the code.

- 1.1 to 1.4: `sr-captions.test.ts` could not load: "Cannot find module '../sr/captions.ts'" (0 pass, 1 fail).
- 1.5: `sr-harness.test.ts` could not load ("Export named 'focusNamesIn' not found"). With a stub `focusNamesIn` returning `[]`, 7 of its 8 new tests failed: no `window`, no `text`, no `then`, no `without`, no focus names, no bound. The eighth, "not read under NVDA, dry, or with no recording", asserts an absence and passed.
- 1.6 and 1.13: `sr-record.test.ts` could not load (`captions.ts` missing; `panelText`, `readPanel` and the rest not exported).
- 1.7 and 1.8: `report.test.ts` could not load: "Export named 'captureMarks' not found".
- 1.9: 2 of the 3 new `workflow.test.ts` tests failed: no build step, and the upload paths. The third pins what already held: `report`'s two patterns and the bootstrap's inputs.
- Three of 1.1's own fixtures were wrong at first and were fixed: a fade frame too like a caption, an out-of-range pixel, and `sameAs` naming the first earlier match, not the latest.

**After (EXECUTED).**

- **1.3, Vision here.** `ocr-build.ts` built the helper in 0.9 s: `clang` 17.0.0 (clang-1700.6.4.2), SDK 26.2, macOS 26.5.2, revisions 1, 2 and 3, default and current 3; source `94d4cb70…`, binary `b5790a63…`. With revision 3 made unavailable it exits 3 naming `VNRecognizeTextRequestRevision3`. One process read the 17 crops, cut at x 135, in 1.15 s: **17 of 17 hold** the words `readings.txt` records, each by revision 3; the empty panel reads nothing; no text starts with the button's glyph. With the new edge, the composer's "centry" now reads "entry", and "Success: Project created." reads "…created,"; "problern" is still misread.
- **1.4, the guard.** The 65 judged texts of a dry run hold none of each other by the tolerance alone. Over `captions.tsv`'s 810 captions, the tolerance alone makes 3 distinct holdings (39 captions), each read by eye as a misread of "There is a problem": "problern" (12), and the button's glyph glued to "There" (23 and 4). None of them, in the words matched, is another judged text.
- **1.8, the replay as marks:** exactly P2 VO chr r0 (at 0.67 s), the composer VO wk r0 (0.43 s), P3 VO wk r0 (0.30 s) and S8 VO wk r0 (B1, "Route" at 0.60 s, before "Success: Project created" at 1.03 s) are marked; the skip link, S3, S8 VO chr (an X0) and the spinner are not.
- **The dry speech suite, `SR_RECORD` unset:** Chromium 88 of 88 and WebKit 88 of 88 (2.4 min together); no `captions.json`, no `recording.json`.
- **The pattern recording, WebKit** (`SR_DRY=1 SR_RECORD=all SR_RECORD_SOURCE=pattern`): 88 of 88 pass; 88 `recording.json`s and 88 `captions.json`s, none `notRead`; 523 captions of the test pattern, none with text; 46.8 s of reading in all, 0.53 s an attempt.
- **No verdict changes.** Every WebKit test's status, every attempt's status and every `faults.json`, byte for byte, are identical between the run with `SR_RECORD` unset and the pattern run with captions read: 88 of 88. The same holds against the earlier dry run, in both browsers. **The replay:** the pattern run's report, read as VoiceOver's through `report.ts`, gives the same per-configuration table and the same `srLogs` verdicts with its 88 `captions.json` attachments and with them stripped.
- **Under Node:** `bunx playwright test --config playwright.sr.config.ts --list`, with and without `MUTATE=true`: 264 tests in 32 files each.

**The gate, on the final tree.** `bun run check`: 2469 files, 0 errors, 0 warnings. `bun run lint`: clean. `bun test ./tests/unit`: 2426 pass, 0 fail, 80 files (81.5 s); no file needed `--timeout 30000`. One earlier full run lost `022av R2`'s breaker test to timing while the smoke suite's installs ran beside it (its fake ffmpeg was killed before its first line); alone it passed 4 runs of 4, and the final run passed whole. The 1.3 cases run here, on macOS; they skip in `checks`, on Linux. `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped as usual. The dry speech suite and the pattern recording: above. `bun run test:smoke` after `bun run build`: 151 pass, 7 fail, exactly `022bi`'s seven (`code-add` test 9 in both apps, `compositions-add` test 6 in both apps, `site-add`'s three). The benchmark scorecard is the change review's to re-run (criterion 3.1); landing 1 changes no verdict, so no row should move.

**What the next push run must show** (criterion 1.11). No VoiceOver ran here, so these are its first evidence:

- **a. The helper.** In every `voiceover` job, the step `bun tests/sr/ocr-build.ts` passes inside 2 minutes and prints `ocr.json`: `revision3: true`, `image` the runner's (`macos-26 …`), `clang`, `sdk`, and both SHA-256s. The `source` hash equals this tree's (`94d4cb70…`).
- **b. Every kept attempt has a `captions.json`**, in the `video-voiceover-…` artifact with its frames, and a `[sr:captions]` line in the job's log. A `notRead` is one of the reasons above; "no helper" or "Vision revision 3 missing" in any shard is a finding.
- **c. The deadline.** Every shard's test step ends inside 40 minutes, set beside the previous push run's. The `[sr:captions]` lines give each shard's reading against its 120 s; a typical attempt above 10 s, or a step above 37 minutes, sends the bounds back to the design lead before landing 2 (decision 9).
- **d. The marks.** The summary holds "VoiceOver's capture faults (n)". If they fail as in the memo's runs, P2 in both pairs, P3 VO wk, the composer in both pairs and S8 VO wk are marked capture, each with its caption and frame; the skip links, S3, S8 VO chr, the spinner and page-states are not. Each failed VoiceOver attempt not read is listed with its reason.
- **e. No verdict changes.** Failed and flaky counts per pair beside the previous push run's, inside `022as`'s band of two. _Added after the change review (Low 6):_ the one change a real run sees that no local run can show is the focus-name read. Under VoiceOver with a recording, which on a push run is every attempt, each window now starts after one `page.evaluate`: a few milliseconds, bounded at 2 s, before the logs are cleared. INFERRED negligible; this comparison is its evidence, and is read with it in mind.
- **f. The record.** The Landing notes take, per shard: kept attempts read, captions, reading time, the budget's use, the step's minutes; the median OCR time a caption on the runner; `ocr.json`. A reviewer who wrote neither this nor the build reads 20 frames against their `text`.

**What the next probe run must show** (criterion 1.12), dispatched by an agent after this landing is reviewed and pushed: `gh workflow run matrix.yml --ref release/0.13.0 -f probe=022be`, then `gh run download <id> -p 'video-voiceover-*'`.

- Every VoiceOver shard that ran a test has at least one `recording.json` with `panelText` (`{ atMs, text }` or `{ atMs, error }`), on its first three recorded attempts.
- Each read that gave text is set beside the frame at its `atMs`, read with `readOcr`, and compared by `holds()`.
- **The answer**, by decision 1: **exposed** (in each pair, at least two reads give text, and every read that gives text holds its frame's caption); **not exposed** (no read gives panel text: errors, timeouts, no VoiceOver window, or empty values); or **unanswered** (anything else, a refusal by permission included). The answer and the branch go here before landing 2: exposed means a dated amendment and a re-review; not exposed or unanswered means landing 2 is built as written, on OCR, and removes `panelText()`.
- Its recall: of the phrases the log holds in passing probe windows that the opening caption does not hold, the share a caption in the window holds.
- _Added after the change review (Low 7):_ killing `osascript` at 5 s does not stop System Events' walk of VoiceOver's `entire contents`, so a slow walk could overlap the next probe attempt. Probe runs judge nothing, but their clips are evidence. The probe memo sets each read's `atMs` beside the next attempt's first window, and reads any `{ error: "no answer within 5 s" }` as a possible overlap. If one is seen, the read walks only the panel window's static texts in the amendment.

### The change review's fixes, 2026-12-05

The change review ([`../reviews/022bf-voiceovers-captions-read-from-its-clips-pr-2026-12-05.md`](../reviews/022bf-voiceovers-captions-read-from-its-clips-pr-2026-12-05.md)) found landing 1 lands with fixes: 0 High, 1 Medium, 8 Low. The design lead's rulings, each applied:

- **Medium 1, decision 8's conditions untested: fixed, tests only.** `sr-captions.test.ts` gains 20 cases for `resolves()`: two controls that resolve (P2's F1 and S8's B1), and one case for each condition, criterion 2.3's shapes, each differing from a control by one thing. Each asserts the reason `resolves()` gives, not only that it fails, so a check that another check backs up (the opening's text, which the earlier captions also hold) still fails a test when removed. **Seen failing under its mutation (EXECUTED):** each of 17 mutations, one condition removed from `captions-match.ts` at a time, run against `sr-captions.test.ts` and `report.test.ts` (51 tests unmutated, 0 failing):

  | Condition removed | Fails |
  |---|---|
  | 3: the opening caption's text | 2 |
  | 3: no opening caption | 1 |
  | 3: the unread opening | 1 |
  | 6: focus names null | 1 |
  | 6: a focus name holds (T3's and S9's shapes) | 2 |
  | 7: no DOM fact | 1 |
  | 7: a failing DOM fact (the composer's Send message) | 1 |
  | 5: an earlier caption holds (the carry-over) | 2 |
  | 5: an earlier caption unread | 1 |
  | 5: an earlier window's log phrase | 1 |
  | 4: `sameAs` (the misread opening) | 2 |
  | 1: the window's bounds | 1 |
  | B1: `then` must resolve (only in the opening; not captioned) | 2 |
  | B1: `first` captioned before `then` | 1 |
  | B1: `first`'s words before `then`'s in one caption | 1 |
  | B1: nothing from the opening to `first` holds `then` | 1 |
  | B1: an unread caption before `first` (Low 2) | 1 |
  | 2: F1's begin rule (`022bn`; added at landing 2, decision 10) | 4 |

  The S9 and T3 cases use the focus names the reviewer read from the built pages (`["Delete project", "Delete pluto-sandbox?"]`, `["Remove Writing", "Filters"]`).
- **Low 2, B1's last clause skipped unread captions: fixed.** An unread caption from the opening up to `first`'s caption now blocks ("then may be captioned before first (unread at … ms)"), as condition 5 blocks on an unread earlier caption (ruling 5). Its case failed first: it resolved at 0.60 s.
- **Low 3, focus names leave out descriptions and markup-named groups: noted.** `focusNamesIn` reads the focused element's name and the names its ancestors take from `aria-label` or `aria-labelledby`. It does not read the focused element's `aria-describedby` text, a `fieldset`'s `legend`, a wrapping `<label>` of a group, or a `title`. VoiceOver can speak each as focus lands, so each could be captioned late and carried over. Each gap can only let a carry-over through, never block a real resolution, and no judged text has that shape today (the review, EXECUTED on the built pages). Until landing 2 decides whether to read them, they belong with decision 8's "What remains".
- **Low 4, the slot's comment: fixed.** With `CAPTIONS_MS` the slot's sum is 80 s, so one further leftover fits (85 s), not six. The comment in `record.ts` and `022av R3`'s test now say so; a second further leftover reaches the slot's end only if every bound runs out at once.
- **Low 5, `judged.json` had no freshness check: fixed.** A unit test reads every string literal, list of literals and same-file `const` passed to L1, F1, O1 or B1 in `tests/sr/*.sr.ts`, at the call's top level, and fails if `judged.json` lacks one (run-time values, such as S8's title, come only from the dry run). It passed on `1a061c6`'s tree, **failed on the merge of `31d1af4`** with exactly `error-summary.sr.ts: "Error summary"` (`019h`), and passed once `judged.json` was re-made from a dry run of the merged tree: 66 texts. The tolerance's holdings over the 810 captions are unchanged, and no judged text holds another by the tolerance alone.
- **Low 6, the focus-name read's cost: noted** in criterion 1.11(e) above.
- **Low 7, the panel read can outlive its bound: noted** in criterion 1.12 above.
- **Low 8, one unreadable frame discarded the attempt: fixed.** The helper prints `<path>\t-\t` for a frame it cannot load or whose request fails, goes on, and exits 2 only when every frame fails. The reader gives that frame text null, which decision 8 treats as unread. Its two cases failed first (the real helper on macOS, and a fake helper's output anywhere).
- **Low 9, the printed revision: noted** in `ocr.m`'s header: it prints the revision it set, which is the one run, since a request for an unsupported revision fails rather than run another. Decision 3's "the revision each request ran with" holds by construction.

**The merge.** `release/0.13.0` at `31d1af4` merged with no conflict (`0ec2ddc`). `tests/fixtures/pluto-allowed.json`'s `pluto-sandbox` count rises to 19, for the S9 case's focus name.

**The gate after the merge.** `bun run check`: 2471 files, 0 errors, 0 warnings. `bun run lint`: clean. `bun test ./tests/unit`: 2450 pass, 0 fail, 80 files (81.8 s); no file needed `--timeout 30000`. `bun scripts/site/release-check.ts --before-ci`: exit 0. The dry speech suite, `SR_RECORD` unset: 178 of 178 (89 a browser, Chromium and WebKit), no `captions.json` or `recording.json`. The pattern recording, WebKit: 89 of 89, 89 `captions.json`s, none `notRead`, 509 captions, 32.8 s of reading; every test's status and every `faults.json` byte-identical with the unrecorded run, 89 of 89; the replay through `report.ts` gives the same table and verdicts with and without `captions.json`. `bun run test:smoke` after `bun run build`: 151 pass, 7 fail, exactly `022bi`'s seven.

**Landing 1 in CI, 2026-12-05** ([memo](../research/2026-12-05-022bf-landing-1-in-ci.md)).

**Criterion 1.11, push run 47582789563 (`d72bbf2`): met.**

- a. The helper built in all 10 VoiceOver jobs, in 3 to 19 s: `revision3: true`, image `macos26 20261130.0538.1`, macOS 26.7.2, `clang` 21.0.0 (clang-2100.1.1.101), SDK 26.5, source `f413001c…`, binary `ebfdb937…`. The source is `ocr.m` at `d72bbf2`; the `94d4cb70…` above was `ocr.m` before Low 8's fix.
- b. 68 of 68 kept attempts have a `captions.json` and a `[sr:captions]` line. One `notRead`: the chart, VO wk a1, "the attempt's bound (20 s)". No "no helper", no "revision 3 missing".
- c. Every test step ended inside 40 minutes; the longest 29.35 (run B: 30.33). A typical attempt took 3.8 s to read; one above 10 s, the chart at its bound. No shard used more than 60 of its 120 s. The bounds stand.
- d. "VoiceOver's capture faults (20)": P2 in both pairs, P3 VO wk, the composer in both pairs, S8 VO wk, as expected; the skip links, S3 and page-states not marked; the spinner did not fail. S8 VO chr is marked on its two B1 attempts, which captioned "Route" then the toast; its X0 attempt is not. S10 VO chr is marked on all three: the panel shows the error the log lost. One "captions not read" line: the chart.
- e. VO chr 13 failed and 1 flaky (run B 15 and 0); VO wk 8 and 2 (9 and 0). Inside two. Tests that passed first time in both runs moved by a median −2.9 s (VO chr) and +0.5 s (VO wk): the focus-name read is lost in the spread.
- f. Per shard, in the memo's §1.3. Reading time a frame, decode and OCR together: median 502 ms (OCR alone is not recorded). A reviewer who wrote neither read 20 random frames against their text: 18 of 20 agree; 2 read the hint's "type." as Cyrillic "гуре.". The 20 marks' frames agree 20 of 20.

**Criterion 1.12, probe run 47582810584 (`-f probe=022be`): met.** 30 reads, 3 in each of the 10 VoiceOver shards. Every read returned empty text, with no error and no timeout, while the panel showed a caption at every read (30 of 30). **Decision 1's answer: not exposed.** So landing 2 is built on OCR as written, and removes `panelText()` and its call. Recall: 66 of 245 whole log phrases (0.27), because guidepup joins outputs the panel shows one at a time; 485 of 485 cut at sentence ends (1.00). No read reached its 5 s bound; no overlap.

**Finding, for landing 2 (proposed `022bn`).** The composer's F1 "Message" was marked on VO chr a1 and VO wk a2 at "Send message, button": the name of the button focus left, renamed in the window. Decision 8 does not rule it out. The clip shows the textarea announced for two frames in a1, below the hold, so that mark's conclusion was right by luck. Recommended before landing 2: a dated amendment of decision 8, re-reviewed, so that for F1 a caption resolves only when its words begin with the text.

**The design lead's rulings (2026-12-05):** decision 1 is answered **not exposed**, so landing 2 is built on OCR and removes `panelText()` and its call. The finding is taken: before landing 2, a dated amendment of decision 8 (for F1, a caption resolves only when its words begin with the text), re-reviewed, as `022bn`. The memo's §4 notes go to landing 2's builder.

### Amendment `022bn`, 2026-12-06

From landing 1's finding in CI (above; roadmap row `022bn`). Written by the design lead and re-reviewed before landing 2 is built: [the spec review](../reviews/022bn-an-f1-caption-must-begin-with-its-text-spec-review-2026-12-06.md) (`2a17153`), ready with changes, 1 High, 2 Medium, 5 Low. Every finding is written in, each place marked *Amended*, *Added* or *Corrected 2026-12-06 (`022bn`)*:

- **High 1, landing 2 does not lower `022bj`'s red rate.** *The design lead's ruling (2026-12-06, roadmap §6 Q12), option (a):* a lost message in `022bj`'s five tests also yields L3's follow-on X0, which decision 11 never holds, so the call throws as today. The rate, about one push run in four, stays; re-running the failed job is the remedy. Landing 2 is built as written. Written into decision 11 ("Why not L2's and L3's follow-on X0s"), `022bj`'s Landing notes (the fix round, item 2) and the roadmap row `022bj`. *The memo* of `022bj` stays as it is.
- **Medium 1, the lead words, and the description F1.** Decision 8, condition 2: `LEADS` (`main`, `list`, `link`, each with its caption), set aside before the begin rule, with a unit check against `judged.json`. "What remains" names the known cost: `error-summary.sr.ts`'s F1 on the title, a description, never resolves.
- **Medium 2, where the rule applies and how C is chosen.** Decision 8, condition 2, rewritten: F1 only; after `without`; every caption of the window is tried, not only the first holding one; conditions 3, 5 and 6, and O1, L1 and B1, unchanged. Criterion 2.3 gains six cases and the lead words' guard. The composer's line under "What this rules out" and the replay's line say what the rule changes, and what it does not.
- **Low 1 (the review's 4), the same class in L1, O1 and B1.** Decision 8's "What remains".
- **Low 2 (the review's 5), landing 1's marks move with it.** Decision 10, under the summary's section: 19 marks on push run 47582789563's captions, not 20; landing 2's build adds the begin rule's row to the mutation table once seen.
- **Low 3 (the review's 6), the log's own F1 is a substring match.** Not in this amendment: roadmap row `022bt`, lane E.
- **Low 4 (the review's 7), how a resolution meets `022af` and `022br`.** Decision 11, "Where it is decided", a bullet on the reader line; criterion 2.6 runs with `--retries=2` through `report.ts`.
- **Low 5 (the review's 8), the record.** The Status line is brought up to date; decision 11's "Why no Kuiper fault can pass", item 2, says the name comes first; Design's landing 2 names `captions-match.ts`'s change; this entry lists the places, and the roadmap row `022bn` points here.

No owner question arises: the choices are screen-reader choices, the design lead's (roadmap §6 Q12). Landing 2 is ready to build.

### Landing 2, built 2026-12-06

Built by a lane-E builder in its own worktree on `e6d40fb` (`release/0.13.0`), macOS 26.5.2, Bun 1.4.4, Playwright 1.64.1. `node_modules` was installed with `bun install --frozen-lockfile`; `ffmpeg-static`'s binary matched `022i`'s SHA-256, and the helper was built with `bun tests/sr/ocr-build.ts`. No file under `src/`, `static/` or `tokens/` changed: no item, token or site page. `package.json` and `bun.lock` did not change. Awaiting its change review. **It amends `022q` decision 7**: under VoiceOver, with the attempt recorded, presence is judged from the log or, failing it, from the captions; a dated pointer sits under that decision.

**What was built.**

- `tests/sr/rules.ts`: `Fault` gains `pending`, `resolved` and `unresolved`; `Resolved` and `standing()`.
- `tests/sr/captions-match.ts` (`022bn`): `LEADS`, `begins()`, condition 2's begin rule for F1 alone, after `without` and the lead words, every new caption of the window tried; `decide()`, which decides a held fault in its own window from `captions.json` and the log, for the fixture and the replay alike.
- `tests/sr/sr.ts`: `SrOptions.captions`; `holdable()`; `judge()` holds a call of presence faults, all or nothing, after `022af`'s split, and throws only on faults neither held nor pending.
- `tests/sr/fixtures.ts`: `recording` depends on `ledger`; `sr` passes `captions` (a recorded VoiceOver attempt, not dry), hands its held faults, DOM facts and phrases over first in its teardown (`handOver`); `recording` decides them after the keep and the captions (`settleHeld`). `readPanel()`'s call is gone.
- `tests/sr/record.ts`: the keep rule's `held`; `finishAttempt` returns what it found (`Finished`: the captions written, and whether the breaker tripped); held windows first, with the budget's reserve (`captionsLimit`'s `held`); `handOver()` and `settleHeld()`. Decision 1 was answered not exposed, so `panelText()`, `readPanel()`, `PANEL_*`, the shard state's `panelReads` and `recording.json`'s `panelText` are removed.
- `tests/ledger.ts` (`faultsOf` and `mismatch`), `tests/sr/mutations/derive.ts` (`verdict()`) and `scripts/ci/report.ts` (`srLogs`, the mutation comparison, `captureMarks`) read faults through `standing()`. The summary lists each resolved fault, in any attempt, as "resolved: capture", with its caption, frame and the opening caption's; `srLogs` keeps resolved faults apart, as `resolved`.
- The rename check's allow-list (`020` test 1, under `tests/fixtures/`): the example project's name's count rises from 19 to 23, for criterion 2.3's O1 case, which quotes the dialog's title.

**The builder's rulings, for the reviewer.** Each is a choice the specification left open, or a reading of its words.

1. **"Held windows first" is every window up to the last held one, in time order.** Conditions 4 and 5 compare a window with every earlier window, and `sameAs` is found against the captions read before it. Reading a held window before the windows that precede it would leave both incomplete. So the windows the held faults need are read first; the windows after the last held one come only after them.
2. **The reserve.** A held attempt may read into the budget's last `CAPTIONS_MS`, for no longer than `CAPTIONS_MS` or what is left of the budget. The windows after its last held one are read only when the whole attempt fits outside the reserve (what is left past it is at least `CAPTIONS_MS`); otherwise `notRead` names the budget. The 34-minute deadline holds for held attempts too.
3. **A held fault is decided only in its own window, read.** `decide()` leaves it unresolved for a derived window ("the window is derived: no caption can resolve it"), no `captions.json`, a window not read ("its window was not read: <notRead>"), or a window name that names two windows. When a condition fails and the captions were not all read, the reason says so: "… (the captions were not all read: <notRead>)".
4. **The breaker.** If the shard's breaker is tripped when the attempt finishes (by this attempt or by another worker during it), no held fault resolves: "the recording's breaker tripped during the attempt: <why>". A `finishAttempt` that threw resolves nothing: "the recording did not finish".
5. **Condition 7 reads every DOM fact the attempt recorded.** `handOver()` gives each held fault the attempt's DOM facts at the test's end, not those of its `judge()` call, as decision 8 words it.
6. **A held fault keeps `pending: "captions"`** beside its `resolved` or `unresolved`, so the record shows it was held.
7. **A resolution with no record is no resolution.** If `faults.json` cannot be attached again, the test fails ("faults.json could not be attached again: …").
8. **The failure's message** is a plain `Error`, in the judge's form: "rule faults (phrases: …): not shown by VoiceOver's captions (022bf): <rule> <text>: <why>", then the unresolved faults as JSON. `record.ts` keeps importing no Playwright.
9. **F1's reason under the begin rule.** When a new caption holds the text only further in: "no new caption in the window begins with <text> (F1's begin rule, 022bn): one holds it further in, at <ms> ms". Otherwise the reason is as before.
10. **`LEADS`' entries** carry the word, the caption that shows it (`seen`) and where it was seen (`at`). The unit check reads that each cited caption opens with a run of lead words holding its word.
11. **The summary's heading** counts marks and resolved faults together. A line saying resolved faults passed on their captions is printed only when there is one, so landing 1's section reads as before.
12. **`verdict()`** takes rule ids or faults, drops resolved faults and X0s itself; `report.ts` passes it the faults.
13. **A later call.** A fault held from an earlier call does not make a later call throw; a later call that fails on a fault it cannot hold throws as today, naming its own faults.

**Failing first (EXECUTED).** The checks were committed first (`b9793da`).

- 2.2, 2.3 and the lead words (`sr-captions.test.ts`): with `decide` and `LEADS` stubbed so the file loaded, **8 of 58 failed**: landing 1's composer DOM-fact case (now resolving on the field's caption, at 0.50 s), the renamed button, the same then the field, the lead word (its "linked" sub-case resolved), the closed list, and the three 2.2 tests. Four new checks passed first, because the tree had no begin rule to misapply; each is proven by its mutation below: the status that begins with the text, the block that keeps reaching in, O1 untouched, and the guard against `judged.json`. The lead-word case also failed with the begin rule built and `LEADS` emptied (1 of 58).
- 2.7's `standing()` (`sr-rules.test.ts`): the file could not load ("standing" not exported).
- 2.1 and 2.4 (`sr-harness.test.ts`): **2 of 6 new failed**, the held call and the reader line beside a pending fault. The other four assert what must not be held and passed; mutations M7 and M8 prove them. One fixture was wrong at first: VoiceOver's two captures put "Saved" in the window; fixed.
- 2.5 and the keep rule (`sr-record.test.ts`): the file could not load ("handOver" not exported).
- 2.7's readers: **6 failed** across `ledger-reader.test.ts` (3 of 4 new; the unresolved case asserts what already held), `mutations.test.ts` (1) and `report.test.ts` (2).
- 2.6: on the tree before landing 2 (below), both scratch tests failed.

**Seen failing under its mutation (EXECUTED).** One change at a time, against the files named, on the final tree:

| Mutation | Fails |
|---|---|
| M1: the begin rule removed (`sr-captions`, `report`) | 4: the composer DOM-fact case, the renamed button, the field after it, the lead word |
| M2: the begin rule before `without` | 1: the status that begins with the text |
| M3: the begin rule on condition 3 | 1: the block keeps reaching in |
| M4: the begin rule on O1 | 1: O1 is not touched |
| M5: only the first holding caption tried | 2: the composer DOM-fact case, the field after the button |
| M6: a throwaway lead word, "error" | 3: the lead word, the closed list, the guard against `judged.json` |
| M7: `judge()` holds a call whatever its faults (`sr-harness`) | 3: the X0 and count-rule cases, the presence X0 and the mapped window, 2.4 |
| M8: an X0 holdable | 1: the presence X0 and the mapped window |
| M9: a tripped breaker ignored (`sr-record`) | 1: the failures to read |
| M10: the keep rule's `held` removed | 6: every held-attempt case |
| M11: every window read past the reserve | 1: held windows first |
| M12: the ledger's matcher not through `standing()` (`ledger-reader`, `fault-ledger`) | 2 |
| M13: `faultsOf()` not through `standing()` | 1 |

M1 is decision 10's row, added to the table under "The change review's fixes".

**Decision 10's marks, recomputed (EXECUTED).** Push run 47582789563's `matrix-report` was downloaded (`gh run download 47582789563 -n matrix-report`) and its `report.json` read by `report.ts`'s `captureMarks()`: **20 marks before, 19 after**. The composer's VO chr a1 mark ("Send message, button", 0.27 s) goes; VO wk a2's moves from 0.33 s to **0.50 s** ("Message Enter to send, …"). The other 18 are unchanged.

**Criterion 2.2, the composer's focus names (EXECUTED).** A throwaway dry test (deleted) opened the composer's keyboard example, sent, waited for streaming, focused the send button and ran `focusNamesIn` in the page: `["Stop response"]` in Chromium and in WebKit. The replay's fixture holds the same.

**Criterion 2.6, in real Playwright (EXECUTED).** A throwaway file of two tests (deleted) replaced `screenReader` with a scripted fake VoiceOver, under `SR_READER=voiceover SR_RECORD=all SR_RECORD_SOURCE=pattern`, `--project=chromium`. Each window says "Enter a project name. Enter a project name", then "Other"; each test judges `L1(after, "Saved")`, and the first also `L3` on the message, which a throwaway reader line (deleted) holds. The clip is ffmpeg's test pattern, so a throwaway OCR helper (the real one set aside, then restored) read the frames: the opening as VoiceOver's "main" hint, the lead-in's as "Lead", and the window's as "Saved" or "Nothing new", as `SCRATCH_RESOLVE` asked (every attempt, retries only, or none). Each run used the blob reporter, `playwright merge-reports -c playwright.merge.config.ts`, and `scripts/ci/report.ts` in a scratch folder, as the `report` job does.

- **Every attempt resolves, no retries:** the lined test failed with `022af`'s held-at-end error alone; its L1 resolved; `ledgered.json` `expected`; Playwright exit 0, `report.ts` exit 0. The unlined test **passed**, its clip kept as `held`. The summary listed both as "resolved: capture", at 0.00 s, with their frames.
- **None resolves, no retries:** both tests failed with "rule faults (phrases: …): not shown by VoiceOver's captions (022bf): L1 "Saved": no new caption in the window holds "Saved"" at the recording's teardown. The ledger fixture, torn down after, saw that failure beside the held-at-end one, and the last `faults.json`: `ledger-mismatch`, "the reader line does not hold a fault: L1 ("Saved" was not spoken whole)"; `unexpected`; Playwright exit 1, `report.ts` exit 1.
- **`--retries=2`, attempt 1 unresolved, attempt 2 resolved:** the lined test failed both attempts, attempt 2 as its line says; Playwright exit 0; `report.ts` **exit 1**, `ledgered.json` `unexpected`, the mismatch from attempt 1 (`022br`). The unlined test was flaky. The summary listed attempt 2's resolutions.
- **The mutation:** with `recording`'s dependency on `ledger` removed, every attempt resolving: the lined test went `unexpected`, "the reader line does not hold a fault: L1": the ledger read the pending `faults.json`, before the captions decided. Playwright exit 1, `report.ts` exit 1. Restored.
- **Before landing 2** (`e6d40fb`'s harness, the same scratch, every attempt resolving): both tests failed; the L1 threw at once; `unexpected`; Playwright exit 1, `report.ts` exit 1.

**The gate, on the final tree.** `bun run check`: 2506 files, 0 errors, 0 warnings. `bun run lint`: clean. `bun test ./tests/unit`: **2707 pass, 0 fail**, 86 files (89.8 s); no file needed `--timeout 30000`. An earlier run failed only the rename check, on the count above, before it was raised. `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped. `SR_DRY=1 bun run test:sr --project=chromium --project=webkit`: **180 of 180** (3.6 min), no `captions.json` or `recording.json`. Under Node, `bunx playwright test --config playwright.sr.config.ts --list`, with and without `MUTATE=true`: 270 tests in 32 files each. The pattern recording, WebKit (`SR_DRY=1 SR_RECORD=all SR_RECORD_SOURCE=pattern`): **90 of 90** (4.2 min), as in the unrecorded run; 90 `recording.json`s, all kept as `all`, and 90 `captions.json`s, none `notRead`; 597 captions, none with text; 99.6 s of reading, 1.1 s an attempt. A dry run holds nothing, so no attempt there is `held`. The scorecard, `bun scripts/bench/kuiper.ts --rev HEAD` against `--rev e6d40fb`: no count moves, so no row moves.

**What the next push run must show** (criterion 2.9). No VoiceOver ran here; this is landing 2's first evidence.

- **a. The six cells.** In P2 VO chr, P2 VO wk, the composer VO chr, the composer VO wk, P3 VO wk and S8 VO wk, no attempt fails on a fault its captions show. Each resolution is in its attempt's last `faults.json` (`resolved`, with its caption's and the opening caption's frames), its clip kept (`held` when the attempt passed), and listed in the summary as "resolved: capture". Push run 47582789563's captions would have resolved S10 VO chr's L1 too (its three marks); if it fails the same way, it now passes on its captions.
- **b. The nine unsaid cells still fail, none resolved:** the app-shell and marketing-bar skip links in both pairs, S3 VO wk, S8 VO chr's X0, the spinner VO chr, and page-states in both pairs. Each failed held attempt names its reason after "not shown by VoiceOver's captions (022bf)".
- **c. The composer's renamed button** resolves nothing: no resolution of F1 "Message" rests on "Send message, button".
- **d. Time.** Every shard's test step ends inside 40 minutes, set beside landing 1's first run (longest 29.35). The `[sr:captions]` lines give each shard's reading against its 120 s.
- **e. `022bj`'s five tests** are unchanged by this landing: a lost message still throws, so about one push run in four is red; re-running the failed job is the remedy (decision 11, the design lead's ruling).
- **f. Criterion 2.10.** Within 14 days of that run, a reviewer who wrote neither this nor the build reads every resolution's frames, against `022af` decision 3's "what a clip must show" and decision 8, records each as agreed or not, and the run's memo copies the frames.
