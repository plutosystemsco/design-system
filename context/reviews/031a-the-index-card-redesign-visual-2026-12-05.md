# Visual review of 031a — The index card redesign

- **Date:** 2026-12-05
- **Status:** first reading. **Does not land yet.** No blocker. Two majors, both in the regenerated pictures, both cheap to mend. The owner's complaint is resolved in every scheme and width.
- **Reviewer:** a visual reviewer. I wrote neither the specification nor the change.
- **Reviewed:** [`031a-the-index-card-redesign-visual-2026-12-05/`](031a-the-index-card-redesign-visual-2026-12-05/). `before/` is `ab13ff4`; `after/` is the branch at `ec25127`'s evidence. Full height, lossless WebP.
  - Chromium, 1440 and 390, light and dark: the Components index, Button, home, Foundations › Colour and › Tokens, the theme page.
  - The index at 1024 and 768, light and dark, and under forced colours at 1440 and 390.
  - `firefox/` and `webkit/`: the index at 1440, light and dark.
  - `thumbnails/`: every picture, before and after. I also read every picture itself at full size, from `ab13ff4` and from the branch (164 after, 166 before).
- **Read against:** no written visual bar exists yet (`context/visual-bar.md`, gate G1). So I read against:
  1. the specification's design: card B, the matted well (decision 3); a stage ground that differs from the page and the card in every scheme (decision 2); the pictures' frames within ΔE 1.11 (light) and 0.69 (dark) of `sunken` and at least ΔE 6.13 and 2.94 from the page (Landing notes);
  2. the owner's complaint: the picture "on the page's own paper, inside a white card on that paper, reads as background on background, and white examples sit white on white";
  3. WCAG 2.2 non-text contrast (1.4.11), where it applies;
  4. the synthesis's look rows 16 to 23, chiefly 16 (fit and finish), 17 (alignment) and 21 (b) (composed index pictures).
- **Method:** every pair was diffed by script (`results.json`, and my own row diffs). Each changed region was cropped and read by eye, side by side, at 1:1 or larger. Each picture was read at 275 px wide, its shown size at 1440. Grounds were sampled from the pixels. Ink bounding boxes were computed per picture, before and after. The scripts and crops lived in the session scratchpad. None is committed.

**Terms.** A *mat* is card B's frame around the stage: white in light, `card` in dark. A *stage* is the area the picture sits on. A *crop* is the part of an example the picture keeps. A *fit defect* is text that does not fit its box: a word cut, or a token broken mid-word (row 16).

## The answers, in short

| Question | Answer |
|---|---|
| Does the owner's complaint go away, in every scheme and width? | **Yes.** At 1440, 1024 and 768 the stage is `sunken` set into a mat, in both schemes. At 390 the row's picture box is `sunken` on the page. No picture is a window back onto the page any more. |
| Does a white example still sit white on white anywhere? | **No.** Card, Collapsible, Input, Textarea, Kbd, Highlighter, the code panels, the sign-in and sign-up forms: each white part now sits on `#DCD7CA`. |
| Is the dark well distinguishable from the dark page on an ordinary screen? | **From `md`, yes, clearly:** the stage meets only the mat (ΔE 6.36), and the mat meets the page (ΔE 3.69). **At 390, yes but weakly:** the row box sits on the page at ΔE 2.74, 1.07:1, and the old hairline is gone (minor 4). |
| Are the pictures legible, with no text below 9 px at 275 px, and none cropped wrongly? | **Legible, and no text below 9 px** (`text-sizes.json`: least 9.00). **But some are cropped wrongly.** `alert-dialog` loses the start of its title and changes its meaning (major 1). About 14 more cut a word at their trailing edge, and the landing notes do not name them (major 2). |
| Is the change only where the spec says? | **Yes.** Button and home differ by the footer's build hash alone (329 to 331 pixels). The rest is the index, the pictures, Colour's Surfaces row and restricted rows, Tokens' role row and "A well", and the theme page's role grid and tables. |
| Any overflow at 390, 768 or 1024? | **No page overflow.** No captured page has content in its last 12 px columns that it did not have before. Two fit defects are new on Tokens at 1440 (minors 1 and 2). |
| Under forced colours, does the index still read? | **Yes.** Each tile at 1440 and each row box at 390 paints its 1 px edge in the system colour. The words take the link colour. The pictures keep their own ground. The stage paints no edge, as decision 5 says. |
| Is this an identity change beyond the owner's yes? | **No.** The palette gains `paper-sunken` and `ink-sunken`, and the index gains card B. The owner said yes to both (Q1, Q2, Q3; confirmed 2026-12-04). Faces, weights, grid, art style and the signature device are untouched. |

## What the shots show

**The tile is card B, as decision 3 draws it.** Sampled along one row at 1440:

| Scheme | Page | Mat | Stage | Mat width |
|---|---|---|---|---|
| Light | `#F3F0E8` | `#FFFFFF` | `#DCD8C9` (WebP of `#DCD7CA`) | 9 px (1 px border, 8 px padding) |
| Dark | `#16140F` | `#221F19` | `#0C0A08` (WebP of `#0B0A07`) | 9 px |

- The stage meets only the mat on all four sides. The mat meets the page all round. No edge is drawn stage against page from `md`.
- The corners are not concentric: an 8 px radius 8 px inside an 8 px radius. At 1:1 and at 2× this reads as a deliberate inset, not a mistake. I accept it.
- Firefox and WebKit render the index the same as Chromium, to the pixel's intent, in both schemes.
- At 1024 the three columns give a 200 px stage. The pictures there read small, as before (about 6.5 px text; carried to `034`).
- The tile's words moved up by the padding change. The index is 217 px shorter at 1440.

**White examples hold their white.** Light: every white part of a picture now meets `#DCD7CA`, ΔE 10.46. Before, it met the page (ΔE 4.92) inside a white tile, and at its edge it met the tile itself. Dark: `card`-painted parts meet `#0B0A07` at ΔE 6.36. Wash-painted parts (the tabs' strip, skeleton rows, avatar fallbacks, the progress track) are visible in both schemes.

**The views are windows.** The 17 block views now show a rounded rectangle of their own page on the stage, about 8 px inside the picture's edge. `name-strip` shows one strip in a pill, where before it showed two loose strips. This reads as intended.

**WCAG 1.4.11 does not bind the stage or the mat.** The tile is a link named by its title. The pictures are decorative. The mat against the page reads 1.13:1 in light (1.12:1 in dark), which matches the hairline it replaces in function: neither identifies the control. Forced colours draw the edge where it matters.

**Colour, Tokens and the theme page** gain what the spec lists:

- Colour › Surfaces gains `sunken`'s row, with both swatches. Contrast gains a paragraph on restricted pairs, and each scheme's table lists `sunken`'s allowed rows, then its twelve restricted rows, marked "Restricted".
- Tokens gains `--sunken` in Theme roles, and a new section, "A well", with `surface-sunken`'s declarations in a copyable snippet. Primitives reads 54.
- The theme page's role grid gains `sunken`. Its tables say "60 pairs, then 12 restricted".

## Findings

Ranked blocker, major, minor or polish. **0 blockers, 2 majors, 5 minors, 4 polish.**

### Major

**M1. `alert-dialog`'s picture cuts the start of its title, and changes what it says.** The Components index, the `alert-dialog` tile and row, at every width, both schemes.

- Before: "Delete pluto-sandbox?" and "Its 412 runs and their logs are deleted."
- After: "ete pluto-sandbox?" and "2 runs and their logs are deleted."
- The 275 px re-fit drew the dialog about 9% larger (300 / 275). The crop kept its actions and dropped its leading 30 px. The dialog's left edge is gone, so it reads as a broken panel, and "2 runs" is a different sentence.
- *Fix:* when an example overflows the fit box, anchor the crop at the content's start (left, then top), so a cut falls at the end of a line, never its start. Regenerate. Add a check to test 6 or test 9: an open overlay's box is not cut on its leading edge.

**M2. The re-fit tightened every picture at the 9 px floor, not only the 46 the landing notes list, and the notes say otherwise.** The index, many tiles, every width, both schemes.

- The notes list 46 pictures "re-fitted at 275 px" (the `text-sizes.json` entries that changed). They add that Card and `chat` are "as the base drew them". But a picture already at 9 px stays at 9 in the file while being drawn 9% larger. Card's ink box grew from 218 to 241 px tall; `chat`'s from 195 to 244.
- Trailing words now cut, that were whole before: Card "Rerun" → "Reru"; `chat` "No m…" → "No", "Write a m…" → "Writ"; `four-dot` "text-2xl" → "text-" (the largest size, the point of the picture); `progress` "3 of 12" → "3 o"; `label` "Accept the terms" → "Accept the te"; `toggle` "Italic" → "Itali"; `toggle-group` loses its last two buttons; `empty` "No pro…" → "No", and the "New" button becomes a 4 px blue sliver; `pagination` loses "12"; `marketing-footer` "Marketing footer" → "Marketing foote"; `stage-hero` "Work runs on" → "Work runs o"; `page-states` "No projects yet" → "No projects y"; `read-token`'s dark part runs off the right edge.
- `button` loses half its fourth column, and its destructive row shrinks to a 2 px red line along the bottom edge, which reads as a stray rule.
- Decision 7 accepts tighter crops, and criterion 10 asks the builder to name each so the design lead can look. The list the checkpoint will read is incomplete, and wrong about the two crops the spec names.
- *Fix:* correct the landing notes' list: every picture whose drawn scale changed, from the script's scale, not from `text-sizes.json`. M1's start-anchored crop mends most of these by itself. For `button`, end the crop on a whole row, so no sliver remains. Then the design lead rules on the rest at the checkpoint.

### Minor

**m1. Tokens › Theme roles: `--destructive` now breaks as "--" / "destructive".** 1440, both schemes. New; the before shot sets it on one line. The table's auto layout gave the "Its job" column more width for `sunken`'s long description, and the Role column lost a few pixels. Row 16 counts a token broken mid-word.
- *Fix:* `whitespace-nowrap` on the role's code chip, or a minimum width on the Role column.

**m2. Tokens › A well: `surface-plain` breaks as "surface-" / "plain".** 1440, both schemes, the last paragraph. A token broken mid-word, as m1.
- *Fix:* keep inline code whole (`whitespace-nowrap` on `code` in prose), or reword so the chip does not fall at the line's end.

**m3. The theme page: the Result column hides "restricted" as "restri".** 1440, both schemes, the contrast table. The column was already clipped ("Resu", "pass", "excep") before this change, but "restricted" is the longest word in it, and now cannot be read without scrolling.
- *Fix:* fit the table to its box (narrower Pair column, or the result as a short mark with a legend), or at least keep the Result column in view.

**m4. The dark well at 390 is weak.** The index's rows, dark. The picture box sits on the page at ΔE 2.74, 1.07:1, and the 10% hairline that outlined it is gone. On the capture it reads, faintly. On a dim or glossy screen it may not. The same step separates `background`-painted parts inside the dark pictures from the stage: `read-token`'s dark part, the `chat` panel, every view's window.
- This is the risk the spec names, and the checkpoint's dim-LCD look (criterion 10) is its test.
- *Fix:* the design lead's look. If weak, take the spec's fallback, `ink-sunken` `#080705` (ΔE 3.34).

**m5. Tile titles in one row do not share a top.** The index from `md`, every row. Pre-existing, not caused by 031a, but in the file it changes. At 1440 Kuiper theme's title sits about 11 px above Geist's; at 1024 the first row's titles span about 21 px. The tile's grid stretches its two rows to the tallest tile, so the free space is split above and below the words. With card B the varying gap between stage and title is more visible against the mat. Row 17 (b) counts it.
- *Fix:* `md:content-start` (or `md:grid-rows-[auto_1fr]`) on the tile. Cheap, and could ride with M1's fix; else the release's polish batch.

### Polish

**p1. Restricted rows look like passing rows.** Colour › Contrast and the theme page's tables. They follow the allowed rows with no divider or sub-heading, in the same weight. "Restricted" covers both a measured failure (`destructive`, 4.17) and a by-rule pair that passes (`chart-1`, 4.88), with nothing to tell them apart.
- *Fix:* a group row, "Restricted on sunken", and "measured" or "by rule" beside each ratio, as the contrast file records.

**p2. `sunken`'s description names roles in prose.** Colour › Surfaces and Tokens › Theme roles. "surface-sunken" breaks at its hyphen across lines, and the role names are not set as code, as they are everywhere else on those pages.
- *Fix:* render role names in descriptions as code, or accept it; the description is the token file's text.

**p3. "A well" shows no well.** Tokens. The section that teaches the ground has only words and a snippet on a white card.
- *Fix:* a small live sample: a `surface-sunken` region holding text and a `surface-plain` card, in both schemes.

**p4. Two pictures are near blank.** `composer` and `empty`. Pre-existing, before and after: a faint outline on the stage and, for `empty`, a cut heading. Not 031a's; noted for the polish batch and row 21 (b).

## What holds

- The owner's complaint is gone at every width and in both schemes. In light the picture sits in a mat on a ground below the page; in dark the same, a step down.
- No white example sits white on white anywhere I looked: the 82 tiles, the 164 pictures, the 390 rows.
- The frames sit on `sunken`, as the notes' figures say (ΔE ≤ 1.11 and 0.69); the WebP shifts the stage by a unit or two per channel.
- Forced colours read in both schemes at both widths.
- Nothing moved outside the spec's pages. Button and home differ only by the build hash.
- Firefox and WebKit match Chromium.

## Verdict

**Does not land yet.** There is no blocker, and the design is right: card B does what the owner asked. But the pictures were regenerated with one cut that changes a sentence (M1), and the list the checkpoint depends on is incomplete and wrong about Card and `chat` (M2). Mend the crop anchor, regenerate, correct the list, and fix m1 and m2 if cheap. A re-check needs only `thumbnails/`, the index at 1440 and 390, and Tokens at 1440.
