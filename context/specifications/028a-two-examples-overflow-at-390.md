# 028a — Two examples overflow at 390

- **Status:** toggle-group's half built 2026-12-05; waits for its change review and its visual review. **Pagination's half is not built:** its fix is the item's, not the example's (below). Lane I (examples).
- **Date:** 2026-12-05
- **Author:** the lane-S builder of the 0.13.0 polish batch
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item's examples). No research memo and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `028`.
- **Found by:** [`028`'s visual review](../reviews/028-forced-colours-visual-2026-12-04.md), minors 9 and 10, older than `028`. The roadmap's `028a` row: "Their examples, not the items, unless the fix shows otherwise".

## The defects

1. **Toggle-group's strips run past the stage at 390** (`/components/toggle-group/`). EXECUTED at `b7654ac`, Chromium, 390 wide: the time-range strip (Today, 7 days, 30 days, 90 days) is 363 to 368 px wide in a 356 px stage, in all three examples (Variants, States, Keyboard). Each stage scrolls sideways by 7 to 12 px, and "90 days" is cut at its edge.
2. **Pagination's Narrow "Next" is cut by its card** (`/components/pagination/`, Narrow). The card is `max-w-xs`, 320 px, so its content box is 286 px at 1440 and 274 px at 390. The pager's narrow form (Previous, "Page 5 of 12", Next) needs 311 px; the card's `overflow: hidden` clips Next by 25 px. Under forced colours its edge shows the cut.

## The fix

1. **Toggle-group, in its examples.** The strip holds three ranges, Today, 7 days and 30 days, in all three examples: 270 px or so, inside the stage at 390. "90 days" goes; nothing tests it, the keyboard walk's first radio is still Today, and 7 days is still the one selected. The item does not change. A strip of four is still right where it fits; that is the app's to choose.
2. **Pagination: not built, because the example cannot fix it.** EXECUTED at `b7654ac`: with the nav set to each width, the default pager's narrow form is never narrower than 311 px, and `size="sm"`'s 279 px. At 390 the example's card content is 274 px, so even a small pager overflows by 5 px; a wider card is clipped by the stage at the same width. The pager's own floor is wider than a 320 px card, or a 320 px phone's column (288 px). Its test 20a sweeps the nav from 320 px up, so it never sees this. The fix is the item's, lane I: below about 300 px, let the end controls drop their inline padding (saves 32 px, to 279) and their words, keeping the chevrons and their names "Previous page" and "Next page"; or let the narrow form wrap. That is a choice about the item's look at its narrowest, with its own test sweep from 256 px, so it is a small change of its own, not this one's. It is named in the report.

## The check

`tests/e2e/polish.spec.ts`, "028a": at 390, no toggle-group example's stage scrolls sideways, and no element in it passes the stage's edge. Seen failing first.

## Landing notes

Built 2026-12-05 by the lane-S builder, after `028e`. Runs used `E2E_PREBUILT=1` on a port of their own.

### Seen failing first (EXECUTED)

- The check on `028e`'s build: fails, naming each example: Variants scrolls 363 > 356 and its strip ends 7 px past the stage; States 368 > 356, two strips 12 px past; Keyboard 363 > 356, 7 px past.

### After the fix (EXECUTED)

- The check, and every toggle-group test in `keyboard.spec.ts`, `primitives.spec.ts`, `code.spec.ts` and the forced suites, all six projects: 94 passed, 14 skipped (the forced suites' own skips).
- **Ledgers:** no item's source changes, so `static/r/` and the cost report do not move. `toggle-group`'s picture shows the shorter strip (`bun scripts/site/thumbnails.ts --no-build toggle-group`, then `--hash-only`); no other picture changes.

### The look

Shots: [`../reviews/028a-two-examples-overflow-at-390-visual-2026-12-05/`](../reviews/028a-two-examples-overflow-at-390-visual-2026-12-05/), `before/` (`b7654ac`) and `after/` (this change, so the batch's earlier changes show too), Chromium, full height, the sticky and fixed layers hidden, 1440 and 390, light and dark, lossless WebP, with `results.json`. Pages: the page set, and `toggle-group` in normal and forced colours (`-forced`). `picture-before-after.webp` is its picture, before and after.

- `toggle-group`'s strips end inside their stages at 390. The page is 66 px shorter at 1440 (the vertical strip loses a row) and 26 px at 390.
- **The scorecard:** no row moves.
- **Recaptured 2026-12-06** for the batch's visual review, after `release/0.13.0` moved: [`../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/`](../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/), `before/` (`6585883`) and `after/` (the batch's head, all six changes). `toggle-group` is 66 px shorter at 1440 and 26 px at 390, in normal and forced colours. `020e`'s landing notes describe the set.

**The change review's Low 2 (2026-12-06):** toggle-group's crop record now hides a `<button>`; the picture shows the strip whole, so it stands.
