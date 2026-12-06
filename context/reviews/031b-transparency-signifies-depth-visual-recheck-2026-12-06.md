# Visual re-check of 031b — Transparency signifies depth

- **Date:** 2026-12-06
- **Status:** re-check of the fix round. **Does not land yet.** M1, M2 and M3 are fixed in both schemes, both widths and forced colours. m3 and p3 are fixed. m5's fix brings one new major (M4): on Colour at 1440, four wide tables now scroll further sideways, and three of them hide their Dark column.
- **Reviewer:** a visual re-checker. I wrote neither the specification nor the change, nor the first visual review.
- **Re-checks:** [the visual review](031b-transparency-signifies-depth-visual-review-2026-12-06.md) (3 majors, 5 minors, 6 polish). Queued for `031e` and not re-judged here: m1, m2, m4, p1, p2, p4, p5, p6.
- **Shots read:**
  - [`fix-round/`](031b-transparency-signifies-depth-visual-2026-12-05/fix-round/), the builder's evidence. M1: `before/` at `540a5f3`, `after/` at `3700d7b`, `results.json`. M2 and M3: `before/` with the old classes, `after/` at `8327916`, `results-m2-m3.json`. Chromium; 1440 and 390; light and dark; normal and forced colours. The source under `src/` is the same at `8327916` and at the head `1172863`.
  - [`fix-round/recheck/`](031b-transparency-signifies-depth-visual-2026-12-05/fix-round/recheck/), which I took. A build of the head (`bun run build` on a clean export of `1172863`), served by `bun run preview`. Chromium, full height in 8,000 px tiles, the bar and every sticky or fixed layer hidden in place, reduced motion: `capture.ts.txt`'s settle and tiling. Tokens, Colour and the theme page, at 1440 and 390, light and dark (46 tiles). Also `checkbox-states-1440-{light,dark}`, the checkbox's States stage, to set the switch beside the checkbox it now copies.
  - For comparison, the first review's `after/` (`4482828`) of the same three pages.
- **Read against:** no visual bar is written yet (`context/visual-bar.md`, gate G1). So I read against the first review's findings and fixes, the design lead's ruling on M3, and the synthesis's look row 16 (fit and finish: no spill, truncation or sideways scroll).
- **Method:** colours sampled from the pixels by script and compared with the tokens; contrast is WCAG's, from the sampled hex. Table columns measured in the browser and from the header text in the shots. Crops read at 1:1. The crops and scripts lived in the session scratchpad; only the shots are committed.

## The answers, in short

| Question | Answer |
|---|---|
| M1: the disabled search field | **Fixed.** One `wash` fill, the disabled edge, round corners, a whole outline under forced colours. All eight close-ups. |
| M2: disabled menu items | **Fixed.** Label, shortcut, icon and the destructive item all draw `disabled-foreground`, and `GrayText` under forced colours. |
| M3: the on, disabled switch | **Fixed, as ruled.** It is now the quietest switch in its stage, in both schemes, and it still reads as on. |
| m3: the elevation specimen's "Th" | **Fixed.** The surface covers its row whole, at both widths. |
| m5: role names broken at a hyphen | **Fixed on Tokens; fixed on Colour at a cost.** Every two-word name stays whole. On Colour the wider role column pushes four tables further sideways (M4). |
| p3: a specification number in shown source | **Fixed.** The Colours example's comment now says what it does. No shown source names a specification. |
| Tokens with "Its job" at 12 rem | **Reads well.** Descriptions wrap a little more (p7). |
| Anything new broken? | **One major (M4), one polish (p7).** |

## The majors

### M1. The disabled search field. **Fixed.**

- Shots: `fix-round/after/search-field-disabled-{1440,390}-{light,dark}{,-forced}.webp`, against `before/` of the same names.
- Sampled across the field, every after shot:

  | | The edge | Magnifier strip | Text area | Top right corner |
  |---|---|---|---|---|
  | Light | `#BCB7AC` | `#E9E5DB` | `#E9E5DB` | round, the page shows through |
  | Dark | `#4E4940` | `#2C2821` | `#2C2821` | round |
  | Forced, light and dark | `GrayText`, whole | `Canvas` | `Canvas` | round, no gap |

- `before/` shows the white strip, the enabled edge, the square right end, and the gap in the forced outline. All four are gone.
- The full pages differ from `before/` only in the Disabled example and the footer's build stamp (`results.json`). Input group's page has no disabled control, so it shows no change, as expected.

### M2. Disabled menu items. **Fixed.**

- Shots: `fix-round/after/dropdown-menu-disabled-items-{1440,390}-{light,dark}{,-forced}.webp`, against `before/`. The "More actions" menu now holds two disabled items: "Archive", with an icon and the shortcut "Cmd E", and "Delete for everyone", destructive with an icon.
- Readings, light / dark, on the popover:

  | | Before | After |
  |---|---|---|
  | "Archive": label and icon | `#7F8080` / `#8B8881` | the same |
  | "Archive": shortcut | `#505661` / `#A39D90`, enabled | `#7F8080` / `#8B8881` |
  | "Delete for everyone": label and icon | `#C11E31` / `#FF9491`, full red | `#7F8080` / `#8B8881` |
  | "Delete project" (enabled) | `#C11E31` / `#FF9491` | the same |

- Each disabled row is now one colour from icon to shortcut: 3.96:1 on white, 4.64:1 on the dark popover. It reads as one inert row. The enabled red item just above keeps its red, so the pair shows the difference at a glance.
- Forced colours: the shortcut was `CanvasText` and is now `GrayText`. The disabled destructive item was `CanvasText` and is now `GrayText`, icon included. The enabled destructive item stays `CanvasText`, as before. Both schemes and both widths.
- The checkbox and radio items gained the same group name, so a shortcut inside them follows too. No example draws one, so there is no picture of it.

### M3. The on, disabled switch. **Fixed, as the design lead ruled.**

- Shots: `fix-round/after/switch-states-{1440,390}-{light,dark}{,-forced}.webp` and the full `switch-*` pages, against `before/`; `recheck/checkbox-states-1440-{light,dark}.webp` for the checkbox.
- Drawn now:

  | | Track | Edge | Thumb |
  |---|---|---|---|
  | Light | `#E9E5DB` (`disabled`), 1.10:1 on the page | `#BCB7AC` (`disabled-edge`), 1.75:1 | `#7F8080` (`disabled-foreground`), 3.15:1 on the track |
  | Dark | `#2C2821`, 1.26:1 | `#4E4940`, 2.06:1 | `#8B8881`, 4.14:1 on the track |

- **Quieter than an enabled switch?** Yes, in both schemes. Before, its whole track was the loudest mass in the stage in dark (5.20:1). Now the track all but merges with the page, and only a 24 px thumb carries any weight. Beside it, the enabled off tracks read 3.54:1 (light) and 3.92:1 (dark), and the Variants example's on track 6.17:1 and 8.67:1. In dark the grey thumb is the same colour as the disabled label beside it, so it reads as part of the disabled row, not as a highlight.
- **Still reads as on?** Yes. The thumb sits at the far end, as in the enabled "On" above it, and it is the filled mark, as the disabled checked checkbox's grey check is. Set against the checkbox's States stage, the two disabled-and-on controls now match: a `wash` body, a disabled edge, a grey mark.
- Its "Disabled, off" neighbour is unchanged. Its track is the heavier of the pair (`disabled-edge`, filled, under a white thumb), so the pair is told apart by the thumb's place and fill, not by the track. That follows the enabled off switch's filled track, and the ruling. I log it as an observation, not a finding.
- The thumb's end stop moves in by the edge's width, so it sits 4 px inside the track's outer edge, as the enabled thumb does.
- Forced colours: identical to `before/` (0 pixels differ). On is a `GrayText` track under a `Canvas` thumb, and off is an outlined `Canvas` track under a `GrayText` thumb. The state holds.
- The full pages differ only in the States row and the footer's build stamp (`results-m2-m3.json`). The switch's thumbnail shows no disabled switch, so it needs no new picture.

## The minor and polish items fixed

**m3. Fixed.**

- Shots: `recheck/kuiper-theme-1440-{light,dark}-t2.webp` (y 160 to 300); `recheck/kuiper-theme-390-{light,dark}-t2.webp` (y 2350 to 2500).
- The elevated surface now starts at the row's left edge and covers "The row below it." whole, at both widths and in both schemes. No fragment shows. The divider still runs out to the right of the surface, so the surface still reads as lying over a row.

**m5. Fixed, with the cost logged as M4.**

- Tokens, Theme roles (`recheck/foundations-tokens-1440-{light,dark}-t1.webp`, y 4590 to 4970): `--sunken-line`, `--disabled-foreground` and `--disabled-edge` each sit on one line. So do the other two-word names the old pages broke, `--elevation-line` and `--syntax-violet`, and every other two-word name. Measured in the browser, every two-word chip is one line high (24 px).
- Colour (`recheck/foundations-colour-1440-{light,dark}-t1.webp`): every two-word name is one line, `disabled-foreground` included (y 6190).
- The two three-word names, `--sidebar-primary-foreground` and `--sidebar-accent-foreground`, still break at their last hyphen on Tokens at 1440 (y 2970 and 3130), and `sidebar-primary-foreground` on Colour. That is the rule as written: a longer name may break at its inner hyphens.
- At 390 both pages stack each row. Every name fits its row.

**p3. Fixed.**

- Shots: `recheck/kuiper-theme-1440-{light,dark}-t1.webp` (y about 2340, the Colours example's source); `recheck/kuiper-theme-390-*-t1.webp` (y about 4480).
- The comment now reads `/** A translucent role's swatch is drawn as a layer, over grounds of its own. */`.
- A search of the built component pages finds no specification number in shown source, and the branch's new unit check reads every example's shown source for one. The `027b` notes in three examples sit in hidden blocks and are not shown. `data.server.ts` keeps a `031a` note, and the page does not show that file.

## The Tokens and Colour tables after m5

**Tokens, Theme roles, 1440.** "Its job" is now 195 px wide (`md:min-w-48`). The columns are Role 272, "Light, then dark" 139, and "Its job" 195, filling the 606 px content column with no sideways scroll.

- Descriptions run about 26 characters a line, against about 30 at 14 rem. Long rows grow: `--sunken`'s description goes from 6 lines to 9 (y 4347 to 4588).
- It reads well. The chips no longer break, so each row's name scans as one word, which matters more on this page than the extra lines.
- The Role column carries slack: about 60 px beside most names (p7).
- In dark it reads the same. At 390 each row stacks: name, both values, then the words, at the full row width.

**Colour, 1440.** The five tables that fit the 606 px column read well: Surfaces, "Lines, depth and veils", "Disabled controls", Charts and "The mark". "Its job" there is 205 to 304 px wide. The other four tables do not fit (M4).

**Colour, 390.** Each row stacks: name, words, Light, Dark. All read cleanly, in both schemes.

## New findings

**0 blockers, 1 major, 0 minors, 1 polish.**

### Major

**M4. On Colour at 1440, four wide tables now scroll further sideways, and three of them hide their Dark column.**

- Shots: `recheck/foundations-colour-1440-light-t1.webp` and `-dark-t1`:
  - "Text on surfaces", y 1857 to 2579;
  - "Action and focus", y 2671 to 3161;
  - "Status", y 3253 to 4900;
  - "Sidebar", y 7798 to 8000, and on into `-t2`.
- Against: the first review's `after/foundations-colour-1440-{light,dark}-t1.webp`, same places.
- Cause: these four tables were already wider than the 606 px content column, and scrolled sideways in a focusable region. m5 keeps their two-word names whole, so the Role column grows by 65 to 81 px. The table grows with it:

  | Table | Width before | Width now | The Dark column starts at (frame ends at x 1000) |
  |---|---|---|---|
  | Text on surfaces | about 735 | 816 | x 969, was 888 |
  | Action and focus | about 657 | 722 | x 907, was 843 |
  | Status | about 755 | 836 | x 989, was 908 |
  | Sidebar | about 789 | 854 | x 975, was 910 |

- Before, a reader at 1440 saw each Dark swatch and its hex; only the ratio was cut. Now:
  - Status: the header reads "Da", and only an 11 px sliver of each dark swatch shows;
  - Sidebar: a 25 px sliver of each dark swatch, no hex;
  - Text on surfaces: the frame cuts through each dark "Aa" sample, no hex;
  - Action and focus: the dark swatches and hex still show, and the cut moves from the "on" chip into the ratio.
- So the dark values of 25 roles are off screen until the reader scrolls the table.
- "Its job" in these four tables is still 85 to 101 px wide, a word or two a line, as before. That part is not new.
- Why major: it is new in the fix round, on a page in the page set, in both schemes. It trades a minor (a name broken at a hyphen) for a worse fit defect: a cut header word and a hidden column. Row 16 counts both truncation and sideways scroll.
- *Fix* (a small change; pick one):
  1. **Recommended:** let Colour's tables take the full content width at desktop, as the synthesis's quick fix for row 16 asks (§4.1, "Text fit"). At 1440 the page has about 440 px free to the right of the column, enough for all four.
  2. Keep Colour's names whole only where the table fits the column. Let the four wide tables break their names at hyphens, as before m5.
  3. Set Light's ratio and "on" chip under the swatch, not beside it, so each value column needs about half its width.
- Check: at 1440, no Colour table's `scrollWidth` exceeds its `clientWidth`, and every two-word name is one line.

### Polish

**p7. On Tokens, the Role column holds slack while "Its job" runs narrow.**

- Shot: `recheck/foundations-tokens-1440-light-t1.webp` (y 829 to 6674).
- Role is 272 px. The longest chip that stays whole, `--destructive-foreground` with its copy button, needs about 240. The automatic table layout gives Role the surplus because its three-word names are wide when unbroken.
- "Its job" could take about 30 px more, back to about 28 characters a line.
- *Fix:* a maximum width on Role, or let "Its job" take the remaining width. Fits `031e`.

## Verdict

**Does not land yet.** M1, M2 and M3 are fixed and right: both schemes, both widths, forced colours. The disabled switch is now the quietest in its stage and still reads as on. Every disabled menu item reads disabled from icon to shortcut, the destructive one included. m3 and p3 are fixed, and m5 is fixed on Tokens.

On Colour, m5's fix brings M4: at 1440, four wide tables scroll further sideways, and three of them now hide their Dark column. It lands once M4 is fixed, as a small change with its shots. p7 can go to `031e` with the queued items.
