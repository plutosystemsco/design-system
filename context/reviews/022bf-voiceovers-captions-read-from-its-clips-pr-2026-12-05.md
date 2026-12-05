# Review of 022bf — VoiceOver's captions read from its clips (landing 1, the built change)

- **Date:** 2026-12-05
- **Status:** in review; lands with fixes (0 High, 1 Medium, 8 Low)
- **Reviewer:** a reviewer; not the author. I wrote the specification's review ([`022bf-…-spec-2026-12-05.md`](./022bf-voiceovers-captions-read-from-its-clips-spec-2026-12-05.md)). I wrote neither the specification nor this code.
- **Reviewed:** branch `worktree-agent-adf943b10dd2a710b`, `1a061c6..31177cf`:
  - `0ac90e7`: presence faults carry their text and window; P2 uses `sr.without`;
  - `6b17cfe`: `ocr.m`, `ocr-build.ts`, `captions.ts`, `captions-match.ts`, the `record.ts` and `fixtures.ts` changes, `panelText()`/`readPanel()`, the 17 crops;
  - `2c0946c`: the summary's marks;
  - `76b77d1`: the workflow;
  - `31177cf`: notes and the roadmap row.

  I read them against the specification as revised (`32814cb`), its Review response, the builder's twelve rulings, and my spec review's findings.
- **Re-ran:** macOS 26.5.2 on an M1 Pro, Bun 1.4.4, Playwright 1.64.1, on `31177cf`. Nothing in the worktree was written but this file. `git status` was clean after every step.
  - `bun run check`: 2469 files, 0 errors, 0 warnings, exit 0.
  - `bun run lint`: all files use Prettier's style, exit 0.
  - `bun test ./tests/unit`: **2426 pass, 0 fail**, 80 files, 82 s, exit 0. No file timed out at 5 s. The three 1.3 cases ran, not skipped: 3 pass.
  - `bun scripts/site/release-check.ts --before-ci`: exit 0. Its four CI-only checks were skipped, as usual.
  - `bun tests/sr/ocr-build.ts`: exit 0 in 1.0 s. The binary's SHA-256 is `b5790a63…`, the builder's, so the build is reproducible. The source's is `94d4cb70…`. `clang` reports Apple clang 17.0.0 (clang-1700.6.4.2), the SDK 26.2, revisions 1, 2 and 3, default 3. `image` is `null` here; CI sets `ImageOS` and `ImageVersion`.
  - The helper with `SR_OCR_WITHOUT_REVISION=3`: `--check` and a frame read each exit 3, naming `VNRecognizeTextRequestRevision3`.
  - `SR_DRY=1 bun run test:sr` (`E2E_PREBUILT=1`, JSON reporter), `SR_RECORD` unset: Chromium **88 passed** (1.1 min), WebKit **88 passed** (1.5 min). No `captions.json` and no `recording.json`.
  - **The pattern recording, WebKit** (`SR_DRY=1 SR_RECORD=all SR_RECORD_SOURCE=pattern`): **88 passed** (2.4 min).
    - 88 `kept (all)`, 88 `recording.json` and 88 `captions.json`, every `notRead` null.
    - 528 captions, 41.9 s of reading in all; the shard's tally ended at 42.0 of 120 s.
    - Each `engine` records revision 3, macOS, `clang`, the SDK and both hashes.
    - No duplicate window name in any `recording.json`.
  - **No verdict changes (EXECUTED, my own script):**
    - Unset WebKit run against pattern run, test by test: the status, every attempt's status and every `faults.json` body are byte-identical, 88 of 88. 87 of the 88 `faults.json`s are non-empty (the dry X0s with their `text`), so the comparison has content.
    - **The replay:** I retagged the pattern run's report as VoiceOver's and read it through `report.ts` twice, with its 88 `captions.json` attachments and with them stripped. The per-configuration table is identical. `srLogs` is identical but for its `captions` field.
    - Both readings give 0 marks and 0 "not read" lines. Every test passed, so this proves the table and the logs, not the marks.
  - **Listing under Node** (`bunx playwright test --config playwright.sr.config.ts --list`): "Total: 264 tests in 32 files", exit 0, both without `MUTATE` and with `MUTATE=true`.
  - `bun run build`: exit 0. `git status` clean after.
  - `bun run test:smoke` after the build: **151 pass, 7 fail** of 158, 10 files, 407 s. The 7 are exactly `022bi`'s: `code-add` test 9 in apps A and B, `compositions-add` test 6 in both apps, and `site-add`'s three. `git status` was clean after.
  - **The trial merge** of `release/0.13.0` at `3472cf1`, in a scratch clone: no conflict (`tests/sr/pagination.sr.ts` keeps `sr.without`). `bun install --frozen-lockfile`: exit 0. `bun run check`: 2470 files, 0 errors, exit 0. `bun test ./tests/unit`: **2426 pass, 0 fail**, 80 files, exit 0. The merge brings `019h`'s `F1(after, "Error summary")`, which `judged.json` lacks, and the guard still passes (Low 5).
  - **The scorecard** (`bun scripts/bench/kuiper.ts`, the working tree against `--rev 1a061c6`): no row moves, but the timestamp and the revision. 99 specifications, 114 reviews (115 with this one). Landing 1 adds no specification file.
  - **The focus names on the built pages** (Chromium, `focusNamesIn` imported from this tree, each test's setup replayed; a scratch script):
    - the composer's send button while streaming → `["Stop response"]`;
    - P2 → `["Next page", "Invoice pages"]`;
    - S8 → `["Create project"]`;
    - S9 → `["Delete project", "Delete pluto-sandbox?"]`;
    - T3 → `["Remove Writing", "Filters"]`.

    The replay fixture's hand-entered names agree. S9's and T3's carry-overs are blocked by condition 6, as decision 8 says.
  - **Mutations**, in a scratch copy (`git archive` of `31177cf`, restored after each). Each removed one safety condition. The check run was `report.test.ts`, `sr-captions.test.ts` and `sr-harness.test.ts` (104 tests), and `sr-record.test.ts` for the `record.ts` cases.

    | Mutation | Fails |
    |---|---|
    | the last-letter rule (`wordsMatch`) | 3 |
    | `record.ts`: no 34-minute deadline / no reserve for held windows | 2 / 3 |
    | `sr.ts`: focus names read under NVDA too / no `dom` on faults | 1 / 2 |
    | `resolves()`: the opening's text check; the unread opening; focus names; focus names `null`; no DOM fact; a failing DOM fact; `sameAs`; earlier captions; earlier log phrases; B1's order; B1's "nothing holds `then` before `first`"; B1's `then` resolving; the window's bounds | **0 each** (Medium 1) |

## Acceptance criteria against evidence

1. **1.1, the band.** Met. EXECUTED: unit, including `sameAs` across windows.
2. **1.2, the PNG writer.** Met. EXECUTED: unit, with ffmpeg's binary present.
3. **1.3, the helper.** Met on macOS. EXECUTED:
   - 3 pass;
   - 17 of 17 crops hold their words at x 135, the empty panel reads nothing, and no text starts with a glyph;
   - the revision-3 switch fails as specified;
   - `ocr.json` has every field of decision 4 (`image` is null off CI).
4. **1.4, matching and the guard.** Met. EXECUTED: unit; the last-letter mutation fails 3 tests.
   - The guard reads 65 dry-run texts, constants and run-time values (`page.title()`'s "Route") included, and 810 captions, with three listed holdings.
   - The narrow reading of its last clause is sound (ruling 8).
   - `judged.json` goes stale on merge (Low 5).
5. **1.5, the window.** Met. EXECUTED: unit (8 new); two harness mutations fail it.
6. **1.6, the attempt.** Met. EXECUTED: unit, with every `notRead` reason, the shared state across a worker restart, the reserve, `captionsMs` apart from `overheadMs`, and the 80 s sum with no compile. The deadline and reserve mutations fail it. The slot's comment is stale (Low 4).
7. **1.7, the marks.** Met as worded. EXECUTED: unit, including the last `faults.json` when the first is `[]`, and NVDA never marked. But decision 8's conditions are not checked (Medium 1).
8. **1.8, the replay as marks.** Met: exactly the four are marked. EXECUTED: unit. Its four negatives fail on "no caption holds" or an X0, so none of them exercises conditions 3 to 7 (Medium 1).
9. **1.9, the workflow.** Met. EXECUTED: unit. READ:
   - the step comes before the test step, with `timeout-minutes: 2` and `continue-on-error: true`;
   - the step runs a fixed command with no `${{ }}` expression, so there is no injection path;
   - the two upload changes are static paths.
10. **1.10, local gates.** Met; see Re-ran. The specification's "87" is 88 today (ruling 11).
11. **1.11, the first push run.** Not yet; CI only. Add the focus-name timing to what it watches (Low 6).
12. **1.12, the first probe run.** Not yet; CI only.
13. **1.13, `panelText`.** Met. EXECUTED: unit (6 new).
14. **3.1, the scorecard.** Re-run: no movement, as expected for a change to the speech harness.

**Seen failing first.** The builder records load failures (modules or exports missing) for 1.1 to 1.8 and 1.13. For 1.9, two failures. Those cannot be re-seen from history, since each test landed with its code. I checked by mutation instead (table above). Every guarantee of `record.ts`, `sr.ts` and the matcher fails a test when broken. Decision 8's conditions do not.

## Findings, most severe first

1. **Medium. Decision 8's safety conditions are built but no test checks them** (`tests/sr/captions-match.ts:221–314`, `resolves()`; criteria 1.7 and 1.8; the specification's criterion 2.3).
   - **What is untested.** The code meets each condition in my spec review:
     - High 1: focus names (`:273`, `:234`), earlier captions (`:264`), earlier log phrases (`:271`) and DOM facts (`:235–240`);
     - Medium 2: `sameAs` (`:277`);
     - Medium 3: `then` must resolve (`:290–291`), the order (`:305`), and nothing holding `then` before `first` (`:307–312`).

     But removing any one of these, or the opening-caption checks, or the window's bounds, fails no test (EXECUTED: 13 mutations, 0 failures each).
   - **Why the replay does not catch it.** Its four negative cases fail on "no caption holds the text" or on an X0. None of them reaches these conditions.
   - **Why it matters now.** Landing 1's marks run on `resolves()` (decision 10). Criterion 1.11's "what landing 2 would resolve" is read from those marks. Landing 2 then inherits the function unproven.
   - **Fix.** Bring criterion 2.3's cases into landing 1 now; they need only `resolves()`, which exists. Each case is a `CaptionWindow` fixture and a fault:
     - the opening holds X, though a later caption holds it too;
     - no opening caption; an unread opening; focus names `null`;
     - a caption before `startMs` or after `endMs`;
     - the misread opening, then a later caption of the same pixels (`sameAs` set);
     - an earlier window's caption or log phrase holding X;
     - S9's and T3's shapes, with the focus names this review read from the built pages (above);
     - F1 with no DOM fact, and with one failing;
     - B1 with `then` only in the opening, `then` not captioned, and `then` before `first`.

     See each fail under its mutation. Landing 2's 2.3 then only adds the holding path.

2. **Low. B1's last clause skips unread captions** (`captions-match.ts:311`, `!unread(c) &&`). Ruling 5 makes an unread earlier caption block a resolution, because its text is unknown. Clause 3 instead ignores an unread caption between the opening and `first`'s caption, so a `then` said before `first` but not read would go unseen. The toaster writes its polite text again after 1000 ms (*the memo* §2.1), so a second toast caption, with other pixels, can resolve `then` after `first`. Fix: an unread caption in `upTo` returns "then may be captioned before first (unread)".

3. **Low. Focus names leave out some of what VoiceOver says on focus** (`tests/sr/sr.ts:426–460`).
   - **What is read.** The element's name, and the names of ancestors named by `aria-label` or `aria-labelledby`.
   - **What is not.**
     - The focused element's description (`aria-describedby`). VoiceOver speaks it after the name, so it is just as likely to be captioned late.
     - Group names that come from markup, not ARIA: a `fieldset`'s `legend`, a wrapping `<label>`, a `title`.
   - **Why it matters.** Each gap only lets a carry-over through. It never blocks a real resolution. No judged text has this shape today.
   - **Fix.** Add the description text and those names to `focusNamesIn`, or say in decision 8's "What remains" that they are not read.

4. **Low. The slot's comment is stale, and leftovers now fit fewer** (`tests/sr/record.ts:92–95`). "Each further leftover adds 5 s, so six fit" was true at 60 s.
   - **The sum now.** With `CAPTIONS_MS` it is 80 s. One further leftover (85 s) stays under `ATTEMPT_MS`. Two reach 90.
   - **Failure.** A fixture that times out fails its test. A shard that inherits three or more dead workers' ffmpegs, and pays every worst case, would turn a passing retry failed.
   - **Fix.** Correct the comment. Make the 1.6 sum test count the leftovers it allows. Or cap the reading at what the slot has left after the leftovers were killed.

5. **Low. `judged.json` has no freshness check, and the release branch already outdates it** (`tests/fixtures/sr/captions/judged.json`; `scripts/ci/judged-texts.ts`).
   - **Evidence.** `3472cf1` adds `F1(after, "Error summary")` (`019h`, `error-summary.sr.ts`). The trial merge passes the guard without it, since the fixture is only re-made by hand.
   - **Fix.** Re-make `judged.json` in the merge. Add a check that fails when it is stale. For example, a unit test that collects every string literal or `const` passed to `L1`/`F1`/`O1`/`B1` in `tests/sr/*.sr.ts` and asserts each is in `judged.json`. Or have the dry run's CI job regenerate it and diff.

6. **Low. The focus-name read changes real-run timing, which no local proof covers** (`tests/sr/sr.ts:831–842`).
   - **What changes.** Under VoiceOver with a recording, which on push runs is every attempt, each window now starts after one `page.evaluate`. That is a few milliseconds, bounded at 2 s.
   - **Why the proofs miss it.** The read is off when dry, so the dry and pattern runs cannot show its effect on what VoiceOver logs.
   - **Fix.** INFERRED negligible. Name it in criterion 1.11(e) as the one real-run change, so the band-of-two comparison is read with it in mind.

7. **Low. A probe run's panel read can outlive its 5 s bound inside System Events** (`tests/sr/record.ts`, `PANEL_SCRIPT`, `readPanel`). Killing `osascript` does not cancel System Events' walk of VoiceOver's `entire contents`. A slow walk can therefore overlap the next probe attempt. Probe runs judge nothing, but they are research evidence. Fix: record the read's duration beside `atMs`, so the probe memo can see any overlap. Or walk only the panel's window's static texts.

8. **Low. One unreadable frame discards the attempt's whole reading** (`tests/sr/ocr.m:62–79`). An image that will not load, or a failed request, exits 2, and `readOcr` then marks the whole attempt `notRead`. This fails safe but costs every other frame. Fix: print `<path>\t3\t` with an error to stderr for that frame, and go on, so it alone reads as unread.

9. **Low. The printed revision is the one the helper set** (`ocr.m:94`). After `performRequests` it is the same value, so "the revision each request ran with" (decision 3) holds by construction, not by observation. It cannot be otherwise: an unsupported revision fails the request, and that exits 2. Fix: say so in decision 3.

## The builder's rulings

All twelve are sound.
- **1, the band's edge at x 135.** The crops confirm it: no glyph at 135, and "centry" now reads "entry".
- **2, U+001F and `joinLines` in one place.** It keeps the reader and the guard on one rule.
- **3, `dom` on each fault.** Correct while `faults.json` is a list. Landing 2 should keep the per-call copy.
- **4, `leadIn`.** Needed for condition 5.
- **5, unread earlier captions block, and `without` only on condition 2.** Both can only cost a resolution. Finding 2 asks B1's last clause to follow the same rule.
- **6, the two extra reasons.** Accurate.
- **7, the kept helper on a missing revision 3.** It gives each attempt the true reason.
- **8, the narrow last clause.** It is what the guard is for: the words the tolerance matched must not be a different judged text.
- **9, the step's start at the first attempt.** INFERRED seconds early, inside the 6 minutes left.
- **10 to 12.** Fine.

## Constitution checks

- §4.1 source, not a package: test harness and CI only; nothing reaches an app. Holds.
- §4.3 tokens: no colour or size. Holds.
- §4.4 accessible and proven: no verdict changes (EXECUTED above). The marks are records.
- §4.5 inputs pinned: `package.json` and `bun.lock` are unchanged.
  - Vision, `clang` and the SDK are runner inputs, recorded in `ocr.json` and in each `captions.json`.
  - The build is reproducible: the same binary hash as the builder's.
  - `ffmpeg-static`'s binary is still hash-checked.
- §4.6 dependencies: not engaged; nothing ships to an app.
- §6 never: nothing pushed or tagged.

## Verdict

Lands with fixes. Medium 1 stands, and it is tests only: bring criterion 2.3's cases for `resolves()` into landing 1 and see each fail under its mutation before the push. The eight Lows are write-ins. Landing 1 changes no verdict: the dry and pattern runs agree byte for byte, and the report reads the same with and without captions.

## Disposition
