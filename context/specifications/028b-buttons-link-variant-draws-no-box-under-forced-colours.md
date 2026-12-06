# 028b — Button's link variant draws no box under forced colours

- **Status:** built 2026-12-05; waits for its change review and its visual review. Lane I.
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item). No research memo and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `028` (forced colours; its decision 6); `022bk` (lane I's build before it).
- **Found by:** [`028`'s visual review](../reviews/028-forced-colours-visual-2026-12-04.md), minor 8, ranked first of the minors by the builder and the reviewer. The roadmap's `028b` row.

Terms. _Forced colours_ is the mode in which the system repaints a page in the user's palette (Windows' contrast themes). A _reserved edge_ is a transparent border that only holds space, so a state can paint it without the box moving.

## The defect

`button`'s link variant keeps `border-transparent`, a reserved edge, and `px-0`. Under forced colours the system paints every border in the text colour, so the link draws a box whose sides touch its letters (`/components/button/`, row five of Variants, "Read the states"; Keyboard's "Link"; `app-shell`'s "Go to the home page"). The underline is the link's sign; the box says nothing and looks like a cramped button. `028` decision 6's general rule covers it: a border that only holds space takes `Canvas`.

## The fix

One class, in `src/lib/registry/ui/button/button.svelte`: the link variant adds `forced-colors:border-[Canvas]`, stacked on its `border-transparent`. Under the mode the edge is painted in the page's own ground, so no box shows; the underline stays. A disabled or invalid link keeps `028`'s rules, which carry their state's variant and win (a disabled link's edge is `GrayText`, an invalid one's widens). Outside the mode nothing changes. No interface change.

## The check

1. **Forced suite,** `tests/e2e/forced/cases.ts`, `button`'s case: a new role, "the link variant's reserved edge", reads `border-top-color` on the first enabled link-variant button (`[data-slot="button"].underline-offset-4`, since the button carries no variant attribute) and expects `Canvas`. Seen failing first in Chromium, Firefox and WebKit.
2. **Outside the mode,** the suite's "nothing changes outside the mode" test for `button` still passes.
3. **The look:** before-and-after shots of `/components/button/` and `/components/app-shell/`, forced and normal, 1440 and 390, light and dark.

## Landing notes

Built 2026-12-05 by a lane-I builder, after `022bk` (`8348741`), in the same worktree. Runs used `E2E_PREBUILT=1` on a port of their own.

### Seen failing first (EXECUTED)

- **The new role,** on the base build (`e1a86b0`, built apart), with the new `cases.ts`, "button under forced colours: its rules compute": failed in `chromium-light` (`border-top-color` `rgb(0, 0, 0)`, not Canvas), `firefox-light` (`rgb(143, 143, 157)`) and `webkit-light` (`rgba(0, 0, 0, 0)`).

### After the fix (EXECUTED)

- `button`'s forced tests in all six projects (drawn, computed, and nothing changes outside the mode): 9 passed, 9 skipped (the projects `028` decision 15 skips).
- `forced-css`, `forced-twins`, `forced-items` and `literals` unit tests: 359 of 359. The class is stacked on the variant's own `border-transparent`, so the specificity rule holds; a disabled or invalid link keeps `028`'s state rules, which carry their variant and win.
- **Ledgers:** `static/r/` and `static/v0.13.0/r/`: `button.json` alone changed. `bun run cost --sizes-only`: `button` JS 10,162 → 10,167 B, CSS 1,043 → 1,053 (brotli JS 9,036 → 9,062, CSS 921 → 903). `bun scripts/site/thumbnails.ts --hash-only` rewrote the hashes (`button` is in the site's chrome); no picture changed.
- **The look** (EXECUTED, Chromium, full pages, 1440 and 390, light and dark, normal and forced, base against change): in normal mode, `/components/button/` and `/components/app-shell/` differ only in the footer's commit. Under forced colours the link variant draws no box: Variants' row five ("Save changes" and its icon twins), "Read the states", Keyboard's "Link", and app-shell's "Open alone"; nothing else moves. The forced pairs are in [`../reviews/028b-buttons-link-variant-draws-no-box-under-forced-colours-visual-2026-12-05/`](../reviews/028b-buttons-link-variant-draws-no-box-under-forced-colours-visual-2026-12-05/).
- **For the visual review:** the link variant's icon-only buttons (the "+" in row five) now draw no edge under the mode, as in normal mode, where they have none; their sign is their glyph alone. A finding the review may rank.
- **The scorecard:** no row moves.

### What the next push run must show

The forced suites green in the matrix's Chromium and Firefox jobs, and the compute test in WebKit's.
