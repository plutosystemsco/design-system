# 031c — The index pictures' polish

- **Status:** built 2026-12-05, without p2 (lane T, below); waits for its change review and its visual review. Lane S, with two examples' grids.
- **Date:** 2026-12-05
- **Author:** the lane-S builder of the 0.13.0 polish batch
- **Kind:** small change (`context/README.md`: fixes with no interface change, no new token or dependency). No research memo and no spec review. Its checks are seen failing first, and the built change is reviewed by someone who did not write it (constitution §5). It is a batch of small fixes from one review, on the index's pictures and the three pages `031a` changed.
- **Depends on:** `031a` (its crop rules, decision 7 and the re-checks' rulings), `020f`, `029c`.
- **Found by:** [`031a`'s visual reviews](../reviews/031a-the-index-card-redesign-visual-2026-12-05.md): polish p1 to p4, and the second re-check's S4 to S8. The roadmap's `031c` row.

Terms. A _picture_ is an item's thumbnail on the Components index, made by `scripts/site/thumbnails.ts` from the item's first example or view. A _crop_ is the part of the page a picture keeps; `031a`'s rules hide a line's words past the crop's edge, and every line after it in that block. A _well_ is a region painted `sunken`, the ground below the page.

## The defects and the fixes

The pictures. Each was taken at a page width where its content is wider than the crop, so the crop rules hid most of it. Each now has a page size of its own in `THUMB_STATE` (`src/lib/site/example-order.ts`), where its content fits; no crop rule changes.

| # | Picture | Defect | Fix |
|---|---|---|---|
| S8 | `link` | "Every colour in an item comes from a token, in": no link | a 440 px page: the sentence wraps whole, its link on lines 2 and 3 |
| S6 | `code-editor`, `code-languages` | one code line, `@dataclass(order=True)`, under a blank band | a 400 px page, and the examples' grid `grid-cols-1`: the editor is narrower than the crop, so its own edge clips a long line, and lines 1 to 4 show with their numbers |
| S7 | `utils` | rows 1 and 3, a gap where row 2 was | a 440 px page: each call wraps inside its card, all three rows whole |
| S4 | `hero` | "Say what" | a 360 × 640 page: "Say what your product does in one line", and its sentence |
| p4 | `composer` | a faint empty outline (the empty message log) | cropped to the composer, on a 360 px page: its textarea, send button and key hint |
| p4 | `empty` | "Create a project to run your first build, or" | a 440 px page, as well as its crop: the sentence and its link whole |

`ThumbState`'s `crop` form takes an optional `page`, so `composer` and `empty` can have both.

**S6's cause is the examples', and it shows at 390 too.** `code-editor`'s and `code-languages`' first examples set the editor in a one-column grid whose column takes the editor's widest line, 596 px. At 390 wide the editor runs 266 px past its stage, which scrolls sideways (EXECUTED at `b7654ac`). `grid-cols-1` (`minmax(0, 1fr)`) lets the column shrink; the editor scrolls its own lines, as it does at 1440. The other examples of the two items set no long line, and are left alone.

The pages.

- **p1. Restricted rows look like passing rows** (Colour › Contrast; the theme page's Contrast example). Each table now sets its restricted pairs under a row of their own, "Restricted on `sunken`: no part sets these.", and each restricted row's result says which kind it is: "Restricted, below" (its ratio is under its minimum, as `destructive`'s 4.17) or "Restricted, by rule" (it passes, as `chart-1`'s 4.88, and is restricted with its family). The theme page writes the same in lower case, as its other results.
- **p3. "A well" shows no well** (Tokens). A live well follows the section's words: painted with `surface-sunken`, it holds the three text roles a well allows, and a `surface-plain` card holding a status and a button, as the section says. `sunken-pairs.spec.ts` checks it with every page.
- **S5. The swatches carry no Light and Dark words at 1440** (Tokens › Theme roles, where both share a cell). `Swatch` takes `labelled`, which says the theme at every width; the role table sets it. Colour's tables, with a column per theme, keep the words for phones only.

**Not built: p2** (`sunken`'s description names `surface-sunken`, `foreground` and the rest in prose, and breaks `surface-sunken` at its hyphen). The words are the token's own `$description`, in `tokens/kuiper.light.tokens.json` and `kuiper.dark.tokens.json`, which lane T holds (`031b`'s build). Setting them as code is a change to the token file's words, or to how every role's words are read; either is lane T's. It is left for lane T, and named in the report.

## The checks

1. **The pictures,** `tests/unit/thumbnails.test.ts`, "031c: the pictures found ending early hide no word": the crop record of `link`, `code-editor`, `code-languages`, `utils`, `hero` and `empty`, light and dark, hides no word. Seen failing first. `composer` is the visual review's: the record does not say what a picture shows, only what it hides. The file's other checks (no word or control cut, no run-on, every code line by its rule, the 9 px floor, the hashes) stay green.
2. **The pages,** `tests/e2e/polish.spec.ts`, "031c": p1 on Colour's two tables (the head row, and each restricted result against its ratio) and on the theme page's example; p3, a well specimen whose ground computes to `sunken`; S5, "Light" and "Dark" visible in Tokens' first role row at 1440. Seen failing first.
3. **What the pages already guard:** `tokens-fit.spec.ts` (Tokens' tables fit at 1440, 1024 and 390), `sunken-pairs.spec.ts` (nothing restricted on a well), `index-cards.spec.ts` and the axe scans.
4. **The look:** before-and-after shots, and the contact sheets of the changed pictures.

## Landing notes

Built 2026-12-05 by the lane-S builder, after `029c` (`dc03774`). Runs used `E2E_PREBUILT=1` on a port of their own.

### Seen failing first (EXECUTED)

- **Check 1,** with the crop record of `b7654ac` (`crops.json` as `031a` left it): fails, naming all 12 pictures, light and dark: `link` hides 14 words ("colour works, then check its contrast…"), the editors 16 (lines 1 and 2, with their numbers), `utils` 5 (row 2, and row 3's tail), `hero` 7 ("your … line"), `empty` 2 ("yet", "read").
- **Check 2,** on `b7654ac`'s build: the three tests fail in `chromium-light` and `firefox-dark` (no head row; no well specimen; "Light" hidden at 1440).

### After the fix (EXECUTED)

- **The pictures:** `bun scripts/site/thumbnails.ts --no-build`, all 164, under `031a`'s crop rules, unchanged: 14 pictures change, the seven items', light and dark; every other picture is byte-identical. None hides a word now; `composer` hid none before either, but showed only the empty log's outline. The smallest text as the tile shows it: `link` 9 → 11.16 px, `composer` 9 → 10.68, `empty` 9 → 9.16, the rest 9 (the floor). `thumbnails.test.ts`: 16 of 16 (`--timeout 30000`; four of its tests take 5 to 7 s).
- **The pages:** `polish.spec.ts`'s three, `tokens-fit.spec.ts`, `sunken-pairs.spec.ts` (with the new well) and `index-cards.spec.ts`, all six projects: 946 passed, 2 skipped (the suites' own skips). `bun run check`: 0 errors.
- **p1's wording** first wrapped "Restricted, by" / "rule"; the qualifier is kept whole, so a cell reads "Restricted," / "by rule". Each table grows 241 px at 1440, for its head row and the text rows whose result now takes two lines.
- **Ledgers:** no item's source changes, so `static/r/` and the cost report do not move. The thumbnails' manifest, `crops.json` and `text-sizes.json` are the script's.

### Found at the batch's gate (EXECUTED, 2026-12-06)

- **`site.spec.ts`, 015 criterion 26, failed in all six projects at 360 and 390:** "code-editor: div[data-slot=null] not focusable unnamed", and the same for `code-languages`. With `grid-cols-1` the stage no longer scrolls sideways; the editor's own scroller, CodeMirror's `.cm-scroller`, does, and the check read that element alone.
- **The check now reads a code editor's scroller through its content.** The item gives the editor one tab stop, its content (`role="textbox"`, `tabindex="0"`, named by its `label`), and says why: "axe asks that a scrollable region be reachable by keyboard, and the content is the one stop" (`code-editor.svelte`). The caret scrolls the lines. So for a `.cm-scroller` inside `[data-slot="code-editor"]`, the check asks its content to be focusable and named; every other scroller is read as before. After: `site.spec.ts` and `scoped-schemes.spec.ts`, all six projects, 393 passed, 3 failed, the 3 Firefox timeouts below.
- **For the design lead:** this reads criterion 26 as the item reads axe's rule. Options: (a) keep it (recommended: the page no longer scrolls sideways, and the editor is reached and scrolled by key); (b) drop `grid-cols-1` from the two examples, so the stage scrolls again at 390, and take S6's pictures on a wider page instead.
- **Firefox under load:** the theme page's axe scan (029 criterion 16, a 31,000 px page) and 015 criterion 13's sentence walk ran past 30 s in one Firefox project per run, a different one each time, with the machine's load average between 130 and 200. Each passed in the other project, and again alone: the sentence walk 2 of 2 in both Firefox projects, the theme page's scans 2 of 2 in `firefox-light` with a 90 s limit (30.2 s for both).

### The look

Shots: [`../reviews/031c-the-index-pictures-polish-visual-2026-12-05/`](../reviews/031c-the-index-pictures-polish-visual-2026-12-05/), `before/` (`b7654ac`) and `after/` (this change, so `020f`'s and `029c`'s show too), Chromium, full height, the sticky and fixed layers hidden, 1440 and 390, light and dark, lossless WebP, with `results.json`. Pages: the page set (with `/components/`, the index, and Colour), Tokens, the theme page, `code-editor` and `code-languages`. `pictures-before-after.webp` is a contact sheet of the 14 changed pictures, before and after, light and dark.

- **Not built: p2,** lane T's (above).
- **The scorecard:** no row moves.
- **Recaptured 2026-12-06** for the batch's visual review, after `release/0.13.0` moved: [`../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/`](../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/), `before/` (`6585883`) and `after/` (the batch's head, all six changes). `/components/` keeps its height; its pictures account for its changed pixels. Colour is 482 px taller at 1440 and 93 px at 390; Tokens 304 px and 260 px; `kuiper-theme` 88 px at both widths. `020e`'s landing notes describe the set.

**The design lead's ruling (2026-12-06) on the merge's criterion-26 question:** option (a), kept. With `grid-cols-1` the page no longer scrolls sideways at 360 and 390; CodeMirror's `.cm-scroller` scrolls instead, and it is reached and scrolled by key through the editor's content, the item's one named tab stop. `site.spec.ts` criterion 26 reads that scroller through the content; every other scroller is read as before. The change review checks that the narrowing admits no other unnamed, unfocusable scroller.
