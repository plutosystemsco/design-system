# 028c — A disabled search field looks disabled under forced colours

- **Status:** built 2026-12-05; waits for its change review and its visual review. Lane I.
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item). No research memo and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `028` (forced colours); `028b` (lane I's build before it).
- **Found by:** [`028`'s visual re-check](../reviews/028-forced-colours-visual-2026-12-04.md), R1. The roadmap's `028c` row.

Terms. _Forced colours_ is the mode in which the system repaints a page in the user's palette. `GrayText` is the system colour for disabled text.

## The defect

Under forced colours a disabled `search-field` turns only its value `GrayText`. The group's edge and the magnifier stay `CanvasText` (sampled in the re-check: `0,0,0` light, `255,255,255` dark), so the field reads as an enabled field with a dimmed value: the mixed signal `028`'s minor 5 fixed in `native-select`. `input-group`'s addon has a `GrayText` twin for `data-disabled="true"` on its group, but the search field never sets that flag.

## The fix

In `src/lib/registry/ui/search-field/search-field.svelte` alone, the re-check's first option, scoped to the search field: under forced colours, while its input is disabled,

1. the group's edge is `GrayText`: `forced-colors:has-[[data-slot=input-group-control]:disabled]:border-[GrayText]` on the group;
2. the magnifier's addon is `GrayText`: `forced-colors:group-has-[[data-slot=input-group-control]:disabled]/input-group:text-[GrayText]`, which the icon takes as `currentColor`.

The state comes from the input's own `disabled`, so nothing is mirrored. The search field does not set `data-disabled` on its group: that would also fade the magnifier outside the mode (the addon's `opacity-50` twin), a pixel change outside this fix. `input-group` is unchanged. Outside the mode nothing changes. No interface change.

## The check

1. **Forced suite,** `tests/e2e/forced/cases.ts`, `search-field`'s case: two roles on the disabled field ("Search the archive"): the group's `border-top-color` is `GrayText`, and the magnifier's `color` is `GrayText`. Seen failing first in Chromium, Firefox and WebKit.
2. **Outside the mode,** the "nothing changes outside the mode" test for `search-field` still passes.
3. **The look:** before-and-after shots of `/components/search-field/`, forced and normal, 1440 and 390, light and dark.

## Landing notes

Built 2026-12-05 by a lane-I builder, after `028b` (`03d98af`), in the same worktree. Runs used `E2E_PREBUILT=1` on a port of their own.

### Seen failing first (EXECUTED)

- **The two roles,** on the base build (`e1a86b0`, built apart), with the new `cases.ts`, "search-field under forced colours: its rules compute": failed in `chromium-light` (edge and magnifier `rgb(0, 0, 0)`, not GrayText `rgb(96, 0, 0)`), `firefox-light` (`rgb(0, 0, 0)` against `rgb(109, 109, 109)`) and `webkit-light` (the normal colours: WebKit applies the rules but repaints nothing).

### After the fix (EXECUTED)

- `search-field`'s forced tests in all six projects: 9 passed, 9 skipped (`028` decision 15's skips).
- `search-field.spec.ts`, all six projects: 70 passed, 2 skipped (its own engine skips).
- `forced-css`, `forced-twins`, `forced-items`, `literals` and `deps` unit tests: 438 of 438. The rules outside the mode are identical (`forced-css`): nothing changes outside it.
- The class string carries the app's `class` after Kuiper's, as before, through `InputGroup.Root`'s `cn`; with none, no stray word is written (the built page's group class holds no `undefined`).
- **Ledgers:** `static/r/` and `static/v0.13.0/r/`: `search-field.json` alone changed. `bun run cost --sizes-only`: `search-field` JS 13,648 → 13,677 B, CSS 1,901 → 1,940 (brotli JS 12,115 → 12,184, CSS 1,675 → 1,703). `bun scripts/site/thumbnails.ts --hash-only`: the `search-field` hash; no picture changed.
- **The look** (EXECUTED, Chromium, full pages, 1440 and 390, light and dark, normal and forced, base against change): in normal mode the page differs only in the footer's commit. Under forced colours the disabled field "Search the archive" draws its edge and magnifier in GrayText; nothing else moves. The forced pairs are in [`../reviews/028c-a-disabled-search-field-looks-disabled-under-forced-colours-visual-2026-12-05/`](../reviews/028c-a-disabled-search-field-looks-disabled-under-forced-colours-visual-2026-12-05/).
- **For the visual review:** the field's label, "Search the archive", stays CanvasText; `field` greys a label only inside a disabled field set (`028`). Not this change's.
- **The scorecard:** no row moves.

### What the next push run must show

The forced suites green in the matrix's Chromium and Firefox jobs, and the compute test in WebKit's.
