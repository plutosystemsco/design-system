# Visual review of the 0.13.0 polish batch: 020e, 020f, 029c, 031c, 028e and 028a

- **Date:** 2026-12-06
- **Status:** all six **land**. No blocker and no major. Two new minor findings and five new polish findings, for the next polish batch (gate G7). Four earlier findings are still open, and are carried below.
- **Reviewer:** a visual reviewer. I wrote none of the six specifications and built none of the changes.
- **Reviewed:** [`020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/`](020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/). `before/` is `release/0.13.0` at `6585883`. `after/` is the batch's head merged with it; every after footer reads `e0eb385`. Chromium, full height, sticky and fixed layers hidden, 1440 and 390, light and dark. Button, Search field and Toggle group are also shot under forced colours. 28 pages and 112 pairs, with `results.json`.
- **Supplement:** taken by me from the branch's build (`build/`, made at `e0eb385`; served with `vite preview`), Chromium, in [`supplement/`](020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/supplement/):
  - `pictures-before-after-light.webp` and `-dark.webp`: the eight changed index pictures, before (`6585883`'s files) on the left and after on the right. I needed these because most pictures in `before/components-*.webp` never loaded (see "About the shots").
  - `index-tiles-1440-after.webp` and `index-tiles-390-after.webp`: the same eight tiles as the index shows them.
  - `changelog-link-chip-focus-{1440,390}-{light,dark}.webp`: a link whose text is a chip, focused by keyboard, to check the focus ring around `020f`'s inline-block.
- **Read against:** `context/visual-bar.md` is not written yet (gate G1). So I read against:
  1. each specification's own claim about its look, and the earlier review findings it was meant to close;
  2. the synthesis's look rows 16 to 23, chiefly row 16 (fit and finish) and row 21 (b) (pictures composed, no ink touching the edge);
  3. WCAG 2.2 for new text and states: contrast (1.4.3, 1.4.11), and focus visible (2.4.7);
  4. the severity precedents of the earlier visual reviews. `029d`'s visual review ranked the site-wide hyphen break inside chips **minor**. `031a`'s ranked `surface-sunken` broken at its hyphen **polish**. I rank like faults alike.
- **Method:** each pair was diffed by script into bands of changed rows. Rows were matched by content, so a band that only moved down is not counted as changed. Every changed band was cropped side by side and read by eye, in both schemes; forced pairs were read where they exist. I also swept all 110 pages in the sitemap with a script, at 390 and 1440, for one thing the shots hinted at (minor 1). The scripts and crops lived in the session scratchpad. Only the supplement above is committed.

## About the shots

Three differences in the pairs come from how the shots were taken, not from the batch:

- **The before shots were taken before the page finished loading.** In `before/`, every example's Light / Dark switch shows neither segment pressed; in `after/`, one is pressed. The prerendered HTML has no `aria-pressed` until the page's script runs, so `before/` was caught before that. The code editors in `before/components_code-editor-*` and `before/components_code-languages-*` are plain unhighlighted text with no line numbers, for the same reason. No file the batch changed touches the switch or the editor's start-up.
- **Most index pictures in `before/components-*.webp` are empty frames.** They load lazily and never loaded in that capture. That is why `/components/` shows 1.3 million changed pixels at 1440 though only eight items' pictures changed. I compared the picture files themselves instead (supplement).
- **At 390, the hidden header leaks into the top 64 px of some shots**, in the before of one pair and the after of another (for example `components_button-390-light.webp` and `foundations_type-390-light.webp`, y 24 to 64).

None of the three hides a change of the batch's: I read each changed page around them. The capture script should wait for the page's script and for lazy images before it shoots (polish 5).

## What the shots show, change by change

### 020f: inline code chips do not break after a hyphen

**The fix shows, and it is right.** Every prose chip that broke at a hyphen in `before/` now sits whole on one line. I checked each page the earlier reviews named:

- `start_light-and-dark-1440-light.webp`, y 1365: `kuiper-theme` is whole. It was split as `kuiper-` / `theme`.
- `start_light-and-dark-390-*.webp`: `data-scheme` (y 1030) and the two `data-scheme="dark"` chips are whole. So is "A part of the page" (y 2130 to 2210).
- `start_theme-390-*.webp`, Variables (y 640 to 900): `data-scheme="dark"` and `light-dark()` are whole. Utilities: `surface-plain` and `action-press` are no longer split.
- `components_button-390-*.webp`, Accessibility (y 6300 to 6600): `aria-busy="true"` and `aria-hidden="true"` are whole.
- `changelog-*`: hundreds of chips, whole.
- A link whose text is a chip keeps its underline, in the link's colour (`changelog-390-light-t1.webp`, `button-group` and `link`). Focused by keyboard, the 2 px ring wraps the chip's box cleanly in both schemes (supplement `changelog-link-chip-focus-*`).
- Home and Foundations › Type keep their height. Their only changes are the chip, which sits a pixel lower and a pixel wider, and the footer's commit (`home-1440-light.webp` y 1300 to 1323; `foundations_type-1440-light.webp` y 571 to 597 and 1789 to 1815).

**What it broke:** punctuation after a chip may now start the next line (minor 1). A chip wider than its column becomes a box the full width of the column, two lines tall, and still breaks inside at a hyphen. The specification accepts that fallback; it makes minor 1 worse where the two meet (`start_theme-390-dark.webp` Fonts, y 2570 to 2760: "the package" / a two-line `@fontsource-variable/ibm-plex-` `sans` box / `: font-heading-ibm-plex-sans.`).

### 029c: scheme chips and a cut snippet at 390

**Both fixes show, and they are right.**

- R1 (the three `data-scheme="dark"` chips) is closed by `020f`, as the specification says. See above.
- R2: `start_install-390-*.webp`, y 2950 to 3300. The `vite.config.ts` panel is ten lines, and every line ends inside the panel. Before, the comment and `css: { lightningcss: { exclude: Features…` ran past the edge. The comment now breaks after "so", which reads well. At 1440 the same ten lines sit comfortably in the panel (`start_install-1440-*.webp`, y 2700 to 3010). Dark has the same colours as before.
- `components_read-token-*.webp`: the doc comment's new sentence about Firefox reads cleanly in the API table at 1440 and the API list at 390 (+130 and +151 px). Nothing is clipped.

### 031c: the index pictures' polish

**The fixes show, and they are right.** I read each against `031a`'s review (supplement `pictures-before-after-*` and `index-tiles-*`):

- **S8, `link`:** before, "Every colour in an item comes from a token, in" with no link. After, the whole sentence, with "how colour works" underlined in the link colour on lines 2 and 3. Light and dark. The picture of Link now has a link in it.
- **S6, `code-editor` and `code-languages`:** before, a blank band and one line, `@dataclass(order=True)`. After, lines 1 to 4 with their numbers and the select above them. Long lines are clipped by the editor's own rounded edge.
- **S7, `utils`:** before, rows 1 and 3 with a gap. After, three cards, each call wrapped inside its card.
- **S4, `hero`:** "Say what your product does in one line", and its sentence whole.
- **p4, `composer`:** before, an empty outline. After, the textarea, the send button and the key hint.
- **p4, `empty`:** "No projects yet", and its sentence and link whole. The text is small (9.16 px as shown), but it is above the 9 px floor.
- **The S6 example grids at 390:** `components_code-editor-390-*.webp` and `components_code-languages-390-*.webp`, y 830 to 1300. The editor now ends inside its stage, with its rounded edge. Before, it ran 266 px past the stage. The Run row's "Ran 0 times" wraps under the buttons, which is fine. The design lead's ruling on criterion 26 stands; the look agrees with it.
- **p1, restricted rows:** `foundations_colour-1440-light-t1.webp`, y 12440 to 13050, and the second table near y 17050. A head row, "Restricted on `sunken`: no part sets these.", now separates restricted rows from passing rows. Each result says which kind it is: "Restricted, below" (`destructive`, 4.17) or "Restricted, by rule" (`chart-1`, 4.88). This is what `031a`'s p1 asked for. The theme page's example does the same in lower case (`components_kuiper-theme-1440-light-t1.webp`, y 6897). In dark, every restricted pair reads "restricted, by rule", because each passes in dark; that is correct. The head row reads clearly in dark.
- **p3, a well:** `foundations_tokens-1440-*.webp`, y 6900 to 7150. A real well follows the words: three text roles on `sunken`, and a `surface-plain` card holding a status and a button. In dark the well sits below the page and the card above it, as the words say. All the text is legible.
- **S5, the role table's Light and Dark words at 1440:** `foundations_tokens-1440-*.webp`, y 880 to 1150. Each swatch row says "Light" and "Dark" now, in both schemes.

**What it broke:** the Colour table's columns shift, and one token now breaks at its hyphen at 1440 (polish 1). Three of the new pictures let ink touch the picture's bottom edge (polish 2).

### 028e: the lane-I batch's polish

**The fixes show, and they are right.**

- **Button's icon-only link examples:** `components_button-*-forced.webp`, y 600 to 1150 at 1440. Row five of Variants now holds only the two text links, which keep their underline. The bare "+" glyphs are gone in light, dark and both forced palettes. Normal mode the same (`components_button-390-light.webp`, y 1000 to 1350).
- **The Don't:** "Make an icon-only button a link. A link's sign is its underline, and an icon has none: an icon-only action is ghost or secondary." It fits at both widths (`components_button-1440-light.webp` y 3580 to 3690; `-390-` y 4550 to 4630).
- **Status's Accessibility bullet:** two sentences, the rule first and then the reason. It reads well (`components_status-1440-light.webp`, y 2984 to 3371).
- **Spinner's intro:** "Its status region enters the page empty…" reads cleanly (`components_spinner-1440-dark.webp`, y 1374 to 1458).
- **Search field's disabled label:** greyed with its control. In normal mode it is at half opacity, in both schemes. Under forced colours it takes `GrayText`: dark red in the light palette, green in the dark one (`components_search-field-1440-*-forced.webp`, y 3450). Disabled text is exempt from 1.4.3, and the grey label now matches the grey value.
- **The component page note:** it is accurate, and readable in both schemes at both widths (`components_button-1440-dark.webp`, y 5420 to 5530). It is one line longer at 1440.

**What it broke:** the Variants example's code shows the new comment, which runs past the code panel's edge (minor 2).

### 028a: two examples overflow at 390

**Toggle group's half shows, and it is right.** `components_toggle-group-390-*.webp`, y 560 to 2600, normal and forced. Every strip ends inside its stage. Before, "90 days" was cut at the stage's edge in all three examples, and under forced colours the disabled strip's edge ran off the stage. The strip of three reads as a complete range.

At 1440 the shorter strips let the States stage reflow (polish 3).

**Pagination's half is not built,** by the specification's own finding: the pager's narrow form is wider than the card at every width. `028`'s minor 9 still stands. The set has no pagination shots (carried 1).

### 020e: the site's CSS reads no scripts

**It moves no pixel.** The evidence:

- The pages only a stylesheet change could touch keep their height, and differ only where another change says they do. Home: the one chip and the footer. Foundations › Type: two chips and the footer. Every other band in the set belongs to one of the other five changes, as I traced above.
- I listed the 16 classes the line drops, using Tailwind's own scanner as `css-sources.test.ts` does: `[margin:13px]`, `[sr:setup]`, `bg-[red]`, `bg-red-500`, `border-e`, `border-l`, `border-x`, `drop-shadow`, `duration-300`, `inset-ring`, `p-[13px]`, `text-(--color-syntax-orange)`, `text-(--syntax-orange)`, `text-white`, `w-32` and `whitespace-normal`. No built page or script chunk in `build/` uses any of them bare. The only near matches are forms with a variant (`md:w-32`, `first:border-l`, `data-vertical:border-l`). Those are separate classes, read from `src/`, and they keep their rules.

## Findings

No blocker. No major.

### Minor

1. **020f: punctuation after a chip can now start a line.** A chip is now an inline-block. Chromium allows a line break between an inline-block and the comma, colon or full stop after it, which it never allowed inside plain text. So `, each time.` or `: font-…` can begin a line. My sweep of all 110 pages found 24 at 390, on 11 pages, and 12 at 1440, on 6 pages. Before this change there were none, because a plain inline chip keeps its punctuation. It is the same kind of fault the change fixed, and far rarer (36 against 248 broken chips at 390), so I rank it as `029d` ranked the original: minor. On the touched pages:
   - `start_light-and-dark-1440-light.webp` and `-dark`, y 1379: `kuiper-theme` / `, and the head script reads it…`
   - `start_light-and-dark-390-*.webp`, y 1051: `data-scheme` / `, each time.`
   - `start_theme-390-*.webp`, y 1298 (`type-section` / `, type-proof`), 2619 and 2747 (`: font-heading-ibm-plex-sans.`, `: font-jetbrains-mono.`)
   - `changelog-1440-light-t1.webp`, y 2619 (`toast.success` / `, toast.info`), and four more on the changelog at 1440; twelve at 390
   - `components_toggle-group-390-*.webp`, y 5097: `aria-label` / `. In single mode…`
   - Elsewhere at 390: `font-jetbrains-mono`, `liquid-glass`, `kbd`, `field`, `code-editor`, `chart` and `app-shell`. At 1440: `font-geist`, `marketing-bar`, `hero` and `app-shell`.

   `inline-code.spec.ts` checks that a chip sits on one line and stays in its column, but not what follows the chip, so it passed. **Fix:** keep the punctuation that follows a chip on the chip's line. For example, the renderer can wrap the chip and its trailing punctuation in a span that does not break. Or prose chips can stay inline with `white-space: nowrap`, with the inline-block kept only for a chip wider than its column. Add a check that no line in a prose block starts with `,` `.` `;` `:` or `)`.

2. **028e: Button's Variants code shows a new comment that runs past the panel, and it names a specification number.** `components_button-1440-light.webp` and `-dark`, y 1525 to 1570: `<!-- 028e: a link's sign is its underline, which an icon has none o` is cut at the panel's right edge, on a page-set page. Before, every visible line of this panel fit at 1440. At 390 (`components_button-390-*.webp`, y 1935 to 1970) the comment is also cut, and it is now the last thing visible before the panel's fold, where the icon-only buttons used to be. An app that copies this example also copies `028e:`, an internal reference that means nothing to it. The same pattern is in `search-field/disabled.svelte` (`<!-- 028e: … -->`) and `kuiper-theme/contrast.svelte` (`<!-- 031c, p1: … -->`). Their code is folded in the shots, but a reader who opens it will see them. Row 16's finish check (iv) asks that samples use current, public names. **Fix:** shorten the comment so it fits the panel at 1440, without the specification number. For example: `<!-- An icon-only action is ghost or secondary, never a link. -->`. Drop the numbers from the other two comments, or move them out of the shown source.

### Polish

1. **031c: Colour's Contrast table breaks a token at 1440.** The longer result text ("Restricted, / below") takes width from the first column, and "primary on syntax-active-line" now breaks as `syntax-active-` / `line` (`foundations_colour-1440-light-t1.webp` and `-dark`, y 12330). Before, it sat on one line. Tables are outside `020f`'s rule, by design. This is like `031a`'s p2, so I rank it polish. **Fix:** a `whitespace-nowrap` on the pair column's chips, or a minimum width for that column.

2. **031c: three new pictures let ink touch their bottom edge** (row 21 (b)). Supplement `pictures-before-after-*`: `utils`'s third card loses its bottom edge to the crop; `code-editor` and `code-languages` set line 4 on the bottom edge; `composer`'s key hint ends with "line." alone on its own line. Each picture is far better than before; this is the last few pixels. **Fix:** a slightly taller crop for `utils` and the two editors, and a page a little wider for `composer` (or a hint that fits).

3. **028a: Toggle group's States stage reflows at 1440.** `components_toggle-group-1440-*.webp`, y 1380 to 1690 (after). With three items, the small ghost strip now sits beside the large outline strip, and the vertical strip beside the small outline one. The row mixes sizes and is less orderly than one variant per row was. **Fix:** set the States stage as a column (`flex-col items-start`), or accept it.

4. **031c (S6): the code editor cuts long lines with no sign that they continue** (row 16, finish check (ii)). `components_code-editor-390-*.webp` and `components_code-languages-390-*.webp`, y 960 to 1300: the stage no longer scrolls, which is right, but the editor's own scroller now cuts every long line at its rounded edge, with no fade and no visible scrollbar. The item already did this at 1440 (line 1, `…an f-stri`), so this is not new to the item, but the batch makes it what a phone reader sees. **Fix:** the item's, lane I: a fade or a visible scrollbar on `.cm-scroller` when it overflows. Name it for a change of its own.

5. **The capture: the pairs differ by load state.** The before shots were taken before the page's script ran and before lazy pictures loaded, and at 390 the hidden header leaks into some shots ("About the shots"). This put 1.3 million unreal changed pixels into `/components/` and made every example's switch look changed. **Fix:** the capture waits for the page to finish loading (for example, for `aria-pressed` on the switch) and scrolls the page or forces lazy images to load, before each shot.

### Carried: earlier findings this batch leaves open

These are not new, and are not counted above.

1. **`028`'s minor 9, pagination's Narrow "Next" cut by its card.** `028a` found the fix is the item's, not the example's, and named it as a small change of its own (lane I). It is still open.
2. **`031a`'s p2, `sunken`'s description names roles in prose** and breaks `surface-sunken` at its hyphen. Left for lane T, as `031c` says.
3. **Five classed URL chips overhang their column by 2 px at 390,** on `/start/install/` and its kin, as before (`020f`'s landing notes). Chips in tables still break at hyphens, by design (for example `forced-` / `colors` in `components_read-token-1440-*.webp`, API table, y 5510).
4. **`/start/install/`'s note says "Firefox and Safari are not checked yet",** which is false since `022`. `028e` found it and named it for a change of its own (`start_install-*.webp`).

## The scorecard

No look row moves. Row 16 gains at 390: no unclassed chip breaks or overhangs (248 and 23 before), and the install panel and the toggle-group strips fit. It loses a little to minor 1. Row 16's finish check (ii) was already failing before this batch, so minor 2 and polish 4 do not change its count. Row 21 (b) improves (`link`, `hero`, `composer`, `empty`), but it is not yet met (polish 2).

## Verdict

**Lands.** All six fixes show and are right, and nothing blocks. Minors 1 and 2 and the five polish findings go to the next polish batch.
