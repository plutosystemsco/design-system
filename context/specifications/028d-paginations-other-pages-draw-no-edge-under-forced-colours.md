# 028d — Pagination's other pages draw no edge under forced colours

- **Status:** built 2026-12-05; waits for its change review and its visual review. Lane I.
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item). No research memo and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `028` (forced colours; its decision 6); `028c` (lane I's build before it).
- **Found by:** [`028`'s visual re-check](../reviews/028-forced-colours-visual-2026-12-04.md), R2. The roadmap's `028d` row.

Terms. _Forced colours_ is the mode in which the system repaints a page in the user's palette. A _reserved edge_ is a transparent border that only holds space.

## The defect

`pagination` draws each page as a ghost button, whose border is transparent: a reserved edge, so the current page's `secondary` border does not move the row. Under forced colours the system paints every border, so every page looks boxed, and the current page is told only by its 2 px underline and its weight. In normal mode the box is the current page's sign. `028` decision 6 asked for this case: "if its other pages reserve a transparent border, they take `Canvas` the same way". It was not applied.

## The fix

In `src/lib/registry/ui/pagination/pagination.svelte` alone: a page that is not current adds `forced-colors:border-[Canvas]`, in link mode and in button mode. Under the mode its edge is painted in the page's own ground, so only the current page draws a box, beside its underline and weight. Previous and Next keep their edges, as every ghost button does. The comment above the class says so. Outside the mode nothing changes. No interface change.

## The check

1. **Forced suite,** `tests/e2e/forced/cases.ts`, `pagination`'s case: a role, "another page's reserved edge", reads `border-top-color` on a page that is not current and expects `Canvas`. Seen failing first in Chromium, Firefox and WebKit. The current page's box is held by the static pair C below, which the drawn test reads.
2. **The static pair C,** the current page against another, still differs in shape.
3. **Outside the mode,** the "nothing changes outside the mode" test for `pagination` still passes.
4. **The look:** before-and-after shots of `/components/pagination/`, forced and normal, 1440 and 390, light and dark.

## Landing notes

Built 2026-12-05 by a lane-I builder, after `028c` (`731e412`), in the same worktree. Runs used `E2E_PREBUILT=1` on a port of their own.

### Seen failing first (EXECUTED)

- **The new role,** on the base build (`e1a86b0`, built apart), with the new `cases.ts`, "pagination under forced colours: its rules compute": failed in `chromium-light` (`rgb(0, 0, 0)`, not Canvas), `firefox-light` (`rgb(143, 143, 157)`) and `webkit-light` (`rgba(0, 0, 0, 0)`).

### After the fix (EXECUTED)

- `pagination`'s forced tests in all six projects (drawn, with the static pair C; computed; nothing changes outside the mode): 9 passed, 9 skipped (`028` decision 15's skips).
- `pagination.spec.ts`, all six projects: 130 passed, 2 skipped (its own engine skips).
- **Ledgers:** `static/r/` and `static/v0.13.0/r/`: `pagination.json` alone changed. `bun run cost --sizes-only`: `pagination` JS 12,736 → 12,738 B (brotli 11,423 → 11,411); its CSS is unchanged, since `028b` already put the same class in the shared sheet. `bun scripts/site/thumbnails.ts --hash-only`: the `pagination` hash; no picture changed.
- **The look** (EXECUTED, Chromium, full pages, 1440 and 390, light and dark, normal and forced, base against change): in normal mode the page differs only in the footer's commit. Under forced colours, at 1440, the one example that shows the page list (button mode, below the table) draws "1", "4", "6" and "12" with no box and "5" boxed, underlined and bold; at 390 every example shows the compact "Page 5 of 12", so nothing moves but the footer. The forced pairs are in [`../reviews/028d-paginations-other-pages-draw-no-edge-under-forced-colours-visual-2026-12-05/`](../reviews/028d-paginations-other-pages-draw-no-edge-under-forced-colours-visual-2026-12-05/).
- **For the visual review:** the link-mode list is not drawn on the page at these widths (`028`'s visual review, coverage gap); the class is the same in both modes.
- **The scorecard:** no row moves.

### What the next push run must show

The forced suites green in the matrix's Chromium and Firefox jobs, and the compute test in WebKit's.
