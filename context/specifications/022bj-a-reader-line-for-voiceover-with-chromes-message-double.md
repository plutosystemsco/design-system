# 022bj — A reader line for VoiceOver with Chrome's message double

- **Status:** built 2026-12-06; its change review ([`../reviews/022bj-a-reader-line-for-voiceover-with-chromes-message-double-pr-2026-12-06.md`](../reviews/022bj-a-reader-line-for-voiceover-with-chromes-message-double-pr-2026-12-06.md)) lands it with fixes and agrees to the lines (`022af` decision 4). The fixes are built (Landing notes, "The fix round"), with [`022br`](./022br-a-mismatch-in-any-attempt-is-red.md) for its High. Awaiting the design lead's landing.
- **Date:** 2026-12-06
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: no interface change, no token, no dependency; one item's tests, the error summary's). It adds five reader lines to `tests/fault-ledger.ts` in `022af`'s shape, their memo, the mutation sets' `expected.json` as `022af` decision 8 derives them, and one unit check. No item, token, test body or site page changes. No spec review. Its check is seen failing first, and a reviewer who did not write it reviews the built change and agrees to the lines, or not.
- **Depends on:** [`022af`](./022af-a-readers-own-fault-is-ledgered.md) (landed 2026-12-06), [`019f`](./019f-an-error-summary-every-reader-reads-once.md), `022ak`.
- **Found by:** [`019f`'s run B](../research/2026-12-05-019f-run-b.md) §6 and §10; roadmap row `022bj`. Its evidence: [VoiceOver with Chrome's message double](../research/2026-12-06-voiceover-with-chromes-message-double.md), cited as *the memo*.

## The fault

Under VoiceOver with Chromium (VO chr), five speech tests fail on every attempt: each message of the error summary is said twice in a row, an L3 per message; the title is said once. They pass under VoiceOver with WebKit and under NVDA in both browsers (run B, 47540849215).

| File | Test | Messages (`says`) |
|---|---|---|
| `error-summary.sr.ts` | the insertion: … none before | "Enter a project name", "Enter the owner's email address", "Choose who can see the project" |
| `error-summary.sr.ts` | the second submit, unchanged: … | the same three |
| `settings.sr.ts` | a save with an empty name: … | "Enter your name" |
| `sign-in.sr.ts` | an empty submit: … | "Enter your email address", "Enter your password" |
| `sign-up.sr.ts` | an empty submit: … | "Enter your email address", "Enter a password" |

Each `says` is the string literal its test file judges. The constitution §4.4, as amended, lets a fault shown to be the reader's or its browser's take a line with its evidence and a review date, and not block the tag.

## The line

One `doubled()` line per test in `tests/fault-ledger.ts`: `kind: "reader"`, `where: { reader: "voiceover", browser: "chromium" }`, `culprit: "chromium"`, `expect.faults` one `{ rule: "L3", says }` per message, `versions` `{ reader: "VoiceOver (macOS 26.7.2)", browser: "156.0.8078.4", os: "26.7.2" }` (the probe run's VO chr jobs), `since` and `checked` 2026-12-06, `reviewBy` 2027-03-06, no `upstream`. `shown`: "With VoiceOver in Chrome on macOS, each message in an error summary is read twice in a row."

Nothing else passes under it. A held fault must be an L3 about one of those texts (`022af` decision 6). The title's L1, a lost message's L1 and its follow-on X0, an L2, a focus fault or a lone X0 is not held: the attempt is marked `ledger-mismatch`. With `022br`, a mismatch in any attempt makes the test unexpected and the run red, even when a retry then fails as the line says. *Corrected 2026-12-06 (the change review, Medium 2):* this paragraph first said "is thrown, and the run is red", which held only with no retries.

## Its evidence

- **First test, the markup conforms:** GOV.UK's pattern, as `019` and `019f` build it; axe 0 violations after the empty submit in all six projects (`error-summary.spec.ts:439`) and after a refused sign-in (`blocks.spec.ts:150`) (*the memo* §4).
- **Second test, one strong piece:** a `probe` with a `channel` (`022af` decision 3, as amended on 2026-12-05). `022ak`'s probe run 47527081539: page I, the summary's markup as bare HTML, under VO chr. Ten frames, cut from the run's clips at their windows' times and kept in the memo's folder, show VoiceOver's caption panel saying "There is a problem Enter a project name Enter a project name Enter the owner's email address Enter the owner's email address Choose who can see the project Choose…", on the insertion and on the second submit, r0 and r2, each different from the caption the window opened on; and, for a lone link named by its text, "There is a problem • Alpha message one Alpha message one" (*the memo* §2). Beside it, supporting only: a `pairing` entry (VO wk and both NVDA pairs read the same markup once; §3).
- **The culprit:** Chromium 156 puts a link's name in both `AXTitle` and `AXDescription`; WebKit leaves a text-named link's description empty, and the same VoiceOver reads it once there (the frames `vo-wk-*.png`). The design lead ruled the culprit `chromium` on 2026-12-05 (*the memo* §3).
- **Third test, no way around:** every link doubles at 156; plain text is dropped under NVDA with Chrome; a summary of buttons is ruled not a way around (*the memo* §5).
- **The upstream report:** drafted in *the memo* §7, for the owner to file or not (roadmap §6 Q10).

## Its review date

2027-03-06, 90 days after `checked`. Sooner if Playwright's Chromium moves from 156.0.8078.4 (a moved pin), or if any of the five passes on an attempt (`022af` decision 5).

## The check

1. **The release check's ledger rules on the new lines** (`tests/unit/release-check.test.ts`, "022bj"): the five lines from the ledger against a run's `ledgered.json` (`tests/fixtures/ledger/ledgered-022bj.json`) that shows each test "expected" under 156.0.8078.4 are allowed and printed, each with its pair, culprit, review date and memo. The same run with any one of the five "unexpected" (3 attempts passed) or "flaky" (1 passed) refuses, naming it. A run under another Chromium refuses, "a pin of its culprit moved". Seen failing first: before the lines, 4 of 4 fail.
2. **Criterion 11's real-Playwright case** (`022af`), local: `error-summary.sr.ts`'s insertion test, its file and title unchanged, with `screenReader` replaced by a scripted fake, `SR_READER=voiceover`, `--project=chromium`, then restored. The fake saying each message twice: red before the lines (L3 × 3), "expected" after (held). Saying each once: passed before, "Expected to fail, but passed" after.
3. **The line's shape** (`fault-ledger.test.ts`, as `022af` built it): every field of decision 2, the frames in the memo's folder, and `agreedIn` once the review exists.
4. **The mutation sets** (`mutations.test.ts`): each `expected.json` equals its derivation, the five cells now in `held`.

## Landing notes

Built in a lane-E worktree on `09881a9` (`release/0.13.0`), macOS 26.5.2, Bun 1.4.4, Playwright 1.64.1, 2026-12-06. No probe run was dispatched: `022ak`'s run 47527081539 still held its clips (kept until 2026-12-19), and the frames were cut from them (*the memo*, "How to read").

**The evidence used.** The `probe` route, with the caption clip as its channel (`022af` decision 3, amended 2026-12-05). Ten frames, bare `.png` names in the memo's folder, named in the lines' `channel`; twelve more beside them for context and control (the "Error summary, group" captions, the button form, VO wk). The source route (Chromium's lines) is cited in the memo as the reason for the culprit, not entered as a second strong piece, since *the 022ak memo* §4 left its acceptance to a review.

**Seen failing first (EXECUTED).**

- Check 1, before the lines: `release-check.test.ts` 27 pass, **4 fail**, all four of "022bj" (no lines to find). After: 31 of 31.
- Check 2, before the lines (no line for the test): the fake saying each message twice ran **unexpected**, exit 1, "rule faults": L3 on "Enter a project name", "Enter the owner's email address" and "Choose who can see the project", each "was read twice within phrase 1", `call: 1`: run B's shape. The fake saying each once **passed**, exit 0.
- Check 2, after: twice, **expected**, exit 0, the test failed with "a reader's own fault, held to the test's end (022af)"; annotations `ledger` ("chromium's own (022af): …"), `ledger-reader` ("chromium; review by 2027-03-06"), `versions`; the last `faults.json` holds the three L3s, each `held: true`. Once, **unexpected**, exit 1, "Expected to fail, but passed". Two more cases, beyond the check: the fake dropping the third message (L3 × 2 held, an L1 and its follow-on X0 not) ran **unexpected**, exit 1, `ledger-mismatch` "the reader line does not hold a fault: L1 ("Choose who can see the project" …)"; with `MUTATE=true MUTATION_SET=double-read`, the cell was **skipped**, "held by a reader line; unprovable here (022af)", exit 0. The test file was restored after each (`git checkout`).
- Check 3: with the lines and no memo, `fault-ledger.test.ts` failed each line three ways: no strong evidence, no memo, no `agreedIn`. With the memo and its frames, only `agreedIn` remains. With a throwaway file of the review's shape at that path (dated 2026-12-06, naming the four files, five titles and `voiceover-chromium`), 43 of 43 passed; the file was deleted at once.
- Check 4: `write-expected.ts` moved the five VO chr cells from `expected` to `held` in both sets (`main` 83 expected, `double-read` 19; 5 held each). `mutations.test.ts` 35 of 35.

**For the change review, which is the agreement.** `022af` decision 4: a reviewer who wrote neither the memo nor the lines reads the frames and says whether the evidence holds. The record must be at `context/reviews/022bj-a-reader-line-for-voiceover-with-chromes-message-double-pr-2026-12-06.md` (or the five `agreedIn`s move with it), with a `- **Date:**` on or after 2026-12-06, and must name the four files, the five titles whole and the pair `voiceover-chromium`. Until it exists, `fault-ledger.test.ts`'s "every line has its fields" fails five times, by design. The reviewer may also weigh *the memo* §3's culprit reading and §6's lost-message rate.

**The gates** (the same machine, shared with other agents):

- `bun run check`: 2,506 files, 0 errors, 0 warnings. `bun run lint`: clean.
- `bun run test:unit`: **2,677 pass, 1 fail** of 2,678, 86 files, no timeouts. The one is `fault-ledger.test.ts`'s "every line has its fields", on the five `agreedIn`s only, which the change review's record clears (above). A first run also failed `workflow.test.ts`'s fixture check, which reads every file in `tests/fixtures/ci/` as a jobs list; the `ledgered.json` fixture moved to `tests/fixtures/ledger/`, and the check passes.
- `bun scripts/site/release-check.ts --before-ci`: exit 0; no reader line past its date, so no warning.
- `SR_DRY=1 bun run test:sr --project=chromium --project=webkit`: **180 of 180** (2.5 min). A dry run's reader is "dry", so no reader line applies.
- Under Node, `bunx playwright test --config playwright.sr.config.ts --list`, with and without `MUTATE=true`: 270 tests in 32 files each.
- The scorecard, `bun scripts/bench/kuiper.ts` against `--rev 09881a9`: one count moves, specifications 121 to 122. No row moves. Row 3's (h) still waits for a run whose reader jobs are green.

**What the next push run must show.** The five tests, under VO chr, are "expected" (not failed) in the summary's "The readers' own faults: these do not block the tag (5)" list, each with culprit chromium and review date 2027-03-06, and `ledgered.json` holds five `kind: "reader"` entries, `outcome: "expected"`, `passed: 0`, `versions.browser` "156.0.8078.4". No `ledger-mismatch` on any of them. Their `voiceover (chromium, *)` shards then fail only for other tests. The mutation dispatch, the owner's, skips the five cells. *Corrected 2026-12-06* (the change review, Medium 2; the fix round below): this paragraph first said a lost message on an attempt shows `ledger-mismatch` and turns the run red. As built, a loss on attempt 1 followed by a held retry ended `expected`. With `022br` it is red.

### The fix round (2026-12-06)

The change review (`7e4ddba`): lands with fixes, 1 High, 2 Medium, 3 Low. It agrees to the five lines. Each finding, and what was done:

1. **High, a retry erases a mismatch: fixed by [`022br`](./022br-a-mismatch-in-any-attempt-is-red.md)** (`1c407db`), its own small change, a 0.13.0 tag blocker in the roadmap. `report.ts` reads `ledger-mismatch` from any attempt's annotations and writes the test `unexpected`, so the summary, `ledgered.json`, the `report` job and the release check all see it.
2. **Medium, the lost-message account and rate: answered by the design lead's ruling, and corrected.** *The design lead's ruling (2026-12-06), the review's option (a): a mismatch in any attempt is red.* With `022br`, a message lost on attempt 1 turns the run red: about one push run in four (1 − (19/20)⁵ ≈ 23%), until `022bf`'s landing 2 reads captions. That is honest, not a fault in the line: a lost message looks the same whether VoiceOver or Kuiper dropped it, and each red run's attempt names it. Landing 2 lowers the rate only where a loss was the capture's; a message VoiceOver itself did not say, as in run B, stays red. Under `test.fail()`, a clean attempt 1 is expected and nothing retries. The spec's "The line" and the push-run paragraph above, and *the memo* §6, are corrected with dated notes.

   *Corrected 2026-12-06 (`022bn`'s review, High 1; the design lead's ruling, option (a)):* landing 2 as specified does not lower this rate, where the ruling above said "until `022bf`'s landing 2 reads captions". The lost message's L3 follow-on X0 is never held (`022bf` decision 11), so the call throws as today. The rate stays about one push run in four until a change judges follow-on X0s from the captions. No row holds that change yet. Until then, re-running the failed job is the remedy for a run made red by a lost message.
3. **Medium, "the run is red" asserted without retries: fixed.** `022br`'s real-Playwright case runs `--retries=2` (attempt 1 loses a message, attempt 2 doubles cleanly) and feeds the report through `report.ts`: before, `expected` and exit 0; after, `unexpected` and exit 1. It is a fifth `022af` criterion 11 case, re-run on every Playwright bump (`022af`'s Landing notes, dated; `tests/ledger.ts`'s header).
4. **Low, memo §7's contingency: corrected** with a dated note. By `022af` decision 5, if Chromium closes the report as intended, the evidence no longer holds: the lines fall due and become Kuiper lines, which block the tag. A renewal could argue `voiceover` as culprit on the same clip evidence. When filed, the report frames the double as the two products meeting, and asks Chromium to restore "never both" for links named by their content.
5. **Low, the `alert-names` frames do not show the form: fixed.** `cut.py` keeps `vo-chr-only1-r0-2.00s-full.png` (the address `…alert-names.html?only=1` and one link) and `vo-chr-only3-r0-2.00s-full.png` (`?only=3` and one button), cut from run 47527081539's clips before they expire on 2026-12-19. `captions.txt` names them, and notes that crops byte-identical across clips are expected. Every frame re-cut with `cut.py`: 22 of 22 byte-identical to the kept ones, and the two new.
6. **Low, the unit gate's load timeouts: recorded.** The review's run on this shared machine timed out `thumbnails.test.ts`'s two "stales every example item" cases at bun's 5 s. Unrelated: this change touches no site file. Re-run alone at `--timeout 30000`, they pass (the review: 16 of 16; this round's figures below).

**The fix round's gates** (the same shared machine, after `022br` and these fixes):

- `bun run check`: 2,506 files, 0 errors, 0 warnings. `bun run lint`: clean.
- `bun run test:unit`: **2,680 pass, 0 fail** of 2,680, 86 files (the review's record in place, and `022br`'s two report cases). No case timed out this time, so none needed `--timeout 30000`.
- `bun scripts/site/release-check.ts --before-ci`: exit 0. The release check's cases, `release-check.test.ts` with `report.test.ts`: 43 of 43; the four "022bj" cases: 4 of 4.
- `SR_DRY=1 bun run test:sr --project=chromium --project=webkit`: **180 of 180** (2.8 min).
- Under Node, `bunx playwright test --config playwright.sr.config.ts --list`, with and without `MUTATE=true`: 270 tests in 32 files each.
- The scorecard: one more specification (`022br`); no row moves.
