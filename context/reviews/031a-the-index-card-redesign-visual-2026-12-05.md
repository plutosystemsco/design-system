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

## Re-check, 2026-12-05

- **Reviewed:** the builder's response (`02038bd` to `162a2ae`) through its evidence: [`recheck/`](031a-the-index-card-redesign-visual-2026-12-05/recheck/) (the index at 1440 and 390, Tokens and the theme page at 1440, light and dark) against `after/`; `thumbnails/after2-light.webp` and `after2-dark.webp`; and every picture in `src/lib/site/thumbnails/` read at full size against `ab13ff4`'s. I also read the landing notes' "Review response" and rulings 13 to 16.
- **Verdict: does not land yet.** One new blocker, on Tokens, from the m1 fix. Both first-round majors are closed. The new crop rule closes them but opens two new majors: some patched pictures now make up sentences, and three pictures lose what they show.

### The first round's findings

| Finding | Now | Evidence |
|---|---|---|
| **M1** `alert-dialog` cut its title | **Closed.** Photographed on a 600 px page, the dialog is whole: "Delete pluto-sandbox?", "Its 412 runs and their logs are deleted. This cannot be undone.", "Delete project", "Cancel", stacked. Light and dark. | `alert-dialog-*.webp` |
| **M2** the re-fitted list; trailing words cut | **Closed as written.** The list is read from the drawn scale (65 of 82 items). No picture now cuts a word mid-word or leaves Card's "Reru", `four-dot`'s "text-", `toggle`'s "Itali" or `button`'s red sliver. `chat` is new and good: "New conversation", "New chat", "No messages yet". **But** the means it uses, hiding words behind a patch, makes two new majors (R2, R3). | `crops.json`, the contact sheets |
| m1 `--destructive` broke | **Fixed, and the fix breaks the table** (R1). | `recheck/foundations-tokens-*` |
| m2 `surface-plain` broke | **Fixed.** "A well" sets every chip whole, in both schemes. | same |
| m3 "restri" | **Fixed.** Number, Pair, Result, Ratio and Minimum stay in view; Kind and the swatches scroll. | `recheck/kuiper-theme-*` |
| m4 the dark well at 390 | **Fixed.** The row box has its hairline back. On the dark page each box now reads as a box, at rest, in every row I sampled. From `md` the stage keeps no edge. | `recheck/components-390-dark-*` |
| m5 tile titles | **Fixed.** Every row's titles share a top, at 1440, in both schemes. | `recheck/components-1440-*` |
| p1 to p4 | Left as notes, with the builder's views. I agree with each. | Landing notes |

**Is the dark well distinguishable at 390?** Yes, now. The hairline outlines each picture box. `ink-sunken` stays `#0B0A07`, as the design lead ruled.

### New findings

**0 blockers carried, 1 new blocker, 2 new majors, 2 new minors, 2 new polish.**

#### Blocker

**R1. Tokens › Theme roles: the "Its job" column is cut to its first letter.** 1440, light and dark, all 64 rows. `whitespace-nowrap` on `CopyName`'s code (m1's fix) makes the Role column as wide as its longest name, `--sidebar-primary-foreground`. The table no longer fits its box. The clipped column now shows one letter per wrapped line ("T / i / t / g" for "The page's ground."). It is the page's main table, and the first thing a reader of Tokens sees. Row 16 counts a table that scrolls sideways at desktop; this is worse, because what shows looks like noise. I have no capture at 390, where it can only be worse.
- *Fix:* keep the name whole without widening the column past its share. Either drop the `nowrap`, and give the Role column a minimum width that holds `--destructive` and the other single-hyphen names (about 11 rem) while long names wrap at their hyphens. Or use `table-fixed` with set widths: Role, Light, Dark, then "Its job" taking the rest at no less than 14 rem. Recapture Tokens at 1440 and 390, both schemes.

#### Major

**R2. A patch inside a wrapped paragraph makes up a sentence.** The index, every width, both schemes. When the hidden words sit at the end of a line that the paragraph continues below, the next line reads straight on. The picture then says something the example never says, and nothing shows the cut:
- `hero`: "Say what / line" (the example: "Say what your product does in one line").
- `message`: "Throw points at a unit square and count / approaches pi as the throws grow."
- `marketing-footer`: "The footer below shows this build's / absent is left out."
- `accordion`: "…a WebAssembly instance / and thrown away after it."
- `link`: "…comes from a token, in / colour works, then check its contrast on the".
- `stage`: "…on the page's / colour field instead".

Before, a word cut at the edge showed that the line ran on. Now the cut is invisible, so the made-up text reads as meant. A heading that says "Say what line" is a defect a reader sees at once.
- *Fix:* never patch the end of a line that the block continues. When a line must lose words, end the whole block at that line: hide every later line of the same paragraph or heading. Or mark the cut with an ellipsis drawn in the text's own colour. The first is cleaner at 9 px. `crops.json` already records which pictures patch, so the check can assert it: no patched line has a following line in the same block.

**R3. Three pictures lose what they are pictures of.** The index, every width, both schemes.
- `dialog`: the title "Rename project", the close button and both actions are gone. What is left is a sentence fragment, a label and an input, running off the top and right edges. A 1 px, about 60 px rule sits near the bottom right: the top edge of a cut button, the sliver ruling 14 says goes whole. Before (`ab13ff4`) and in the first round, the dialog showed whole, title to actions.
- `empty`: blank. Only a faint dashed outline is left. "No projects" and the "New" button are both hidden. Before it showed "No pro…" and the button.
- `marketing-footer`: its title, "Marketing footer", is hidden. The picture is a small chip of broken prose (R2).
- *Fix:* photograph `dialog` on a narrower page, as `alert-dialog` is (ruling 15), so it fits whole. For `empty`, crop to the empty state's own content, or photograph it on a narrower page. For `marketing-footer`, keep the title and drop the paragraph. Add a check that a patch never hides an element's heading, and that a picture keeps at least one text line or control.

#### Minor

**R4. `four-dot` loses the mark at its largest size.** It shows three marks, the largest `text-base`, about 6 px of dots at 275 px. The four-dot mark barely reads as itself. Before, `text-2xl` carried it.
- *Fix:* photograph the mark at fewer, larger sizes (`text-sm` and `text-2xl`), or on a narrower page so the four columns fit.

**R5. `utils`' middle row is a cut expression.** `cn("bg-primary",` then an empty white tail. It reads as a broken code row, set between two whole ones.
- *Fix:* hide the whole row, or end on the first row and the third.

#### Polish

**R6.** `progress` shows its bar, "Upload" and the button, without "3 of 12 files". It is not misleading: the label names it, and the bar reads as a quarter done. A value would be better, from a narrower page.

**R7.** `label` reads "Accept the", and `error-summary` "…password do". Each is a single line ending at a whole word, so it invents nothing (unlike R2), but each reads as unfinished. An ellipsis, or a narrower page, would settle them.

### What holds

- The patches themselves are seamless. They take their ground as composited, on glass (`liquid-glass`), on code panels and on the dark `cta-band`. I found no visible rectangle.
- No picture cuts a word mid-word. None sets text below 9 px.
- The index itself is right at 1440 and 390, in both schemes: card B, the aligned titles, the 390 hairline.
- The owner's complaint stays resolved. No white example sits white on white.

### Verdict

**Does not land yet.** R1 is a blocker: the Tokens page's main table is unreadable at desktop. R2 and R3 should be fixed in the same pass, since both come from ruling 14's patch rule and one more run of the script mends them. A re-check needs Tokens at 1440 and 390 in both schemes, and the contact sheets.

## Re-check 2, 2026-12-05

- **Reviewed:** the response at `f37e291` through its evidence, and only what the coordinator asked. That is [`recheck2/`](031a-the-index-card-redesign-visual-2026-12-05/recheck2/) (Tokens at 1440 and 390, light and dark), `thumbnails/after3-light.webp` and `after3-dark.webp`, and every picture in `src/lib/site/thumbnails/`, read at full size. I read `crops.json` for the pictures in question, and the source text of `link` and `stage`.
- **Verdict: does not land yet.** No blocker. R1, R3, R4 and R5 are closed. R2 is closed in four pictures but still open in two, and its check cannot see them. Its new rule empties three code panels. That makes 2 majors.

### The re-check's findings

| Finding | Now |
|---|---|
| **R1** (blocker) Tokens' "Its job" column cut to a letter | **Closed.** The swatches share one column, "Light, then dark". Every job reads in full at 1440, in both schemes. At 390 each role stacks: name, "Light" and "Dark" with their values, then the job. Nothing is clipped or scrolls sideways. |
| **R2** (major) patches make up sentences | **Closed in `hero`, `message`, `accordion` and `marketing-footer`. Open in `link` and `stage`** (S1). |
| **R3** (major) pictures lose their subject | **Closed.** `dialog`: "Rename project", the close button, the description, "Name" and the field, with no sliver. `empty`: its icon, "No projects", its line and "New project". `marketing-footer`: its title and its whole paragraph, on a 360 px page. |
| **R4** (minor) `four-dot` lost its largest mark | **Closed.** Five sizes in two rows, `text-xs` to `text-5xl`. The mark reads as itself. |
| **R5** (minor) `utils`' cut row | **Closed.** One row, whole. |
| R6, R7 (polish) | As before. `progress` and `label` unchanged, still honest. |

### New findings

**0 blockers, 2 majors, 1 minor, 2 polish.**

#### Major

**S1. `link` and `stage` still read on across a cut.** The index, every width, both schemes.
- `link` reads "Every colour in an item comes from a token, in / colour works, then check its contrast on the". The example says "…from a token, in both themes. Before you add one, read how colour works, then check its contrast on the page and on a card."
- `stage` reads "A full-bleed expressive section on the page's / colour field instead: the Grounds view". The example says "…on the page's canvas, in the page's theme. Its ground may be a colour field instead".
- Both have `runOn: []` in `crops.json`. Each lists only the words the patch hid: `link` hides "page", `stage` "shows". The words lost from the *first* line fell past the crop's right edge, not under a patch. So the run-on rule never saw them, and the test that holds `runOn` empty passes on a made-up sentence.
- *Fix:* apply the rule to any line that loses words, whether to a patch or to the crop's edge: a line that ends early ends its block. Make the check read the line's full text against what is drawn, not only the patch list. The likely pictures are then `link` with one line and `stage` with its heading and one line.

**S2. The new rule empties code panels.** The index, every width, both schemes. A code block is treated as one paragraph, so one long line hides every line below it:
- `code-editor` and `code-languages`: line 1, `"""A fuel ledger: a decorated`, then the numbers 2, 3 and 4 beside blank lines. It reads as an editor holding one line of a file.
- `stage-card`: the `shell` panel's body is blank, because `pip install git+https://…` is hidden whole. The card shows a titled box with nothing in it.
- Before this round each showed code. A picture of a code editor whose code is gone is not honest about its subject.
- *Fix:* treat each code line as its own block. A long line loses its tail, and the lines below it stay, since lines of code do not run on into each other. Or, if a code line must go, hide its line number too. For `stage-card`, keep `pip install` and hide only the URL.

#### Minor

**S3. `--destructive` breaks after its leading "--" again.** Tokens › Theme roles, 1440, both schemes, at "--" / "destructive". It is m1, back now that role names wrap. Names with an inner hyphen break well ("--secondary-" / "foreground"). Only a name whose one hyphen is the leading pair breaks badly.
- *Fix:* bind the leading "--" to the first segment, with a word joiner (U+2060) or a no-wrap span around "--" and the word up to the next hyphen. The new cell-width test could also assert that no line of a cell is "--" alone.

#### Polish

**S4.** `hero` reads "Say what", a heading ended early. It invents no sentence, and the line below it is whole. But "Say what" is itself a phrase. A narrower page, with the heading whole, would read better.

**S5.** At 1440 the role table's swatch pairs carry no "Light" and "Dark" words; only the header says "Light, then dark". At 390 each value is labelled. Labelling both widths alike would help a reader who scrolls past the header.

### What holds

- Tokens fits at both widths, in both schemes. The "A well" section's chips stay whole.
- No picture cuts a word mid-word, none sets text below 9 px, and the patches are seamless.
- `alert-dialog`, `dialog`, `chat`, `empty`, `marketing-footer`, `four-dot` and `utils` each show their subject whole.
- The owner's complaint stays resolved.

### Verdict

**Does not land yet.** There is no blocker. S1 and S2 are both honesty faults in the index's pictures, and one more run of the script mends both: a cut line ends its block wherever the cut falls; a code line is its own block. S3 is a one-line fix. A re-check needs only the contact sheets, `crops.json`, and Tokens at 1440.

## Re-check 3, 2026-12-05

- **Reviewed:** the response at `b440ff6` through its evidence, and only what the coordinator asked. That is [`recheck3/`](031a-the-index-card-redesign-visual-2026-12-05/recheck3/) (Tokens at 1440 and 390, light and dark), `thumbnails/after4-light.webp` and `after4-dark.webp`, and the code and prose pictures in question at full size.
- **Verdict: lands.** No blocker, no major. S1, S2 and S3 are closed. One new minor and two polish items go to the release's polish batch (gate G7).

### The second re-check's findings

| Finding | Now |
|---|---|
| **S1** (major) `link` and `stage` read on | **Closed.** `link` shows one line, "Every colour in an item comes from a token, in". `stage` shows "A stage" and "A full-bleed expressive section on the page's". No line in any picture now runs on into the next. I read every prose picture in both schemes. |
| **S2** (major) code panels emptied | **Closed as a fault of honesty.** `stage-card` shows `shell` and `pip install`. `utils` shows rows 1 and 3, whole. `code-editor` and `code-languages` show lines 3 and 4 with their numbers, and nothing claims a line that is not there. See S6 on how helpful the last two are. |
| **S3** (minor) `--destructive` broke after "--" | **Closed.** One line at 1440, light and dark. At 390 every name sits on one line above its values. |
| S4, S5 (polish) | Unchanged: `hero` reads "Say what"; at 1440 the swatches rely on the header "Light, then dark". Still polish. |

**Is every picture honest about its subject?** Yes. Each shows its item, and no text says what the example does not. Every heading or paragraph that loses words ends there. Every code line shown is a real line, under its own number.

**`stage-card`'s second panel**, whose top edge shows at the picture's foot: **acceptable, not a finding.** It is a box, not a word or a control. It reads as more of the card below the crop, as the panels in `alert`, `code-block` and `sidebar` do at their edges.

### New findings

**0 blockers, 0 majors, 1 minor, 2 polish.**

**S6 (minor). `code-editor` and `code-languages` are mostly empty editors.** The index, every width, both schemes. Lines 1 and 2 are hidden with their numbers. The top of the code body is a blank band about 70 px tall at the picture's scale, then line 3 is blank and line 4 is `@dataclass(order=True)`. The picture is honest, but it shows one line of code in a panel built to show many. Before this change it showed four.
- *Fix:* a long line that runs past an editor's own panel edge is how the example looks live, since the editor clips it. So let a numbered line keep its head and be clipped at the panel's edge, as `stage-card`'s unnumbered line now is. Hide a line whole only when the picture's crop, not the editor, would cut it. Or photograph both on a wider page, where line 1 fits.

**S7 (polish). `utils` leaves a gap where row 2 was.** Rows 1 and 3 stand apart with an empty band between, so the picture reads as a list missing an item. Crop to row 1 alone, or accept it.

**S8 (polish). `link`'s single line ends "…from a token, in".** It invents nothing, but it reads as unfinished, like R7's `label`. A narrower page, so the sentence and its link fit, would show what the item is for: the link. The picture of Link currently has no link in it. This could be a minor; I rank it polish because the item's other states are on its page.

### Verdict

**Lands.** The owner's complaint is resolved in every scheme and width. No picture says what its example does not. Tokens fits at both widths. S6, S7 and S8, with p1 to p4 and S4 and S5, go to the polish batch. I would take S8 first: the picture of Link should show a link.
