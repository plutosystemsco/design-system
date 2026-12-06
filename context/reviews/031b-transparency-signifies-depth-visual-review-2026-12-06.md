# Visual review of 031b — Transparency signifies depth

- **Date:** 2026-12-06
- **Status:** first reading. **Does not land yet.** No blocker. Three majors: one is already mended on the branch (M1, verified at `3700d7b`), and two stand (M2, M3). Five minors and six polish items.
- **Reviewer:** a visual reviewer. I wrote neither the specification nor the change.
- **Reviewed:** [`031b-transparency-signifies-depth-visual-2026-12-05/`](031b-transparency-signifies-depth-visual-2026-12-05/). `before/` is `release/0.13.0` at `6585883`; `after/` is the branch at `4482828`. Full height, lossless WebP.
  - Chromium, 1440 and 390, light and dark: the page set and every page `031b` changes (168 page captures in 270 tiles).
  - `-forced`: Button, Checkbox, Switch, Toggle, Input and Search field, 1440, light and dark.
  - `firefox/` and `webkit/`: home, Button, Switch, Card and the theme page, 1440, light and dark.
  - `thumbnails/`: the contact sheets, before and after. I also read the sidebar picture's own files from both commits.
  - **A supplement I took**, [`supplement/`](031b-transparency-signifies-depth-visual-2026-12-05/supplement/). The full-page captures hide the bar and every fixed layer, and open no overlay. So I shot what they cannot show, as viewport shots with `capture.ts`'s settings (Chromium, 1440 or 390 by 900, reduced motion): the bar over content; an open dialog, alert dialog, sheet, popover, menu, tooltip and search palette; a chart's tooltip; four toasts stacked over content with the "more" pill; a menu with a disabled item; avatars over a picture; a `card` inside a `surface-sunken` well; and the disabled search field, with and without forced colours. Each from three static builds: `before/` (`6585883`), `after/` (`4482828`) and `head-3700d7b/` (the branch after the change review's fixes). The script is `supplement/supp.ts.txt`; the menu's colours were read with `supplement/menu-probe.ts.txt`.
- **Read against:** no written visual bar exists yet (`context/visual-bar.md`, gate G1). So I read against:
  1. the rule, as decisions 1 to 4 state it: only a layer's root may be translucent; everything else is solid or unfilled;
  2. the specification's design: decision 7's hairline table, decision 9's disabled roles and per-item table, decision 11's well, decisions 12 and 13's specimens;
  3. the points the brief names: hairlines, cards on `sunken`, disabled controls legible but quiet, the bar and overlays still reading as above;
  4. the synthesis's look rows 16 (fit and finish) and 17 (alignment), where a change touches them.
- **Method:** every pair was diffed by script at two thresholds. A difference above 28 in any channel isolates the disabled controls; below it lie the hairlines and the footer's build stamp. Each changed region was cropped and read side by side at 1:1 or larger. Colours were sampled from the pixels and compared with the tokens. Contrast ratios are WCAG's, computed from the sampled hex. A script walked every component page and listed text inside a disabled control not drawn in `disabled-foreground`. The crops and scripts lived in the session scratchpad; only the supplement is committed.

**Terms.** A *layer* is decision 1's: something painted above content that is not its own. *Quiet* means a disabled control reads weaker than the enabled controls beside it. A *fit defect* is text that does not fit its box (row 16).

## The answers, in short

| Question | Answer |
|---|---|
| Is every changed surface solid where the rule says? | **Yes.** The hairline samples as the composite: `#DCDAD3` light, `#37342E` dark, `#C7C3B8` and `#22211E` in a well. The disabled fills, edges and text sample as `#E9E5DB` / `#2C2821`, `#BCB7AC` / `#4E4940` and `#7F8080` / `#8B8881`. No disabled control is faded any more. |
| Is anything translucent that is not a layer? | **Nothing I could see.** The translucent swatches on Colour, Tokens and the theme page are now drawn as scrim layers over two grounds, and the elevation specimens as real layers over a little page. |
| Do the bar and the overlays still read as above? | **Yes, unchanged.** The bar's glass, every scrim, every overlay surface and the toasts match `before/` pixel for pixel. Only the page's hairlines under the scrim differ (`supplement/`, below). |
| Right in both schemes, and under forced colours? | **Yes, but for one field.** The disabled search field broke in both schemes and under forced colours (M1); the branch has mended it since. Under forced colours the disabled checked box and the on, disabled switch now keep their state, which `before/` did not. |
| Is anything newly heavier, flatter, or out of the bar? | **The hairline is a little firmer, as predicted, and reads well.** **Three disabled controls are not quiet:** a disabled menu item's shortcut and a disabled destructive item keep their enabled colours (M2), and the on, disabled switch is louder than an enabled switch (M3). In dark, disabled text sits close to `muted-foreground` (m1). |
| Do the new rows on Colour, Tokens and the theme page read cleanly at 390? | **Yes.** Each new role stacks name, words, swatches and hex in the page's pattern, in both schemes. At 1440 two new names break at their hyphen (m5). |
| Do the thumbnails still match their pages? | **Yes.** Dividers survive on `sunken`. One picture changed its composition: the sidebar's main area sinks into the stage (m4). |
| Is this an identity change beyond the owner's yes? | **No.** The palette gains four roles and six primitives, each a composite of colours already in the palette. The landing notes quote the owner's yes (Q1 to Q3, confirmed 2026-12-04). Faces, weights, grid, art style and the signature device are untouched. |

## What the shots show

**The hairline** (decision 7). On the page set it changes as decision 7's table says.

- Light: code blocks, inline `code`, cards and frames get a slightly firmer edge against the page (1.23, from 1.09). It is visible at 1:1 only where chips crowd, as in Button's API table (p5).
- Dark: page rules and the footer's groove are firmer (1.48, from 1.29); code chips are a little weaker against their own fill, and still read by the fill.
- Nothing vanished. In Table, the rule between the selected row and the next still reads on `muted` in light.
- Inside layers: the menu's separator on a white popover reads `#DCDAD3`, a touch darker than before. The bar's panel holds no hairline.

**The well** (decision 11, `supplement/*/well-card-*`). A `card` in a `surface-sunken` well:

| | Light | Dark |
|---|---|---|
| A divider on the well | `#C7C3B8` (1.23) | `#22211E` |
| A divider inside the card | `#DCDAD3` (1.40 on white) | `#37342E` (1.33) |

The redeclaration stops at the card, as R1 asked. The card's own edge on the well is the page's line, about 1.03 in light; its white fill carries its shape (1.44) (p6).

**Disabled controls** (decision 9). Sampled at 1440, light / dark:

| Control | Before | After |
|---|---|---|
| Disabled primary button | `#8F9BDD` / `#546287` fill, label 1.69:1 | `#E9E5DB` / `#2C2821` fill, `#BCB7AC` / `#4E4940` edge, label 3.15:1 / 4.14:1 |
| Disabled secondary button | `#F9F7F3` fill, faded edge | `#FFFFFF` fill, `#BCB7AC` edge |
| Disabled input, textarea, select, OTP slots | faded white | `wash` fill and the disabled edge |
| Disabled checked checkbox | pale blue | `wash` with a grey check |
| Disabled, on switch | `#8F9BDD` / `#546287` track | `#7F8080` / `#8B8881` track (M3) |
| Disabled tab | `#9B9C9D` / `#676258` | `#7F8080` / `#8B8881` (m1) |

- Primary, destructive and secondary disabled buttons now share one look. A disabled primary is told from a hovered ghost button by its edge, as decision 9 intends.
- Disabled fields read clearly disabled and quiet: a `wash` fill, as Carbon and Material draw them.
- Accordion's caret and the select's chevron follow the label.
- The walk found no other stray colour on any component page. The pressed, disabled toggle's light label on its grey fill is decision 9's design.

**Forced colours.** The six `-forced` pairs change only where decision 10 says.

- A disabled checked checkbox is now a `GrayText` box with a `Canvas` check.
- An on, disabled switch is a `GrayText` track under a `Canvas` thumb.
- In `before/` both read as unchecked or off. This is better.
- The toggle, button and input match `before/`.

**Layers** (`supplement/`).

- The bar over Button and over Colour's swatches: its own paint is unchanged in both schemes and widths. Only what shows through it changes, with the page below.
- Dialog, alert dialog and sheet: the scrim and the surface are unchanged. Only the page's hairlines under the scrim differ, and in dark not even those.
- Popover, menu, tooltip, the search palette and the chart's tooltip: each surface is unchanged, but for the menu's separator. The page's hairlines around them change as everywhere.
- Four toasts over Toast's examples, with the "more" pill: each toast and the pill solid, as before.

**Specimens** (decisions 12 and 13).

- The theme page's "Glass on a field" lays the panel on `field-1`. It reads frosted and raised in both schemes.
- The elevation example draws an elevated surface over a little page, and a scrim over two rows (m3 on its fragment).
- On Colour, Tokens and the theme page's Colours example, each translucent swatch is now a split: the scrim over the page's ground and over the ink. It explains itself better than the old flat grey (p2 on its corner).

**New rows.** Colour gains `sunken-line` in Surfaces and a "Disabled controls" table; Tokens gains four rows; the theme page's grid gains four chips. At 390 each row stacks cleanly in both schemes. "A well" on Tokens gains its four declarations, and they fit the panel.

**Thumbnails.** The notes count 63 of 164 pictures changed.

- `accordion`, `table`, `separator` and `dropdown-menu` keep their dividers on `sunken`.
- `kuiper-theme`'s picture now counts 68 tokens.
- The sidebar picture changed composition (m4).
- I saw no crop change. A striping inside the sidebar's search field on the contact sheet is the sheet's resampling; the picture itself is clean.

**Engines.** Firefox and WebKit draw the disabled button, the switch and the theme page as Chromium does, to the sampled hex.

## Findings

Ranked blocker, major, minor or polish. **0 blockers, 3 majors (1 mended), 5 minors, 6 polish.**

### Major

**M1. The disabled search field is drawn in two fills, keeps its enabled edge, and loses its right-hand corners.** *Mended at `2f59d51`; verified at `3700d7b`.*

- Shots: `after/search-field-1440-light.webp` and `-dark` (y 3480 to 3525); `after/search-field-390-light-t1.webp` and `-dark-t1` (y 3600 to 3645); `after/search-field-1440-light-forced.webp` and `-dark-forced` (the right end, x 866 to 871); `supplement/after/search-field-disabled-*`.
- The magnifier's strip keeps `card` (`#FFFFFF` / `#221F19`). The text area takes `wash`. The group keeps its enabled edge (`#857E70` / `#7A7366`).
- The control's square `wash` fill paints over the group's rounded right corners. They draw square, and under forced colours the outline has a gap at each.
- Cause: `input`'s `disabled:bg-disabled` beat the control's `bg-transparent`. This is the change review's High 1.
- **Disposition:** the branch now draws the fill and the disabled edge on the group (`2f59d51`, `d69f201`). Re-shot at `3700d7b` (`supplement/head-3700d7b/search-field-disabled-*`): one `wash` field, the disabled edge, round corners, and a whole outline under forced colours, at 1440 and 390, in both schemes. **Closed.**

**M2. A disabled menu item's shortcut, and a disabled destructive item, keep their enabled colours.** *Stands at `3700d7b`.*

- Shots: `supplement/after/dropdown-menu-disabled-item-{1440,390}-{light,dark}.webp`, against `supplement/before/` of the same names. No example draws a disabled item (the landing notes say so), so I marked the second item `data-disabled` on an open menu, as bits-ui does.
- Readings (`supplement/menu-probe.ts.txt`, every item marked disabled, after transitions settle):

  | | Light | Dark |
  |---|---|---|
  | A disabled item's label | `#7F8080` | `#8B8881` |
  | Its shortcut | `#505661`, the enabled colour | `#A39D90`, the enabled colour |
  | A disabled destructive item ("Sign out") | `#C11E31`, full red | `#FF9491`, full red |

- Before, the whole row faded to 0.5, shortcut and red included.
- After, the label is fainter than its own shortcut, so the row reads half disabled. A disabled destructive item reads enabled, and it is the one that most needs to read inert.
- Causes, from the source:
  - `dropdown-menu-shortcut` sets its own `text-muted-foreground`. Decision 9's last bullet asks the builder to give such a child `disabled-foreground` under the same variant, and the notes list only `accordion`'s caret and `native-select`'s chevron.
  - `data-[variant=destructive]:text-destructive` wins over `data-disabled:text-disabled-foreground`.
- Test 13 reads each disabled element's own colour, and no example has a disabled item, so neither shows in the suite.
- *Fix:*
  - The shortcut: `group-data-disabled/dropdown-menu-item:text-disabled-foreground` and its forced twin `…:text-[GrayText]`. `dropdown-menu-item` already names `group/dropdown-menu-item`. The checkbox and radio items need the same if they can hold a shortcut.
  - The destructive item: a stacked `data-[variant=destructive]:data-disabled:text-disabled-foreground`, with its twin `forced-colors:data-[variant=destructive]:data-disabled:text-[GrayText]`.
  - Then add a disabled item with a shortcut, and a disabled destructive item, to the menu's variants example, so the page shows one and test 13 reads it.

**M3. The on, disabled switch is louder than an enabled switch.** *Stands at `3700d7b`.*

- Shots: `after/switch-1440-dark.webp` and `after/switch-390-dark.webp` (the "Disabled, on" row; x 425 to 488, y 1344 to 1375 at 1440); `after/switch-1440-light.webp`; `after/firefox/` and `after/webkit/switch-1440-*`, which agree.
- Its track is `disabled-foreground`. Against the page, beside the enabled switches in the same stage:

  | | Disabled, on | An enabled switch, off | Before: disabled, on |
  |---|---|---|---|
  | Light | `#7F8080`, 3.48:1 | `#857E70`, 3.54:1 | `#8F9BDD`, 2.33:1 |
  | Dark | `#8B8881`, 5.20:1 | `#7A7366`, 3.92:1 | `#546287`, 3.04:1 |

- In dark it is the brightest switch in its group. In light it weighs the same as an enabled one, and reads as an enabled switch with its thumb moved.
- A disabled control should be legible but quiet. This one is legible and loud.
- The per-item table writes this design, so the fix is a ruling.
- *Fix:* the design lead rules at the checkpoint (criterion 18 lists "a switch on and off"). One answer within the existing roles is to draw it as the disabled checked checkbox is already drawn: track `bg-disabled` with `border-disabled-edge`, thumb `bg-disabled-foreground`. The state then reads by the thumb's place and its mark, as quiet as its off neighbour (the edge reads 1.75:1 in light, 2.06:1 in dark). The forced-colours twins keep their meaning. The per-item table, test 13 and test 17's switch case change with it.

### Minor

**m1. In dark, disabled text sits close to `muted-foreground`.**

- Shots: `after/tabs-1440-dark.webp` and `after/tabs-390-dark.webp` (the tab list; "Settings" is disabled, "Logs" is not).
- On the tab list's `wash`, the disabled tab reads 4.14:1 and the inactive enabled tab 5.43:1. They are 1.31:1 apart, where `before/` had 2.42:1 against 5.43:1.
- In light they are 1.86:1 apart (3.15 against 5.87), which reads.
- The same holds for every dark disabled label. `paper-half` is `paper` at 0.5 over `ink-raised`, and in dark that is near the muted text.
- *Fix:* the checkpoint's look. If the design lead wants it quieter, `paper` at 0.4 over `ink-raised` (about `#76736C`) reads 3.10:1 on `disabled` and 3.89:1 on the page. That keeps the 3:1 floor and puts 1.75:1 between it and `muted-foreground`. It is four values and a test, as the landing notes' ruling on Q2 counts it.

**m2. Over a picture, the avatar's ring is now a visible 1 px frame.**

- Shots: `supplement/{before,after}/avatar-photo-*`. No example draws a photo, so I painted a skin-to-dark gradient with a white band into each avatar. It is a stand-in, not a photo.
- The 10% ring tinted the picture and all but vanished. The solid ring draws a pale rim on the picture's dark edges in light, and a dark rim on its bright edges in dark.
- Decision 7 names this change for the checkpoint, and there is no picture of it in the evidence.
- *Fix:* the design lead's look, on these shots or a real photo. If it reads as a halo, one option is to hide the ring when an image has loaded. That is a class in `avatar`, not a token.

**m3. The elevation specimen leaves a word fragment beside its surface.**

- Shots: `after/kuiper-theme-1440-light-t1.webp` and `-dark-t1` (y about 8200, the "Elevation and scrim" stage), and the 390 tiles.
- The elevated surface lies over "The row below it." and leaves "Th" showing at its left. It reads as a cut word, and row 16's finish check (iii), "no text overlaps another element", would count it.
- *Fix:* start the surface at the row's own left edge, so it covers the whole line, or give the hidden row greeked bars in place of words.

**m4. The sidebar's picture loses its main area.**

- Shots: `thumbnails/after-light.webp` and `after-dark.webp` (the `sidebar` cell); `after/components-1440-light-t2.webp` (y 752 to 850, the Sidebar tile); `src/lib/site/thumbnails/sidebar-{light,dark}.webp` at `4482828` against `6585883`.
- The capture rule now sets `--background` to `sunken`. `sidebar-inset` paints `bg-background`, so the app's main area sinks into the stage, and the sidebar's rail beside it all but vanishes (light `#E2DFD2`, next to `#DCD8C9`).
- The picture now shows a sidebar panel alone on the well, not a sidebar beside a page.
- Ruling 6 gave `surface-plain` to `card` alone. But `sidebar-inset` also paints an opaque page ground in flow, which is decision 11's test for adding an item.
- *Fix:* `surface-plain` on `sidebar-inset`, with its changelog bullet, and the picture regenerated. Or the design lead accepts the new picture.

**m5. Two new role names break at their hyphen at 1440.**

- Shots: `after/foundations-tokens-1440-{light,dark}-t1.webp` (Theme roles: `--disabled-foreground` and `--disabled-edge`, y about 4600 to 4720); `after/foundations-colour-1440-{light,dark}-t1.webp` ("Disabled controls": `disabled-foreground`, y about 6200).
- The pages already break `--elevation-line` and `--syntax-violet` this way. These are two more, and row 16 counts a token broken mid-word. `031a`'s visual review asked for the same fix (its m1).
- *Fix:* `whitespace-nowrap` on the role's chip, or a wider role column.

### Polish

**p1. The OTP separator keeps its enabled colour when the field is disabled.**

- Shots: `after/input-otp-1440-{light,dark}.webp` (y about 1936, between the two groups).
- The dash reads `#A1A3A4` in light (before `#CAC9C6`), darker than the slots' disabled edges.
- *Fix:* `group-has-disabled/input-otp:text-disabled-foreground` on `input-otp-separator`, with its forced twin.

**p2. The split scrim swatch shows a halo at its right-hand corners.**

- Shot: `after/foundations-colour-1440-light-t1.webp` (y 5839 to 5895, x 785 to 956).
- The ink ground's corner peeks past the layer's radius as a light arc.
- *Fix:* clip the grounds to the swatch's radius (`overflow-hidden` on the frame).

**p3. The theme page's Colours example shows a specification number in its source.**

- Shot: `after/kuiper-theme-1440-{light,dark}-t1.webp` (the code panel under the colour grid).
- It opens `/** 031b decision 13: a translucent role's swatch is drawn as a layer. */`. An outside reader cannot follow it. No other shown example cites a decision.
- *Fix:* say what it does in the reader's words.

**p4. New role descriptions name roles in prose.**

- Shots: Colour and Tokens, the `disabled` and `sunken-line` rows. "…also takes disabled-edge" and "surface-sunken sets the line variables to it" are not set as code, as role names are elsewhere on those pages. `031a`'s p2 noted the same.

**p5. In light, chips in dense tables are a little boxier.**

- Shot: `after/button-1440-light.webp` (the API table, y 3740 to 4100).
- Decision 7 predicts this (1.09 to 1.23 against the page). It reads fine, but the table now shows more boxes. The synthesis's P8 (inline code in tables as tinted text) is where this goes.

**p6. Decision 11's figure for a card in a picture is not what is drawn.**

- Decision 11 says a card in a picture "reads 1.22 against the stage". The card restores the page's line through `surface-plain`, so its edge on `sunken` reads about 1.03. Its white fill carries it at 1.44.
- It looks right (`thumbnails/`, the `card` cell). Only the words need mending, in the specification.

## Outside this change

- `dropdown-menu-sub-trigger` has never had a disabled look (no `data-disabled:` class in `6585883` either). Not `031b`'s; noted for lane I.
- No example draws a chart's brush, so the change review's Medium 4 and its fix (`4639eaa`) have no picture.

## Verdict

Lands after the majors are fixed: M1 is mended and verified at `3700d7b`; M2 (a disabled menu item's shortcut and a disabled destructive item keep their enabled colours) and M3 (the on, disabled switch is louder than an enabled switch) stand. The minors can ride with them or go to the release's polish batch, and m1, m2 and M3 are the design lead's checkpoint calls.
