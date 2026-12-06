# Review of 022br — A mismatch in any attempt is red

- **Date:** 2026-12-06
- **Status:** in review; lands (0 High, 0 Medium, 3 Low)
- **Reviewer:** a reviewer; not the author. I wrote neither `022br`'s specification nor its change, nor `022bj`'s fixes.
- **Reviewed:** `1c407db` (`022br`: `scripts/ci/report.ts`, `tests/unit/report.test.ts`, `tests/ledger.ts`'s header, `022af`'s Landing notes, the roadmap row) on `worktree-agent-a635769da3c240b14`, against [`022bj`'s change review](./022bj-a-reader-line-for-voiceover-with-chromes-message-double-pr-2026-12-06.md), High 1 and Medium 3, and `022af` (decisions 6, 9, 10; criterion 11). Also `c672844`, `022bj`'s fix round, for whether each of that review's findings is answered.
- **Re-ran** (macOS 26.5.2, Bun 1.4.4, Playwright 1.64.1, a machine shared with other agents), on the clean tree:
  - `bun run check` → 2,506 files, 0 errors, 0 warnings, exit 0. `bun run lint` → clean, exit 0.
  - `bun run test:unit` → **2,680 pass, 0 fail** of 2,680, 86 files, exit 0. No case timed out, so none needed `--timeout 30000`.
  - `bun test tests/unit/report.test.ts tests/unit/release-check.test.ts` → 43 pass, 0 fail.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0, the four "skipped (--before-ci)" lines.
  - `SR_DRY=1 bun run test:sr --project=chromium` → **90 of 90** passed (1.6 min), exit 0.
  - The real-Playwright case and its mutation, below ("The retry case, reproduced").

## The retry case, reproduced (EXECUTED)

`error-summary.sr.ts`'s insertion test, its file and title unchanged, with `screenReader` replaced by a scripted fake (a `test.extend` override in the file; `SR_READER=voiceover`, `--project=chromium`, `--retries=2`, the file restored by `git checkout` after). The fake says the summary in the `after` window: on a "lose" attempt, the title and the first two messages each twice, the third not at all; otherwise the title once and each message twice. Each report was run through `report.ts` from a scratch folder holding `matrix-report/report.json`, as the `report` job does.

| Case | Playwright | Attempts (`results[i].annotations`) | Test-level mismatch | `report.ts` | `ledgered.json` | Summary |
|---|---|---|---|---|---|---|
| A. lose on attempt 1, clean after | exit 0, `expected`, 2 attempts | 1 mismatch, 2 clean | no | **exit 1**, "ledger-mismatch (1): … L1 ("Choose who can see the project" was not spoken whole)" | `unexpected`, `passed: 0` | `\| voiceover-chromium \| 0 \| 1 \| 0 \| 0 \| 0 \| 0 \|`, "**did not fail as its line says**" |
| A, through CI's path: `--reporter=blob`, then `playwright merge-reports` with the merge config's JSON reporter | — | the same | no | **exit 1**, the same line | `unexpected` | the same |
| B. lose on attempts 1 and 2, clean on 3 | exit 0, `expected`, 3 attempts | 1 and 2 mismatch, 3 clean | no | **exit 1** | `unexpected` | "**did not fail as its line says**" |
| C. every attempt held | exit 0, `expected`, 1 attempt | clean | no | exit 0 | `expected` | "failed as its line says", the reader's own column 1 |

The release check's `due()`, fed each `ledgered.json` with the ledger's insertion line (`tests/fault-ledger.ts`): A, A merged and B → "its test did not fail as its line says in run … (unexpected)"; C → no reason. So the tag refuses A and B and allows C.

**Mutation.** `mismatchOf` cut back to the test-level annotations only (`r.annotations.find(…)`, the `?? r.results…` branch removed): `report.test.ts` → **11 pass, 1 fail**, the new case, `Expected: "unexpected"`, `Received: "expected"`. `report.ts` on case A's merged report → **exit 0**, `ledgered.json` `"outcome": "expected"`, the summary "failed as its line says". That is the defect `022bj`'s review found. Restored by copying the saved file back; `git status` clean.

**CI's path is the merge, and it keeps each attempt's annotations** (EXECUTED above, READ here). The builder's case fed the JSON reporter's output straight to `report.ts`; CI feeds `merge-reports`' (`matrix.yml:428–431`). Playwright 1.64.1's blob writer puts each result's annotations in its `onTestEnd` event (`lib/runner/index.js:3003–3010`), and the receiver sets them on the result (`:225–230`), which the JSON reporter writes (`:4049`).

## Every ledger decision reads every attempt (READ, grep of `annotations`, `results`, `outcome`, `status`)

- `scripts/ci/report.ts`. The per-configuration counts (`:213`), the Kuiper's and reader's own columns (`:216–218`), the flaky list (`:228`), "failed as its line says" (`:235–238`), `ledgered()`'s `outcome` (`:294`) and `mismatches()` (`:411–415`) all read `outcomeOf` or `mismatchOf`. No ledger decision reads `r.status` or `has(r, ANNOTATION_MISMATCH)` any more.
- What still reads the test level or the last attempt, and why it is no ledger decision: `isLedgered` and `isReaderLedgered` (`:142–162`) read `ledger` and `ledger-reader`, which the ledger fixture pushes on every attempt (`tests/ledger.ts:414–425`), so the last attempt has them. `versionsOf` (`:166`) reads the last `versions`, as `022af` decision 9 says. `passedAttempts` (`:181–182`) counts every attempt. `captureMarks` (`:338`) walks every attempt and changes no verdict. `srLogs` (`:444–466`) writes the last attempt's phrases and faults, and Playwright's `status` (Low 2). On a mutation run, `verdict()` reads the last attempt (`:511–533`), but `mismatches()` has already set `ok = false` for any attempt's mismatch, so the job is still red.
- `scripts/site/release-check.ts`: `due()` reads only `ledgered.json`'s `outcome` and `passed` (`:107–135`), which `report.ts` now writes from every attempt. `flaky` is allowed only for an `intermittent` line (`:122–124`), and a flaky test with a mismatch in any attempt is now written `unexpected` (EXECUTED, below). `scripts/ci/qualify.ts` picks the run; it reads no annotation. `scripts/ci/judged-texts.ts` reads attachments only.

## Acceptance criteria against evidence

1. **Check 1, real Playwright 1.64.1 with `--retries=2`, before and after** — met, EXECUTED (case A above; "before" by the mutation, which is `7e4ddba`'s reading). I also ran it through CI's blob-and-merge path, which the builder's check did not.
2. **Check 2, `report.test.ts` "022br"** — met, EXECUTED: 2 of 2 pass; the mismatch case fails when the fix is cut back (above).
3. **"A mismatch is never erased by a retry"** — met, EXECUTED: case B, two mismatches then a clean attempt, is `unexpected`, exit 1. Not in the unit file (Low 1).
4. **"A test whose every attempt failed as its line says is `expected`, as before"** — met, EXECUTED: case C, and the unit file's clean case.
5. **An ordinary flaky test with no ledger line is unchanged** — met, EXECUTED with a scratch script over `records()`, `outcomeOf`, `ledgered()`, `mismatches()` and `summary()`: a non-ledgered `flaky` test, with and without a `results[].annotations` key, stays `flaky`, counts in the Flaky column, and is in no list. A ledgered test that passed then failed as its line says stays `flaky` (an intermittent line's case, which `due()` allows). A ledgered `flaky` test with a mismatch on attempt 1 is `unexpected` and named by `mismatches()`.
6. **`mismatches()` names the test with the mismatch's words** — met, EXECUTED: case A's line quotes attempt 1's description.
7. **The retry case joins `022af`'s criterion 11, re-run on every Playwright bump** — met, READ: `022af`'s Landing notes (dated 2026-12-06) and `tests/ledger.ts:21–25`. It names the JSON reporter's output, not the merge (Low 1).
8. **The roadmap row, a 0.13.0 tag blocker** — met, READ: `roadmap.md`'s `022br` row.
9. **`ledgered.json`'s shape is unchanged** — met, READ: `LedgeredEntry` (`report.ts:275–285`) is untouched; only `outcome`'s value moves.

## `022bj`'s review findings, against `c672844` and `1c407db`

All six are answered.

1. **High, a retry erases a mismatch** — answered by `022br` (this review: lands). The roadmap row names it a 0.13.0 tag blocker, and `022bj`'s Landing notes point to it.
2. **Medium, the lost-message account and rate** — answered. The design lead's ruling, option (a), is in `022bj`'s Landing notes ("The fix round", item 2). The spec's "The line" and the push-run paragraph, and memo §6, carry dated corrections. The rate, 1 − (19/20)⁵ ≈ 23%, is stated, with why `022bf`'s landing 2 lowers it only for capture losses.
3. **Medium, "the run is red" asserted without retries** — answered. The retry case is `022af`'s fifth criterion 11 case (`022af`'s Landing notes; `tests/ledger.ts`'s header). I reproduced it, and through CI's merge path.
4. **Low, memo §7's contingency** — answered. §7 now gives decision 5's outcome (the lines fall due and become Kuiper lines), notes a renewal could argue `voiceover` on the clip evidence, and frames the report as the two products meeting.
5. **Low, the `alert-names` frames do not show the form** — answered. `vo-chr-only1-r0-2.00s-full.png` and `vo-chr-only3-r0-2.00s-full.png` are kept. I read both: the address bar shows `alert-names.html?only=1` with one underlined link, "Alpha message one", under the caption "There is a problem • Alpha message one Alpha message one"; and `?only=3` with one button, "Charlie message three", under "There is a problem • Charlie message three". `captions.txt`, `cut.py` and `cut.txt` name them, and `captions.txt` notes why crops from different clips can be byte-identical.
6. **Low, the unit gate's load timeouts** — answered: recorded in the fix round's item 6. This review's unit run had none.

## Findings, most severe first

1. **Low: the unit file holds only the two-attempt case; the three-attempt and flaky cases are shown only by this review** (`tests/unit/report.test.ts:487–566`; `tests/ledger.ts:21–25`). The spec's "A mismatch is never erased by a retry" and "otherwise it is Playwright's status" are guarantees the unit file does not hold beyond one shape. The criterion 11 case is also written against the JSON reporter's own output, while CI's `report.json` comes from `merge-reports`; a Playwright bump that dropped result annotations from the blob would reopen the hole silently, since `mismatchOf` reads `x.annotations ?? []`.
   Failure: none today (EXECUTED, cases A to C, and the merge).
   Fix: add to `report.test.ts`'s "022br" block (a) three results, mismatches on the first two, the last clean → `unexpected`, one `mismatches()` line; (b) a non-ledgered `flaky` test → `flaky`, in the Flaky list, no mismatch; (c) a ledgered `flaky` test with a mismatch on attempt 1 → `unexpected`. In `tests/ledger.ts`'s header and `022af`'s criterion 11 note, say the retry case's report is made as CI makes it: `--reporter=blob`, then `playwright merge-reports -c playwright.merge.config.ts`, then `report.ts`.
2. **Low: `sr-logs` and `030`'s future reader still see Playwright's status** (`scripts/ci/report.ts:454`; `030`'s spec, `:263`). `srLogs()` writes `status: r.status`, so case A's `sr-logs/voiceover-chromium/error-summary.json` says `"expected"` beside a red run and a `ledgered.json` that says `unexpected`. `030`, not yet built, reads `report.json` "one record per configuration and retry", where the test-level status has the same gap.
   Failure: case A → `sr-logs` entry `status: "expected"`, `ledgered.json` `outcome: "unexpected"`. No verdict reads it today.
   Fix: `srLogs()` writes `status: outcomeOf(r)`. Add a dated pointer under `030`'s decision 5: a screen-reader record's outcome is `report.ts`'s `outcomeOf` (a mismatch in any attempt is `unexpected`), not Playwright's test status.
3. **Low: the mismatch line does not say which attempt had it** (`scripts/ci/report.ts:151–155`, `:411–415`). `mismatchOf` returns the first mismatch found, and the printed line gives no attempt number. In case B, two attempts mismatched; the summary names one, without saying which. `022bj`'s Landing notes say "each red run's attempt names the lost message"; the reader must open `results[]` to find it.
   Fix: `mismatches()` prints each attempt's mismatch with its number, e.g. "`… › title`, attempt 1: …", and the test-level one, when no attempt carries it, as now.

## Constitution checks

- §4.1 source, not a package: unchanged. No item, token or registry file moves.
- §4.3 tokens are the one source: not touched.
- §4.4 accessible and proven, as amended 2026-12-04: strengthened. A reader line now stands through a tag only on a run where every attempt of its test failed as its line says; a fault no line names, on any attempt, is red and refused by the release check.
- §4.5 and §4.6: no dependency added.
- §5: a small change, its two checks seen failing first (READ from its Landing notes; the unit one also EXECUTED here by mutation), reviewed by someone who did not write it. The scorecard: no row moves, a report change (READ; I did not re-run it).
- §6: nothing pushed. This review commits only its own file.

## Verdict

Lands: `report.ts` now finds a `ledger-mismatch` in any attempt and reports the test `unexpected` in the summary, the flaky list, the "failed as its line says" marks, `ledgered.json` and `mismatches()`, shown in real Playwright with `--retries=2` through CI's merge path, and every one of `022bj`'s six review findings is answered; the three Lows are write-ins.

## Disposition

Awaiting the builder's answers to the three Lows.
