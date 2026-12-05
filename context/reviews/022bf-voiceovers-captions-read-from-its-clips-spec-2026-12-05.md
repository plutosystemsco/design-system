# Review of 022bf — VoiceOver's captions read from its clips

- **Date:** 2026-12-05
- **Status:** in review; approve with changes (one High, five Medium, seven Low)
- **Reviewer:** a reviewer; not the author
- **Reviewed:** the specification as drafted, at `80745d8` (on `5d6b335`)
- **Re-ran:** no build and no run; this is a spec review. Read and counted:
  - *the memo* and its evidence: `timeline.py`, `ocr.m`, `judge.py`, `all.sh`, `reads.txt`, and `captions.txt` read window by window for the eight replay cases and the pre-action captions;
  - *the recording memo* §3; specs `022as` (with its landing notes and the comparison run), `022av`, `022ba` (the slot and the budget), `022ag`, `022be`'s roadmap row, and `022af` decisions 3 and 6 as amended;
  - `tests/sr/sr.ts` (`listen`, `capture`, `judge`, `dom`), `rules.ts` (L1, F1, O1, B1, `normalise`, `spokenAt`), `fixtures.ts`, `record.ts` (`keepReason`, `finishAttempt`, the slot's constants), `tests/ledger.ts` (`faultsOf`, `ledgerFixture`), `scripts/ci/report.ts` (`attachment`), `pagination.sr.ts`, `composer.sr.ts`, `toast.sr.ts` (S8, S9), `tag.sr.ts` (T3), `tests/unit/sr-static.test.ts`, and `matrix.yml`'s `voiceover` job;
  - EXECUTED: every string literal in `tests/sr/*.sr.ts` (417), split into words, checked pairwise by decision 7's word rule (5 or more letters, no digit, "rn" folded, one edit). 15 pairs match. Three are one word written two ways (`page's`/`pages`, `step's`/`steps`, `alert-dialog`/`alertdialog`). Twelve are different words: `button`/`buttons`, `closed`/`closes`, `create`/`created`, `delete`/`deleted`, `deploy`/`deploys`, `message`/`messages`, `moved`/`moves`, `project`/`projects`, `record`/`records`, `remove`/`removes`, `result`/`results` and `whole`/`whose`.

## The questions asked

**The three landings.** The split is sound. Landing 1 changes no verdict, except by finding 5's slot. Landing 2 waits for `022af`, which already makes `faultsOf` and `attachment()` read the last `faults.json` (`022af` decision 6). Landing 2 needs that. Landing 0 is safe, but it costs a whole landing for one diagnostic. I would fold it into landing 1 (finding 7).

**Can landing 2 let a Kuiper fault pass?** Yes, by one path the specification does not close (finding 1). The panel shows speech seconds after VoiceOver queues it. So a phrase queued before the action can be captioned after `startMs`. The opening-caption test only catches what is on the panel at `startMs`. S9 and T3 have this shape today. The rest holds:
- Only L1, F1, O1 and B1 are holdable. A call with any other fault throws at once (decision 11). That is right. L2's and L3's follow-on X0s make every L1-plus-L3 call throw, so the status tests are untouched, as the specification says.
- "Differs from the window's first caption" is decided by OCR text alone (decision 8, condition 3). A misread of the opening caption can therefore make a resolution (finding 2).
- An unread opening caption, no opening caption, `notRead`, a bound, the budget, another display, a derived window: each keeps the fault. That is right as written, and criterion 2.5 checks it.
- B1's order leaves `then`'s caption unconstrained (finding 3).
- The fixture order works with `022af`'s readers. Playwright tears a fixture down before its dependencies, so `ledger` sees the recording's verdict. Criterion 2.6 proves it by mutation, which only means something once `faultsOf` reads the last `faults.json`. Today it reads the first (finding 10).

**The OCR tolerance.** It can make one text hold another. The guard in criterion 1.4 checks the wrong set of texts (finding 4).

**The dependency question (§4.6).** Vision, `clang` and the helper are not dependencies in §4.6's sense. §4.6 is about a registry item's libraries and services, and none ships to an app. They are inputs to the test job, like VoiceOver, macOS and `osascript`. The runner image moves them all together. §4.5 cannot pin any of them through `bun.lock`. So the right bar is a record, not a pin. The record is missing a few fields (finding 11).

**The deadline.** 39.3 of 40 minutes is not a margin. The two runs of the same commit differ by 3 minutes (finding 6). The job's 45 minutes include the set-up, so the test step's 40 minutes are tight already. A wall-clock bound fixes it.

**Evidence retention.** 14 days is enough for `022af`. A reader line copies its frames into its memo folder (`022af` decision 3). Landing 1 makes the frames, so the copy is mechanical. Two dates need care (finding 12).

**The replay and the push run.** Both can be counted, and both are seen failing first. I re-read `captions.txt` for the eight cases against decision 8. `judge.py` did not apply condition 3. Even so, the four still resolve and the four still stay:
- P2 VO chr r0: opening "You are currently on a main…"; "Page 12, current page…" at 0.67 s.
- The composer VO wk r0: opening "Estimate pi"; "Message Enter to send…" at 0.43 s.
- P3 VO wk r0: opening "You are currently on a main…"; "Previous page, button" at 0.30 s.
- S8 VO wk r0: "Route" at 0.60 s, before "Success: Project created." at 1.03 s.
- The skip link, S3 and the spinner have no caption holding their text. S8 VO chr is an X0.

Finding 1's fix must keep these four. It does, by my reading, but the builder confirms it.

**Anything for the owner.** None. Which faults are the harness's, and how the speech suite reads VoiceOver, are screen-reader questions. They are the design lead's (roadmap §6 Q12). The dispatches are an agent's (§6 Q9, Q12).

## Acceptance criteria against evidence

1. **0.1** panelText unit — countable; fails first (no export). READ.
2. **0.2** the dispatch — countable per shard. The verdict's "decision 7's match" is applied by hand, since landing 1 builds it (finding 7). READ.
3. **1.1** the band — countable; synthetic. READ.
4. **1.2** the PNG writer — countable; skipped without the binary, as `022as`'s case. READ.
5. **1.3** the helper on crops — countable. The crops' source expires on 2026-12-19 (finding 12). READ.
6. **1.4** matching — countable, but the guard checks the wrong set and misses most judged texts (finding 4). READ, EXECUTED (the 12 pairs).
7. **1.5** the window — countable; P2's equality is element by element. READ.
8. **1.6** the attempt — countable, but "the slot's sum under `ATTEMPT_MS`" leaves out the compile (finding 5). READ.
9. **1.7** the marks — countable. READ.
10. **1.8** the replay as marks — countable: four marked, four not. READ, and re-read against decision 8 above.
11. **1.9** workflow — countable. READ.
12. **1.10** local gates — countable. READ.
13. **1.11** first push run — countable. "Every shard inside 40 minutes" has no bound behind it (finding 6). READ.
14. **1.12** recall — a recorded measure, not a pass mark; right as worded. READ.
15. **2.1** holding — countable. Its "DOM fact beside them" case cannot arise in a real run (finding 8). READ.
16. **2.2** the replay — countable; fails first (all eight fault). READ.
17. **2.3** the opening caption — countable, but it has no carry-over case (finding 1), no misread-opening case (finding 2), and no `then`-only-in-the-opening case (finding 3). READ.
18. **2.4** never held — countable. READ.
19. **2.5** fail-safe — countable. READ.
20. **2.6** the order — countable. It is only a real proof with `022af`'s last-attachment readers (finding 10). READ.
21. **2.7** `standing()` — countable. READ.
22. **2.8** local gates — countable. READ.
23. **2.9** the push run — countable: 6 cells pass, 9 still fail. Seen failing in the previous run. READ.
24. **2.10** the frames read by a second reader — countable; one disagreement holds the landing. READ.
25. **3.1** scorecard — READ.

## Findings, most severe first

1. **High. Speech queued before the action can be captioned inside the window and resolve the fault** (decision 8, "A caption resolves a text"; decision 11, "Why no Kuiper fault can pass", items 1 and 2; criterion 2.3).
   - **The mechanism, EXECUTED in *the memo*.** The panel shows a phrase while VoiceOver speaks it, not when VoiceOver queues it. In 21 of 21 bounded windows the slot held a phrase 0.78 to 1.15 s before the panel showed it (§2.1). The composer's "Stopped" was queued with the text area's name and captioned 5 s later. So a phrase queued in the last seconds before `startMs` can be first captioned after it.
   - **The captions show such phrases in windows.** P3 VO wk r0 and r1 caption "Next page, button, Run pages, navigation" at 0.17 s and 0.30 s (`captions.txt:534`, `:545`). P2 VO chr r2 captions "Next page, button, Invoice pages, navigation" at 0.67 s (`:206`). Next had focus before the action. INFERRED: these are either a late pre-action phrase or a re-announcement of the control just pressed. Either way, they are not the output the rule judges. Note that they carry a container's name.
   - **Condition 3 does not catch this.** It compares with the one caption on the panel at `startMs`. A queued phrase is not on the panel yet.
   - **Failure, S9** (`toast.sr.ts:192–209`). Just before the window, the test focuses the alert dialog's own "Delete project" button (`:202–205`). The trigger has the same name, and B1's `first` is "Delete project" (`:208`). Suppose Kuiper breaks the focus return, so focus never reaches the trigger. The log holds the toast but not "Delete project", so B1 faults. L1 holds, so the call is B1 alone, and B1 is held. The dialog button's "Delete project, button", queued before `startMs`, is captioned at about 0.3 s. That is before the toast's caption. Decision 8 resolves B1, and the test passes on a Kuiper fault.
   - **Failure, T3** (`tag.sr.ts:52–63`). Tag removes are pressed before the window, inside the list named "Filters". F1's text is "Filters". VoiceOver names a container as focus enters it, as the pagination captions show. A carried-over "…, Filters, list 3 items" caption would resolve F1 even if removing the last tag left focus nowhere.
   - **Why it matters here.** The log has a like weakness through its stale phrases (*the memo* §2.2, S1 and S2). But decision 11 claims more than the log gives: positive evidence of new output in the window. Landing 2 also adds a second path to a false pass.
   - **Fix.** Add to decision 8, for every holdable rule:
     - (a) At each window's start under VoiceOver, `Sr` records the accessible name of the focused element and of its named ancestors, as `readOverlay()`'s `focused` already does. It goes into `recording.json` beside the window's times. A text that any of those names holds is not resolved in that window.
     - (b) A text that any earlier caption or log phrase of the attempt holds is not resolved.
     - (c) F1 and O1 resolve only when every DOM fact the attempt recorded (`sr.dom`) holds (finding 8).
   - **Checks.** Add the S9 and T3 shapes to criterion 2.3 as cases that must not resolve. Confirm in 2.2 that the four replay cases still resolve. By my reading they do: the focused elements at start are Next page ("Invoice pages" or "Run pages"), the composer's send button and "Create project". The builder still confirms the composer's ancestors. State in decision 11 what remains: speech from before the window that no name and no earlier caption explains.

2. **Medium. A misread of the opening caption can make a resolution** (decision 7, "An unread or misread caption never passes a fault"; decision 8, condition 3; decision 11, item 4).
   - **The gap.** Condition 3 asks whether the opening caption's OCR text holds the text. Suppose the panel shows the text before the window, and a glyph flicker re-detects the same words as a new caption. That happens: "x Stopped", then "X Stopped" (`captions.txt:40`, and many more). If OCR misreads the opening (say "0pen menu": a digit, so the match must be exact) but reads the later caption well, condition 3 passes. The stale text resolves.
   - **Why the claim is wrong.** OCR errors can make a resolution, not only cost one. Moving the band past the close button cuts down flicker, but it does not end compression noise between two crops of the same words.
   - **Fix.** Decide "differs" by pixels as well as text. A caption whose band does not differ from the opening caption's band, by the 150-pixel/40-level test, resolves nothing. Identical crops then cannot read differently. Amend decision 7's sentence and decision 11, item 4. Add the case to criterion 2.3: an opening crop whose fixture OCR text is misread, and a later crop of the same pixels.

3. **Medium. B1's order does not say where `then` must be captioned** (decision 8, "For B1").
   - **The gap.** "Begins before the first caption that holds `then`" has two readings. If no caption in the window holds `then`, the order is either vacuous (resolved) or unknown (not resolved). If only the opening caption holds `then`, it is unclear whether that caption counts.
   - **Failure.** A toast spoken before the window can stay on the panel as the opening caption. The log can then hold it stale (S1), so B1's precondition is met. Suppose the title is then captioned in the window. Under the vacuous reading, B1 resolves an order fault: the toast came before the title, which is exactly what B1 forbids.
   - **Fix.** B1 resolves only when (i) a caption in the window holds `then` by conditions 1 to 3, as `first` must; (ii) the caption resolving `first` begins before the first such caption; and (iii) no caption from the opening caption up to `first`'s caption holds `then`. Add both shapes to criterion 2.3.

4. **Medium. The one-edit guard checks the wrong set, and misses most judged texts** (decision 7, step 4 and "Why not looser"; criterion 1.4).
   - **The wrong set.** The risk is a judged text matching something else VoiceOver says in the window: a role or state word, a nearby control's name, a plural. The guard only compares judged texts with each other.
   - **It misses most texts.** It reads only string literals passed to the four rules, "as `sr-static.test.ts` reads its keys". Most judged texts are constants (`TITLE`, `NAME`, `ERRORS`, `HEADING`, `FIRST_LINK`) or values found at run time (S8's `page.title()`, the error summary's `link.field`).
   - **Real neighbours, EXECUTED.** The suite's literals hold 12 one-edit pairs that are different words: `message`/`messages`, `project`/`projects`, `delete`/`deleted`, `create`/`created`, `result`/`results`, `button`/`buttons`, `closed`/`closes`. F1 "Message" would hold a caption reading "Messages, heading". L1 "Loading projects" would hold "Loading project". F1 "Filters" would hold "Filter".
   - **Fix.** Narrow the edit. It may not touch a word's last letter: no inserted, removed or changed final letter. The memo's misreads all survive: "problern" by the fold, "Contral" in the middle, "tentry" at the start. Plurals and tenses ("-s", "-d") stay exact.
   - **Guard.** (a) Collect the texts from a dry run. `Sr` records every text handed to L1, F1, O1 and B1, which catches constants and run-time values. (b) Run the matcher over *the memo*'s 748 captions and landing 1's first push run. List every holding that only the tolerance makes. Each must be read by eye as a misread of that very text. Add the neighbour pairs above to criterion 1.4 as "no match".

5. **Medium. The slot's sum leaves out the compile, so landing 1 can change a verdict** (decision 3, "Compiled once per shard … bounded at 60 s"; decision 9, "The fixture's slot … With `CAPTIONS_MS` it is 80 s"; criterion 1.6).
   - **The gap.** The compile runs "on first use", in the first kept attempt's teardown. It is bounded at 60 s and counted in the shard's budget. It is not inside `CAPTIONS_MS` (20 s, "for its decodes and its reading"). So the worst slot is 60 + 60 + 20 = 140 s, against `ATTEMPT_MS`'s 90 s (`record.ts:68–79`).
   - **Failure.** A fixture's teardown past its slot fails the test. Take a flaky test's passing retry, which is kept as `retry`. If it pays a slow compile and a slow stop, it turns failed. Landing 1 promises no verdict changes.
   - **Fix.** Compile in a workflow step before the test step, bounded by its own `timeout-minutes`. The fixture then only finds the binary, and a missing binary is `notRead`. Locally it may compile on demand outside CI. Otherwise put the compile inside `CAPTIONS_MS` and say so. Either way, criterion 1.6's sum counts every part.

6. **Medium. The deadline margin is smaller than the noise** (decision 9, "The headroom"; criteria 1.11 and 2.9).
   - **The figures.** 39.3 of 40 minutes leaves 42 s. It rests on one sample: 33 minutes unrecorded. The same commit took 30 minutes recorded, so two runs differ by at least 3 minutes.
   - **The job's limit.** The job's 45 minutes include the set-up (`matrix.yml:214–285`). `sr-setup` alone may take 30 s, or 3.5 minutes and a retry (`:238–245`), before the 40-minute test step starts. A job cancelled at 45 writes no artifact (`022l` decision 3), so a shard near 40 can lose all its evidence.
   - **Why the tripwire is not enough.** "Above 37 minutes, revisit" comes after the fact, and it arrives in landing 1's first push run.
   - **Fix.** Add a wall-clock bound. The shard state that `022av` shares records the test step's start, at the first attempt. No attempt is read once the step has run 34 minutes; `notRead` says "the shard's deadline". Add it to criterion 1.6 and to decision 9's sum. The worst case then leaves 6 minutes for the run-to-run spread and the set-up.

7. **Low. Landing 0 can ride on landing 1** (decision 1, "Why a landing, not a script run by hand").
   - **What landing 0 costs.** A build, a change review, a push run of the full matrix, a probe dispatch, a memo, and in landing 1 the code that removes it.
   - **What it buys is small.** Even "exposed" keeps most of landing 1. Decisions 6 to 8 and 10 to 13 stand, and the frames are still cut from the clip. Only the engine changes.
   - **"Exposed" brings its own risk.** It means a live process reading beside VoiceOver. Decision 2's safety argument rests on reading only after VoiceOver stops. *The memo* §4, option 3, names that competition for Apple events.
   - **A run is already due.** Criterion 1.12 already needs a probe run after landing 1, which answers the question at no extra cost.
   - **Fix.** Build `panelText()` in landing 1, as a probe-run-only field in `recording.json`, kept beside OCR. Record the answer from 1.12's probe run in Landing notes. Let "exposed" feed a later specification rather than a fork in this one.
   - If the design lead keeps landing 0, say that its verdict applies decision 7's match by hand.

8. **Low. A DOM fact is never a fault in a real run** (decision 11, "What is never held … Every DOM fact"; criterion 2.1).
   - **What the code does.** `judge()` checks `this.dom` only when dry (`sr.ts:1038–1040`). Under VoiceOver, `sr.focused()` and `sr.fact()` record a fact and fail nothing. So "a call with … DOM fact beside them throws at once" describes a case that cannot happen.
   - **Fix.** Reword it. Use the recorded facts as finding 1's condition (c): a resolution needs every fact the attempt recorded to hold. P2, P3, the composer and T3 already record the focus target, so for F1 the DOM then proves Kuiper's half. The caption proves VoiceOver's.

9. **Low. Caption time and the recording's budget** (decision 9; `record.ts:814–857`).
    - **The gap.** `finishAttempt` adds the keep's time to `overheadMs` in a `finally`. If the reading sits inside that block, its time counts twice: in `captionsMs`, and in the recording's 180 s budget. The recording breaker would then trip sooner and lose clips.
    - **Fix.** Say that reading time counts in `captionsMs` only, and time the keep before the reading. Add the case to criterion 1.6.

10. **Low. Landing 2 rests on `022af`'s last-attachment readers. Say so, and say what landing 1 does before them** (decision 11, "The order"; criteria 1.7 and 2.6).
    - **Today.** `faultsOf` (`tests/ledger.ts:150`) and `report.ts`'s `attachment()` (`:161`) return the first `faults.json`. `022af` decision 6 changes both to the last. Without that, 2.6's mutation proves nothing, since the ledger would read the pending copy whatever the order.
    - **Landing 1's marks.** They read `attachment()`. If landing 1 builds before `022af`, a test whose first `judge()` call passed reads "[]" and gets no mark.
    - **Fix.** Name the dependency in landing 2's Design. Either landing 1's `captureMarks` reads the last attachment itself, or 1.7 accepts the miss and says so.

11. **Low. The engine's record is short of what evidence needs** (decisions 3 and 4; the `captions.json` example).
    - **Add these fields.** The runner image (`ImageOS`, `ImageVersion`), `clang --version`, the SDK version (`xcrun --show-sdk-version`), and the compiled binary's SHA-256 beside the source's.
    - **Revision 3.** The helper must exit with an error when `VNRecognizeTextRequestRevision3` is not among `supportedRevisions`, never fall back. It must also report the revision the request ran with, after `performRequests`. That error is `notRead`.
    - With these, a reading can be traced to its toolchain, which is as pinned as a runner-image input can be.

12. **Low. Two dates on the evidence** (decision 12; criterion 1.3).
    - **The crops.** Push run 47485634546's artifacts expire on 2026-12-19. Cut 1.3's band crops into `tests/fixtures/sr/captions/` now, with the spec's review, rather than when landing 1 is built. The fallback ("the latest push run's clips of the same tests") holds only while those tests still fail. Landing 2 ends that.
    - **The second reader.** Criterion 2.10's reader must read within 14 days of the run. Say so, or have the run memo copy the resolutions' frames.

13. **Low. Record the rule this changes, and its keep-and-read order** (Kind line; decisions 10 and 11).
    - **The rule.** Landing 2 changes `022q` decision 7 (VoiceOver is judged from the log alone). Say in landing 2's Landing notes, and as a pointer in the roadmap row, that `022q` decision 7 is amended. A later reader of `022q` will then find it.
    - **The budget's order.** In landing 2, let later attempts' held windows go before earlier attempts' unheld kept windows once less than one `CAPTIONS_MS` is left in the budget. Otherwise marks for failed attempts can use up the budget that a held fault needs.

## Constitution checks

- §4.1 source, not a package: test harness only; nothing reaches an app. Holds.
- §4.3 tokens: no colour or size. Holds.
- §4.4 accessible and proven: a resolved fault is not a reader's fault ledgered. It is the same check read through a second record of VoiceOver's output, and `022af` decision 3 names the harness as Kuiper's. That is within §4.4, provided resolution never passes a Kuiper fault. Finding 1 stands against that until fixed.
- §4.5 inputs pinned: no package is added and `bun.lock` does not change. Vision and `clang` come with the runner image, as VoiceOver does. They need recording (finding 11), not pinning.
- §4.6 dependencies named: not engaged. No registry item gains a library or service. The specification names its tools anyway (decision 4).
- §6 never: no push or tag beyond the standing ask. The dispatches are an agent's (roadmap §6 Q9, Q12).

## Verdict

Approve with changes. Not fit to build yet: finding 1 (High) and findings 2 to 6 (Medium) stand. Each is a change to the specification's text and criteria. Landing 1 can build once findings 4, 5 and 6 are fixed. Landing 2 needs findings 1 to 3 as well, and `022af`. No owner question arises.

## Disposition
