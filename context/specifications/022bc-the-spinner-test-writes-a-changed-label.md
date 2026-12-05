# 022bc — The spinner test writes a changed label

- **Status:** landed 2026-12-05, after its change review (lands). Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes one speech test, `tests/sr/spinner.sr.ts`, and adds a unit check. No item, example or site page changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022` decision 12 (the spinner's test), `022ak` (the probe that heard it).
- **Found by:** [the `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md), row 21 (§3.2, §5 item 3, §6 item 5). The roadmap's `022bc` row. The memo's recommended ruling is taken: row 21 closes as the suite's; the repeat stays with S2 and S4, rows 18 and 20 (the design lead's, roadmap §6 Q12).

## The defect

`spinner.sr.ts` is titled "a labelled spinner's status region speaks its label when it changes, and not before". The page shows "Loading runs" (`src/lib/site/examples/spinner/variants.svelte`). The test empties the label outside any window, then writes "Loading runs" back as its action. That is a repeat, not a change.

The probe heard the difference (EXECUTED in the memo, clip-checked). Under VoiceOver with Chrome, the same label written back is silent, 0 of 3. A changed label, "Loading builds", is read, 3 of 3. NVDA in both browsers and VoiceOver with Safari read both. So the test failed under VO chr for row 18's reason (Chromium posts no change when a region is emptied, then given the words it last said), not for anything the title asks.

## The fix

All in `tests/sr/spinner.sr.ts`.

1. Two names: `SHOWN`, "Loading runs", the label at load; `CHANGED`, "Loading builds", the label written. "Loading builds" is the probe's own `?different` words.
2. As before, the label is found by its text, emptied outside any window, and `before` is taken. The action writes `CHANGED`.
3. L1 and L2 judge `CHANGED`: spoken whole after the action, and not before it. The rules and the title are the same. The `declared()` line is the same.
4. Two DOM facts, which a dry run asserts: the label at load is not the label written; after the action the label says `CHANGED`.

**What it cannot hide.** The test still fails if the region's change is not spoken (L1) or is spoken early (L2). The emptying stays, so the region is in the page throughout and changes once in the window, as `022` decision 12 asks. A reader that drops a changed label still fails. The repeat case is not dropped from the suite: S2 and S4 judge it (rows 18 and 20), and `022be` re-probes it.

## The check

- `tests/unit/sr-static.test.ts`, "022bc": `textsIn()` resolves the texts a call names (a literal, or an upper-case `const` bound to one). The text written inside `sr.after(` is one text, and it is not the label the example shows. L1 and L2 each judge that text, and the test declares `["L1", "L2"]`. A fixture shows the check reads a constant and a literal, sees the same label written back, and reads no comment.
- The test dry, `SR_DRY=1 bun run test:sr --project=<browser> spinner`, in Chromium, WebKit and Firefox: its two facts hold.

## Landing notes

Built in a lane-E worktree on `b16e3a0` (`release/0.13.0`), macOS, Bun 1.4.4, Playwright 1.64.1, `E2E_PREBUILT=1`.

**Failing first (EXECUTED).**

- `sr-static.test.ts` with the "022bc" block and the old test: 1 of 21 failed, "the label written in the after window is not the one the page shows" (`Expected: not "Loading runs"`). The L1 and L2 test passed: the old test judged the label it wrote, so the fix keeps that.
- The old test with the new "differs from the label at load" fact, dry in Chromium: failed on that fact.

**After (EXECUTED).** `sr-static.test.ts` 21 of 21. The spinner test dry: passed in Chromium, WebKit and Firefox. The full gate is in `022be`'s landing notes, run once on the three changes.

**What the next push run must show.** The spinner test passes under VO chr, where it failed in run 9 (row 21). NVDA in both browsers and VO wk still pass. If VO chr fails it now, the cause is not the repeat, and the clip says what VoiceOver showed.

**The scorecard:** no row moves (a test change).

**The change review** ([`../reviews/022ba-022bc-022be-pr-2026-12-05.md`](../reviews/022ba-022bc-022be-pr-2026-12-05.md)): lands. Landed by cherry-pick, without `022be`, which its review held.
