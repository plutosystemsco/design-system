# 028e — The lane-I batch's polish

- **Status:** built 2026-12-05; waits for its change review and its visual review. Lanes I (three examples) and S (two pages and the component page).
- **Date:** 2026-12-05
- **Author:** the lane-S builder of the 0.13.0 polish batch
- **Kind:** small change (`context/README.md`: fixes with no interface change, no new token or dependency). No research memo and no spec review. Its checks are seen failing first, and the built change is reviewed by someone who did not write it (constitution §5). No item's source changes: only examples, page words and the component page's one note.
- **Depends on:** `028b`, `028c`, `022ac`, `022bl`.
- **Found by:** [the visual review of `022ac`, `022bl` and the `028` fixes](../reviews/022ac-022bl-028b-028c-028d-visual-2026-12-05.md): minor 1, polish 4, 5 and 6. The roadmap's `028e` row, which adds the component page's note.

## The defects and the fixes

1. **Minor 1. Button's icon-only link variants** ("+", row five of Variants) draw no edge under forced colours since `028b`, and read as bare glyphs. A link's sign is its underline, and an icon has none, in any mode. **The fix the review recommends:** the Variants example drops the icon-only buttons from the link row (`{#if variant !== "link"}`), and the page's Don'ts say why: "Make an icon-only button a link. A link's sign is its underline, and an icon has none: an icon-only action is ghost or secondary." (Kuiper has no `outline` variant; `secondary` is the one with an edge.) The item is untouched.
2. **Polish 4. `status`'s Accessibility bullet** ran 44 words with its reason last. Now two sentences, the reason first: "The same text set again after a clear is announced again. VoiceOver with Chrome is silent for text it last read in the region, so the region ends every other repeat with a no-break space."
3. **Polish 5. `spinner`'s "Appears with its label" intro** said "its status is in the page empty". Now: "A labelled spinner shown when loading starts. Its status region enters the page empty and takes the label two frames later, so a screen reader says it as the spinner appears."
4. **Polish 6. `search-field`'s disabled example** kept its label in full colour beside a greyed field. The pair is now a `Field` with `data-disabled="true"` and a `Field.Label`, as `field` composes it, so the label greys with its control: at half opacity in normal mode, `GrayText` under forced colours.
5. **The component page's note** (`src/lib/site/page/component.svelte`), on every component page, said "Firefox, Safari and screen readers are not checked yet." Since `022` that is false: every browser suite runs in Chromium, Firefox and WebKit, in light and dark, and items with a live region, a focus move or an overlay are checked with VoiceOver and NVDA. Until `030`'s status line replaces it, it reads: "Every page here is checked by axe in Chromium, Firefox and WebKit, in both themes, and its keyboard fixture and behaviours, where it has them, are walked by key. An item with a live region, a focus move or an overlay is also checked by script with VoiceOver and NVDA."

## The checks

`tests/e2e/polish.spec.ts`, "028e", five tests, each seen failing first on `029c`'s build:

1. No link-variant button on the button page is without text, and the page says "an icon-only action is ghost or secondary".
2. Button's and Dialog's Accessibility note does not say "not checked yet", and names Chromium, Firefox, WebKit, VoiceOver and NVDA.
3. `status`'s bullet holds the new second sentence.
4. `spinner`'s page no longer says "is in the page empty", and says the new sentence.
5. `search-field`'s disabled label is at opacity 0.5, and still names a disabled field.

Under forced colours the `028` forced suites still pass for `button` and `search-field`.

## Landing notes

Built 2026-12-05 by the lane-S builder, after `031c`. Runs used `E2E_PREBUILT=1` on a port of their own.

### Seen failing first (EXECUTED)

- The five tests on `029c`'s build, `chromium-light`: all five fail, each on its own words or state (two "Add" link-variant buttons with no text; the note "…Firefox, Safari and screen readers are not checked yet."; the old status sentence; "is in the page empty"; the label's opacity 1).

### After the fix (EXECUTED)

- `polish.spec.ts`'s "028e": 30 of 30 in all six projects.
- `028`'s forced suites for `button` and `search-field` (`tests/e2e/forced/`, `forced-colors.spec.ts`): 24 passed, 24 skipped (the projects `028` decision 15 skips). The disabled label now takes `GrayText` under the mode through `Field.Label`'s own rule.
- **Ledgers:** no item's source changes, so `static/r/` and the cost report do not move. `component.svelte` is in every example item's picture hash, so `bun scripts/site/thumbnails.ts --hash-only` rewrote the manifest; `button`, `search-field`, `spinner` and `status` were photographed again and no picture changed (none of the four crops shows what moved).

### The look

Shots: [`../reviews/028e-the-lane-i-batchs-polish-visual-2026-12-05/`](../reviews/028e-the-lane-i-batchs-polish-visual-2026-12-05/), `before/` (`b7654ac`) and `after/` (this change, so the batch's earlier changes show too), Chromium, full height, the sticky and fixed layers hidden, 1440 and 390, light and dark, lossless WebP, with `results.json`. Pages: the page set, `status`, `spinner` and `search-field`; `button` and `search-field` also under forced colours (`-forced`).

- Every component page's note is one line longer at 1440 (+22 px).
- Button's Variants lose the link row's two "+" buttons; its Don'ts gain one item.
- **Found, not fixed:** `/start/install/`'s note "Parts are checked in Chromium. Firefox and Safari are not checked yet." is false for the same reason as the component page's. It is another page, so it is named for a change of its own.
- **The scorecard:** no row moves.
- **Recaptured 2026-12-06** for the batch's visual review, after `release/0.13.0` moved: [`../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/`](../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/), `before/` (`6585883`) and `after/` (the batch's head, all six changes). Every component page's note is 21 to 22 px taller at 1440; Button 126 px at 1440 and 78 px at 390, in normal and forced colours; Status 3 px shorter. `020e`'s landing notes describe the set.

**The reviews' findings applied at landing by the design lead (2026-12-06).** The visual review's minor 2: the copied examples carry no internal numbers in their comments (Button's Variants, search-field's Disabled, kuiper-theme's Contrast). The change review's Low 4: the install guide's "What is not covered" list no longer says Firefox and Safari are not checked; a `polish.spec.ts` test, seen failing on the old page, holds it. The accessibility page's "Not checked yet" section is `030`'s to replace.
