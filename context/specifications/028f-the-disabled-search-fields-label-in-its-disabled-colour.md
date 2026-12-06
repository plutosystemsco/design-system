# 028f — The disabled search field's label in its disabled colour

- **Status:** built 2026-12-06, in `031`'s worktree at the design lead's word; waits for its change review. Lane E (a test).
- **Date:** 2026-12-06
- **Author:** the lane-T builder of `031`
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one place). No research memo and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5). No item and no page changes: one browser test.
- **Depends on:** `028e` (the test), `031b` (the disabled roles).
- **Found by:** `031`'s gate, 2026-12-06 ([`031`'s Landing notes](031-high-contrast.md), "The gate"). The roadmap's `028f` row.

Terms. A _disabled role_ is one of `031b`'s three colours for a disabled control; `disabled-foreground` is its text's. `GrayText` is the system colour for disabled text under forced colours.

## The defect

`tests/e2e/polish.spec.ts:147`, `028e`'s "search-field: the disabled field's label is disabled with it", reads the label's opacity and expects 0.5. `028e` was written when a disabled `Field`'s label was faded to half opacity. `031b` decision 9 replaced every such fade with solid roles: the label is drawn in `disabled-foreground`, at full opacity (`label.svelte`, `group-data-[disabled=true]:text-disabled-foreground`). So the test fails on `release/0.13.0` from `031b`'s landing: expected 0.5, received 1, in `chromium-light` and `chromium-dark` at `85d2d07`. The item is right; the test reads the old drawing.

## The fix

The test reads what `031b` draws, and is no weaker than before. On `/components/search-field/`, the label "Search the archive" names a disabled input, as before; then, in each scheme:

- its opacity is 1;
- its colour equals `disabled-foreground` resolved beside it (a probe painted in the label's parent), and differs from `foreground` resolved there, so an enabled label cannot pass;
- under forced colours, its colour equals `GrayText` resolved beside it, as `028c` draws it.

Both schemes are read in each project, by emulation, so a project of either scheme checks both.

## The check

- **Seen failing first:** the old test fails on `85d2d07` and after (opacity 1, not 0.5), which is the defect.
- **The new test, proven by mutation:** with the label left enabled (the `Field`'s `data-disabled` removed before the read), it fails in `chromium-light` and `chromium-dark`: the label reads `rgb(11, 15, 23)`, ink, where `disabled-foreground` is `rgb(127, 128, 128)`.
- **Passing:** in `chromium-light`, `chromium-dark`, `firefox-light` and `webkit-light`, 4 of 4.

## Landing notes

Built on `031`'s branch, `worktree-agent-a95ba5f2b1f87d29b`, at `586d149`, before its merge with `release/0.13.0` at `dc34b89`. After the merge (`902f514`) it passes in `chromium-light` and `chromium-dark` with the rest of `polish.spec.ts` ([`031`'s Landing notes](031-high-contrast.md), "The merge").
