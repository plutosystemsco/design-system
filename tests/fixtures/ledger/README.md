# The fault ledger's fixtures (022af criterion 1)

`tests/unit/fault-ledger.test.ts` reads this folder in place of `context/` for its fixture reader lines. Nothing here is evidence: each file only has the shape a reader line's `memo` and `agreedIn` must have.

- `research/2026-12-01-a-fixture-reader-fault.md`: a memo that names its line's file, with one kept frame in its folder.
- `research/2026-12-01-no-frames.md`: a memo that names the file, with no frames folder (the change review's finding 5).
- `research/2026-12-01-names-another-file.md`: a memo that does not name the line's file.
- `reviews/a-fixture-reader-fault-pr-2026-12-03.md`: a review that names the line's file, title and pair.
- `reviews/a-fixture-nvda-pr-2026-12-03.md`: the same, under NVDA's pair.
- `reviews/a-fixture-no-pair-pr-2026-12-03.md`: a review that names the file and title, not the pair.

`tests/unit/release-check.test.ts` reads one more:

- `ledgered-022bj.json` (`022bj`): a run's `matrix-report/ledgered.json`, in the shape `scripts/ci/report.ts` writes, holding one Kuiper entry and the five VoiceOver-with-Chromium tests `022bj`'s reader lines hold, each "expected" under Chromium 156.0.8078.4.
