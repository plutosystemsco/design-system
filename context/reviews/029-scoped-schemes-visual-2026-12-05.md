# Visual review of 029 — Scoped schemes

- **Date:** 2026-12-05
- **Status:** re-checked 2026-12-05 on the recapture: **lands** (no blocker, no major; one new minor and five polish items queued). The first reading's verdict, below, stands as history.
- **Reviewer:** a visual reviewer. I wrote neither the specification nor the change.
- **Reviewed:** the screenshots of both steps.
  - The lane-T step: [`029-scoped-schemes-lane-t-visual-2026-12-04/`](029-scoped-schemes-lane-t-visual-2026-12-04/), first 900 px, home, `button`, the theme page, `alert`, `read-token` and `/start/light-and-dark/`, with a dark system and a stored light choice for `button` and `read-token`.
  - The second step: [`029-scoped-schemes-step-2-visual-2026-12-05/`](029-scoped-schemes-step-2-visual-2026-12-05/). `before/` is `bd96698`; `after/` is the branch. Full pages capped at 4,000 px, 1440 and 390, light and dark: home, `/components/`, Foundations › Type and › Colour, `alert`, `read-token`, the theme page. After only: the test view `/view/scoped-schemes/` and the new example. Plus the thumbnail triptychs.
- **Read against:** no written visual bar exists yet (`context/visual-bar.md`, gate G1). So I read against:
  1. the specification's own design: any subtree takes either scheme, both ways (decision 2); alert's solid tints (decision 10); the `read-token` canvas (decision 11); the theme page's new example, "A part of the page in the other scheme" (decision 15);
  2. WCAG 2.2 contrast (1.4.3 text, 1.4.11 non-text) in every scheme and scope;
  3. the synthesis's look rows 16 to 23, where they apply.
- **Method:** every before and after pair was diffed by script, then aligned row by row to separate real changes from content shifted down. Each changed region was cropped and read by eye, side by side. Colours were sampled from the pixels and contrast computed with the WCAG formula. The scripts and crops lived in the session scratchpad. None is committed.

## What the shots show

**The change sits where the specification puts it.** I checked each claim in the landing notes against the diffs.

| Page | What differs | Where the spec puts it |
|---|---|---|
| Foundations › Type | 0 pixels, all four captures | Nothing expected. Row 18 is untouched. |
| Home | 390: 0 pixels. 1440: about 300 pixels, the footer's commit hash (`bd96698` → `1bb5d9d`) | Nothing expected. The hash is not a design change. |
| `/components/` | One card at both widths: the Kuiper theme thumbnail's line "61 tokens" → "63 tokens" | Decision 10's two roles. **Not** the alert and error-summary cards, as the notes say. They sit below the 4,000 px cap (finding 1). |
| Foundations › Colour | 1440: the Status table gains `destructive-tint` and `success-tint`, and the rows below move down. Two sub-pixel shifts above it (30 and 76 pixels, antialiasing). 390: 0 pixels | Decision 10. At 390 the Status table lies **below the cap**, so "0 pixels" means "not captured", not "unchanged" (finding 1). |
| `alert` | The destructive and success alerts, three bands at each width. Nothing else moves. | Decision 10. |
| `read-token` | The example's text is longer, the canvas label reads "Inside a data-scheme="dark" part", the code comment follows. Everything below shifts by about 21 px (1440) and 64 px (390). | Decision 11. The canvas paints as it did at `bd96698`: the four brand dots and `#2d48d4` on the page, four paper dots and `#f3f0e8` inside the dark part. The lane-T step's regression (black dots, the pair printed as the label) is mended. |
| The theme page | "63 tokens"; the two tint swatches join the role grid; the forbidden list is gone; the contrast tables say 56 pairs, not 58; the table's columns reflow (finding 9) | Decisions 10 and 15. The new example lies below the cap; the after-only shots show it alone. |
| Thumbnails | `alert` and `error-summary` take the solid tints; `read-token`'s label changes; `kuiper-theme` reads 63 | Decision 15's regeneration. |

The lane-T step's pairs agree: 0 pixels on home, `button`, `alert` and `/start/light-and-dark/` in all 20 captures, the dark-system-with-a-light-choice captures included. So the root's new `color-scheme: light dark` moved nothing a reader sees on those pages.

**Alert's tints are solid, and every text pair passes.** Sampled from the `alert` page at 1440:

| | Tint, before → after | Text on tint, before → after | Tint against the page, before → after |
|---|---|---|---|
| Destructive, light | `#eedad5` → `#f9e9ea` | 4.47 → **5.11** | 1.18 → 1.03 |
| Success, light | `#dae4d8` → `#e6f1ee` | 4.50 → **5.09** | 1.15 → 1.01 |
| Destructive, dark | `#452e29` → `#4e3631` | 5.91 → **5.22** | 1.47 → 1.66 |
| Success, dark | `#24372a` → `#2e4032` | 5.95 → **5.19** | 1.45 → 1.66 |

- The after tints are exactly decision 10's four primitives.
- The test view reads the same tint on the page and on a card, at every level. Solid, as the depth rule asks.
- **Before, the light destructive alert failed 1.4.3 on the paper page.** Its text read 4.47:1 on the translucent tint. Now it reads 5.11:1. That is a fix, not only a change.
- Both schemes get lighter tints, not light alone. In dark the text ratio falls by about 0.7 and still passes.
- In light the alert's fill now barely parts from the paper (1.03:1 and 1.01:1, as the specification predicted). Its edge carries the boundary: the destructive border reads 5.27:1 on the page, 8.67:1 in dark. The specification predicted this, and the owner chose it (Q2).

**A scoped subtree reads right in both directions.** From the test view, sampling the same sample at each level:

- On a light page, levels light / dark / light / dark give identical values per scheme: ground `#f3f0e8` / `#16140f`, primary `#2d48d4` / `#93b0ff`, code ground `#ffffff` / `#2c2821`, tints as above, ink `#16140f` on light and `#221f19` on dark.
- A dark scope inside ink reads `#16140f` and a light scope inside ink reads `#f3f0e8`, at every level, as T14 asks.
- The dark page's view reads the same values at each level of each scheme.
- The mark changes with its scope: brand dots in light, paper dots in dark.

From the new example, input edges at each level, in both page schemes:

- Dark levels: border `#7a7366`, 3.92:1 on the scope's ground, 3.50:1 on the input's own fill.
- The light level inside dark: border `#857e70`, 3.54:1 on paper, 4.03:1 on the input's white.
- Every one is above 1.4.11's 3:1, and identical whatever the page's scheme.

The scope's own edge is clear wherever it changes scheme (about 16:1, ground on ground). Where a scope repeats the page's scheme, only its decorative border shows it, which is right: nothing changes there.

**Focus is not shown anywhere** (finding 2).

## Findings, most severe first

### Blocker

None.

### Major

1. **The evidence misses pages G2 requires, and its 4,000 px cap hides changed regions** (coverage; G2; criterion 16).
   - The page set's Dialog was captured in neither step. Button was captured only at the lane-T step.
   - The second step rewrote `/start/light-and-dark/` (a new section), `/start/theme/` and `/start/install/` (two new code panels). None has a pair after it.
   - Nothing was shot with a dark system and a stored light choice after the frame scripts changed (decision 15, T22). The lane-T step's version of that capture is the one that mattered most.
   - The cap hides:
     - Foundations › Colour's Status table at 390, which this change edits;
     - the alert and error-summary cards on `/components/`;
     - the theme page below 4,000 px, where the new example sits in its page and where the dark contrast table changed;
     - the test view's second nest.
   - So two lines of the landing notes are wrong. "`/components/`: the alert and error-summary thumbnails" is in fact the Kuiper theme card. "0 pixels differ … Foundations › Colour at 390" is "not captured".
   - The after-only example shots carry the site's sticky header over the two top cards. It covers the field label and the input's top edge at 1440, and the light card's alert at 390.
   - *Fix:* capture full height, or targeted clips, for each item above, before and after, both widths, both schemes. Shoot the example with the header hidden or scrolled clear. Correct the two lines in the landing notes. Then re-read the 390 Status table for overflow; this review cannot answer that question for Colour.

2. **No shot holds focus inside a scope** (coverage; WCAG 2.4.7, 2.4.11 and 1.4.11).
   - Decision 2 restores `--ring` on every scope, so a ring inside an opposite scope is part of the design. A ring at a scope's edge is drawn over the parent's ground, the one place a scope's colours meet another scheme.
   - T10 reads `color`, `background-color`, `border-*-color` and `fill`, not `outline-color`. The keyboard walk skips the example's focus stops (the builder's ruling 5).
   - So nothing, in a test or a shot, shows a ring in a scope. I expect it is right, because `--ring` is a pair like every colour proven above. But this review cannot confirm it.
   - *Fix:* capture, at 1440 in both page schemes, a focused Save button and a focused input at each of the example's five levels. Add `outline-color` of a focused button to T10's readings at each level. Or add `[data-scheme]` to `keyboard.spec.ts`'s `GROUND` list, as ruling 5 anticipates.

### Minor

3. **`readToken("mark-1")` breaks mid-token at 390** (the theme page, the new example; light and dark).
   The inline code wraps as `readToken("mark-` / `1")` in the light card, the dark card and the "Light, inside dark" level. That is three of five samples per scheme, six in all. At 1440 it stays whole. This is a new row-16 fit defect ("a token broken mid-word") and adds to P.
   *Fix:* `whitespace-nowrap` on that `<code>`, or set the code on its own line.

4. **The `read-token` thumbnail's label runs to the card's edge and is cut** (`/components/`, the `read-token` card; light, and by the same layout dark).
   "Inside a data-scheme="dark" part" reaches the picture's right edge and loses the end of "part". Before, "Inside a .dark subtree" fitted. Row 21 (b) asks that no ink box touch its artboard's edge.
   *Fix:* a shorter label on the example ("Inside a dark part", with the attribute named in the prose above), or let the label wrap under the canvas.

5. **The landing notes say "No identity change". The tints are a palette addition** (records; constitution §5, gate G6).
   Said plainly: this adds four colours to the palette (`red-tint`, `green-tint`, `red-tint-lifted`, `green-tint-lifted`). It changes how two alert grounds look in both schemes. In light they become cleaner and lighter against the paper, 1.03:1 and 1.01:1 where they were 1.18:1 and 1.15:1. That is a palette change by the gate's list.
   It is an approved one. The owner chose exactly this recipe in writing (Q2, 2026-11-15: "solid over `card`, lowest contrast 5.09"). That answer is recorded under "The owner's answers" in the landing notes, so the gate is met.
   Nothing else is an identity change. The faces, weights, grid, art style and the signature device are untouched. Foundations › Type and the home page move by 0 pixels.
   *Fix:* in the second step's notes, replace "No identity change" with "A palette addition: four composited primitives, approved by the owner's Q2 (2026-11-15). No other identity change."

### Polish

6. **The tint rows' descriptions wrap to 11 lines** (Foundations › Colour, 1440, the Status table).
   "The ground of a destructive alert: destructive at 10% over card in light, 20% in dark, made solid." sets in about 75 px of column. I count 11 lines for `destructive-tint`; the builder counts about 13. Each row is about twice as tall as its neighbours. 390 is not captured (finding 1).
   *Fix:* on this page, show the first sentence ("The ground of a destructive alert.") and the recipe in the token's detail. Or widen the description column.

7. **The tint rows show no text sample** (Foundations › Colour, the Status table).
   The rows beside them show "Aa" with its ratio. The tints exist only as grounds for text, and their pairs (5.10, 5.09, 5.21, 5.19) are new contrast-file entries. Yet the rows show only a swatch.
   *Fix:* show "Aa" in `destructive` on `destructive-tint`, with its ratio, as the foreground rows do.

8. **`data-scheme` breaks at its hyphen in the `read-token` example's prose** (`read-token`, 390, both schemes).
   "inside a data-" / "scheme="dark" part". It is legal hyphenation, but it splits an attribute name a reader will copy.
   *Fix:* set `data-scheme="dark"` as `<code>`, kept whole.

9. **The theme page's contrast tables reflow, unreported** (the theme page, 1440, "Light theme, 56 pairs" and "Dark theme").
   With the tint rows gone, the Pair column narrows. Its labels now wrap to three or four lines ("secondary- / foreground / on / secondary"), and every row grows taller. The "Result" values now show; before, they were cut. The header still reads "Resu", so the table is still wider than its frame at desktop. That is a pre-existing row-16 defect, now a little smaller.
   *Fix:* give Number, Kind, Ratio and Minimum `whitespace-nowrap` and a fixed width, so Pair gets the room. Let the table fit its frame at 1440.

### Seen, not counted

These predate `029` and are in `before/` too: "6.00:1on" with no space before the chip on Foundations › Colour; Colour's role table cut at its right edge at 1440; code comments cut at the panel's edge on `read-token`.

## Against the look rows

- **16, fit and finish:** P rises by six (finding 3). D is unchanged by this work, and the contrast table's cut column shrinks (finding 9).
- **17, alignment:** no change seen.
- **18, type:** no change. Type moves by 0 pixels.
- **19, composition:** home unchanged.
- **20, figures:** the new example is a live stage, not a figure. No change.
- **21, owned pictures:** (b) loses ground by one card (finding 4). (e) holds: every changed thumbnail exists in both schemes.
- **22 and 23:** nothing a blind panel would see differently, beyond cleaner alert grounds.

## Coverage the criteria still need

- **Criterion 16:** the example renders in both schemes at 1440 and 390. Shown, though partly covered by the header (finding 1).
- **Criterion 20:** the design lead's checkpoint look, in Chromium, Firefox and WebKit, is still owed. Every shot here is Chromium. Firefox and WebKit stand on T10 to T14's readings, not on a look.
- **The fallback** (decision 6) has no shot. T12 proves it by emulation. A shot with `light-dark(` rewritten, as T12 does, would show the same page, if the design lead wants one.
- **Portals** (decision 12) have no shot: a routed and an unrouted popover in a dark scope on a light page. T13 reads them. A shot is optional.

## Verdict

Does not land yet.

- No blocker. The build does what the specification says, where it says.
- Every reading I could take passes WCAG 2.2 in both schemes and at every scope level.
- The light destructive alert's old 1.4.3 failure is fixed.
- **Findings 1 and 2 are majors of evidence:** missing page-set and touched-page pairs, a cap that hides changed regions, and no focus inside a scope. Each closes with a recapture, and finding 2 with one more reading in T10. If the recapture shows nothing new, this review's verdict becomes "lands", with findings 3 to 9 queued. Finding 3 is a one-class fix worth making before the recapture.

## Counts

0 blocker, 2 major (1, 2), 3 minor (3, 4, 5), 4 polish (6, 7, 8, 9).

## Re-check (2026-12-05)

- **Reviewed:** the recapture in [`029-scoped-schemes-step-2-visual-2026-12-05/recapture/`](029-scoped-schemes-step-2-visual-2026-12-05/recapture/), on the branch at `24e0f34`. It holds:
  - full height in 8,000 px tiles, with the sticky bar hidden;
  - `before/` (`bd96698`) and `after/`, 1440 and 390, light and dark, for the page set (home, `/components/` scrolled through, Type, Colour, Button, Dialog), the touched pages (`alert`, `read-token`, the theme page, the three start pages) and the test view (after only);
  - a dark system with a stored light choice for Button, `read-token`, the theme page and a `?theme=light` frame;
  - `focus/`, 20 shots;
  - `firefox/` and `webkit/`, at 1440.
- **Method:** as before. I converted the WebP files to PNG in the scratchpad and diffed every pair by script. I read the changed regions side by side and sampled colours.

### The first reading's findings

1. **Major 1, coverage: closed.**
   - Button, Dialog, Type and the home page differ from `bd96698` only by the footer's commit hash (268 to 271 pixels), at both widths and in both schemes.
   - `/components/`, scrolled through, now shows every changed card: Kuiper theme (63 tokens), `alert` and `error-summary` on the solid tints, and `read-token` with its new label.
   - Foundations › Colour at 390 shows the Status table. It stacks each role as a card, and the tint rows read whole ("The ground of a destructive alert: …", two lines). Nothing scrolls sideways.
   - The alert page's only other changes are decision 10's guidance: the inset bullet and the four ratios.
   - The three start pages change only by their new prose and, on Install, two new panels.
   - With a dark system and a stored light choice, the theme page (all nine tiles), `read-token` and Button are **pixel-identical** to the light-system shots. The `?theme=light` frame is identical to the base's (0 pixels).
   - The new example, shot in its page with the bar hidden, reads whole at 390.
   - The test view's second nest (light, dark, light) is captured whole and reads right on both pages.
   - The two wrong lines in the landing notes are corrected.
2. **Major 2, focus inside a scope: closed.** Each focused button and input shows its own scope's ring, sampled against the ground beside it:

   | Level | Ring | Ground | Ratio |
   |---|---|---|---|
   | Dark card, on a light ground | `#93b0ff` | `#221f19` | 7.74 |
   | Dark, the first level | `#93b0ff` | `#16140f` | 8.67 |
   | Light card, on a dark ground | `#2d48d4` | `#ffffff` | 7.03 |
   | Light, inside dark | `#2d48d4` | `#f3f0e8` | 6.17 |
   | Dark, three deep | `#93b0ff` | `#16140f` | 8.67 |

   Every ring is the same on a light page and a dark one. Each clears 2.4.11 and 1.4.11's 3:1 by a wide margin. The ring keeps its offset gap of the scope's ground, so it never merges with the button's fill. T10's new ring reading is in `scoped-schemes.spec.ts`, and the landing notes give its mutation.
3. **Minor 3: fixed.** `readToken("mark-1")` stays whole in all five samples at 390, in the page and in both schemes.
4. **Minor 4: fixed.** The `read-token` card reads "Inside a dark part", clear of the picture's edge, in both schemes.
5. **Minor 5: fixed.** The landing notes now say "A palette addition", with the owner's written yes (Q2, 2026-11-15).
6. **Polish 6 to 9:** open, with the builder's agreement, and queued for lane S (the notes say how). I agree with the builder's reading of 8: an example's `intro` is plain text, so the fix belongs with the site-wide intro markup.

### Criterion 20, three engines

Firefox and WebKit paint what Chromium paints. In the test view, every sampled colour matches across the three engines, at all four levels, on both pages: ground, primary, both tints, code ground, ink, and dark and light inside ink. The new example, alert's tints and the `read-token` canvas (brand dots and `#2d48d4` on the page, paper dots and `#f3f0e8` in the dark part) look the same in all three. The design lead's own checkpoint look is recorded by the builder as passed. That record is theirs, not this review's.

### New findings

**R1. Minor. Short `data-scheme` code chips break at their hyphen at 390** (`/start/light-and-dark/`, "The head script" and "A part of the page"; `/start/theme/`, "Variables"; light and dark).
- Three chips added by this change wrap as `data-` / `scheme="dark"`, once per section.
- This is the same row-16 fault as minor 3, in the new start-page prose. At 1440 they stay whole.
- *Fix:* `whitespace-nowrap` on those chips, as minor 3 was fixed. Or, for the polish batch, one site rule that keeps an inline code chip of 24 characters or fewer on one line.

**R2. Polish. The new `vite.config.ts` panel hides its key line at 390** (`/start/install/`, light and dark).
- The panel cuts `css: { lightningcss: { exclude: Features…` at its edge, with no sign that the line continues. The section exists to show `Features.LightDark`.
- Cut panels are a known, earlier pattern (row 16 (ii)). This is a new instance, on the line that matters. At 1440 the panel fits.
- *Fix:* write the snippet's object across lines so each line fits 358 px, for example `css: {` / `lightningcss: {` / `exclude: Features.LightDark,`.

Nothing else new is visible. No blocker or major arises from the recapture.

### Verdict after the re-check

**Lands.** Both majors are closed by the recapture and the new ring check. Minors 3 to 5 are fixed. The build reads as the specification designs it in three engines, in every scope and in both directions. Every colour, edge and ring I sampled passes WCAG 2.2. The identity gate is met: the palette addition carries the owner's written yes (Q2), and nothing else of the identity moves. R1 and R2 join polish 6 to 9 in the 0.13.0 polish batch (gate G7). R1 is a one-class fix worth making before the tag.

### Counts after the re-check

- Open from the first reading: 0 blocker, 0 major, 0 minor, 4 polish (6, 7, 8, 9).
- New: 1 minor (R1), 1 polish (R2).
