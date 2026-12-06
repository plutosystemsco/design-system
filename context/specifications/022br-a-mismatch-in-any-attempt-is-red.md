# 022br — A mismatch in any attempt is red

- **Status:** built 2026-12-06, awaiting its change review. Lane E.
- **Date:** 2026-12-06
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: no interface change, no token, no dependency). It changes how `scripts/ci/report.ts` reads one annotation, and adds unit cases. `ledgered.json` keeps its shape; only the outcome it writes for such a test changes. No item, test body, ledger line or site page changes.
- **Depends on:** [`022af`](./022af-a-readers-own-fault-is-ledgered.md) (the ledger fixture, `report.ts`'s summary and `ledgered.json`, the release check's `due()`).
- **Found by:** [`022bj`'s change review](../reviews/022bj-a-reader-line-for-voiceover-with-chromes-message-double-pr-2026-12-06.md), High 1, and Medium 3. The design lead's ruling on its Medium 2 (2026-12-06, `022bj`'s Landing notes): option (a), a mismatch in any attempt is red. **A 0.13.0 tag blocker:** it lands before any tag's release check relies on a reader line.

## The defect

On a mismatch, the ledger fixture marks that attempt `ledger-mismatch` and sets its expected status to "passed", so the attempt is unexpected and Playwright retries it (`tests/ledger.ts`, `ledgerFixture`). A retry that then fails as its line says sets the expected status back to "failed". Playwright 1.64.1 keeps only the last attempt's expected status and test-level annotations (the review, READ: `lib/runner/index.js:5961–5963`, `:606–631`). So the test ends `expected`. Each attempt's own annotations keep the mismatch, but `report.ts` read only the test's. It printed "failed as its line says", `mismatches()` found nothing, and `ledgered.json` wrote `outcome: "expected"`. The release check's `due()` then allows the line.

So with CI's `retries: 2` (`playwright.sr.config.ts:51`), a fault no line names can pass under a reader line if a later attempt fails as the line says. A Kuiper line has the same gap, but a Kuiper line blocks the tag anyway. A reader line stands through tags. `022bj`'s five lines are the first.

## The fix

All in `scripts/ci/report.ts`.

1. A result's own `annotations` join its type, as Playwright's JSON reporter writes them.
2. `mismatchOf(r)`: the test's `ledger-mismatch`, from the test's annotations or from any attempt's.
3. `outcomeOf(r)`: the outcome the run reports. A test with a mismatch in any attempt is `unexpected`, unless skipped. Otherwise it is Playwright's status.
4. The per-configuration counts, the flaky list, "failed as its line says", `ledgered()`'s `outcome` and `mismatches()` read `outcomeOf` and `mismatchOf`. So the summary counts the test as failed and marks it "did not fail as its line says". `ledgered.json` writes it `unexpected`, and the release check's `due()` refuses it ("its test did not fail as its line says in run {id} (unexpected)"). `mismatches()` names it, so the `report` job exits 1 and `gate` is red.

**What it cannot hide.** A test whose every attempt failed as its line says is `expected`, as before. A mismatch is never erased by a retry. Its description, the fault the line does not hold, is printed from the attempt that had it.

## The check

1. **Real Playwright 1.64.1, `--retries=2`** (CI's value), local: `error-summary.sr.ts`'s insertion test, its file and title unchanged, with `screenReader` replaced by a scripted fake, `SR_READER=voiceover`, `--project=chromium`, the file restored by `git checkout` after. Attempt 1 loses the third message (two held L3s, an L1 and its follow-on X0 not held). Attempt 2 doubles every message cleanly. Its JSON report is run through `report.ts` (the `report` job's script, in a scratch folder holding `matrix-report/report.json`). Before the fix: `ledgered.json` says `expected`, no mismatch is printed, and the script exits 0. After the fix: `unexpected`, the mismatch is printed, and it exits 1. This case joins `022af`'s criterion 11 cases, re-run on every Playwright bump (`tests/ledger.ts`'s header; `022af`'s Landing notes).
2. **`tests/unit/report.test.ts`, "022br":** a report in the JSON reporter's shape, one reader-ledgered test, status `expected`, two failed results, the first holding `ledger-mismatch`. `ledgered()` gives `unexpected`. `mismatches()` names it with the mismatch's words. The summary counts it as failed, not as the reader's own, and marks it "did not fail as its line says". The same report with no mismatch in either attempt stays `expected`. Seen failing first: the mismatch case failed (`outcome` "expected").

## Landing notes

Built in a lane-E worktree on `7e4ddba` (`022bj`'s branch, after its change review), macOS 26.5.2, Bun 1.4.4, Playwright 1.64.1, 2026-12-06.

**Seen failing first (EXECUTED).**

- Check 1, before: Playwright exit 0, the test `expected`. `results[0].annotations` held `ledger-mismatch` ("the reader line does not hold a fault: L1 ("Choose who can see the project" was not spoken whole)"), and the test's annotations did not. `report.ts` at `7e4ddba` on that report: exit 0, no "ledger-mismatch" line, `ledgered.json` `"outcome": "expected"`, the summary "failed as its line says".
- Check 1, after (a fresh run, the same fake): Playwright exit 0, as before. `report.ts`: **exit 1**, "ledger-mismatch (1): … L1 ("Choose who can see the project" …)", `ledgered.json` `"outcome": "unexpected"`, the summary counts it failed, "**did not fail as its line says**". The release check reads that entry as due: `release-check.test.ts`'s `022af` case for an `unexpected` outcome already refuses it.
- Check 2: `report.test.ts` 11 pass, 1 fail, the mismatch case (`outcome` "expected"). After: 12 of 12.

**The gates:** in `022bj`'s Landing notes, "The fix round", run once on both changes.

**What the next push run must show.** No test both carries `ledger-mismatch` in an attempt and reads "failed as its line says" or `outcome: "expected"`. Where VoiceOver drops a summary message on any attempt of a `022bj` test, that test is unexpected, the `report` job fails on it, and the run is red (`022bj`'s Landing notes, the design lead's ruling).

**The scorecard:** no row moves (a report change).
